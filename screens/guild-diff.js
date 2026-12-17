/* 困難模式選擇列（batch-1 A）：旗標關時回空字串，公會畫面跟以前一樣。 */
import { DIFFICULTIES, hardUnlocked } from '../data/difficulty.js';
import { MAIN_QUESTS } from '../core/progress/quests.js';
export const diffUnlocked = nw => hardUnlocked(nw.quest && nw.quest.done, MAIN_QUESTS.map(q => q.id));
export const diffBar = (on, sel, unlocked) => on ? `<div class="px-panel in" style="margin-bottom:8px;display:flex;gap:8px;align-items:center"><span class="px-text">難度：</span>${Object.values(DIFFICULTIES).map(d => `<button class="px-btn${sel === d.id ? ' gold' : ''}" data-diff="${d.id}" ${d.id === 'hard' && !unlocked ? 'disabled title="通關一般模式主線後解鎖"' : ''}>${d.name}</button>`).join('')}${unlocked ? '' : '<span class="px-text" style="opacity:.7">困難：通關一般模式主線後解鎖</span>'}</div>` : '';
export const diffBind = (el, pick) => el.querySelectorAll('[data-diff]').forEach(b => b.addEventListener('click', () => pick(b.dataset.diff)));
