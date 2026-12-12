/* 選中的裝備跟身上同一格那件比（SPEC-GEAR-LOOP §2.6：全遊戲統一「紅升綠降」——變好標紅 ▲、變差標綠 ▼，台灣習慣）。
   純函式：畫面只管顏色與字。數字用 itemValue／itemPower 現在的算法，步驟 D 換公式時這裡不用改。 */
import { equippedItem, gearDef, itemPower, itemValue } from './items.js';
/** @typedef {import('../save/types.js').NwSave} NwSave */
/** @typedef {import('../save/types.js').GearItem} GearItem */

/* 方向：1＝比較好、-1＝比較差、0＝一樣。護腳的「紅線早 N 秒出現」是 N 越大越好，跟其他格一樣 */
const dir = (a, b) => (a > b ? 1 : a < b ? -1 : 0);

/**
 * @param {NwSave} nw
 * @param {GearItem} it  要比的那件
 * @returns {{ worn: GearItem, slot: string, value: { from: number, to: number, dir: number }, power: { from: number, to: number, dir: number } } | null}
 *   身上沒有同一格、或這件就是身上那件：回 null
 */
export function compareToWorn(nw, it) {
  const d = it && gearDef(it.k); if (!d) return null;
  const worn = equippedItem(nw, d.slot);
  if (!worn || worn.id === it.id) return null;
  const v0 = itemValue(worn), v1 = itemValue(it), p0 = itemPower(worn), p1 = itemPower(it);
  return { worn, slot: d.slot, value: { from: v0, to: v1, dir: dir(v1, v0) }, power: { from: p0, to: p1, dir: dir(p1, p0) } };
}
