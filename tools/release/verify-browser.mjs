#!/usr/bin/env node
/* 用真瀏覽器核對 import map 戳記（stamp.mjs 的另一半驗證）。
   為什麼要跑瀏覽器：靜態掃描走不到 import(變數)，也猜不到瀏覽器實際解析出的網址；
   只要有一個 importer 用了不在 map 裡的網址，同一模組就會載入兩次、單例壞掉，只有實際看請求才抓得到。
   檢查（任一不過 exit 1）：
     1. 每個本機 .js／.css 請求都帶 ?v=APP_VERSION（沒帶＝有未收錄的網址）
     2. 同一個路徑只被請求一次（兩次＝同模組兩個實例）
     3. 頁面沒有 pageerror
   伺服器：自己起一個靜態伺服器，並可掛在子路徑（預設 /typehero/，模擬 GitHub Pages 專案網站）。
   用法：NODE_PATH=$(npm root -g) node tools/release/verify-browser.mjs [--port 8851] [--prefix /typehero/] */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { ROOT, PAGES, readVersion } from './stamp.mjs';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const PORT = Number(arg('--port', process.env.TH_PORT || 8851));
const PREFIX = arg('--prefix', '/typehero/');
const version = readVersion();
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png' };

const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (!u.pathname.startsWith(PREFIX)) { res.writeHead(404); return res.end('outside prefix'); }
  const rel = decodeURIComponent(u.pathname.slice(PREFIX.length)) || 'index.html';
  const abs = path.join(ROOT, rel);
  if (!abs.startsWith(ROOT) || !fs.existsSync(abs) || fs.statSync(abs).isDirectory()) { res.writeHead(404); return res.end('nf'); }
  res.writeHead(200, { 'content-type': MIME[path.extname(abs)] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(abs).pipe(res);
});
await new Promise((r) => server.listen(PORT, r));

const { chromium } = createRequire(import.meta.url)('playwright');
const M = path.join(ROOT, 'tools/browser-test/mock') + '/';
const browser = await chromium.launch();
let bad = 0;
for (const page of PAGES) {
  const p = await browser.newPage();
  const reqs = [], errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('request', (r) => { if (r.url().startsWith(`http://localhost:${PORT}`)) reqs.push(r.url()); });
  await p.addInitScript(() => { localStorage.clear(); window.confetti = () => {}; window.html2canvas = async () => document.createElement('canvas'); });
  await p.route('**/*', (r) => {
    const u = r.request().url();
    if (u.startsWith('http://localhost')) return r.continue();
    const m = u.includes('firebase-app') ? 'app.js' : u.includes('firebase-auth') ? 'auth.js' : u.includes('firebase-firestore') ? 'fs.js' : null;
    return m ? r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(M + m, 'utf8') }) : r.abort();
  });
  await p.goto(`http://localhost:${PORT}${PREFIX}${page}`);
  await p.waitForTimeout(2500);
  const assets = reqs.map((u) => new URL(u)).filter((u) => /\.(js|css)$/.test(u.pathname));
  const unstamped = assets.filter((u) => u.searchParams.get('v') !== version).map((u) => u.pathname + u.search);
  const count = new Map();
  for (const u of assets) count.set(u.pathname, (count.get(u.pathname) || 0) + 1);
  const dup = [...count].filter(([, n]) => n > 1).map(([k, n]) => `${k} ×${n}`);
  const jsCount = assets.filter((u) => u.pathname.endsWith('.js')).length;
  const ok = !unstamped.length && !dup.length && !errs.length && jsCount > 20;
  console.log(`${ok ? '✓' : '✗'} ${page}（${PREFIX}）：本機 js/css 請求 ${assets.length}（js ${jsCount}），未帶 ?v=${version}：${unstamped.length}，重複載入：${dup.length}，pageerror：${errs.length}`);
  for (const x of unstamped) console.log('   未帶 ?v：' + x);
  for (const x of dup) console.log('   重複：' + x);
  for (const x of errs) console.log('   pageerror：' + x);
  if (!ok) bad++;
  await p.close();
}
await browser.close();
server.close();
process.exit(bad ? 1 : 0);
