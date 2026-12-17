/* 冒險者公會：委託板、房間（mg_rooms）、菁英魔物詢問視窗、出發打怪。 */
import { v2On, NW_V2, eliteOn, sideOn, boardRotOn, difficultyOn } from '../core/util/flags.js';
import { BAL } from '../data/balance.js';
import { hash32 } from '../core/board/rot.js'; import { boardRegions, topBoardRegion, ensureRegionBoard, setRegionBoard, regionBoardView, regionSwapState, regionRefill } from '../core/board/regions.js';   // 每區一塊板
import { eliteRoll, eliteCard, eliteName } from '../core/combat/elite.js';
import { currentQuest, goalOf } from '../core/progress/quests.js';
import { weeklyList } from '../core/progress/side.js';
import { REGIONS } from '../data/regions.js';
import { mountBoard } from './board.js'; import { regionTabsHtml, bindRegionTabs } from './board-tabs.js';
import { PX } from '../art/px.js';
import { twDay } from '../core/util/time.js';
import { MONSTERS } from '../data/monsters.js';
import { ELITE } from '../data/side.js'; import { diffBar, diffBind, diffUnlocked } from './guild-diff.js';
import { newStarLocked } from '../core/progress/zones.js';
import { startBattle } from './battle.js';
import { flowOf } from '../core/combat/monsters.js';
import * as P from '../svc/paths.js';
import { loadRecords } from './board-rec.js';

/** @param {import('../app/ctx.js').NwContext} X */
export function installGuild(X) {
  const { C, show, toast, escHtml, ME } = X;
  let boardSel = null, diffSel = 'normal';   // 困難模式選擇（只記在這次開啟，不進存檔；旗標關時永遠 normal）
  let boardTok = 0, boardRk = null;
  /* 房間搬出 mg_config：正式規則 mg_config 只有老師能寫，學生開不了房 */
  const roomId = () => ME.docId;
  const roomPath = () => P.roomDoc(roomId());
  async function loadRooms() {
    if (!C.online()) return []; const win = X.partyOn && X.partyOn() ? 5 * 60 * 1000 : 20 * 60 * 1000;   // 組隊：讀 5 分鐘內的（容得下電腦時鐘差，又不會把全校打到一半的房間每 7 秒都讀一遍）；死房間由 partyRooms 看「t 有沒有在變」
    /* 只讀 20 分鐘內的：當機沒關的舊房間不用每次都載進來 */
    const snap = await C.withTimeout(C.fb.list(C.db, P.roomsCol(), C.fb.where('t', '>', Date.now() - win)), 5000, 'nw-rooms');
    const now = Date.now(), out = [];
    snap.forEach(d => {
      const r = d.data();
      if (!r || !r.mk || r.state === 'closed' || now - (r.t || 0) > win) return;
      out.push({ id: d.id, host: r.host, cls: r.cls, mk: r.mk, rk: r.rk, star: r.star, lv: r.lv, title: r.title || '', tn: r.tn || 0, n: r.n || (r.members || []).length || 1, state: r.state, me: d.id === roomId(), t: r.t || 0 });
    });
    return (X.partyOn && X.partyOn() ? X.partyRooms(out) : out).sort((a, b) => (b.me ? 1 : 0) - (a.me ? 1 : 0) || (a.state === 'open' ? 0 : 1) - (b.state === 'open' ? 0 : 1) || b.t - a.t);
  }
  const writeRoom = (data, merge) => C.online()
    ? C.withTimeout(C.fb.set(C.db, roomPath(), data, merge ? { merge: true } : undefined), 4000, 'nw-room').catch(e => console.warn('房間寫入失敗', e)) : Promise.resolve();
  let roomOpen = false; const closeRoom = () => (X.partyLeave && X.partyLeave(), roomOpen && C.online() ? (roomOpen = false, C.withTimeout(C.fb.del(C.db, roomPath()), 4000, 'nw-room-del').catch(() => {})) : Promise.resolve());

  /* ── 委託板一次 4 張（BOARD_ROT，docs/SPEC-BOARD-ROTATION.md）──
     旗標關著：viewBoard 跟以前一樣全部列出，完全不讀寫 NW.board。 */
  const boardT = () => (v2On() ? NW_V2.cap : BAL.timeLimit);
  /* 交給看板的活動：進行中、自己班看得到（activeEvents 已經篩過）、有指定魔物、而且自己還沒達標；沒有指定魔物的（加倍等）只要提示一行 */
  function boardEvents() {
    const out = { list: [], any: false };
    try {
      X.EV.activeEvents().forEach(e => {
        if (!e.mk) { out.any = true; return; }
        const p = X.EV.eventProgress(e);
        if ((e.type === 'hunt' && p.done) || (e.type === 'classwar' && p.mineReached)) return;
        out.list.push({ id: e.id, mk: e.mk, minStar: e.minStar, title: e.title });
      });
    } catch (e) { console.warn('讀活動給委託板失敗', e); }
    return out;
  }
  const boardSeed = () => hash32(ME.docId + ':board1');
  /* 菁英卡的資料：開板就擲一次（今天第一次 60%）；主線目前是 2-6／3-4 或本週有 w8 時掛 📌；打完不留灰卡，所以沒牠時寫一句怎麼再遇到 */
  function eliteEnv() {
    if (!eliteOn()) return {};
    if (eliteRoll(X.nw, X.now(), Math.random, 'enter')) X.saveNw();
    const c = eliteCard(X.nw), q = currentQuest(X.nw);
    const goal = !!q && (q.id === '2-6' || q.id === '3-4') || (sideOn() && weeklyList(X.nw).some(w => w.id === 'w8' && !w.done));
    return { elite: c ? Object.assign({ name: eliteName(c.mk), goal }, c) : null, eliteHint: c ? '' : X.nw.elite.wn >= ELITE.perWeek ? '👑 這週的菁英打完了，下星期再來！' : goal || X.nw.elite.wn ? '📌 菁英魔物有時候會出現在委託板上。沒看到的話，打贏幾場看看！' : '', onElite: c => askElite(c) };
  }
  function askElite(c) {
    const sheet = document.createElement('div');
    sheet.id = 'nw-elite-ask'; sheet.className = 'nw-sheet fixed inset-0 grid place-items-center p-3'; sheet.style.zIndex = 96; sheet.style.background = 'rgba(9,8,18,.9)';
    sheet.innerHTML = `<div class="px-panel nw-small text-center" style="outline:3px solid #e8b64c">
      <div class="px-title" style="font-size:1.3em">👑 ${escHtml(c.name)}</div>
      <p class="px-text mt-2">${REGIONS[c.rk].name} ★${c.star}　這隻是照你的本事挑的！</p>
      <p class="px-text mt-2" data-ask-line>打贏有很多獎勵；打輸沒關係，今天還能再試 ${c.left} 次。</p>
      <div class="mt-4 flex gap-3 justify-center flex-wrap"><button class="px-btn gold" data-yes>⚔ 出發（Enter）</button><button class="px-btn" data-no>先不要（Esc）</button></div></div>`;
    const close = () => { removeEventListener('keydown', key, true); sheet.remove(); };
    const go = () => { close(); openRoom({ id: c.id, rk: c.rk, mk: c.mk, star: c.star, lv: c.lv, elite: true }); };
    const key = e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); go(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } };
    sheet.addEventListener('click', e => { if (e.target.closest('[data-yes]')) go(); else if (e.target === sheet || e.target.closest('[data-no]')) close(); });
    addEventListener('keydown', key, true);
    document.body.appendChild(sheet);
    sheet.querySelector('[data-yes]').focus();
  }
  function viewBoard(noSync) {
    if (!boardRotOn()) {
      X.setView('board', `${X.topbar('📜 冒險者公會', 'hub')}${diffBar(difficultyOn(), diffSel, diffUnlocked(X.nw))}<div id="board"></div>`, el => { diffBind(el, d => { diffSel = d; viewBoard(true); });
        X.village = mountBoard(el.querySelector('#board'), { PX, NW: X.nw, today: twDay(X.now()), classLeft, goal: goalOf(X.nw), selected: boardSel, loadRooms, joinNote: () => (X.partyNote ? X.partyNote() : ''), loadRecords: () => loadRecords(C, ME), onSelect: id => { boardSel = id; }, onHunt: q => openRoom(q), onJoin: X.partyOn && X.partyOn() ? r => X.joinRoom(r) : null, onQuick: r => X.quickJoin(r), ...eliteEnv() });
      });
      return;
    }
    const tok = ++boardTok, T = boardT(), evs = boardEvents(), open = boardRegions(X.nw); if (!open.includes(boardRk)) boardRk = null;   // 記得上次看的那一區；那一區不開放了（老師改了進度）就回最高的
    const rk = boardRk || topBoardRegion(X.nw), e = ensureRegionBoard(X.nw, rk, X.now(), evs.list, T, boardSeed());
    if (e.why !== 'same') { setRegionBoard(X.nw, rk, e.board); X.saveNw(); }
    if (e.why === 'refill') X.boardToast = '🎉 新的委託單送來了！';
    const changed = {}; Object.entries(X.boardChanged).forEach(([k, v]) => { if (k.startsWith(rk + '.')) changed[k.slice(rk.length + 1)] = v; }); X.boardChanged = Object.fromEntries(Object.entries(X.boardChanged).filter(([k]) => !k.startsWith(rk + '.')));
    if (e.why !== 'new') e.changed.forEach(k => { changed[k] = changed[k] || 'new'; });
    const bv = regionBoardView(X.nw, rk, evs.list, T, twDay(X.now()));
    const keyOf = id => (bv.cards.find(c => c.id === id) || {}).key;
    X.setView('board', `${X.topbar('📜 冒險者公會', 'hub')}${diffBar(difficultyOn(), diffSel, diffUnlocked(X.nw))}${regionTabsHtml(open, rk, goalOf(X.nw), bv.cards, escHtml)}<div id="board"></div>`, el => { diffBind(el, d => { diffSel = d; viewBoard(true); });
      bindRegionTabs(el, rk, r => { boardRk = r; boardSel = null; viewBoard(true); });
      X.village = mountBoard(el.querySelector('#board'), { PX, NW: X.nw, today: twDay(X.now()), classLeft, goal: goalOf(X.nw), selected: boardSel, loadRooms, joinNote: () => (X.partyNote ? X.partyNote() : ''), loadRecords: () => loadRecords(C, ME), onSelect: id => { boardSel = id; }, onHunt: q => openRoom(q), onJoin: X.partyOn && X.partyOn() ? r => X.joinRoom(r) : null, onQuick: r => X.quickJoin(r), ...eliteEnv(),
        region: rk, openRegions: open, onRegion: r => { boardRk = r; boardSel = null; viewBoard(true); }, cards: bv.cards, locks: bv.locks, notes: bv.notes, cleared: bv.cleared, evAny: evs.any, changed,
        left: bv.left,
        swapInfo: () => { const st = regionSwapState(X.nw, rk, X.now(), evs.list, T); return Object.assign({ coins: X.nw.coins }, st); },
        /* 刷新：先看雲端有沒有比較新的存檔（兩個分頁），再算次數與價錢、扣字元、存好才重畫。價錢跟確認框上寫的不一樣就不扣，重畫讓孩子重看 */
        onSwap: async seen => {
          const did = C.online() ? await X.syncGear().catch(() => false) : false;
          const t2 = boardT(), ev2 = boardEvents().list;
          if (did) { const e2 = ensureRegionBoard(X.nw, rk, X.now(), ev2, t2, boardSeed()); if (e2.why !== 'same') { setRegionBoard(X.nw, rk, e2.board); e2.changed.forEach(k => { X.boardChanged[rk + '.' + k] = 'new'; }); } viewBoard(true); return; }   // 雲端比較新：板子可能已經換過，先讓孩子看新的再決定
          const st = regionSwapState(X.nw, rk, X.now(), ev2, t2);
          if (!st.ok || st.cost !== seen || X.nw.coins < st.cost) { viewBoard(true); return; }
          const r = regionRefill(X.nw, rk, X.now(), ev2, t2);
          if (r.refused) { toast('現在沒有可以換的單子。', 2200); viewBoard(true); return; }
          setRegionBoard(X.nw, rk, r.board); X.nw.coins -= r.cost; r.changed.forEach(k => { X.boardChanged[rk + '.' + k] = 'new'; });
          X.boardToast = '換好了！';
          await X.saveNwNow();
          boardSel = null;
          viewBoard(true);
        } });
    });
    if (X.boardToast) { toast(X.boardToast, 2400); X.boardToast = ''; }
    /* 兩個分頁同時開：雲端存檔比自己新就先換成雲端的再整理（比照 syncGear）。先用本機畫出來，有換才重畫 */
    if (noSync !== true && C.online()) X.syncGear().then(did => { if (did && tok === boardTok && X.view === 'board') viewBoard(true); }).catch(() => {});
  }

  async function openRoom(q) {   // roomOpen：自己開了房，closeRoom 才刪。離開等待室的每一條路都會呼叫 closeRoom（app/nw.js setView），隊友沒有自己的房間，不用多寫一次刪除
    X.cur.q = q; roomOpen = true;
    await writeRoom({ host: ME.name, cls: ME.className, mk: q.mk, rk: q.rk, star: q.star, state: 'open', lv: q.lv, n: 1, title: X.nw.title || '', tn: (X.nw.titleParts || []).length, elite: q.elite ? { hm: X.nw.elite.hm, am: X.nw.elite.am, s: X.nw.elite.s, name: eliteName(q.mk) } : null, members: [ME.docId], t: Date.now() });
    viewRoom(q);
  }

  function viewRoom(q) {
    if (X.partyOn && X.partyOn()) { X.viewParty(q); return; } const m = MONSTERS[q.mk], r = REGIONS[q.rk];
    X.setView('room', `
      ${X.topbar('🚪 你的房間', 'leaveroom', '← 離開房間')}
      <div class="px-panel">
        <div class="flex gap-5 flex-wrap">
          <div class="px-panel in text-center" style="background:#e8d8b0!important;color:#3a2814;min-width:min(170px,100%)">
            <div style="color:#9a2a1a;font-weight:900">${'★'.repeat(q.star)}<span style="color:#b8a888">${'☆'.repeat(5 - q.star)}</span></div>
            <div class="px-img" data-ink style="display:inline-block;margin:4px 0"></div>
            <div style="font-weight:900;font-size:1.15em">${q.elite ? '👑 ' + escHtml(eliteName(q.mk)) : '討伐 ' + m.name}</div>
            <div style="font-size:.85em">Lv ${q.lv}・${r.name}</div>
          </div>
          <div class="flex-1" style="min-width:min(260px,100%)">
            <div class="label mb-2">隊伍（最多 4 人）</div>
            <div class="grid gap-2" style="grid-template-columns:repeat(auto-fill,minmax(120px,1fr))">
              <div class="px-panel in text-center"><div class="px-img" data-me style="display:inline-block"></div><div class="font-bold">${escHtml(ME.name)}</div><div class="px-chip" style="color:#ffd98a">房主</div></div>
              ${[2, 3, 4].map(() => '<div class="px-panel in text-center" style="opacity:.5;display:grid;place-items:center;min-height:110px"><div>等待隊友</div></div>').join('')}
            </div>
            ${q.elite ? `<p class="px-panel in px-text mt-3" data-elite-note style="color:#ffd98a">打贏有很多獎勵；打輸沒關係，今天還能再試 ${Math.max(0, ELITE.tries - X.nw.elite.n)} 次。</p>` : ''}
            <p class="text-sm mt-3 px-text">你的房間已經貼在公會的「房間」分頁，同學看得到。<span style="color:#ffd98a">組隊一起打還在施工中，現在先單人出發！</span></p>
            <div class="mt-4 flex gap-3 flex-wrap"><button class="px-btn gold" style="padding:12px 28px;font-size:1.15em" data-act="startroom">⚔ 出發</button>
              <button class="px-btn" data-act="leaveroom">離開房間</button></div>
          </div>
        </div>
      </div>`, el => {
      el.querySelector('[data-ink]').replaceChildren(q.elite ? PX.elite(q.mk, 4, 0, true) : PX.ink('monster', q.mk, 4));
      el.querySelector('[data-me]').replaceChildren(PX.chibi(X.myChibi(), 'down', 0, 5));
    });
  }
  /* 這節課還剩幾秒（下課時間 − 現在）。資料來源：學生資料 hist.classEnd（毫秒）；目前還沒有任何地方會寫它（老師頁的下課時間設定還沒做），
     所以預設不顯示；測試在 localhost 用 window.__NW_CLASS_END__ 指定 */
  function classLeft() {
    const h = C.getHist && C.getHist(), t = (location.hostname === 'localhost' && window.__NW_CLASS_END__) || (h && h.classEnd);
    return Number.isFinite(+t) && +t > 0 ? (+t - X.now()) / 1000 : null;
  }
  function launch(q) {
    if (q.wait || newStarLocked(X.nw, q.rk, q.star, twDay(X.now()))) { toast('今天已經開了新的一星，明天再來挑戰吧！', 3000); return; }   // 已經在房間裡才發現（跨過午夜、雙分頁）也擋住
    let elite = q.eliteCfg || null; if (q.elite && !q.guest) {
      const c = eliteCard(X.nw);
      if (!c || c.id !== q.id) { toast('這隻菁英已經走了，下次再挑戰！', 3000); closeRoom(); viewBoard(); return; }
      elite = { hm: X.nw.elite.hm, am: X.nw.elite.am, s: X.nw.elite.s, name: eliteName(q.mk) };
    }
    (q.guest ? Promise.resolve() : X.introOnce('battle').then(() => X.introOnce('mon_' + q.mk))).then(() => { X.stopAnims();   // 第一次進戰鬥先跳白話提示、第一次打這隻魔物再跳特性說明；隊友（guest）不跳，免得跟房主開戰對不上
    if (!q.guest) writeRoom({ state: 'fighting', t: Date.now() }, true);
    show('nw-root', false);
    const t0 = X.now();
    startBattle(X.env(), { rk: q.rk, mk: q.mk, star: q.star, diff: difficultyOn() && diffUnlocked(X.nw) ? diffSel : 'normal', flow: flowOf(X.nw), elite, ...(X.partyCfg ? X.partyCfg() : {}) }, res => {
      show('nw-root', true);
      res.team = X.partyTeam && X.partyTeam(); closeRoom(); if (X.partyOn && X.partyOn()) X.viewBoard();   // 房間已經關了：結算與回饋視窗後面不能還是那間空的等待室（單人打完才回「你的房間」）
      res.t0 = t0;
      X.afterHunt(res);
    }); });
  }

  Object.assign(X, { closeRoom, boardT, boardEvents, viewBoard, launch });
}
