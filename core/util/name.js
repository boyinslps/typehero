/* 比對姓名前先統一：去掉空白（含全形空白）、全形英數標點轉半形、英文不分大小寫。
   這道鎖只擋「隨手亂打名字」，打對同學的名字就過了（docs/SPEC-TEACHER-ADMIN.md §1.5）。 */
/**
 * @param {any} s
 * @returns {string}
 */
export const normName = s => String(s || '')
  .replace(/[\uFF01-\uFF5E]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
  .replace(/[\s\u3000\u200b-\u200d\ufeff]/g, '')
  .toLowerCase();

/* ── 暱稱（v3.14.1）：就是登入時填的名字，第一次登入後固定，只能用「改名卡」換 ──
   舊存檔的 nw.nick（詞庫組合）不再使用，留著不影響。 */
export const NICK_EMPTY = '神秘獵人';

/* 榜單與人物卡顯示的名字＝登入名字（基準）；沒有名字才顯示「神秘獵人」 */
/**
 * @param {any} name
 * @returns {string}
 */
export const displayName = name => (typeof name === 'string' && name.trim()) ? name.trim() : NICK_EMPTY;

/* 班級短碼：五年級4班 → 504（年級數字＋兩位數班號）；解析不了就回原字串，榜單才不會空白 */
const GRADE_NUM = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
/**
 * @param {string} cls
 * @returns {string}
 */
export function clsShort(cls) {
  const m = /^([一二三四五六七八九1-9])年級([0-9]{1,2})班$/.exec(normName(cls));
  if (!m) return cls;
  return (GRADE_NUM[m[1]] || m[1]) + String(+m[2]).padStart(2, '0');
}
