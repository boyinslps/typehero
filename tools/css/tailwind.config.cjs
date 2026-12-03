/* 預編 Tailwind 設定。原本 index.html 用 CDN 版時沒有寫 tailwind.config，所以這裡也不加 theme 延伸，
   這樣編出來的 class 跟 CDN 即時產生的完全一樣。 */
const path = require('path');
const root = path.join(__dirname, '../..');
module.exports = {
  content: [
    'index.html', 'teacher.html', '*.js', 'teacher/**/*.js',
    /* 之後拆模組會新增的資料夾；先寫進去，資料夾還不存在也不會報錯 */
    ...['config', 'data', 'core', 'svc', 'art', 'screens', 'oldworld', 'app'].map(d => `${d}/**/*.js`),
  ].map(p => path.join(root, p)),
  /* 掃描只認得完整字串，用 `bg-${x}` 這類拼出來的 class 掃不到，要在這裡列。
     2026-12-03 grep 過 index.html、根目錄與 teacher 的 js，沒有這種拼法；之後有人新增就補在這裡。 */
  safelist: [],
  theme: { extend: {} },
};
