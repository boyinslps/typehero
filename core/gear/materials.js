import { MAT_INFO } from '../../data/mats.js';
import { colorRank } from './items.js'; import { isUst } from './ust.js';
/**
 * @typedef {import('../save/types.js').NwSave} NwSave
 * @typedef {import('../save/types.js').GearDef} GearDef
 */

/* ── 材料：一次扣哪些 ── */
const matColor = id => (MAT_INFO[id] || [id, 'gray'])[1];
/* 從背包挑「任意 n 個」：color 是下限（upgrade 時「同色以上」）；exact＝只要那個顏色（打造）。
   預設先用顏色低的、再用數量多的（灰材料一直堆，強化是它主要的去處）；prefer＝孩子點換的順序，排在最前面 */
/**
 * @param {NwSave} nw
 * @param {string} color
 * @param {number} n
 * @param {{ exact?: boolean, prefer?: any }} [opts]
 * @returns {{ ok: boolean, use: any, need: number, have: number, short: number, cand: any[] }}
 */
export function pickAny(nw, color, n, { exact = false, prefer = [] } = {}) {
  const lo = colorRank(color);
  const cand = Object.entries(nw.mats || {}).filter(([id, c]) => c > 0 && MAT_INFO[id] && !id.startsWith('bp_') && !isUst(id)
    && (exact ? matColor(id) === color : colorRank(matColor(id)) >= lo))
    .map(([id, c]) => ({ id, have: c, color: matColor(id) }));
  cand.sort((a, b) => {
    const pa = prefer.indexOf(a.id), pb = prefer.indexOf(b.id);
    if (pa !== pb) return (pa < 0 ? 99 : pa) - (pb < 0 ? 99 : pb);
    return colorRank(a.color) - colorRank(b.color) || b.have - a.have || (a.id > b.id ? 1 : -1);
  });
  const use = {}; let left = n;
  for (const c of cand) { if (left <= 0) break; const t = Math.min(c.have, left); use[c.id] = t; left -= t; }
  const have = cand.reduce((a, c) => a + c.have, 0);
  return { ok: left <= 0, use, need: n, have, short: Math.max(0, left), cand };
}
/**
 * @param {any} use
 * @returns {string}
 */
const usedText = use => Object.entries(use).map(([id, n]) => `${(MAT_INFO[id] || [id])[0]} ×${n}`).join('、');
export { usedText };

/* 這張圖紙學會了嗎（自己的初心武器免圖紙） */
/**
 * @param {NwSave} nw
 * @param {GearDef|null} d
 * @returns {boolean}
 */
export const bpKnown = (nw, d) => !d || !d.bp || (nw.bp || []).includes(d.bp) || (d.slot === 'weapon' && d.wk === nw.starter);

/* 圖紙的 id 一律 bp_ 開頭；其他是材料。信箱用這兩個擋掉老師打錯的 key（SPEC-STAGE2 F6） */
/**
 * @param {any} id
 * @returns {boolean}
 */
export const isBpId = id => typeof id === 'string' && id.startsWith('bp_') && Object.prototype.hasOwnProperty.call(MAT_INFO, id);
export const isMatId = id => typeof id === 'string' && !id.startsWith('bp_') && Object.prototype.hasOwnProperty.call(MAT_INFO, id);
