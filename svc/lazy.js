/* 大型第三方函式庫改成「用到才載」：學生進遊戲不用先下載 xlsx（約 900KB）、html2canvas、confetti。
   版本與網址跟原本 index.html 的 <script> 一樣，只是改成第一次需要時才插進頁面。

   先看 window 上有沒有現成的：瀏覽器測試會用 addInitScript 塞假的 confetti／html2canvas，
   有的話直接用，不連網。同一個網址只會插一次 <script>，同時多個呼叫共用同一個 Promise。
   載入失敗（離線、被學校擋）會讓 Promise 被拒絕，並清掉快取，下次需要時可以重試。 */

const URLS = {
  confetti: 'https://cdn.jsdelivr.net/npm/canvas-confetti@1.5.1/dist/confetti.browser.min.js',
  html2canvas: 'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js',
  XLSX: 'https://cdn.sheetjs.com/xlsx-0.20.0/package/dist/xlsx.full.min.js',
};
const pending = {};

function load(name) {
  if (window[name]) return Promise.resolve(window[name]);
  if (pending[name]) return pending[name];
  pending[name] = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = URLS[name];
    s.onload = () => window[name] ? resolve(window[name]) : reject(new Error(name + ' 載入後找不到全域變數'));
    s.onerror = () => reject(new Error(name + ' 載入失敗'));
    document.head.appendChild(s);
  }).catch(e => { forget(name); throw e; });
  return pending[name];
}
function forget(name) {
  delete pending[name];
  document.querySelectorAll(`script[src="${URLS[name]}"]`).forEach(el => el.remove());
}

export const loadConfetti = () => load('confetti');
export const loadHtml2canvas = () => load('html2canvas');
export const loadXlsx = () => load('XLSX');

/* 彩帶只是裝飾，離線或載入失敗都不能影響打字與結算，所以這裡吞掉所有錯誤。 */
export function fireConfetti(opts) {
  loadConfetti().then(c => c(opts)).catch(() => {});
}
