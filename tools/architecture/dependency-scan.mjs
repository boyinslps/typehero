#!/usr/bin/env node
/* 掃根目錄與 teacher/ 的 import／export，輸出相依圖、循環、反向依賴。
   為什麼不用 npm 套件：開發端也要零建置（ADR-001），只靠 node 內建。
   用法：
     node tools/architecture/dependency-scan.mjs            文字摘要
     node tools/architecture/dependency-scan.mjs --json     完整 JSON（節點、邊、循環、exports）
     node tools/architecture/dependency-scan.mjs --mermaid  Mermaid 圖
   只報告，永遠 exit 0（除非加 --strict 且發現循環）。 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = process.env.TYPEHERO_ROOT ? path.resolve(process.env.TYPEHERO_ROOT) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

/* 被掃的檔：根目錄 *.js、teacher/、config/、data/、svc/、oldworld/、app/、screens/、core/ 各子資料夾底下的 *.js、兩個 html 的 inline module。tools/ 與 assets/ 不算遊戲程式。 */
export function listSources(root = ROOT) {
  const out = [];
  for (const f of fs.readdirSync(root).sort()) if (f.endsWith('.js') || f === 'index.html' || f === 'teacher.html') out.push(f);
  /* 搬出大檔的新資料夾都要掃，不然循環與越層 import 看不到 */
  for (const dir of ['teacher', 'config', 'data', 'data/schema', 'svc', 'oldworld', 'app', 'screens', ...(fs.existsSync(path.join(root, 'core')) ? fs.readdirSync(path.join(root, 'core'), { withFileTypes: true }) : []).filter(e => e.isDirectory()).map(e => 'core/' + e.name)]) {
    const d = path.join(root, dir);
    if (fs.existsSync(d)) for (const f of fs.readdirSync(d).sort()) if (f.endsWith('.js') && fs.statSync(path.join(d, f)).isFile()) out.push(dir + '/' + f);
  }
  return out;
}

function stripComments(src) {
  // 保守去除：只去掉整行註解與區塊註解，避免把字串裡的 // 當註解（例如 https://）。
  // 區塊與行註解放在同一個 regex 由左到右比對：行註解裡常有 `assets/banks/*.json` 這種 `/*`，
  // 分兩步做的話會從那裡開始吃到下一個 `*/`，把後面的 export 全吃掉（舊世界拆檔時踩到）。
  return src.replace(/\/\*[\s\S]*?\*\/|(?<![:'"\w/\\])\/\/.*$/gm, m => m.replace(/[^\n]/g, ' '));
}

function moduleText(file, src) {
  if (!file.endsWith('.html')) return src;
  const parts = [];
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(src))) {
    if (!/type\s*=\s*["']module["']/.test(m[1])) continue;
    parts.push(m[2]);
    const s = /\bsrc\s*=\s*["']([^"']+)["']/.exec(m[1]);
    if (s) parts.push(`import '${/^(\.|https?:)/.test(s[1]) ? s[1] : './' + s[1]}';`);   // <script type="module" src> 等同一條 import
  }
  return parts.join('\n');
}

export function parseFile(root, file) {
  const raw = fs.readFileSync(path.join(root, file), 'utf8');
  const text = stripComments(moduleText(file, raw));
  const imports = [];   // { to, kind:'static'|'dynamic', names:[] }
  const exports = new Set();
  const reImp = /(?:^|[\n;])\s*import\s+(?:([\s\S]*?)\s+from\s+)?['"]([^'"]+)['"]/g;
  let m;
  while ((m = reImp.exec(text))) {
    if (m[1] && /^[^'"`]*$/.test(m[1]) === false) continue;
    imports.push({ to: m[2], kind: 'static', names: namesOf(m[1]) });
  }
  const reExpFrom = /(?:^|[\n;])\s*export\s+(\*(?:\s+as\s+\w+)?|\{[\s\S]*?\})\s*from\s*['"]([^'"]+)['"]/g;
  while ((m = reExpFrom.exec(text))) {
    imports.push({ to: m[2], kind: 'static', names: m[1].startsWith('*') ? ['*'] : namesOf(m[1]), reexport: true });
    if (m[1].startsWith('{')) for (const n of exportedNames(m[1])) exports.add(n);
    else exports.add(m[1]);
  }
  const reDyn = /\bimport\(\s*['"]([^'"]+)['"]\s*\)/g;
  while ((m = reDyn.exec(text))) imports.push({ to: m[1], kind: 'dynamic', names: [] });
  const reDecl = /(?:^|[\n;])\s*export\s+(?:async\s+)?(?:function\*?|class|const|let|var)\s+([A-Za-z_$][\w$]*)/g;
  while ((m = reDecl.exec(text))) exports.add(m[1]);
  const reList = /(?:^|[\n;])\s*export\s*(\{[\s\S]*?\})\s*(?!from)(?:;|\n)/g;
  while ((m = reList.exec(text))) {
    if (/^\s*from\b/.test(text.slice(m.index + m[0].length))) continue;
    for (const n of exportedNames(m[1])) exports.add(n);
  }
  if (/(?:^|[\n;])\s*export\s+default\b/.test(text)) exports.add('default');
  return { imports, exports: [...exports].sort(), lines: raw.split('\n').length };
}

function namesOf(clause) {
  if (!clause) return [];
  const names = [];
  const brace = /\{([\s\S]*?)\}/.exec(clause);
  if (brace) for (const p of brace[1].split(',')) { const n = p.trim().split(/\s+as\s+/)[0].trim(); if (n) names.push(n); }
  const rest = clause.replace(/\{[\s\S]*?\}/, '').replace(/,/g, ' ').trim();
  if (rest.startsWith('* as')) names.push('*');
  else if (rest) names.push('default');
  return names;
}
function exportedNames(braces) {
  return braces.replace(/[{}]/g, '').split(',').map(p => p.trim().split(/\s+as\s+/).pop().trim()).filter(Boolean);
}

function resolve(from, spec) {
  if (!spec.startsWith('.')) return null;          // CDN 與外部網址不是專案模組
  spec = spec.replace(/[?#].*$/, '');               // 發版版本戳 ?v= 只是快取用，指的還是同一個檔
  return path.posix.normalize(path.posix.join(path.posix.dirname(from), spec));
}

export function scan(root = ROOT) {
  const files = listSources(root);
  const nodes = {}, edges = [];
  for (const f of files) {
    const p = parseFile(root, f);
    nodes[f] = { file: f, lines: p.lines, exports: p.exports, imports: [], importedBy: [] };
    for (const i of p.imports) {
      const to = resolve(f, i.to);
      if (!to) continue;
      edges.push({ from: f, to, kind: i.kind, names: i.names, missing: !fs.existsSync(path.join(root, to)) });
    }
  }
  for (const e of edges) {
    if (nodes[e.from]) nodes[e.from].imports.push({ to: e.to, kind: e.kind, names: e.names });
    if (nodes[e.to] && !nodes[e.to].importedBy.includes(e.from)) nodes[e.to].importedBy.push(e.from);
  }
  return { nodes, edges, cycles: findCycles(nodes, edges), broken: brokenNames(nodes, edges) };
}

/* 匯入的名字在對方沒有 export：快取混搭或改名漏改時整頁會壞，所以值得報。 */
function brokenNames(nodes, edges) {
  const out = [];
  for (const e of edges) {
    if (e.missing) { out.push({ from: e.from, to: e.to, name: '(檔案不存在)' }); continue; }
    const t = nodes[e.to]; if (!t) continue;
    const star = t.exports.some(x => x === '*');
    for (const n of e.names) if (n !== '*' && n !== 'default' && !star && !t.exports.includes(n)) out.push({ from: e.from, to: e.to, name: n });
  }
  return out;
}

/* Tarjan 強連通；大小 > 1 或自指才算循環。靜態與動態一起算（TARGET-ARCHITECTURE §3）。 */
function findCycles(nodes, edges) {
  const adj = {}; for (const f of Object.keys(nodes)) adj[f] = [];
  for (const e of edges) if (adj[e.from] && nodes[e.to]) adj[e.from].push(e.to);
  let idx = 0; const st = [], on = new Set(), index = {}, low = {}, res = [];
  const go = v => {
    index[v] = low[v] = idx++; st.push(v); on.add(v);
    for (const w of adj[v]) {
      if (index[w] === undefined) { go(w); low[v] = Math.min(low[v], low[w]); }
      else if (on.has(w)) low[v] = Math.min(low[v], index[w]);
    }
    if (low[v] === index[v]) {
      const comp = []; let w;
      do { w = st.pop(); on.delete(w); comp.push(w); } while (w !== v);
      if (comp.length > 1 || adj[v].includes(v)) res.push(comp.sort());
    }
  };
  for (const v of Object.keys(nodes)) if (index[v] === undefined) go(v);
  return res;
}

export function mermaid(g) {
  const id = f => f.replace(/[^\w]/g, '_');
  const lines = ['graph LR'];
  const groups = { 'teacher': [], '': [] };
  for (const f of Object.keys(g.nodes)) (f.startsWith('teacher/') ? groups.teacher : groups['']).push(f);
  lines.push('  subgraph 學生端'); for (const f of groups['']) lines.push(`    ${id(f)}["${f}"]`); lines.push('  end');
  lines.push('  subgraph 教師端'); for (const f of groups.teacher) lines.push(`    ${id(f)}["${f}"]`); lines.push('  end');
  const seen = new Set();
  for (const e of g.edges) {
    if (!g.nodes[e.to]) continue;
    const k = e.from + '>' + e.to + e.kind; if (seen.has(k)) continue; seen.add(k);
    lines.push(`  ${id(e.from)} ${e.kind === 'dynamic' ? '-.->' : '-->'} ${id(e.to)}`);
  }
  return lines.join('\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const g = scan();
  const a = process.argv.slice(2);
  if (a.includes('--json')) console.log(JSON.stringify(g, null, 2));
  else if (a.includes('--mermaid')) console.log(mermaid(g));
  else {
    const stat = g.edges.filter(e => e.kind === 'static').length, dyn = g.edges.length - stat;
    console.log(`[dependency-scan] 檔案 ${Object.keys(g.nodes).length} 個；相依 ${stat} 條靜態＋${dyn} 條動態`);
    console.log(`[dependency-scan] 循環依賴：${g.cycles.length}`);
    for (const c of g.cycles) console.log('  ↻ ' + c.join(' ⇄ '));
    console.log(`[dependency-scan] import 了不存在的名字或檔案：${g.broken.length}`);
    for (const b of g.broken) console.log(`  ✗ ${b.from} → ${b.to} 沒有 ${b.name}`);
    const top = Object.values(g.nodes).sort((x, y) => y.importedBy.length - x.importedBy.length).slice(0, 5);
    console.log('[dependency-scan] 被最多檔 import：' + top.map(n => `${n.file}(${n.importedBy.length})`).join('、'));
  }
  if (a.includes('--strict') && g.cycles.length) process.exit(1);
}
