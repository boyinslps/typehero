#!/usr/bin/env node
/* 改了某幾個檔，會牽動誰？輸出：依賴它的模組（含間接）、該跑的測試、相關文件、碰到的旗標與 Firestore 集合。
   為什麼測試／文件對應放 map.json：測試多半從畫面操作，光靠 import 看不出涵蓋誰；map.json 是人維護的「事實表」，
   新增模組或測試時補一行。
   用法：
     node tools/architecture/impact.mjs nw-data.js teacher/util.js
     node tools/architecture/impact.mjs --git            用 git diff（含未追蹤）的檔案清單
     node tools/architecture/impact.mjs --json …
   只報告，永遠 exit 0。 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ROOT, scan } from './dependency-scan.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const map = JSON.parse(fs.readFileSync(path.join(HERE, 'map.json'), 'utf8'));
const args = process.argv.slice(2);
let targets = args.filter(a => !a.startsWith('--')).map(f => path.relative(ROOT, path.resolve(f)).replace(/\\/g, '/'));
if (args.includes('--git')) {
  const out = execFileSync('git', ['status', '--porcelain'], { cwd: ROOT, encoding: 'utf8' });
  targets = out.split('\n').filter(Boolean).map(l => l.slice(3).replace(/^"|"$/g, ''));
}
if (!targets.length) { console.log('用法：node tools/architecture/impact.mjs <檔案…> | --git [--json]'); process.exit(0); }

const g = scan();
/* 反向依賴（含間接）。動態 import 也算：改了 tab-*.js 會影響 tabs.js。 */
const rev = {}; for (const e of g.edges) (rev[e.to] ||= new Set()).add(e.from);
const direct = new Set(), all = new Set();
for (const t of targets) {
  for (const d of rev[t] || []) direct.add(d);
  const q = [t];
  while (q.length) { const x = q.shift(); for (const d of rev[x] || []) if (!all.has(d) && d !== t) { all.add(d); q.push(d); } }
}
const known = t => !!g.nodes[t];
/* index.html、newworld.js 是樞紐：幾乎所有模組最後都會被它們 import，算進去會變成「全部都受影響」，沒有資訊量。
   所以間接影響不經過樞紐；只在備註提醒。 */
const HUBS = new Set(['index.html', 'app/main.js', 'newworld.js', 'app/nw.js', 'teacher/main.js', 'teacher/tabs.js']);
const touched = new Set([...targets, ...[...all].filter(f => !HUBS.has(f))]);

const testsDirect = new Set(), testsIndirect = new Set();
for (const [id, t] of Object.entries(map.tests)) {
  if (t.covers.some(c => targets.includes(c) || targets.some(x => c.endsWith('/') && x.startsWith(c)))) testsDirect.add(id);
  else if (t.covers.some(c => touched.has(c))) testsIndirect.add(id);
}
/* 非 js 檔的特殊對應 */
const notes = [];
if ([...all].some(f => HUBS.has(f)) && !targets.some(t => HUBS.has(t))) notes.push('最後會經過 ' + [...all].filter(f => HUBS.has(f)).join('、') + '（樞紐）：建議再跑一次冒煙 ' + (targets.every(t => t.startsWith('teacher/')) ? 't1（教師頁）' : 'nw1、nw28（進新世界、預設開放階段）'));
for (const t of targets) {
  if (t === 'firestore-rules.txt') notes.push('規則檔：必跑 tools/rules-test（npm test，145 條）；不要改欄位語意，貼規則前先備份');
  if (t.startsWith('tools/nw-sim/')) notes.push(`${t}：跑 tools/golden/check.sh 看黃金輸出有沒有變`);
  if (t.startsWith('tools/browser-test/mock/')) notes.push(`${t}：假 Firebase 變了，要全跑瀏覽器測試`);
  if (t === 'index.html' || t.startsWith('oldworld/') || t.startsWith('app/')) notes.push(`${t}：舊世界（oldworld/、app/main.js）有特徵測試 ow1、ow2；改完跑 seg0 nw3 nw3b nw6 nw33 ow1 ow2`);
  if (t === 'nw-data.js') notes.push('nw-data.js 被最多檔 import：改資料表或函式簽名後，跑全部測試＋ tools/golden/check.sh＋ validate-data.mjs');
  if (/^(nw-.*|newworld|pixel)\.js$/.test(t) || t.startsWith('teacher/') || t.startsWith('oldworld/') || t.startsWith('app/')) notes.push(`${t}：快取風險（R6）— 新增 export 先上線一版，下一版才讓別的檔 import；不要刪舊 export`);
}
const docs = new Set(), flags = new Set(), cols = new Set();
const mapKey = (obj, f) => Object.entries(obj).filter(([k]) => k === f || (k.endsWith('/') && f.startsWith(k))).flatMap(([, v]) => v);
for (const f of touched) { mapKey(map.docs, f).forEach(d => docs.add(d)); mapKey(map.collections, f).forEach(c => cols.add(c)); }
for (const f of targets) mapKey(map.docs, f).forEach(d => docs.add(d));
for (const [flag, v] of Object.entries(map.flags)) if (v.some(x => targets.includes(x))) flags.add(flag);
// 內文提到旗標名稱的檔也列出
for (const t of targets.filter(known)) {
  const src = fs.readFileSync(path.join(ROOT, t), 'utf8');
  for (const flag of Object.keys(map.flags)) if (new RegExp('\\b' + flag + '\\b').test(src)) flags.add(flag);
}
/* 文件裡提到檔名的也算（便宜的 grep） */
const mentioned = new Set();
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? (e.name === 'research' ? [] : walk(path.join(d, e.name))) : e.name.endsWith('.md') ? [path.join(d, e.name)] : []);
for (const md of walk(path.join(ROOT, 'docs'))) {
  const txt = fs.readFileSync(md, 'utf8');
  for (const t of targets) if (txt.includes('`' + t + '`') || txt.includes('`' + path.basename(t) + '`')) mentioned.add(path.relative(ROOT, md));
}

const res = {
  targets, unknownTargets: targets.filter(t => !known(t) && !t.startsWith('docs/') && !t.startsWith('tools/') && !t.endsWith('.txt') && !t.endsWith('.md')),
  directImporters: [...direct].sort(), allImporters: [...all].sort(),
  testsMustRun: [...testsDirect].sort(), testsAlsoAffected: [...testsIndirect].sort(),
  docs: [...docs].sort(), docsMentioning: [...mentioned].sort(), flags: [...flags].sort(), collections: [...cols].sort(), notes: [...new Set(notes)]
};

/* --fast（ROADMAP T-impact-fast）：一行可直接執行的 test_fast 指令。
   規則：純文件只 roadmap-check/docs-sync；規則檔跑 rules；data/config/nw-data 跑
   golden＋validate-data；map.json sims 對到的模擬器一併提示；共用核心才建議全套。 */
if (args.includes('--fast')) {
  const cmds = [], sims = new Set();
  const docsOnly = targets.every(t => t.endsWith('.md') || t.startsWith('docs/'));
  if (docsOnly) cmds.push('node tools/architecture/roadmap-check.mjs');
  if (targets.includes('firestore-rules.txt')) cmds.push('cd tools/rules-test && npm test');
  if (targets.some(t => t === 'nw-data.js' || t.startsWith('data/') || t.startsWith('config/')))
    cmds.push('bash tools/golden/check.sh', 'node tools/architecture/validate-data.mjs');
  for (const t of targets) mapKey(map.sims || {}, t).forEach(x => sims.add(x));
  const tests = new Set(res.testsMustRun);
  if (targets.includes('nw-data.js')) ['nw13', 'nw18', 'nw24'].forEach(x => tests.add(x));
  if (!docsOnly && tests.size) cmds.push('bash tools/run-tests.sh ' + [...tests].sort().join(' '));
  for (const sim of sims) cmds.push('node ' + sim);
  const full = targets.some(t => t.startsWith('tools/browser-test/mock/') || t === 'svc/save.js' || t === 'svc/fb.js' || t.startsWith('core/save/'));
  console.log('[test_fast] ' + (cmds.join(' && ') || 'npm run check'));
  console.log(full ? '要全套：改到共用核心（存檔／Firebase 轉接／假 Firebase）'
    : tests.size > 10 ? `不用全套；但挑到 ${tests.size} 支，照 WORKFLOW §4 人工挑真的碰到的`
    : '不用全套');
  process.exit(0);
}

if (args.includes('--json')) { console.log(JSON.stringify(res, null, 2)); process.exit(0); }
const L = (title, arr) => console.log(`${title}${arr.length ? '\n  ' + arr.join('\n  ') : '：（無）'}`);
console.log('[impact] 改動：' + targets.join('、'));
if (res.unknownTargets.length) console.log('  ？不在掃描範圍內（只掃根目錄與 teacher/ 的 js/html）：' + res.unknownTargets.join('、'));
L('直接 import 它的模組：', res.directImporters);
L('間接受影響（含上面）：', res.allImporters);
console.log('必跑的測試（直接涵蓋）：' + (res.testsMustRun.join(' ') || '（無）'));
console.log('也建議跑（涵蓋到受影響的模組）：' + (res.testsAlsoAffected.join(' ') || '（無）'));
/* 老師 2026-12-04：平常只測改過的區塊與直接連動的測試；間接那一串只在改了對外介面（export 名稱或簽名、存檔欄位）時才跑 */
console.log('跑法（平常）：bash tools/run-tests.sh ' + (res.testsMustRun.length ? res.testsMustRun.join(' ') : '（map.json 沒對應到，挑涵蓋這個畫面的測試）'));
if (res.testsAlsoAffected.length) console.log('改了對外介面才加跑：' + res.testsAlsoAffected.join(' '));
L('相關文件（map.json）：', res.docs);
L('文件裡提到它：', res.docsMentioning);
L('碰到的旗標：', res.flags);
L('可能碰到的 Firestore 集合：', res.collections);
L('注意：', res.notes);
