/* 測試用 Tailwind CSS。
   現在 index.html 直接 <link> 預編好的 assets/app.css（tools/css/build.mjs），不再連 cdn.tailwindcss.com，
   所以這裡優先回傳那份；測試裡攔截 CDN 的 route 不會再被觸發，留著無害。
   assets/app.css 不存在（例如拿舊版程式來比對）時，退回舊做法：自己用 tw.config.js 編一份到 OUT/tw.css。 */
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
module.exports = function twCss(OUT) {
  const pre = path.join(__dirname, '../../assets/app.css');
  if (fs.existsSync(pre)) return fs.readFileSync(pre, 'utf8');
  const f = path.join(OUT, 'tw.css');
  if (!fs.existsSync(f)) {
    try {
      execFileSync('npx', ['--yes', 'tailwindcss@3.4.17', '-c', path.join(__dirname, 'tw.config.js'), '-i', path.join(__dirname, 'tw-in.css'), '-o', f], { stdio: 'ignore', timeout: 120000 });
    } catch (e) { console.warn('！編 Tailwind CSS 失敗，有些按鈕會被擋住：', e.message); }
  }
  return fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';
};
