import { SUS } from '../../data/rank.js';
import { MAX_CHARS } from '../combat/monsters.js';

/* 題目等級＝題目字數上限 × 詞庫難度（戰鬥的 tierIdx 不含「生氣」那一階）。同一個等級才比速度（進步榜） */
/**
 * @param {number} star
 * @param {number} lv
 * @returns {string}
 */
export const qBand = (star, lv) => `${MAX_CHARS(star)}:${lv < 10 ? 0 : lv < 20 ? 1 : 2}`;
const median = a => { const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : 0; };
/* r：{ cor, keys, ans, secs, cpm, q }；hist：這個題目等級最近的 cpm（最多 5 個）。回代碼清單（可能是空的） */
/**
 * @param {any} r
 * @param {number[]|undefined} hist
 * @returns {string[]}
 */
export function susCheck(r, hist) {
  const out = [], q = Array.isArray(r.q) ? r.q : [];
  /* 注音一個字至少 2 鍵；整場 0 個按鍵不判斷（觸控裝置有些不送 keydown） */
  if (r.keys > 0 && r.cor >= SUS.keysMinCor && r.cor > r.keys / SUS.keysRatio) out.push('keys');
  if (q.some(x => x[0] >= SUS.qFastMinChars && x[2] > 0 && x[0] / (x[2] / 1000) > SUS.qFastCps) || r.cpm > SUS.cpmSane) out.push('fast');
  const sumMs = q.reduce((a, x) => a + (+x[2] || 0), 0), all = r.ans <= SUS.qMax;
  if ((all && (q.length !== r.ans || q.reduce((a, x) => a + (+x[3] || 0), 0) !== r.cor)) || sumMs / 1000 > r.secs + 1) out.push('sum');
  if (Array.isArray(hist) && hist.length >= SUS.jumpNeed && r.cpm > SUS.jumpMul * median(hist)) out.push('jump');
  return out;
}
