/* 刷寶改版新增的三個裝備欄位（SPEC-GEAR-LOOP §2.5，老師 2026-12-12 同意）：
   lv＝裝備等級（整數 ≥1）、r＝骰到的數（0～100 整數）、af＝詞條 [{k, v}]（步驟 B 只定形狀，沒有任何地方讀它）。
   為什麼 af 沒有就不補：舊裝備幾乎都沒有詞條，每件多寫一個空陣列只是讓存檔變大；有寫才整理。
   為什麼回傳新物件：cleanGear 整理過後要寫回存檔，不能直接改傳進來的（可能是別份存檔共用的）物件；
   用展開保留 id／k／c／p／t／s 與以後新增的欄位，不逐欄位重建，才不會把還不認得的欄位洗掉 */
import { AFFIX_MAX, LV_BY_COLOR, R_MID } from '../../data/gear-loot.js';
/** @typedef {import('../save/types.js').GearItem} GearItem */

/**
 * @param {any} v
 * @returns {boolean}
 */
const okLv = v => Number.isInteger(v) && v >= 1 && v <= 99;
/**
 * @param {any} v
 * @returns {number}
 */
const fixR = v => (typeof v === 'number' && Number.isFinite(v)) ? Math.max(0, Math.min(100, Math.round(v))) : R_MID;
/**
 * @param {any} af
 * @returns {{ k: string, v: number }[]}
 */
export const cleanAffix = af => (Array.isArray(af) ? af : [])
  .filter(a => a && typeof a === 'object' && !Array.isArray(a) && typeof a.k === 'string' && a.k && typeof a.v === 'number' && Number.isFinite(a.v))
  .slice(0, AFFIX_MAX).map(a => ({ k: a.k, v: a.v }));
/**
 * @param {any} g
 * @returns {GearItem}
 */
export function gearFields(g) {
  const o = Object.assign({}, g, { lv: okLv(g.lv) ? g.lv : (LV_BY_COLOR[g.c] || 1), r: fixR(g.r) });
  if (Object.prototype.hasOwnProperty.call(g, 'af')) o.af = cleanAffix(g.af);
  return o;
}
