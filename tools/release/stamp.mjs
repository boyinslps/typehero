#!/usr/bin/env node
/* 發版戳記（ADR-004）：掃 index.html、teacher.html 的模組圖，把每個本機模組對到「網址?v=APP_VERSION」，
   寫成 <script type="importmap"> 放進兩個 html 的標記區塊；同時給 css <link> 與入口 <script src> 加 ?v=。

   為什麼用 import map：GitHub Pages 的 html 與 js 分開快取，模組之間的相對 import 沒辦法加版本參數；
   import map 依「解析後的網址」比對，所以所有巢狀 import 都被改寫成帶 ?v 的網址，原始碼一個字都不用動。
   key／value 用 './x.js' 寫法，瀏覽器會對「文件網址」解析，所以放在 /typehero/ 子路徑底下也成立。
   入口 <script src> 不經過 import map（它是直接取網址，不是 specifier），所以要自己加 ?v=，
   而且 map 也要收錄入口本身，這樣別的模組 import 到它時才會是同一個實例。

   危險點：只要有任何 importer 用了「不在 map 裡」的網址，同一個模組就會載入兩次、單例壞掉。
   所以圖要走完整（靜態 import／export from／字串常值 import()）；動態 import(變數) 走不到，
   tools/release/verify-browser.mjs 會用真瀏覽器核對「每個本機請求都帶 ?v、每個模組只抓一次」。

   用法：node tools/release/stamp.mjs          寫入
         node tools/release/stamp.mjs --check  只檢查（缺戳記、版本不符、模組清單過期 → exit 1）
         node tools/release/stamp.mjs --warn   同 --check 但只警告、exit 0（npm run check 用） */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const PAGES = ['index.html', 'teacher.html', 'wiki.html'];
const START = '<!-- importmap:start -->';
const END = '<!-- importmap:end -->';

export const readVersion = () => {
  const m = /const APP_VERSION\s*=\s*'([^']+)'/.exec(fs.readFileSync(path.join(ROOT, 'config/version.js'), 'utf8'));
  if (!m) throw new Error('config/version.js 讀不到 APP_VERSION');
  return m[1];
};

/* 去掉註解但保留字串：JSDoc 裡的 import('…') 型別參照不是真的 import，不能算進圖。
   逐字掃描才不會把字串裡的 "//"（https://…）當成註解。 */
const stripComments = (s) => {
  let out = '', i = 0;
  while (i < s.length) {
    const c = s[i], n = s[i + 1];
    if (c === '/' && n === '/') { while (i < s.length && s[i] !== '\n') i++; }
    else if (c === '/' && n === '*') { const e = s.indexOf('*/', i + 2); i = e < 0 ? s.length : e + 2; }
    else if (c === '"' || c === "'" || c === '`') {
      let j = i + 1;
      while (j < s.length && s[j] !== c) { if (s[j] === '\\') j++; if (c !== '`' && s[j] === '\n') break; j++; }
      out += s.slice(i, j + 1); i = j + 1;
    } else { out += c; i++; }
  }
  return out;
};

const SPEC_RES = [
  /(?:^|[;\s}])import\s*(?:[\w$*{][^'"`;]*?\sfrom\s*)?(['"])([^'"]+)\1/g, // import x from 'a'／import 'a'
  /(?:^|[;\s}])export\s*(?:\*|\{[^}]*\})(?:\s*as\s+[\w$]+)?\s*from\s*(['"])([^'"]+)\1/g, // export … from 'a'
  /\bimport\s*\(\s*(['"])([^'"]+)\1\s*\)/g, // import('a')
];
export const specifiers = (code) => {
  const text = stripComments(code), out = new Set();
  for (const re of SPEC_RES) for (const m of text.matchAll(re)) out.add(m[2]);
  return [...out];
};

/* 從入口走圖；回傳相對於 ROOT 的 posix 路徑集合（含入口）。
   非本機（http(s):、裸名稱）略過；本機但檔案不存在回報問題，免得 map 指向 404。 */
export const walkGraph = (entry) => {
  const seen = new Set(), problems = [];
  const visit = (rel) => {
    if (seen.has(rel)) return;
    seen.add(rel);
    const abs = path.join(ROOT, rel);
    if (!fs.existsSync(abs)) { problems.push(`找不到模組：${rel}`); return; }
    for (const spec of specifiers(fs.readFileSync(abs, 'utf8'))) {
      if (!/^\.\.?\//.test(spec)) continue;
      visit(path.posix.normalize(path.posix.join(path.posix.dirname(rel), spec.split('?')[0])));
    }
  };
  visit(entry);
  return { modules: seen, problems };
};

const MODULE_SCRIPT = /<script\b[^>]*type\s*=\s*["']module["'][^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>/g;
const isLocal = (u) => !/^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(u) && !/^[a-z][a-z0-9+.-]*:/i.test(u);
const norm = (u) => path.posix.normalize(u.split('?')[0].replace(/^\.\//, ''));

export const buildBlock = (html, version) => {
  const mods = new Set(), problems = [];
  const entries = [...html.matchAll(MODULE_SCRIPT)].map((m) => m[1]).filter(isLocal).map(norm);
  if (!entries.length) problems.push('找不到本機入口 <script type="module" src>');
  for (const e of entries) { const g = walkGraph(e); g.modules.forEach((m) => mods.add(m)); problems.push(...g.problems); }
  const imports = {};
  for (const m of [...mods].sort()) imports[`./${m}`] = `./${m}?v=${version}`;
  const json = JSON.stringify({ imports }, null, 2);
  return { block: `${START}\n<script type="importmap">\n${json}\n</script>\n${END}`, problems, count: mods.size };
};

/* 給 css <link> 與入口 <script src> 加／換 ?v=；外部網址不動 */
const stampAssets = (html, version) =>
  html
    .replace(/(<link\b[^>]*\brel\s*=\s*["']stylesheet["'][^>]*\bhref\s*=\s*["'])([^"']+)(["'])/g,
      (a, p, u, q) => (isLocal(u) ? `${p}${u.split('?')[0]}?v=${version}${q}` : a))
    .replace(/(<script\b[^>]*type\s*=\s*["']module["'][^>]*\bsrc\s*=\s*["'])([^"']+)(["'])/g,
      (a, p, u, q) => (isLocal(u) ? `${p}${u.split('?')[0]}?v=${version}${q}` : a));

export const stampHtml = (html, version) => {
  const { block, problems, count } = buildBlock(html, version);
  let out = html;
  const s = out.indexOf(START), e = out.indexOf(END);
  if (s >= 0 && e > s) out = out.slice(0, s) + block + out.slice(e + END.length);
  else {
    /* 第一次：放在 </head> 前，一定早於 body 裡的 module script（importmap 必須先於任何 module script） */
    if (!out.includes('</head>')) throw new Error('html 沒有 </head>');
    out = out.replace('</head>', `${block}\n</head>`);
  }
  return { html: stampAssets(out, version), problems, count };
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  /* --warn：給 npm run check 用。戳記是發版時才蓋，平常開發中過期很正常，所以只提醒、不擋（exit 0） */
  const warn = process.argv.includes('--warn');
  const check = warn || process.argv.includes('--check');
  const version = readVersion();
  let bad = 0;
  for (const page of PAGES) {
    const file = path.join(ROOT, page);
    const html = fs.readFileSync(file, 'utf8');
    const r = stampHtml(html, version);
    for (const p of r.problems) { console.log(`✗ ${page}：${p}`); bad++; }
    if (check) {
      if (!html.includes(START)) { console.log(`✗ ${page}：沒有 importmap 戳記（node tools/release/stamp.mjs）`); bad++; }
      else if (r.html !== html) {
        const old = /\?v=([\w.-]+)/.exec(html.slice(html.indexOf(START)));
        console.log(`✗ ${page}：戳記過期（現有 ${old ? old[1] : '?'}，APP_VERSION ${version}，或模組清單有變）`); bad++;
      } else console.log(`✓ ${page}：戳記 v${version}，${r.count} 個模組`);
    } else {
      if (r.html !== html) fs.writeFileSync(file, r.html);
      console.log(`${r.html !== html ? '已寫入' : '無變化'} ${page}：v${version}，${r.count} 個模組`);
    }
  }
  if (warn && bad) console.log('⚠ importmap 戳記不是最新（發版前請跑 npm run release:stamp；平常開發不擋）');
  process.exit(bad && !warn ? 1 : 0);
}
