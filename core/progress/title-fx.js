/* 稱號特效跟著哪個詞條走：稱號裡「特效階級最高」的詞條決定整個稱號的特效（階級表在 data/title-fx.js）。
   純函式，教師頁、舊世界排行榜、之後的組隊酒館都呼叫同一份判斷。
   舊世界排行榜的 Firestore 只有 nwTitle 字串與 nwTitleN 詞條數、沒有詞條 id，
   所以 titleFxOfText 用詞條名字把字串拆回去；拆法不是剛好一種就當沒有特效，寧可少一個特效也不亂亮。 */
import { TITLE_FX_RANK } from '../../data/title-fx.js';
import { WORD_ROWS } from '../../data/words.js';

/**
 * @param {string[]|undefined|null} ids 稱號的詞條 id（nw.titleParts）
 * @returns {number} 0＝沒有特效，1～4 越大越華麗
 */
export function titleFxOf(ids) {
  let best = 0;
  for (const id of ids || []) best = Math.max(best, TITLE_FX_RANK[id] || 0);
  return best;
}

/**
 * 把稱號字串拆成正好 n 個詞條名字的所有拆法（「見習」＋「鐵匠」與「見習鐵匠」這種會有兩種）。
 * @param {string} title
 * @param {number} n
 * @returns {string[][]}
 */
function splits(title, n) {
  /** @type {string[][]} */
  const found = [];
  if (!title || !(n >= 1 && n <= 3)) return found;
  const walk = (/** @type {number} */ at, /** @type {string[]} */ acc) => {
    if (acc.length === n) { if (at === title.length) found.push(acc); return; }
    for (const r of WORD_ROWS) if (title.startsWith(r.w, at)) walk(at + r.w.length, acc.concat(r.id));
  };
  walk(0, []);
  return found;
}

/**
 * 把舊世界的稱號字串拆回詞條 id：只有一種拆法才回傳，否則 null。
 * @param {string} title 例：'新手抓蟲大師'
 * @param {number} n 詞條數（nwTitleN）
 * @returns {string[]|null}
 */
export function titleIdsFromText(title, n) {
  const f = splits(title, n);
  return f.length === 1 ? f[0] : null;
}

/**
 * 舊世界排行榜用：字串＋詞條數直接換特效階級。有多種拆法時，每種算出來的階級都一樣才算數，否則 0。
 * @param {string} title
 * @param {number} n
 * @returns {number} 拆不出來就是 0
 */
export function titleFxOfText(title, n) {
  const ranks = new Set(splits(title, n).map(titleFxOf));
  return ranks.size === 1 ? [...ranks][0] : 0;
}
