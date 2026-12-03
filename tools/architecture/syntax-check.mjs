#!/usr/bin/env node
/* 語法檢查：所有 .js／.mjs／.cjs，加上 html 內嵌的 <script type="module">（舊世界已拆到 oldworld/，index.html 只剩一行 src；其他 html 若還有 inline module 仍會檢查）。
   為什麼要自己寫：`node --check` 只看檔案，抓不到 html 裡面的 script；而舊世界整包在 index.html 裡，打錯一個括號整個遊戲就白屏。
   根目錄的 js 是 ES module 但 package.json 沒有 "type"（瀏覽器測試是 CJS 的 .test.js，不能改成 module），
   所以每個檔都先當 module 檢查，不過再當 CommonJS 檢查，兩種都不過才算錯。 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SKIP = new Set(['node_modules', '.git', '.claude', 'data-private', 'data-public']);
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'th-syntax-'));

const files = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const f = path.join(d, e.name);
    if (e.isDirectory()) walk(f);
    else if (/\.(js|mjs|cjs)$/.test(e.name) || /\.html$/.test(e.name)) files.push(f);
  }
})(ROOT);

const check = (file, asModule) => {
  const r = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  return r.status === 0 ? null : r.stderr.split('\n').slice(0, 6).join('\n');
};
/* 複製成暫存檔再檢查：副檔名決定 node 當 module 還是 CommonJS，不用動原檔 */
const checkText = (text, asModule, label) => {
  const f = path.join(TMP, label.replace(/[^\w]/g, '_') + (asModule ? '.mjs' : '.cjs'));
  fs.writeFileSync(f, text);
  return check(f);
};

let bad = 0, n = 0;
const fail = (label, msg) => { bad++; console.log(`✗ ${label}\n${msg}`); };
for (const f of files) {
  const rel = path.relative(ROOT, f);
  const text = fs.readFileSync(f, 'utf8');
  if (f.endsWith('.html')) {
    const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/g; let m, i = 0;
    while ((m = re.exec(text))) {
      if (/\bsrc=/.test(m[1]) || !m[2].trim()) continue;
      if (/type=["']?(?!module)(?!text\/javascript)[\w/+-]+/.test(m[1])) continue;   // json、importmap 等不是 js
      n++; i++;
      const asModule = /type=["']?module/.test(m[1]);
      const err = checkText(m[2], asModule, `${rel}#${i}`);
      if (err) fail(`${rel} 的第 ${i} 段 <script>`, err);
    }
    continue;
  }
  n++;
  if (f.endsWith('.mjs')) { const e = check(f); if (e) fail(rel, e); continue; }
  if (f.endsWith('.cjs')) { const e = check(f); if (e) fail(rel, e); continue; }
  const asModule = checkText(text, true, rel);
  if (asModule === null) continue;
  const asCjs = checkText(text, false, rel);
  if (asCjs !== null) fail(rel, asModule);
}
fs.rmSync(TMP, { recursive: true, force: true });
console.log(`[syntax-check] 檢查 ${n} 段／個，語法錯誤 ${bad}`);
process.exit(bad ? 1 : 0);
