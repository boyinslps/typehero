/* 組隊酒館（第 3a 段，GDD §17、§23.3）：加入房間、等待室、房主按開始。
   為什麼獨立一檔：guild.js／board.js 有行數上限（baseline 只准降），組隊的新邏輯不能塞回去；兩邊只留幾個掛鉤。
   每個人只寫自己的 mg_rooms/{房號}/members/{docId}，房主才改房間文件的 n／state，所以不用交易也不會互蓋。
   人數上限 4 是「軟上限」：同時按加入可能多進來，進來後按加入時間排序，排在 4 名以外的自己退出。
   這一版只到等待室；多人同步的戰鬥（每 3 秒寫傷害）是下一塊，開打時先各自單人出發。 */
import { stageOpen } from '../core/util/flags.js';
import { lvOk } from '../core/progress/unlocks.js';
import { newStarLocked } from '../core/progress/zones.js';
import { twDay } from '../core/util/time.js';
import { VILLAGE } from '../data/village.js';
import { REGIONS } from '../data/regions.js';
import { MONSTERS } from '../data/monsters.js';
import { eliteName } from '../core/combat/elite.js';
import { recPower, powerOk } from '../core/combat/rec-power.js';
import { gearPower } from '../core/gear/forge.js';
import { curWeapon } from '../core/gear/weapons.js';
import { EMOTES } from './battle-party.js';
import { PX } from '../art/px.js';
import * as P from '../svc/paths.js';

const MAX = 4, GO_MS = 3000;
/* 掉線偵測：大家每 4 秒把自己文件的 t 更新一次；電腦時鐘不同，所以不比時間，只看「t 這個值有多久沒變」。等待室 20 秒、戰鬥中 30 秒（戰鬥每 3 秒回報一次，留比較寬） */
const HB_MS = 4000, STALE_MS = 20000, FIGHT_STALE_MS = 30000;
/** 同年級（GDD §17.3 預設）：「五年級3班」→「五年級」 */
const gradeOf = cls => String(cls || '').replace(/\d+班.*$/, '');

/** @param {import('../app/ctx.js').NwContext} X */
export function installParty(X) {
  const { C, toast, escHtml, ME } = X;
  /** @type {{ id: string, host: boolean, q: any, unM: Function|null, unR: Function|null, members: any[], go: boolean, tm: any } | null} */
  let S = null;
  const membersPath = id => P.roomDoc(id) + '/members';
  const memberPath = id => membersPath(id) + '/' + ME.docId;

  /* 組隊酒館有沒有開：段開了、連著網路、獵人等級夠（或已解鎖）。不用 buildingOpen：酒館在村莊裡還沒有 act（可以點進去），等入口做好再接 */
  /* 還不能加入時，房間列表上那顆小標籤要寫「為什麼」，不能一律寫「施工中」（3a 開了之後 Lv8 以下的同學看到會以為壞了） */
  const partyNote = () => {
    const lv = (VILLAGE.buildings.find(b => b.id === 'rooms') || {}).lv;
    return !stageOpen('3a') ? '組隊施工中' : !C.online() ? '要連上網路' : !lvOk(X.nw, 'rooms', lv) ? `Lv${lv} 才能加入` : '';
  };
  const partyOn = () => stageOpen('3a') && C.online() && lvOk(X.nw, 'rooms', (VILLAGE.buildings.find(b => b.id === 'rooms') || {}).lv);

  const myMember = () => JSON.parse(JSON.stringify({ name: ME.name, cls: ME.className, chibi: X.myChibi(), wk: curWeapon(X.nw), title: X.nw.title || '', tn: (X.nw.titleParts || []).length, ready: true, dmg: 0, j: S.myJ, t: Date.now() }));
  /* 同一個學生開兩個分頁：後進房的分頁寫的 j 比較大，先進的那個分頁看到自己文件的 j 變了就退出（不刪文件，那份現在是新分頁的） */
  const writeMine = () => (S.myJ = Date.now(), C.withTimeout(C.fb.set(C.db, memberPath(S.id), myMember()), 4000, 'nw-member'));

  function stopWatch() {
    if (!S) return;
    if (S.unM) S.unM(); if (S.unR) S.unR();
    clearTimeout(S.tm); clearInterval(S.hb); S.unM = S.unR = null;
  }
  /* 離開：只刪自己那份。房主走的話房間文件由 guild.closeRoom 刪；其他人看到房間消失會自己退出 */
  function partyLeave(keepDoc) {
    if (!S) return;
    const id = S.id; stopWatch(); S = null;
    if (!keepDoc && C.online()) C.withTimeout(C.fb.del(C.db, P.roomDoc(id) + '/members/' + ME.docId), 4000, 'nw-member-del').catch(() => {});
  }

  /* 加入：先重讀房間，狀態、人數、今天能不能開新的一星都要再確認一次（列表是 7 秒前的） */
  /* quiet：快速加入一間一間試，進不去就默默換下一間（不跳提示、不重畫委託板）。回傳 true＝進去了 */
  async function joinRoom(r, quiet) {
    if (!partyOn()) { toast('組隊酒館還沒開。', 2200); return false; }
    if (r.me || r.id === ME.docId) return false;
    const no = (msg, ms, board) => { if (!quiet) { toast(msg, ms); if (board) X.viewBoard(); } return false; };
    try {
      const snap = await C.withTimeout(C.fb.get(C.db, P.roomDoc(r.id)), 5000, 'nw-room-get');
      const d = snap.exists() ? snap.data() : null;
      if (!d || d.state !== 'open') return no('這間房間已經開打或關掉了。', 2600, true);
      if (gradeOf(d.cls) !== gradeOf(ME.className)) return no('只能加入同年級的房間。', 2600);
      if (newStarLocked(X.nw, d.rk, d.star, twDay(X.now()))) return no('今天已經開了新的一星，明天再來挑戰吧！', 3000);
      if (!powerOk(gearPower(X.nw), d.lv || 1)) return no(`戰力還不夠（要 ${Math.ceil(recPower(d.lv || 1) / 2)} 以上），先去鐵匠鋪強化吧！`, 3000);
      if ((d.n || 1) >= MAX) return no('房間滿了，換一間吧！', 2400, true);
      /* 房主不在名單裡＝那間是還不能組隊的同學開的單人房（Lv8 以下、或舊版網頁），進去只會自己一個人等（老師 2026-12-16 回報） */
      const pre = await C.withTimeout(C.fb.list(C.db, membersPath(r.id)), 5000, 'nw-members'); let hostIn = false; pre.forEach(m => { if (m.id === r.id) hostIn = true; });
      if (!hostIn) return no('這間的房主還不能組隊，換一間吧！', 2800, true);
      S = { id: r.id, host: false, q: null, unM: null, unR: null, members: [], go: false, tm: 0, seen: {}, raw: [], myJ: 0, hb: 0, roomSeen: { t: 0, at: Date.now() }, at0: Date.now() };
      const q = { id: 'party:' + r.id, rk: d.rk, mk: d.mk, star: d.star, lv: d.lv || 1, guest: true, elite: !!d.elite, eliteCfg: d.elite || null };
      S.q = X.cur.q = q;
      await writeMine();
      /* 軟上限檢查：同時加入多人時，按加入時間排在第 4 名之後的退出 */
      const all = await C.withTimeout(C.fb.list(C.db, membersPath(r.id)), 5000, 'nw-members');
      const order = []; all.forEach(m => order.push({ id: m.id, j: (m.data() || {}).j || 0 }));
      order.sort((a, b) => a.j - b.j || (a.id < b.id ? -1 : 1));
      if (order.findIndex(m => m.id === ME.docId) >= MAX) { partyLeave(); return no('房間剛好滿了，換一間吧！', 2600, true); }
      viewParty(q); return true;
    } catch (e) { console.warn('加入房間失敗', e); partyLeave(); return no('加入失敗，等一下再試。', 2400); }
  }

  /* 等待室：房主與隊友同一個畫面，差在房主有「出發」鈕 */
  function viewParty(q) {
    const host = !q.guest;
    /* 房主開自己的房：之前當隊友留下的 S（離開新世界、走別的路回村莊）指著別人的房間，沿用的話房主會把自己寫進那間，自己的房間裡就沒有房主（老師 2026-12-16 回報） */
    if (S && host && S.id !== ME.docId) partyLeave();
    if (!S) S = { id: ME.docId, host, q, unM: null, unR: null, members: [], go: false, tm: 0, seen: {}, raw: [], myJ: 0, hb: 0, roomSeen: { t: 0, at: Date.now() } };
    else { stopWatch(); S.q = q; S.host = host; S.go = false; S.roomSeen = { t: 0, at: Date.now() }; }
    const m = MONSTERS[q.mk], r = REGIONS[q.rk];
    X.setView('room', `
      ${X.topbar('🍻 組隊房間', 'leaveroom', '← 離開房間')}
      <div class="px-panel"><div class="flex gap-5 flex-wrap">
        <div class="px-panel in text-center" style="background:#e8d8b0!important;color:#3a2814;min-width:170px">
          <div style="color:#9a2a1a;font-weight:900">${'★'.repeat(q.star)}<span style="color:#b8a888">${'☆'.repeat(5 - q.star)}</span></div>
          <div class="px-img" data-ink style="display:inline-block;margin:4px 0"></div>
          <div style="font-weight:900;font-size:1.15em">${q.elite ? '👑 ' + escHtml(eliteName(q.mk)) : '討伐 ' + m.name}</div><div style="font-size:.85em">Lv ${q.lv}・${r.name}</div></div>
        <div class="flex-1" style="min-width:260px">
          <div class="label mb-2">隊伍（<span data-cnt>1</span>/${MAX} 人）</div>
          <div class="grid gap-2" data-slots style="grid-template-columns:repeat(auto-fill,minmax(120px,1fr))"></div>
          <p class="text-sm mt-3 px-text" data-hint></p>
          <div class="flex gap-2 flex-wrap mt-2" data-emotes>${EMOTES.map((t, i) => `<button class="px-btn" data-emo="${i}">${t}</button>`).join('')}</div>
          ${host ? '<div class="flex gap-2 flex-wrap items-center mt-3" data-recruit-box></div>' : ''}
          <div class="mt-4 flex gap-3 flex-wrap">${host ? '<button class="px-btn gold" style="padding:12px 28px;font-size:1.15em" data-pstart>⚔ 開始討伐</button>' : ''}
            <button class="px-btn" data-act="leaveroom">離開房間</button></div>
        </div></div></div>`, el => {
      el.querySelector('[data-ink]').replaceChildren(q.elite ? PX.elite(q.mk, 4, 0, true) : PX.ink('monster', q.mk, 4));
      const draw = () => paint(el);
      el.querySelector('[data-emotes]').onclick = e => { const b = e.target.closest('[data-emo]'); if (b) emote(+b.dataset.emo); };
      if (host && X.mountRecruitControls) X.mountRecruitControls(el.querySelector('[data-recruit-box]'), S.id);   // 徵召按鈕與短語（screens/recruit.js）
      if (host) writeMine().catch(e => console.warn('房主登記失敗', e));
      S.unM = C.fb.onSnap(C.db, C.fb.col(C.db, membersPath(S.id)), snap => {
        if (!S) return;   // 自己退出之後才送到的名單
        const a = []; snap.forEach(d => a.push(Object.assign({ id: d.id }, d.data())));
        S.raw = a.sort((x, y) => (y.id === S.id ? 1 : 0) - (x.id === S.id ? 1 : 0) || (x.j || 0) - (y.j || 0) || (x.id < y.id ? -1 : 1)); applyMembers(el);   // 房主排第一格
      }, e => console.warn('隊員監聽失敗', e));
      /* 心跳：每 4 秒更新自己（房主連房間文件）的 t，順便重新檢查誰掉線了 */
      S.hb = setInterval(() => {
        if (!S || S.go || !C.online()) return;
        if (S.host) C.withTimeout(C.fb.set(C.db, P.roomDoc(S.id), { n: S.members.length, t: Date.now() }, { merge: true }), 4000, 'nw-room-hb').catch(() => {});
        /* 寫完整的自己（j 照原本的）：只寫 t 的話，被房主當掉線清掉文件的人網路回來，會補出一份沒有名字、沒有 j 的空殼成員 */
        C.withTimeout(C.fb.set(C.db, memberPath(S.id), myMember(), { merge: true }), 4000, 'nw-member-hb').catch(() => {});
        if (!S.host && Date.now() - S.roomSeen.at > STALE_MS) { toast('房主掉線了，房間關掉了。', 2800); X.closeRoom(); X.viewBoard(); return; }
        if (!S.host && !S.raw.some(m => m.id === S.id) && Date.now() - (S.at0 || 0) > 10000) { toast('房主不在房間裡，先回委託板。', 2800); X.closeRoom(); X.viewBoard(); return; }   // 加入時房主還在、之後走掉了
        applyMembers(el);
      }, HB_MS);
      S.unR = C.fb.onSnap(C.db, P.roomDoc(S.id), snap => {
        if (!S) return;
        const d = snap.exists() ? snap.data() : null;
        if (d && d.t !== S.roomSeen.t) S.roomSeen = { t: d.t, at: Date.now() };
        if (!d) { if (!S.host) { toast('房主離開了，房間關掉了。', 2800); X.closeRoom(); X.viewBoard(); } return; }
        if (d.state === 'fighting' && !S.go && S.id !== ME.docId) begin(d.go);
      }, e => console.warn('房間監聽失敗', e));
      const sb = el.querySelector('[data-pstart]');
      if (sb) sb.onclick = () => { sb.disabled = true; C.withTimeout(C.fb.set(C.db, P.roomDoc(S.id), { state: 'fighting', go: X.now() + GO_MS, t: Date.now() }, { merge: true }), 4000, 'nw-room-go').then(() => begin(X.now() + GO_MS)).catch(() => { sb.disabled = false; toast('出發失敗，再按一次。', 2200); }); };
      draw();
    });
  }
  /* 全員同一個時間點開打：房主寫下 go（毫秒），大家倒數到那個時間再進戰鬥 */
  function begin(go) {
    if (!S || S.go) return; S.go = true; clearInterval(S.hb);
    const left = Math.max(0, Math.min(GO_MS + 1000, (go || 0) - X.now())), q = S.q;
    const hint = document.querySelector('[data-hint]');
    let n = Math.ceil(left / 1000); const tick = () => { if (!S) return; if (hint) hint.textContent = n > 0 ? `${n}…準備開打！` : '開打！'; if (n-- <= 0) { S.n = S.members.length; if (S.unR) S.unR(); S.unR = null; X.launch(q); } else S.tm = setTimeout(tick, 1000); };
    tick();
  }
  /* 這個人是不是掉線了：t 太久沒變。自己不算；第一次看到先當作還在 */
  function staleOf(m, ms) {
    if (m.id === ME.docId || !S) return false;
    const r = S.seen[m.id];
    if (!r || r.t !== m.t) { S.seen[m.id] = { t: m.t, at: Date.now() }; return false; }
    return Date.now() - r.at > ms;
  }
  /* 名單整理：掉線的不算人數（房主順便把他的文件刪掉，大家的名單才一致）、排在第 5 名以後的自己退出、另一個分頁接手了自己就退出。開打後不再濾人，戰鬥中掉線的由 peers() 標成「離開」 */
  function applyMembers(el) {
    if (!S) return;
    const mine = S.raw.find(m => m.id === ME.docId);
    if (!S.go && mine && S.myJ && (+mine.j || 0) > S.myJ) { partyLeave(true); toast('你在另一個視窗進了這間房，這個視窗先退出。', 3000); X.viewBoard(); return; }
    let live = S.raw;
    if (!S.go) {
      const dead = S.raw.filter(m => staleOf(m, STALE_MS));
      live = S.raw.filter(m => !dead.includes(m));
      if (S.host && C.online()) dead.forEach(m => C.withTimeout(C.fb.del(C.db, membersPath(S.id) + '/' + m.id), 4000, 'nw-member-kick').catch(() => {}));
      /* 加入時只讀一次名單：同時按加入、先寫完的人讀不到後寫的人，就都以為自己進得去。所以每次名單變動都再看一次，排在第 5 名以後的自己退出 */
      if (!S.host && live.findIndex(m => m.id === ME.docId) >= MAX) { partyLeave(); toast('房間剛好滿了，換一間吧！', 2600); X.viewBoard(); return; }
    }
    const n0 = S.members.length; S.members = live.slice(0, MAX); paint(el);
    /* 房主負責把人數寫回房間文件，列表上才看得到幾個人 */
    if (S.host && !S.go && S.members.length !== n0) C.withTimeout(C.fb.set(C.db, P.roomDoc(S.id), { n: S.members.length, t: Date.now() }, { merge: true }), 4000, 'nw-room-n').catch(() => {});
  }
  function paint(el) {
    const slots = el.querySelector('[data-slots]'); if (!slots || !S) return;
    slots.replaceChildren();
    for (let i = 0; i < MAX; i++) {
      const mem = S.members[i], d = document.createElement('div');
      d.className = 'px-panel in text-center'; d.style.cssText = mem ? '' : 'opacity:.5;display:grid;place-items:center;min-height:110px';
      if (mem) {
        const eb = emoBubble(mem);
        d.innerHTML = `<div class="px-img" data-c style="display:inline-block"></div><div class="font-bold">${escHtml(mem.name)}</div>${titleHtml(mem.title, mem.tn)}${mem.id === S.id ? '<div class="px-chip" style="color:#ffd98a">房主</div>' : ''}${eb ? `<div class="px-chip" data-emo-show style="color:#ffd98a">${eb}</div>` : ''}`;
        try { d.querySelector('[data-c]').replaceChildren(PX.chibi(mem.chibi, 'down', 0, 5)); } catch (e) { /* 對方的造型資料壞掉就只顯示名字 */ }
      } else d.textContent = '等待隊友';
      slots.appendChild(d);
    }
    el.querySelector('[data-cnt]').textContent = S.members.length;
    const h = el.querySelector('[data-hint]');
    if (h && !S.go) h.innerHTML = S.host ? '你是房主，人到齊就按「開始討伐」。' : '等房主按「開始討伐」。<span style="color:#ffd98a">不能踢人，大家都是好夥伴！</span>';
  }

  /* 稱號：徽章（1～3 階，看詞條數）加稱號字。徽章是別的地方也在用的那一個，所以房間裡看起來跟背包一樣 */
  const titleHtml = (t, n) => (t ? `<div style="font-size:.8em;margin:2px 0">${PX.badge(Math.min(3, Math.max(1, +n || 1)), 1)} <b>${escHtml(t)}</b></div>` : '');
  /* 四個固定表情（GDD §17.1、§24：沒有聊天）。寫進自己的文件，每 2 秒最多一次；看的人用「第一次看到這個編號」起算 4 秒，不比對電腦時鐘 */
  let lastEmo = 0; const emoSeen = {};
  function emote(k) {
    if (!S || !C.online() || Date.now() - lastEmo < 2000 || !(k >= 0 && k < EMOTES.length)) return;
    lastEmo = Date.now();
    C.withTimeout(C.fb.set(C.db, memberPath(S.id), { emo: { k, n: Date.now() } }, { merge: true }), 4000, 'nw-emote').catch(() => {});
  }
  function emoBubble(m) {
    if (!m.emo) return '';
    const seen = emoSeen[m.id];
    if (!seen || seen.n !== m.emo.n) { emoSeen[m.id] = { n: m.emo.n, t0: Date.now() }; setTimeout(() => { if (S && S.q && document.querySelector('[data-slots]')) paint(document); }, 4100); return EMOTES[m.emo.k] || ''; }
    return Date.now() - seen.t0 < 4000 ? EMOTES[m.emo.k] || '' : '';
  }
  /* 倒下的隊友：寫一個 rv 時間戳到他的文件，他的戰鬥端看到就半血站起來 */
  const healMember = id => { if (S && C.online()) C.withTimeout(C.fb.set(C.db, membersPath(S.id) + '/' + id, { rv: Date.now() }, { merge: true }), 4000, 'nw-heal').catch(() => {}); };
  const selfRv = () => { const me = S && S.members.find(m => m.id === ME.docId); return me ? +me.rv || 0 : 0; };

  /* 房間列表：只留同年級、算出建議戰力與「戰力不夠」（低於建議的一半）；自己的房間不用算 */
  /* 房間還在不在：房主每 4 秒更新 t，所以只看「t 這個值多久沒變」（本機時間），不拿房主電腦的時鐘跟自己比。
     第一次看到還不知道有沒有在變，先照舊比 45 秒（時鐘差太多的房主，下一次列表更新 7 秒後 t 變了就出現）；一個人在打的房間誰都進不去，不列出來 */
  const roomSeen = {};
  const roomLive = r => {
    if (r.me) return true;
    const s = roomSeen[r.id], now = Date.now();
    if (!s) return (roomSeen[r.id] = { t: r.t, at: now, ok: Math.abs(now - r.t) < 45000 }).ok;
    if (s.t !== r.t) { roomSeen[r.id] = { t: r.t, at: now, ok: true }; return true; }
    return s.ok && now - s.at < STALE_MS;
  };
  const partyRooms = list => list.filter(r => r.me || (gradeOf(r.cls) === gradeOf(ME.className) && !(r.state === 'fighting' && (r.n || 1) <= 1) && roomLive(r)))
    .map(r => Object.assign(r, { rec: recPower(r.lv || 1), low: !r.me && !powerOk(gearPower(X.nw), r.lv || 1) }));
  /* 快速加入：不用開口拜託誰，幫他找一間還有位子、戰力夠、今天進得去的（人多的先，房間比較快湊滿） */
  function quickJoin(list) {
    const ok = (list || []).filter(r => !r.me && r.state === 'open' && r.n < MAX && !r.low && !newStarLocked(X.nw, r.rk, r.star, twDay(X.now())));
    ok.sort((a, b) => b.n - a.n || b.t - a.t);
    if (!ok.length) { toast('現在沒有適合你的房間，自己開一間吧！', 2800); return; }
    (async () => { for (const r of ok) if (await joinRoom(r, true)) return; toast('現在沒有適合你的房間，自己開一間吧！', 2800); X.viewBoard(); })();
  }

  /* 傳給 startBattle 的組隊設定。1 個人（房主自己開打）跟單人一樣，不進組隊模式、場次照常記錄 */
  const others = () => {
    const o = { dmg: 0, downs: 0, over: '' };
    if (!S) return o;
    S.members.forEach(m => { if (m.id === ME.docId) return; o.dmg += +m.dmg || 0; o.downs += +m.downs || 0; if (m.over === 'win' || m.over === 'fail') o.over = o.over === 'win' ? 'win' : m.over; });
    return o;
  };
  const peers = () => (S ? S.members : []).filter(m => m.id !== ME.docId).map(m => ({ id: m.id, name: m.name, hp: +m.hp || 0, max: +m.max || 0, down: !!m.down, out: m.over === 'out' || staleOf(m, FIGHT_STALE_MS), hero: m.chibi, wk: m.wk, act: m.act, emo: m.emo, title: m.title, tn: m.tn }));
  const report = snap => { if (S && C.online()) C.withTimeout(C.fb.set(C.db, memberPath(S.id), Object.assign({ t: Date.now() }, snap), { merge: true }), 4000, 'nw-member-sync').catch(() => {}); };
  const partyCfg = () => (S && (S.n || 0) > 1 ? { players: S.n, party: { n: S.n, guest: !S.host, others, peers, report, heal: healMember, selfRv, emote } } : {});

  /* 結算用：結束那一刻的隊員成績。要在 partyLeave 之前拿（guild 的 launch 回呼先拿再關房）；一個人開打就沒有隊伍面板 */
  const partyTeam = () => (S && (S.n || 0) > 1 ? S.members.map(m => ({ name: m.name, me: m.id === ME.docId, dmg: +m.dmg || 0, acc: +m.acc || 0, ok: +m.ok || 0, title: m.title, tn: m.tn })) : null);
  /* 組隊結算（GDD §17.4）：貢獻長條＋獎章。💥 控場高手要記「讓魔物讀條停多久」，現在沒有這個數字，先不給 */
  function teamPanel(res) {
    const t = res.team, tot = t.reduce((a, m) => a + m.dmg, 0) || 1;
    const top = (key, min) => { const best = Math.max(...t.map(m => m[key])); return best > min ? t.filter(m => m[key] === best).map(m => m.name) : []; };
    const badges = [['⚔ 最多傷害', top('dmg', 0)], ['🎯 最準', top('acc', 0)], ['🛡 最佳隊友', top('ok', 0)]].filter(b => b[1].length);
    return `<div class="label mt-4 mb-2">隊伍貢獻</div><div data-team>${t.map(m => `<div class="flex items-center gap-2 mt-1 px-text"><span style="min-width:84px;${m.me ? 'color:#ffd98a;font-weight:900' : ''}">${escHtml(m.name)}${m.title ? `<br>${PX.badge(Math.min(3, Math.max(1, +m.tn || 1)), 1)} <small>${escHtml(m.title)}</small>` : ''}</span><div class="px-bar flex-1"><i style="width:${Math.round(m.dmg / tot * 100)}%"></i></div><b>${m.dmg}</b></div>`).join('')}</div>
      <div class="flex gap-2 flex-wrap mt-2" data-badges>${badges.map(b => `<span class="px-chip">${b[0]}：${b[1].map(escHtml).join('、')}</span>`).join('')}</div>`;
  }
  /* 酒館的入口：開委託板直接停在「房間」分頁 */
  const openRooms = () => { X.viewBoard(); setTimeout(() => { const b = document.querySelector('[data-tab="rooms"]'); if (b) b.click(); }, 30); };

  /* 關分頁、重新整理：盡量把自己從等待室帶走（送得出去才算；送不出去就靠別人的 20 秒掉線偵測）。開打後不處理，戰鬥中途離開由隊友 30 秒後標成離開 */
  window.addEventListener('pagehide', () => { if (S && !S.go) { if (S.host) X.closeRoom(); else partyLeave(); } });

  Object.assign(X, { partyNote, partyOn, joinRoom, quickJoin, partyRooms, viewParty, partyLeave, partyCfg, partyTeam, teamPanel, openRooms });
}
