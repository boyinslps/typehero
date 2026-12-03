/* 改名時的名字規則：去空白、最多 10 字（跟登入一樣），不能全是數字、不能只有符號。
   從 newworld.js 的 nameProblem 原樣搬來（只加型別），畫面在 screens/name.js。 */
/**
 * @param {string} raw
 * @returns {string} 有問題回一句白話，沒問題回空字串
 */
export function nameProblem(raw) {
  const n = raw.trim();
  if (!n) return '請輸入新的名字';
  if (n.length > 10) return '名字太長了（最多 10 個字）';
  if (/^[0-9０-９]+$/.test(n)) return '名字不能全是數字';
  if (!/[\p{L}\p{N}]/u.test(n)) return '名字不能只有符號';
  return '';
}
