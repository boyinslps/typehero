/* 任務面板（全螢幕、自己的分類）與村莊上方的任務條。分類表在 data/quest-cats.js，各分類內容由 BODY[k] 畫、左欄數字由 BADGE[k] 算。
   這裡只畫畫面：完成判斷與獎勵在 core/progress/quests.js（主線）、core/progress/side.js（支線、每週）。 */
import { MAIN_QUESTS, currentQuest, qText } from '../core/progress/quests.js';
import { sideRoll, weeklyList, weeklyRewardText, sideVisible, sideProg, sideNeedsZone } from '../core/progress/side.js';
import { SIDE_QUESTS } from '../core/progress/side-data.js';
import { nextLock } from '../core/progress/unlocks.js';
import { sideOn, lvGateOn } from '../core/util/flags.js';
import { twDay } from '../core/util/time.js';
import { CHAPTERS } from '../data/quests.js';
import { SIDE_KINDS } from '../data/side.js';
import { REGIONS } from '../data/regions.js';
import { VILLAGE } from '../data/village.js';
import { QUEST_CATS } from '../data/quest-cats.js';
import { openFrame } from './frame.js';
import { ensureLayoutCss } from './layout-css.js';

const bName = id => (VILLAGE.buildings.find(b => b.id === id) || { name: '' }).name;
/* 這個主線要去哪：有指定建築就那棟；要打魔物就委託板；其他（閃避次數、穿裝備）沒有固定地點，不給按鈕 */
const placeOf = q => q.building || (q.target || q.targetOf ? 'board' : '');
/* 現在可以做的主線：目前那個＋後面不擋路的（soft／early）。規則跟舊的背包任務頁「也可以先做」一樣 */
function nowMain(nw) {
  const q = currentQuest(nw); if (!q) return [];
  const out = [q];
  for (const x of MAIN_QUESTS.slice(MAIN_QUESTS.indexOf(q) + 1)) {
    if (nw.quest.done.includes(x.id) || (x.hold && x.hold(nw))) continue;
    if (!q.soft && !x.soft && !x.early) break;
    out.push(x); if (!x.soft) break;
  }
  return out;
}
const sideTodo = nw => SIDE_QUESTS.filter(q => sideVisible(q) && !nw.side.done[q.id]);
/* 週一換週（core/util/time.js 的 twWeek：twDay+3 整除 7 的那天） */
const daysText = now => { const n = 7 - ((twDay(now) + 3) % 7); return n <= 1 ? '明天換新' : `還有 ${n} 天換新`; };
const pct = (n, need) => Math.max(0, Math.min(100, need ? n / need * 100 : 0));

/** @param {import('../app/ctx.js').NwContext} X */
export function questStripHtml(X) {
  const nw = X.nw, esc = X.escHtml, q = currentQuest(nw), b = q ? placeOf(q) : '';
  const wl = sideOn() ? weeklyList(nw) : [], nl = lvGateOn() ? nextLock(nw) : null;
  /* data-act="bagq" 這顆一定要在（就算主線做完）：瀏覽器測試用它的文字讀「現在的任務」 */
  return `<div class="px-panel in nwh-quest">
    <button class="nwq-title px-title" data-act="bagq" title="看全部任務">📌 ${q ? esc(qText(nw, q)) : '主線都做完了！看看每週和支線任務'}</button>
    ${q && q.prog ? `<span class="nwq-prog">${q.prog(nw)}</span>` : ''}
    ${q ? `<span class="nwq-rew">🎁 ${esc(q.rewardText)}</span>` : ''}
    ${b ? `<button class="px-btn gold nwq-sm" data-goto="${b}">📍 帶我去</button>` : ''}
    <span class="nwh-sp"></span>
    ${wl.length ? `<button class="px-btn nwq-sm" data-qopen="weekly">📅 本週 ${wl.filter(w => w.done).length}／${wl.length}・${daysText(X.now())}</button>` : ''}
    ${nl ? `<span class="nwq-lock" data-nextlock>🔒 下一個：${nl.b.name} Lv ${nl.b.lv}（再 ${nl.need} 經驗）</span>` : ''}
    <button class="px-btn nwq-sm" data-qopen="">📜 全部任務 J</button></div>`;
}

/** @param {import('../app/ctx.js').NwContext} X */
export function installQuestPanel(X) {
  ensureLayoutCss();   // 安裝時就注入：村莊、委託板、背包的版面 CSS 都在裡面
  let kind = 'all';    // 支線篩選，只記在記憶體

  function goTo(b) {
    if (X.view === 'room') X.closeRoom();   // 從房間走掉等於離開房間，不然公會的「房間」分頁會一直掛著
    if (b === 'board') { X.viewBoard(); return; }
    if (X.view !== 'hub') X.viewHub();
    if (X.village) X.village.teleport(b);   // 只站到門口、不自動進去，跟小地圖一樣
  }

  const esc = s => X.escHtml(s);
  const bar = (n, need) => need > 1 ? `<div class="px-bar ok nwq-bar"><i style="width:${pct(n, need)}%"></i></div><div class="nwq-n">${n}／${need}</div>` : '';
  const card = (attr, mark, t, reward, hint, extra, far) => `<div class="px-panel in nwq-card${far ? ' far' : ''}" ${attr}>
    <div class="nwq-ct">${mark} ${esc(t)}</div>${reward ? `<div class="nwq-cr">🎁 ${esc(reward)}</div>` : ''}${hint ? `<div class="nwq-ch">${hint}</div>` : ''}${extra || ''}</div>`;
  const goBtn = (q, gold) => { const b = placeOf(q); return b ? `<button class="px-btn ${gold ? 'gold' : ''} nwq-sm" data-goto="${b}" style="margin-top:6px">📍 ${b === 'board' ? '去委託板' : '帶我去' + bName(b)}</button>` : ''; };
  const doneRow = (t, reward) => `<div class="nwq-drow"><span>✅ ${esc(t)}</span><small>${esc(reward)}</small></div>`;
  const doneGroup = (title, rows) => rows.length ? `<div class="nwq-h3">${title}</div><div class="nwq-done">${rows.join('')}</div>` : '';

  const BADGE = {
    main: () => { const n = nowMain(X.nw).length; return n ? `${n} 個可做` : ''; },
    weekly: () => { const wl = weeklyList(X.nw); return wl.length ? `${wl.filter(w => w.done).length}／${wl.length}` : ''; },
    side: () => { const n = sideTodo(X.nw).filter(q => !sideNeedsZone(X.nw, q)).length; return n ? `${n} 個可做` : ''; },
    done: () => String(MAIN_QUESTS.filter(q => X.nw.quest.done.includes(q.id)).length + SIDE_QUESTS.filter(q => X.nw.side.done[q.id]).length)
  };

  const BODY = {
    main() {
      const nw = X.nw, done = nw.quest.done, list = nowMain(nw), q = list[0], ch = q ? q.ch : 3;
      const inCh = MAIN_QUESTS.filter(x => x.ch === ch && (done.includes(x.id) || !(x.hold && x.hold(nw))));
      const dn = inCh.filter(x => done.includes(x.id)).length;
      const head = `<div class="nwq-chap">主線 第 ${ch} 章　${CHAPTERS[ch]}<div class="px-bar xp"><i style="width:${pct(dn, inCh.length)}%"></i></div><span>${dn}／${inCh.length}</span></div>`;
      if (!q) return `${head}<div class="px-panel in nwq-now"><div class="px-title nwq-big">第 3 章完成了！新的地方開放時，會有新的任務。</div></div>`;
      const now = `<div class="px-panel in nwq-now" data-qnow="${q.id}"><span class="px-chip" style="color:#ffd98a">📌 現在的任務</span><div class="px-title nwq-big">${esc(qText(nw, q))}</div><div class="px-text">${esc(q.hint)}</div>${q.prog ? `<div class="nwq-prog" style="font-size:1em;color:#ffd98a;margin-top:4px">${q.prog(nw)}</div>` : ''}<div class="nwq-row"><span class="nwq-rew">🎁 獎勵：${esc(q.rewardText)}</span>${goBtn(q, true)}</div></div>`;
      const also = list.length > 1 ? `<div class="nwq-h3">也可以先做</div><div class="nwq-grid">${list.slice(1).map(x => card(`data-qid="${x.id}"`, '⬜', qText(nw, x), x.rewardText, esc(x.hint), (x.prog ? `<div class="nwq-n">${x.prog(nw)}</div>` : '') + goBtn(x, false))).join('')}</div>` : '';
      return head + now + also;
    },
    weekly() {
      if (sideRoll(X.nw, X.now())) X.saveNw();
      const wl = weeklyList(X.nw), dn = wl.filter(w => w.done).length;
      const cards = wl.length ? wl.map(w => card(`data-wk="${w.id}"`, w.done ? '✅' : '⬜', w.t, w.done ? '' : weeklyRewardText(X.nw), w.done ? '已經拿到獎勵了' : '', w.done ? '' : bar(w.n, w.need) + (w.need === 1 ? `<div class="nwq-n">${w.n}／1</div>` : ''))).join('') : '<div class="px-text">這週還沒有任務。</div>';
      return `<p class="px-text">每週一換新的 3 張，沒做完下週就換，不用天天來。<b style="color:#ffd98a">${daysText(X.now())}。</b></p>
        <div class="nwq-grid3" data-weekly>${cards}</div>
        <div class="px-panel in nwq-bonus"><span style="font-size:28px">🎁</span><div><b style="color:#ffd98a">3 張都做完：再送 1 個綠色材料（自己選）</b><div class="nwq-n">${X.nw.side.wb ? '已經拿到了' : `現在 ${dn}／3`}</div></div></div>`;
    },
    side() {
      const nw = X.nw, todo = sideTodo(nw), kinds = Object.keys(SIDE_KINDS).filter(k => todo.some(q => q.kind === k));
      if (!kinds.includes(kind)) kind = 'all';
      if (!todo.length) return '<p class="px-text">支線都做完了！到「✅ 完成了」看看你做過的。</p>';
      const chips = [['all', '全部', todo.length], ...kinds.map(k => [k, SIDE_KINDS[k], todo.filter(q => q.kind === k).length])]
        .map(([k, name, n]) => `<button class="px-btn nwq-sm ${kind === k ? 'gold' : ''}" data-skind="${k}">${name} ${n}</button>`).join('');
      const item = q => {
        const far = sideNeedsZone(nw, q);
        return card(`data-side="${q.id}"`, '⬜', q.t, q.rewardText, far ? `去過${REGIONS[q.zone].name}才能做` : esc(q.hint), far ? '' : bar(Math.min(q.need, +sideProg(nw, q) || 0), q.need), far);
      };
      const groups = (kind === 'all' ? kinds : [kind]).map(k => {
        const l = todo.filter(q => q.kind === k);
        return `<div class="nwq-h3">${SIDE_KINDS[k]}</div><div class="nwq-grid">${[...l.filter(q => !sideNeedsZone(nw, q)), ...l.filter(q => sideNeedsZone(nw, q))].map(item).join('')}</div>`;
      }).join('');
      return `<div class="nwq-chips">${chips}</div>${groups}`;
    },
    done() {
      const nw = X.nw;
      const main = Object.keys(CHAPTERS).map(ch => doneGroup(`📌 主線 第 ${ch} 章　${CHAPTERS[ch]}`, MAIN_QUESTS.filter(q => q.ch === +ch && nw.quest.done.includes(q.id)).map(q => doneRow(q.t, q.rewardText)))).join('');
      const side = doneGroup('🗂 支線', SIDE_QUESTS.filter(q => nw.side.done[q.id]).map(q => doneRow(q.t, q.rewardText)));
      const week = doneGroup('📅 這週完成的每週任務', weeklyList(nw).filter(w => w.done).map(w => doneRow(w.t, weeklyRewardText(nw))));
      return main + side + week || '<p class="px-text">還沒有完成的任務，先去做「📌 主線」吧！</p>';
    }
  };

  /** @param {string} [cat] */
  function openQuests(cat) {
    if (!X.nw) return;
    if (sideOn() && sideRoll(X.nw, X.now())) X.saveNw();   // 換週要先抽，左欄的「1／3」才對
    const cats = () => QUEST_CATS.filter(c => !c.side || sideOn());
    if (cat && cats().some(c => c.k === cat)) X.questTab = cat;
    if (!cats().some(c => c.k === X.questTab)) X.questTab = 'main';
    const bag = document.getElementById('nw-bag'); if (bag) bag.remove();   // 同時只開一個大視窗
    const f = openFrame({
      id: 'nw-quests', icon: '📜', title: '任務', hint: '按 J 或 Esc 關閉', cat: X.questTab,
      foot: '完成的任務會收到「✅ 完成了」。<br>灰色的任務要先去過那個地方。',
      cats: () => cats().map(c => ({ k: c.k, icon: c.icon, name: c.name, badge: BADGE[c.k] ? BADGE[c.k]() : '' })),
      body: k => { X.questTab = k; return BODY[k](); },
      blockEsc: '#nw-intro, #nw-gift, #nw-qcatch, #nw-pickgreen',
      onClick: e => {
        const t = /** @type {Element} */ (e.target);
        const g = /** @type {any} */ (t.closest('[data-goto]')); if (g) { f.close(); goTo(g.dataset.goto); return; }
        const s = /** @type {any} */ (t.closest('[data-skind]')); if (s) { kind = s.dataset.skind; f.redraw(); }
      }
    });
  }

  /* 村莊上的按鈕在 #nw-root 裡，app/nw.js 的 data-act 表不認得它們 */
  X.root.addEventListener('click', e => {
    const t = /** @type {Element} */ (e.target);
    const o = /** @type {any} */ (t.closest('[data-qopen]')); if (o) { openQuests(o.dataset.qopen || undefined); return; }
    const g = /** @type {any} */ (t.closest('[data-goto]')); if (g) goTo(g.dataset.goto);
  });
  addEventListener('keydown', e => {
    if ((e.key || '').toLowerCase() !== 'j' || e.isComposing || e.ctrlKey || e.altKey || e.metaKey) return;
    if (/INPUT|TEXTAREA|SELECT/.test((e.target && /** @type {any} */ (e.target).tagName) || '') || X.root.classList.contains('hidden') || !X.nw) return;
    if (!['hub', 'board', 'room'].includes(X.view)) return;
    const cur = /** @type {any} */ (document.getElementById('nw-quests')); if (cur) { cur._close(); return; }
    /* 別的視窗開著時不搶（背包例外：換成任務）。戰鬥蓋在房間畫面上、X.view 還是 room，所以要另外認 #nwb-root */
    if (document.querySelector('.nw-sheet:not(#nw-bag), .nwbd-ask, #nwb-root, #nw-title, #nw-acad, #nw-intro')) return;
    openQuests();
  });

  Object.assign(X, { openQuests });
}
