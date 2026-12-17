#!/usr/bin/env node
/* 首屏載入量測（batch-2 E）：學生打開 index.html，在登入畫面能用之前，瀏覽器要抓多少東西。
   為什麼用靜態 import 圖算、不開瀏覽器：學生端零建置、純 ES modules，首屏要抓的 JS 就是
   index.html 往下「靜態 import」能到的全部檔案；dynamic import() 的檔案第一次用到才抓，
   所以算在「延後」那一欄。圖的解析直接重用 dependency-scan，不另寫一套（兩邊才不會各說各話）。
   載入時間是本機 http server 抓完同一批檔案的時間（併發 6、無快取），只用來比前後，
   不是學生在學校網路的真實時間。Firebase SDK 走 CDN（svc/fb.js），不在 repo 裡，只報個數。
   用法：node tools/perf/measure.mjs [--json] [--no-time] */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { scan, ROOT } from '../architecture/dependency-scan.mjs';

/* 從入口沿著指定種類的邊走出閉包（入口本身不算在回傳集合裡，呼叫端自己決定要不要加） */
export function closure(edges, entry, kinds = ['static']) {
  const adj = new Map();
  for (const e of edges) {
    if (!kinds.includes(e.kind)) continue;
    if (!adj.has(e.from)) adj.set(e.from, []);
    adj.get(e.from).push(e.to);
  }
  const seen = new Set(), stack = [entry];
  while (stack.length) {
    const f = stack.pop();
    for (const to of adj.get(f) || []) if (!seen.has(to)) { seen.add(to); stack.push(to); }
  }
  return seen;
}

const sizeOf = (root, f) => fs.statSync(path.join(root, f)).size;
const gzipOf = (root, f) => zlib.gzipSync(fs.readFileSync(path.join(root, f))).length;
const sum = (root, files, fn) => [...files].reduce((n, f) => n + fn(root, f), 0);

/* index.html 裡本機的 <link rel="stylesheet">（首屏一定要抓的 CSS） */
export function cssOf(html) {
  return [...html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="([^"?]+)/g)].map(m => m[1]);
}

export function measure(root = ROOT) {
  const { edges } = scan(root);
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const js = closure(edges, 'index.html');                       // 首屏 JS（靜態圖）
  const css = cssOf(html);
  /* 延後：從首屏檔案 dynamic import 出去、且不在首屏裡的檔案，加上它們自己靜態拉的獨占部分 */
  const deferredRoots = [...new Set(edges
    .filter(e => e.kind === 'dynamic' && (e.from === 'index.html' || js.has(e.from)) && !js.has(e.to))
    .map(e => e.to))].sort();
  const deferred = new Set();
  for (const r of deferredRoots) {
    deferred.add(r);
    for (const f of closure(edges, r)) if (!js.has(f)) deferred.add(f);
  }
  const external = new Set();                                    // CDN import（Firebase SDK），repo 裡沒有檔案
  for (const f of js) {
    const text = fs.readFileSync(path.join(root, f), 'utf8');
    for (const m of text.matchAll(/from\s+['"](https?:[^'"]+)['"]/g)) external.add(m[1]);
  }
  const largest = [...js].map(f => ({ file: f, bytes: sizeOf(root, f) }))
    .sort((a, b) => b.bytes - a.bytes).slice(0, 15);
  return {
    entry: 'index.html',
    htmlBytes: Buffer.byteLength(html),
    cssFiles: css, cssBytes: sum(root, css, sizeOf),
    scriptCount: js.size,                                        // 首屏 JS 模組檔數（每個都是一次請求）
    jsBytes: sum(root, js, sizeOf),
    jsGzipBytes: sum(root, js, gzipOf),
    firstScreenBytes: Buffer.byteLength(html) + sum(root, css, sizeOf) + sum(root, js, sizeOf),
    firstScreenGzipBytes: zlib.gzipSync(html).length + sum(root, css, gzipOf) + sum(root, js, gzipOf),
    externalScripts: [...external].sort(),
    deferredRoots,
    deferredCount: deferred.size,
    deferredBytes: sum(root, deferred, sizeOf),
    deferredFiles: [...deferred].map(f => ({ file: f, bytes: sizeOf(root, f) })).sort((a, b) => b.bytes - a.bytes),
    largest,
    files: ['index.html', ...css, ...[...js].sort()],
  };
}

/* 本機抓完首屏同一批檔案要多久：起一個只服務 repo 的 server，併發 6 抓（瀏覽器對同一主機的常見併發） */
export async function timeFetch(root, files, concurrency = 6) {
  const server = http.createServer((req, res) => {
    const f = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!f.startsWith(root) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'cache-control': 'no-store', 'content-length': fs.statSync(f).size });
    fs.createReadStream(f).pipe(res);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const t0 = performance.now();
  let i = 0, bytes = 0;
  await Promise.all(Array.from({ length: concurrency }, async () => {
    while (i < files.length) {
      const f = files[i++];
      const r = await fetch(`http://127.0.0.1:${port}/${f}`);
      bytes += (await r.arrayBuffer()).byteLength;
    }
  }));
  const ms = performance.now() - t0;
  server.close();
  return { ms: Math.round(ms), requests: files.length, bytes, concurrency };
}

const kb = n => (n / 1024).toFixed(1) + ' KB';
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const m = measure();
  if (!process.argv.includes('--no-time')) m.fetch = await timeFetch(ROOT, m.files);
  if (process.argv.includes('--json')) { console.log(JSON.stringify(m, null, 2)); process.exit(0); }
  console.log(`首屏（index.html → 登入畫面）：`);
  console.log(`  HTML        ${kb(m.htmlBytes)}`);
  console.log(`  CSS         ${kb(m.cssBytes)}（${m.cssFiles.join('、')}）`);
  console.log(`  JS 模組     ${m.scriptCount} 個檔、${kb(m.jsBytes)}（gzip ${kb(m.jsGzipBytes)}）`);
  console.log(`  合計        ${kb(m.firstScreenBytes)}（gzip ${kb(m.firstScreenGzipBytes)}）`);
  console.log(`  外部 CDN    ${m.externalScripts.length} 支（Firebase SDK，不在 repo，沒算進上面）`);
  if (m.fetch) console.log(`  本機抓取    ${m.fetch.ms} ms（${m.fetch.requests} 個請求、併發 ${m.fetch.concurrency}、無快取；只比前後，不是學校網路實測）`);
  console.log(`延後載入（dynamic import，第一次用到才抓）：${m.deferredCount} 個檔、${kb(m.deferredBytes)}`);
  for (const d of m.deferredFiles) console.log(`  ${kb(d.bytes).padStart(9)}  ${d.file}`);
  console.log(`首屏最大的 JS：`);
  for (const d of m.largest) console.log(`  ${kb(d.bytes).padStart(9)}  ${d.file}`);
}
