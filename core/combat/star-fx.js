/* 星圖效果裡「最單純、不碰戰鬥時序」的三項：連擊加成（comboPct）、正確率傷害（accDmgPct）、多掉材料（matChancePct）。
   為什麼獨立一檔：battle.js 有行數上限，公式放這裡才能單獨測；每個函式在「沒點亮（鍵不存在或 0）」時，
   回傳值跟接之前的公式逐位元相同（連亂數都不抽），所以沒點亮的存檔一個數字都不會變。 */

/** 連擊倍率：原本每連擊 1 次 +2%、最多算 20 次；comboPct＝每顆小星讓「連擊滿 20」多 +1 個百分點，連擊少時按比例（所以 3 顆小星滿連擊 +3%）
 * @param {number} combo @param {number} [comboPct] */
export function starComboMul(combo, comboPct) {
  const c = Math.min(20, combo);
  return comboPct ? 1 + c * .02 + c / 20 * comboPct / 100 : 1 + c * .02;
}
/** 傷害乘數：dmgPct＋「這場到現在的正確率 ≥ 95%」才算的 accDmgPct。沒點亮＝1
 * @param {{dmgPct?: number, accDmgPct?: number}} se @param {number} acc 0～1，已打對字數 ÷ 已打字數 */
export const starDmgMul = (se, acc) => (1 + (se.dmgPct || 0) / 100) * (se.accDmgPct && acc >= .95 ? 1 + se.accDmgPct / 100 : 1);
/** 多掉材料：每一種材料各擲一次，中了多 1 個。沒點亮不抽亂數
 * @param {number|undefined} pct @param {() => number} rand */
export const starMatExtra = (pct, rand) => (pct > 0 && rand() < pct / 100 ? 1 : 0);
