#!/usr/bin/env node
/* 產生 docs/architecture/MODULE-INDEX.md（每個原始檔一張「卡」：說明、export、import、被誰用、測試）。
   為什麼用腳本產生：手寫的索引一改檔就過期，AI 又最依賴它；說明取自檔頭註解、關係取自 dependency-scan、
   測試取自 map.json 與 tools/unit，所以只要檔頭有寫為什麼，索引就跟著對。
   用法：
     node tools/architecture/module-index.mjs            重新寫入 MODULE-INDEX.md
     node tools/architecture/module-index.mjs --check    與已提交的檔不同就 exit 1（npm run docs:index -- --check）
     node tools/architecture/module-index.mjs --missing  只列缺檔頭說明的檔 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT, scan, listSources } from './dependency-scan.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ROOT, 'docs/architecture/MODULE-INDEX.md');
const MISSING = '（缺說明）';

/* 檔頭：第一個 slash-star 區塊，或開頭連續的 // 行（略過 shebang）。html 取第一個 <!-- -->。 */
export function headerOf(file, root = ROOT) {
  let s = fs.readFileSync(path.join(root, file), 'utf8').replace(/^#!.*\n/, '').trimStart();
  let m;
  if (file.endsWith('.html')) { m = /<!--([\s\S]*?)-->/.exec(s); return m ? clean(m[1]) : ''; }
  if (s.startsWith('/*')) { m = /^\/\*+([\s\S]*?)\*\//.exec(s); return m ? clean(m[1]) : ''; }
  if (s.startsWith('//')) return clean(s.split('\n').filter(l => /^\s*\/\//.test(l)).map(l => l.replace(/^\s*\/\/+/, '')).join(' ').slice(0, 2000));
  /* 有些檔先 import 才寫說明：略過開頭的 import 陳述式（含多行）後，再找第一個區塊註解 */
  const rest = s.replace(/^(?:\s*import\b[^;]*?from\s*['"][^'"]+['"];?[^\n]*\n|\s*import\s*['"][^'"]+['"];?[^\n]*\n)+/, '').trimStart();
  if (rest !== s) { if (rest.startsWith('/*')) { m = /^\/\*+([\s\S]*?)\*\//.exec(rest); return m ? clean(m[1]) : ''; } if (rest.startsWith('//')) return clean(rest.split('\n').filter(l => /^\s*\/\//.test(l)).map(l => l.replace(/^\s*\/\/+/, '')).join(' ')); }
  /* 轉接檔：export 行尾的 // 註解 */
  m = /^export\b[^\n]*?\/\/(.*)$/m.exec(s);
  return m ? clean(m[1]) : '';
}
function clean(t) {
  t = t.replace(/\n\s*\*/g, '\n').replace(/\s+/g, ' ').trim();
  if (t.length <= 170) return t;
  /* 在句點處斷，沒有就硬切；索引是導覽，細節請開檔 */
  const cut = t.slice(0, 170), i = Math.max(cut.lastIndexOf('。'), cut.lastIndexOf('；'));
  return (i > 60 ? cut.slice(0, i + 1) : cut) + '…';
}

export function layerOf(f) {
  if (f.endsWith('.html')) return '入口 html';
  if (!f.includes('/')) return '根目錄轉接檔（舊檔名）';
  const [a, b] = f.split('/');
  return a === 'core' ? 'core/' + b : a;
}
const LAYER_ORDER = ['入口 html', 'config', 'data', 'core/board', 'core/combat', 'core/economy', 'core/gear', 'core/progress', 'core/ranking', 'core/save', 'core/util', 'svc', 'art', 'oldworld', 'app', 'screens', 'teacher', '根目錄轉接檔（舊檔名）'];
const LAYER_NOTE = {
  '入口 html': '殼；邏輯在 app/main.js 與 teacher/main.js',
  config: '旗標、階段、Firebase 設定、版本號（不 import 別層）',
  data: '資料表與 schema（不 import 別層，除 config/ 與 data/）',
  svc: '外部世界的唯一出入口：Firebase、路徑、存檔、時間、延遲載入',
  art: '像素美術（PX）與 px-* UI 元件',
  oldworld: '舊世界（個人戰績、排行、天賦、舊控制台）',
  app: '啟動與新世界主控（ctx、store、reward）',
  screens: '新世界各畫面（每檔 ≤400 行，除 battle／village／preview）',
  teacher: '教師頁',
  '根目錄轉接檔（舊檔名）': '只做 re-export，讓舊 import 路徑與快取裡的舊檔不壞（R6）；新程式不要 import 這些',
};

const cell = s => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
const short = (arr, n) => arr.length <= n ? arr.join('、') : arr.slice(0, n).join('、') + `…（共 ${arr.length}）`;

export function build(root = ROOT) {
  const g = scan(root);
  const map = JSON.parse(fs.readFileSync(path.join(HERE, 'map.json'), 'utf8'));
  const unitDir = path.join(root, 'tools/unit');
  /* 排序：readdirSync 的順序跟著作業系統走，不排的話 Windows 與 Linux 產生的索引會來回翻，check 在一邊過、另一邊不過。 */
  const units = fs.existsSync(unitDir) ? fs.readdirSync(unitDir).filter(f => f.endsWith('.mjs')).sort().map(f => ({ f, text: fs.readFileSync(path.join(unitDir, f), 'utf8') })) : [];
  const files = listSources(root);
  const byLayer = {};
  const missing = [];
  for (const f of files) (byLayer[layerOf(f)] ||= []).push(f);
  const layers = [...LAYER_ORDER.filter(l => byLayer[l]), ...Object.keys(byLayer).filter(l => !LAYER_ORDER.includes(l))];
  const L = [];
  L.push('# 模組索引（自動產生，不要手改）', '');
  L.push(`> 由 \`node tools/architecture/module-index.mjs\`（\`npm run docs:index\`）從檔頭註解、實際 import／export、\`tools/architecture/map.json\` 產生；共 ${files.length} 個檔。`);
  L.push('> 改了檔就重跑一次；`npm run docs:index -- --check` 會在索引過期時失敗。**說明不對，請改該檔的檔頭註解，不要改這份。**');
  L.push('> 用法：先在這裡找職責，只開列出的檔；大檔不要整個讀，用 `grep -n` 找函式。改完用 `node tools/architecture/impact.mjs <檔>` 查該跑的測試。', '');
  L.push('目錄：' + layers.map(l => `[${l}](#${anchor(l)})`).join('　'), '');
  for (const layer of layers) {
    L.push(`## ${layer}`, '');
    if (LAYER_NOTE[layer]) L.push(`> ${LAYER_NOTE[layer]}`, '');
    L.push('| 檔 | 行 | 說明（檔頭） | 對外 export | import | 被誰用 | 測試 |', '|---|---|---|---|---|---|---|');
    for (const f of byLayer[layer]) {
      const n = g.nodes[f];
      const head = headerOf(f, root);
      if (!head) missing.push(f);
      const imps = [...new Set(n.imports.map(i => i.to))].filter(t => g.nodes[t]);
      const bt = Object.entries(map.tests).filter(([, t]) => t.covers.some(c => c === f || (c.endsWith('/') && f.startsWith(c)))).map(([id]) => id);
      const ut = units.filter(u => u.text.includes(f)).map(u => u.f.replace(/\.test\.mjs$/, '').replace(/\.mjs$/, ''));
      const tests = [bt.length ? short(bt, 6) : '', ut.length ? 'unit:' + short(ut, 4) : ''].filter(Boolean).join('；') || '—';
      L.push(`| \`${f}\` | ${n.lines} | ${cell(head || MISSING)} | ${cell(n.exports.length ? short(n.exports, 8) : '—')} | ${cell(imps.length ? short(imps, 6) : '—')} | ${cell(n.importedBy.length ? short([...n.importedBy].sort(), 5) : '—')} | ${cell(tests)} |`);
    }
    L.push('');
  }
  return { text: L.join('\n').replace(/\n+$/, '\n'), missing };
}
const anchor = l => l.toLowerCase().replace(/[^\p{L}\p{N}\- ]/gu, '').replace(/ /g, '-');

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { text, missing } = build();
  const args = process.argv.slice(2);
  if (args.includes('--missing')) { console.log(missing.join('\n')); process.exit(0); }
  if (args.includes('--check')) {
    const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
    if (cur !== text) { console.error('MODULE-INDEX.md 過期了：請跑 npm run docs:index 並提交'); process.exit(1); }
    console.log(`MODULE-INDEX.md 是最新的（缺說明 ${missing.length} 個）`);
  } else {
    fs.writeFileSync(OUT, text);
    console.log(`已寫入 ${path.relative(ROOT, OUT)}（${text.split('\n').length} 行；缺說明 ${missing.length} 個）`);
  }
}
