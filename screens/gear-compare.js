/* 背包裡滑鼠移到一格裝備上，跳出完整說明，並跟身上同一格那件比：紅升綠降（變好紅 ▲、變差綠 ▼、一樣灰 ＝；SPEC-GEAR-LOOP §2.6）。
   為什麼是浮動面板不是放進下方詳細面板：背包裡點一下格子就直接穿上了，穿上後選中的就是身上那件，沒東西可比。
   觸控沒有「移上去」；點一下開面板還是直接穿上，老師還沒決定（HANDOFF-GEAR-LOOP §3），這裡只做滑鼠與鍵盤焦點。 */
import { compareToWorn } from '../core/gear/compare.js';
import { gearDef, gearItem, itemName, itemPower, itemText, valueText } from '../core/gear/items.js';
import { COLOR_HEX, COLOR_NAME } from '../data/mats.js'; import { lvTag } from '../core/gear/show-lv.js';

const MARK = { 1: ['▲', '#ff6b5e'], '-1': ['▼', '#6fcf6f'], 0: ['＝', '#aab0d8'] };
const mark = d => { const [m, c] = MARK[d]; return `<b style="color:${c}">${m}</b>`; };

/**
 * @param {any} nw
 * @param {any} it
 * @param {(s: string) => string} esc
 * @returns {string}
 */
export function compareHtml(nw, it, esc) {
  const c = compareToWorn(nw, it); if (!c) return '';
  return `<div class="text-sm mt-1" data-compare style="color:#e8e8f0">比身上的「${esc(itemName(c.worn))}」：${esc(valueText(c.slot, c.value.to))} ${mark(c.value.dir)}　戰力 ${c.power.to} ${mark(c.power.dir)}</div>`;
}
/** @param {any} nw @param {any} it @param {(s: string) => string} esc */
export const tipHtml = (nw, it, esc) => `<b class="px-title">${esc(itemName(it))}</b> <span class="px-chip" style="color:${COLOR_HEX[it.c]}">${COLOR_NAME[it.c] || ''}</span> <small style="color:#aab0d8">${lvTag(it)}</small><br><span class="px-text" style="font-weight:800">${esc(itemText(it))}　戰力 ${itemPower(it)}</span>${compareHtml(nw, it, esc)}`;

/**
 * 在背包整張面板上掛滑鼠與鍵盤焦點的說明面板（事件委派，格子重畫也不用重掛）。
 * @param {HTMLElement} sheet
 * @param {() => any} getNw
 * @param {(s: string) => string} esc
 * @returns {void}
 */
export function mountGearTip(sheet, getNw, esc) {
  const tip = document.createElement('div'); tip.setAttribute('data-gear-tip', ''); tip.hidden = true;
  tip.style.cssText = 'position:fixed;z-index:120;max-width:260px;pointer-events:none;background:#14102a;border:3px solid #e8b64c;padding:8px 10px;box-shadow:0 4px 0 rgba(0,0,0,.5)';
  sheet.appendChild(tip);
  const hide = () => { tip.hidden = true; };
  const show = cell => {
    const nw = getNw(), it = gearItem(nw, cell.dataset.equip); if (!it || !gearDef(it.k)) { hide(); return; }
    tip.innerHTML = tipHtml(nw, it, esc); tip.hidden = false;
    const r = cell.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.max(4, Math.min(innerWidth - w - 4, r.left + r.width / 2 - w / 2)) + 'px';
    tip.style.top = (r.bottom + 6 + h > innerHeight ? Math.max(4, r.top - h - 6) : r.bottom + 6) + 'px';
  };
  const cellOf = e => e.target instanceof Element ? e.target.closest('[data-equip]') : null;
  sheet.addEventListener('mouseover', e => { const c = cellOf(e); if (c) show(c); else hide(); });
  sheet.addEventListener('mouseleave', hide);
  sheet.addEventListener('focusin', e => { const c = cellOf(e); if (c) show(c); else hide(); });
  sheet.addEventListener('focusout', hide);
  sheet.addEventListener('click', hide);
}
