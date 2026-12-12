/* 星圖台（第 5 段）的純函式：能不能點、點亮、重置、整理存檔裡的「亮了哪些」、加總效果。
   為什麼收一個 lit 陣列而不是直接讀 nw：存檔還沒有記「亮了哪些星」的欄位（nw.stars 只是拿到幾顆），
   新欄位要老師同意（docs/architecture/FIREBASE-DATA.md §6 提案）；先把規則做成跟存檔無關的函式，欄位定了再接。 */
import { STARS, CROWN_CLASH, CROWN_DEAD } from '../../data/starmap.js';

const BY_ID = Object.fromEntries(STARS.map(s => [s.id, s]));
/** @param {string} id */
export const starOf = id => BY_ID[id] || null;

/* 整理：只留認得的 id、不重複、不含起點；連不回起點的（例如中間那顆被拿掉）丟掉；超過擁有的星星數，從最外面開始退。
   這樣舊存檔、亂改過的存檔、星圖表改版後，都會變回一張「照規則點得出來」的圖 */
/**
 * @param {any} x 存檔裡的值（應該是字串陣列）
 * @param {number} have 擁有的星星數（nw.stars）
 * @returns {string[]}
 */
export function cleanLit(x, have) {
  const want = new Set((Array.isArray(x) ? x : []).filter(id => typeof id === 'string' && BY_ID[id] && id !== 'c'));
  const out = [], on = new Set(['c']);
  for (let ring = ['c']; ring.length;) {   // 從起點一圈一圈往外長，只收連得上的；同一圈照 STARS 的順序
    const prev = new Set(ring); ring = [];
    for (const s of STARS) if (want.has(s.id) && !on.has(s.id) && prev.has(s.need)) ring.push(s.id);
    for (const id of ring) { on.add(id); out.push(id); }
  }
  for (const [a, b] of CROWN_CLASH) if (on.has(a) && on.has(b)) out.splice(out.indexOf(b), 1);
  const n = Math.max(0, Math.floor(+have) || 0);
  while (out.length > n) out.pop();   // 越後面加進來的越外圈，先退外圈才不會留下斷掉的星
  return out;
}
/** @param {string[]} lit @param {number} have @returns {number} */
export const starsLeft = (lit, have) => Math.max(0, (Math.floor(+have) || 0) - lit.length);

/* 為什麼不能點：''＝可以點。給畫面顯示一句話 */
/**
 * @param {string[]} lit
 * @param {string} id
 * @param {number} have
 * @returns {string}
 */
export function whyNot(lit, id, have) {
  const s = BY_ID[id];
  if (!s || id === 'c') return '這顆不能點';
  if (lit.includes(id)) return '已經亮了';
  if (s.need !== 'c' && !lit.includes(s.need)) return '要先點亮旁邊連著的星星';
  if (starsLeft(lit, have) <= 0) return '星星不夠了，升級可以拿到星星';
  for (const pair of CROWN_CLASH) if (pair.includes(id) && pair.some(o => o !== id && lit.includes(o))) return `跟「${BY_ID[pair.find(o => o !== id)].name}」不能一起點`;
  return '';
}
/** @param {string[]} lit @param {string} id @param {number} have @returns {string[]|null} 點亮後的新陣列；不能點回 null（不改原陣列） */
export const lightStar = (lit, id, have) => (whyNot(lit, id, have) ? null : [...lit, id]);
/* 重置：免費、全部退回（GDD §19.2） */
export const resetStars = () => /** @type {string[]} */ ([]);

/* 能點的星（畫面上一閃一閃的那些） */
/** @param {string[]} lit @param {number} have @returns {string[]} */
export const canLightIds = (lit, have) => STARS.filter(s => !whyNot(lit, s.id, have)).map(s => s.id);

/* 效果加總：數字相加，倍率（comboMul、matMul）相乘；拿到 CROWN_DEAD 裡的武器時那顆皇冠星不算（變灰）。
   戰鬥還沒讀這個（接戰鬥前要先用 tools/nw-sim 驗數字） */
/**
 * @param {string[]} lit
 * @param {string} [weaponBase] 'staff'、'fist'…
 * @returns {Record<string, number>}
 */
export function starEffects(lit, weaponBase) {
  /** @type {Record<string, number>} */
  const eff = {};
  for (const id of lit) {
    const s = BY_ID[id]; if (!s) continue;
    if (s.k === 'crown' && (CROWN_DEAD[id] || []).includes(weaponBase || '')) continue;
    for (const [k, v] of Object.entries(/** @type {Record<string, number>} */ (s.eff))) {
      if (k === 'crown') continue;
      if (k === 'comboMul' || k === 'matMul') eff[k] = (eff[k] || 1) * v;
      else eff[k] = Math.round(((eff[k] || 0) + v) * 100) / 100;
    }
  }
  return eff;
}
