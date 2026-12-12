/* 標點短句題（ask:'punct' 的魔物用）：從 nw_punct 題庫挑「這一階、字數夠這個星級」的短句。
   為什麼不直接用 MAX_CHARS：它是給詞語用的（★1～2 只有 4 字），標點句最短就 6 字，照它篩會整池被擋掉；
   所以把 MAX_CHARS 的三級（4／6／8）對到句子的三級（低 9 字／中 14 字／高 20 字），星級只決定「最高抽到哪一階」：
   ★1～2 只抽低階短句、★3～4 最多抽到中階、★5 才有高階（不然高階被字數擋掉後會剩下零星幾題，一直重複同一句）。
   階：0 低、1 中、2 高；階內沒題就往低階退，題庫沒載到回 null（戰鬥退回詞語池）。 */
export const PUNCT_CAP = maxChars => (maxChars <= 4 ? 9 : maxChars <= 6 ? 14 : 20);

/** @param {{t:string, z:string, tier?:number}[]} pool  @param {number} tierIdx  戰鬥的階（0～3，3 是發怒加一階） @param {number} maxChars 戰鬥的題目字數上限（MAX_CHARS） @returns {{t:string,z:string}[]|null} */
export function punctPool(pool, tierIdx, maxChars) {
  if (!Array.isArray(pool) || !pool.length) return null;
  const cap = PUNCT_CAP(maxChars), fits = q => [...q.t].length <= cap;
  for (let i = Math.min(tierIdx, maxChars <= 4 ? 0 : maxChars <= 6 ? 1 : 2); i >= 0; i--) {
    const f = pool.filter(q => (q.tier || 0) === i && fits(q));
    if (f.length) return f;
  }
  const any = pool.filter(fits);
  return any.length ? any : null;
}
