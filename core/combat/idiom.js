/* 成語題（ask:'idiom' 的魔物用）：從 nw_idiom 題庫挑「這一階、塞得進題目字數上限」的題。
   為什麼獨立成純函式：戰鬥畫面行數只准降不准升，而且題庫載入失敗時要能退回詞語池（回 null 就是「沒有可用的成語」）。
   階：0 低（最常見）、1 中、2 高（含成語的短句，字比較多，星級低時 maxChars 擋掉就自動退回中、低階） */
export const IDIOM_TIERS = { 低: 0, 中: 1, 高: 2 };

/** @param {{t:string, z:string, tier?:number}[]} pool  @param {number} tierIdx  戰鬥的階（0～3，3 是發怒加一階） @param {number} maxChars @returns {{t:string,z:string}[]|null} */
export function idiomPool(pool, tierIdx, maxChars) {
  if (!Array.isArray(pool) || !pool.length) return null;
  const fits = q => [...q.t].length <= maxChars;
  for (let i = Math.min(2, tierIdx); i >= 0; i--) {
    const f = pool.filter(q => (q.tier || 0) === i && fits(q));
    if (f.length) return f;
  }
  const any = pool.filter(fits);
  return any.length ? any : null;
}
