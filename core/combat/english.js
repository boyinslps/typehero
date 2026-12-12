/* 英文題（ask:'english' 的魔物用，GDD §9.3）：從 nw_english 題庫挑題、把題目拆成一個字母一格、大小寫不分的比對。
   為什麼獨立成純函式：戰鬥畫面行數只准降不准升；而且題庫載入失敗時要能退回詞語池（題庫是空的就回 null）。
   階：0 低（單一字母、三字母單字）、1 中（4～7 字母的單字）、2 高（2～4 個單字的短句，16 字元內）。
   星級只決定「最高抽到哪一階」（跟標點題一樣）：★1～2 只有低階、★3～4 最多中階、★5 才有短句；階內沒題就往低階退。 */
/* 英文每格傷害的倍率（起點，要用 tools/nw-sim 校準）：一個字母＝一格，但打一個中文字約要按 3 個鍵，所以英文每格的傷害縮小，讓同樣的打字努力打出差不多的傷害。 */
export const EN_DMG = 0.4;
export const EN_TIERS = { 低: 0, 中: 1, 高: 2 };
/* 只准小寫 a～z、單字之間一個空白：題庫檢查、載入、判斷「這題是不是英文」都用同一條 */
export const EN_RE = /^[a-z]+( [a-z]+)*$/;
export const isEnglish = t => EN_RE.test(t || '');
const maxTierOf = maxChars => (maxChars <= 4 ? 0 : maxChars <= 6 ? 1 : 2);
/* 各階的字母數上限（含空白）；題庫裡放錯階的長題會被擋掉，不會在低星冒出長句 */
export const EN_CAP = maxChars => [3, 7, 16][maxTierOf(maxChars)];

/** @param {{t:string, z:string, tier?:number}[]} pool  @param {number} tierIdx 戰鬥的階（0～3，3 是發怒加一階） @param {number} maxChars 戰鬥的題目字數上限（MAX_CHARS） @returns {{t:string,z:string,tier?:number}[]|null} */
export function englishPool(pool, tierIdx, maxChars) {
  if (!Array.isArray(pool)) return null;
  const all = pool.filter(q => isEnglish(q.t));
  if (!all.length) return null;
  const cap = EN_CAP(maxChars), fits = q => q.t.length <= cap;
  for (let i = Math.min(tierIdx, maxTierOf(maxChars)); i >= 0; i--) {
    const f0 = all.filter(q => (q.tier || 0) === i && fits(q)), w2 = f0.filter(q => q.t.length > 1);
    const f = i === 0 && w2.length >= 10 ? w2 : f0;   // 單一字母打錯就整題錯、又容易被當「太快」，低階有足夠的三字母單字時就不出單字母
    if (f.length) return f;
  }
  const any = all.filter(fits);
  return any.length ? any : all;   // 題庫有英文就一定出英文，不會打到一半跳回中文
}

/* 海盜章魚「一次兩題短的」、匕首連環斬：挑 n 個不同的短單字（3～5 個字母、不含空白），用空白連起來。
   為什麼不直接用 englishPool：★3 以上那一池是 4～7 字母的單字或短句，兩個串起來太長，也可能抽到短句 */
/** @param {{t:string, z:string, tier?:number}[]} pool  @param {number} tierIdx @param {number} maxChars @param {number} n @param {string} sp @param {() => number} [rand] @returns {{t:string,z:string,sp:string}|null} */
export function englishFlurry(pool, tierIdx, maxChars, n, sp, rand = Math.random) {
  if (!Array.isArray(pool)) return null;
  const top = Math.min(tierIdx, maxTierOf(maxChars));
  const word = q => isEnglish(q.t) && !q.t.includes(' ');
  let c = pool.filter(q => word(q) && q.t.length >= 3 && q.t.length <= 5 && (q.tier || 0) <= top);
  if (c.length < n) c = pool.filter(q => word(q) && q.t.length <= 5);
  if (c.length < n) c = pool.filter(word);
  if (!c.length) return null;
  const left = c.slice(), pick = [];
  while (pick.length < n && left.length) pick.push(left.splice(Math.floor(rand() * left.length), 1)[0]);
  return { t: pick.map(q => q.t).join(' '), z: pick.map(q => q.z).join('・'), sp };
}

/* 法杖詠唱（每幾題一次、全對 ×3）：英文魔物改出短句，不出中文詠唱句（不用中途切輸入法） */
/** @param {{t:string, z:string, tier?:number}[]} pool @param {() => number} [rand] @returns {{t:string,z:string,sp:string}|null} */
export function englishChant(pool, rand = Math.random) {
  if (!Array.isArray(pool)) return null;
  const all = pool.filter(q => isEnglish(q.t)), hi = all.filter(q => (q.tier || 0) === 2);
  const p = hi.length ? hi : all;
  if (!p.length) return null;
  const q = p[Math.floor(rand() * p.length)];
  return { t: q.t, z: q.z, sp: 'chant' };
}

/* 一個字母（含單字中間的空白）是一個輸入單位；zy 留空，畫面就不會出現注音。不是英文的題目回 null（交給原本的拆法） */
/** @param {{t:string}} q */
export function englishUnits(q) {
  if (!q || !isEnglish(q.t)) return null;
  return [...q.t].map(c => ({ show: c, want: c, zy: null, punct: false }));
}

/* 大小寫不分：先用原本的 canon（全形字母轉半形），再轉小寫。judge 用的是 questions.js 內部的 canon，所以把輸入先轉小寫再交給它 */
/** @param {(ch:string)=>string} canon */
export const enCanon = canon => (/** @type {string} */ ch) => canon(ch).toLowerCase();
/** @param {(units:any[], input:string)=>any} judge */
export const enJudge = judge => (/** @type {any[]} */ units, /** @type {string} */ input) => judge(units, String(input).toLowerCase());
