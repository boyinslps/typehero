/* 魔物圖鑑收集階級（batch-2 F）：打倒次數直接用存檔既有的 nw.dex[魔物]（打贏才 +1，見 screens/hunt.js），
   不新增存檔欄位，舊存檔的次數直接算數。階級只決定背包圖鑑資料頁開到哪一層，不改任何玩法數值。 */

/** 打倒幾次開下一層資料頁：第 1 層基本資料、第 2 層招式與掉落、第 3 層完整資料 */
export const DEX_TIERS = [1, 10, 50];

/**
 * 現在開到第幾層（0＝還沒打倒過，1～3＝已開的層數）。壞資料（負數、小數、字串）一律夾成非負整數。
 * @param {any} count nw.dex[魔物]
 * @returns {number}
 */
export function dexTier(count) {
  const n = Math.max(0, Math.floor(+count) || 0);
  return DEX_TIERS.filter(t => n >= t).length;
}

/**
 * 下一層還差幾次；已經開滿回 null。
 * @param {any} count
 * @returns {{ need: number, left: number } | null} need＝下一層的門檻，left＝還要打倒幾次
 */
export function dexNext(count) {
  const n = Math.max(0, Math.floor(+count) || 0);
  const need = DEX_TIERS.find(t => n < t);
  return need === undefined ? null : { need, left: need - n };
}

/**
 * 圖鑑卡片上的一行小字：開了幾層、下一層還差幾次（白話，國小生看得懂）。
 * @param {any} count
 * @returns {string}
 */
export function dexProgressText(count) {
  const n = Math.max(0, Math.floor(+count) || 0), next = dexNext(n);
  if (!n) return '還沒打倒過';
  const stars = '★'.repeat(dexTier(n)) + '☆'.repeat(DEX_TIERS.length - dexTier(n));
  return next ? `打倒 ${n} 次 ${stars}・再 ${next.left} 次開新資料` : `打倒 ${n} 次 ${stars}・資料全開了`;
}
