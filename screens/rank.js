/* 榮譽碑（2a）學生端：獵人等級（HR）、戰力、主線完成、地圖探索四個榜，範圍分班級／年級／全校。
   榜單是即時查 mg_scores（svc/level-board.js；存檔時 app/store.js 多寫 nwGrade／nwHr／nwPw／nwMain／nwExp），
   不再靠老師按「更新榜單」。快取 1 分鐘（按分頁、切範圍時不重讀）。

   不讀 mg_nw_runs（規則也不讓學生讀）；榜上只放前 10 名、名字是登入名字（被老師隱藏的顯示「神秘獵人」），不帶真名、docId、uid。
   「自己」用班級短碼 c ＋座號 s 認（clsShort(班級) 與座號）。榜外的孩子不顯示名次，只說還差多少。
   委託板的「紀錄保持人」另外在 screens/board-rec.js（svc/fast-records.js）。 */
import { clsShort } from '../core/util/name.js';
import { gearPower } from '../core/gear/forge.js';
import { stageOpen } from '../core/util/flags.js';
import { rankBoardHtml, mountRankBoard } from '../art/rankboard.js';
import { readLevelBoard } from '../svc/level-board.js';
import { gradeOf as gradeOfClass, levelStats } from '../core/ranking/rank-lv.js';

export { gradeOfClass };

/* 自己在榜單上的記號：班級短碼＋座號 */
export const meKey = me => ({ c: clsShort(me && me.className), s: Number(me && me.seat), grade: gradeOfClass(me && me.className) });
const isMe = (row, k) => !!row && row.c === k.c && row.s === k.s;

const NEVER = '榮譽碑剛蓋好，還沒有人上榜喔！';
const common = board => ({ updatedAt: board.t > 0 ? board.t : null, updatedWithDate: true });

/* 榜外的人用自己本機的數字提示 */
function levelSpec(board, me, key, mine, o) {
  const k = meKey(me), never = !(board.t > 0);
  const rows = board[key].map((r, i) => ({ id: key + i, rank: r.r, label: `${r.c}・${r.s}號`, nick: r.n, score: `${o.unit}${r.v}`, mine: isMe(r, k) }));
  const inList = rows.some(r => r.mine), cut = board[key].length >= 10 ? board[key][9].v : 0;
  return Object.assign({
    id: key, title: o.title, subtitle: o.sub, rows, badges: true,
    emptyText: never ? NEVER : '還沒有人上榜，你可以當第一個！',
    outText: (never || inList) ? '' : `你現在是 ${o.unit}${mine || 0}。${cut ? `超過 ${o.unit}${cut} 就能上榜！` : '還有空位，加油！'}`
  }, common(board));
}
export const SCOPE_TABS = [['class', '班級'], ['grade', '年級'], ['school', '全校']];
const LEVEL_INFO = {
  hr: { unit: 'HR ', name: '獵人等級', sub: '打魔物、做任務就會升級。' },
  pw: { unit: '戰力 ', name: '戰力', sub: '到鐵匠鋪打造、強化裝備，戰力就會變高。' },
  main: { unit: '主線 ', name: '主線完成', sub: '一步一步完成主線任務。' },
  exp: { unit: '探索 ', name: '地圖探索', sub: '每個區域打贏越高的星，探索就越多（草原到深淵，最多 35）。' }
};
export const levelSpecOf = (key, board, me, mine, scope) => levelSpec(board, me, key, mine, { unit: LEVEL_INFO[key].unit, title: `${{ class: '班級', grade: '年級', school: '全校' }[scope] || ''}${LEVEL_INFO[key].name} 前 10 名`, sub: LEVEL_INFO[key].sub });
export const hrSpec = (board, me, mine) => levelSpecOf('hr', board, me, mine, 'grade');
export const pwSpec = (board, me, mine) => levelSpecOf('pw', board, me, mine, 'grade');

export const RANK_TABS = [['hr', '⭐ 獵人等級'], ['pw', '⚒ 戰力'], ['main', '📌 主線'], ['exp', '🗺 探索']];

/* HR、戰力榜是即時查 mg_scores（svc/level-board.js），快取 1 分鐘，不用老師更新 */
const levelCache = {};
export async function loadLevels(C, me, scopeKind, force) {
  const scope = { kind: scopeKind, cls: me.className, grade: gradeOfClass(me.className) }, ck = scopeKind + '|' + (scopeKind === 'class' ? scope.cls : scope.grade);
  const hit = levelCache[ck];
  if (!force && hit && Date.now() - hit.at < 60 * 1000) return hit.v;
  if (!C.online()) throw new Error('offline');
  const v = await readLevelBoard(C, scope);
  v.at = Date.now();
  levelCache[ck] = { at: v.at, v };
  return v;
}

/* 打開榮譽碑。me＝ME（className、seat…）；opt.nw＝自己的新世界存檔（榜外提示自己的 HR、戰力用）。魔物最快紀錄搬到委託板了。
   沒開放（stageOpen('2a') 為假）什麼都不做、也不讀資料：建築本來就鎖著，這裡再擋一次，之後有人從別的入口呼叫也不會透露內容。 */
export function openNwRank(C, me, opt) {
  if (!stageOpen('2a') || document.getElementById('nw-rank')) return null;
  opt = opt || {};
  const k = meKey(me);
  const sheet = document.createElement('div');
  sheet.id = 'nw-rank'; sheet.className = 'nw-sheet fixed inset-0 z-[85] grid place-items-center p-3';
  sheet.style.background = 'rgba(9,8,18,.88)';
  const close = () => { document.removeEventListener('keydown', onKey); sheet.remove(); };
  /* 介紹、禮物視窗開在上面時，Esc 要先關它們，不是榮譽碑 */
  const onKey = e => { if (e.key === 'Escape' && document.getElementById('nw-rank') === sheet) { if (document.getElementById('nw-intro') || document.getElementById('nw-gift')) return; close(); } };
  const shell = inner => `<div class="px-panel" style="max-width:560px;width:100%;padding:14px;max-height:92vh;overflow-y:auto;box-sizing:border-box">${inner}
    <div class="text-right mt-3"><button class="px-btn gold" data-x>關閉</button></div></div>`;

  if (!k.grade) {
    sheet.innerHTML = shell(`<div class="px-title" style="font-size:1.4em">🏆 榮譽碑</div>
      <div class="px-panel in px-text mt-3" data-rk-nograde style="padding:14px;text-align:center;line-height:1.7">榮譽碑現在只有四、五、六年級的榜單喔！</div>`);
  } else {
    let tab = 'hr', scope = 'grade', data = null;
    const gradeName = { '4': '四', '5': '五', '6': '六' }[k.grade];
    sheet.innerHTML = shell(`<div class="px-title" style="font-size:1.4em" data-rk-head>🏆 榮譽碑・${gradeName}年級</div>
      <p class="px-text" style="color:#aab0d8;font-size:.88em;margin-top:4px;line-height:1.5">打魔物、做任務、打造裝備，榜單會跟著變！</p>
      <div data-rk-scopes style="display:flex;gap:6px;margin-top:8px"></div>
      <div role="tablist" data-rk-tabs style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px"></div>
      <div data-rk-board style="min-width:0"></div>`);
    const scopesEl = sheet.querySelector('[data-rk-scopes]'), tabsEl = sheet.querySelector('[data-rk-tabs]'), boardEl = sheet.querySelector('[data-rk-board]');

    const drawTabs = () => {
      scopesEl.innerHTML = SCOPE_TABS.map(([id, name]) => `<button class="px-btn ${id === scope ? 'gold' : ''}" data-rk-scope="${id}" style="padding:6px 10px;min-width:0;flex:1 1 0">${name}</button>`).join('');
      tabsEl.innerHTML = RANK_TABS.map(([id, name]) => `<button class="px-btn ${id === tab ? 'gold' : ''}" role="tab" aria-selected="${id === tab}" data-rk-tab="${id}" style="padding:8px 10px;min-width:0;flex:1 1 auto">${name}</button>`).join('');
    };
    const specFor = () => {
      const st = opt.nw ? Object.assign({ nwPw: gearPower(opt.nw) }, levelStats(opt.nw)) : {};
      return levelSpecOf(tab, data, me, st[{ hr: 'nwHr', pw: 'nwPw', main: 'nwMain', exp: 'nwExp' }[tab]], scope);
    };
    const paint = () => { if (!data) return; drawTabs(); boardEl.innerHTML = rankBoardHtml(specFor()); };

    const rb = mountRankBoard(boardEl, {
      alive: () => sheet.isConnected,
      load: async force => { return loadLevels(C, me, scope, !!force); },
      shell: () => ({ id: 'rank', title: '榮譽碑', refresh: false, updatedAt: null, errorText: C.online() ? '榮譽碑現在讀不到，等一下再試試看。' : '現在連不上網路，榮譽碑讀不到。' }),
      toSpec: d => { data = d; return specFor(); }
    });

    sheet.addEventListener('click', e => {
      const t = e.target.closest('[data-rk-tab]'), sc = e.target.closest('[data-rk-scope]');
      if (t) { tab = t.dataset.rkTab; if (data) paint(); else drawTabs(); }
      if (sc && sc.dataset.rkScope !== scope) { scope = sc.dataset.rkScope; data = null; drawTabs(); rb.run(false); }
    });
    drawTabs();
    rb.run(false);
  }
  sheet.addEventListener('click', e => { if (e.target.closest('[data-x]') || e.target === sheet) close(); });
  document.addEventListener('keydown', onKey);
  document.body.appendChild(sheet);
  return sheet;
}
