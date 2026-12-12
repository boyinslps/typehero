/* 委託板的區域分頁（每區一塊板，docs/SPEC-BOARD-ROTATION.md §11）。獨立一檔：guild.js 是行數只准降不准升的舊大檔。
   開放兩區以上才有分頁；目標任務的單子不在這一區時，提醒在哪一區的板子上。 */
import { REGIONS } from '../data/regions.js';

/* 目標任務的魔物（或區域）在這一區嗎：拿這一區的魔物與星級試 goal.match */
const hasGoal = (r, g) => REGIONS[r].mons.some(mk => [1, 2, 3, 4, 5].some(star => g.match({ rk: r, mk, star })));

/**
 * @param {string[]} open  開放中的區域
 * @param {string} rk  現在看的這一區
 * @param {any} goal  goalOf(nw)（可以是 null）
 * @param {any[]} cards  這一區板子上的單子
 * @param {(s: string) => string} esc
 * @returns {string}
 */
export function regionTabsHtml(open, rk, goal, cards, esc) {
  if (open.length < 2) return '';
  const where = goal && goal.building === 'board' && !cards.some(c => goal.match(c)) ? open.find(r => r !== rk && hasGoal(r, goal)) : null;
  return `<div class="flex gap-2 flex-wrap mb-2" data-regtabs>${open.map(r => `<button class="px-btn ${r === rk ? 'gold' : ''}" data-rgn="${r}" aria-pressed="${r === rk}">${REGIONS[r].icon} ${esc(REGIONS[r].name)}</button>`).join('')}</div>`
    + (where ? `<div class="px-text text-sm mb-2" style="color:#e8b64c">📌 任務目標的單子在「${esc(REGIONS[where].name)}」的板子上，點上面切過去。</div>` : '');
}
/** @param {HTMLElement} el @param {string} cur @param {(rk: string) => void} onPick */
export function bindRegionTabs(el, cur, onPick) {
  el.querySelectorAll('[data-rgn]').forEach(b => { /** @type {HTMLElement} */ (b).onclick = () => { if (/** @type {HTMLElement} */ (b).dataset.rgn !== cur) onPick(/** @type {HTMLElement} */ (b).dataset.rgn || ''); }; });
}
