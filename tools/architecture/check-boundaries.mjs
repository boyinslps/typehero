#!/usr/bin/env node
/* 依 docs/architecture/TARGET-ARCHITECTURE.md §3 的規則檢查「現況」，只報告、不讓測試失敗。
   做法：現況已經不符合目標規則的地方，記在 baseline.json（＝先允許清單）；之後只要「超過 baseline」就算新增違規並警告。
   這樣 P2～P6 搬家時，違規只會減少（棘輪）。baseline 變少是好事：用 --update-baseline 重存。
   用法：
     node tools/architecture/check-boundaries.mjs                  報告（永遠 exit 0）
     node tools/architecture/check-boundaries.mjs --strict         有新增違規就 exit 1（P2 起才會用）
     node tools/architecture/check-boundaries.mjs --update-baseline  把現況存成新的允許清單
     node tools/architecture/check-boundaries.mjs --json */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT, scan, listSources } from './dependency-scan.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BASELINE = path.join(HERE, 'baseline.json');
const a = process.argv.slice(2);

/* 現況分層（TARGET §1 的「現在在哪一層」）。數字越小越底層：只能 import 同層或更底層。 */
/* oldworld/fb.js、teacher/fb.js：F 包起只是 svc/fb.js 的薄轉接（保留匯出名字給 app/nw-bridge.js 與教師頁），同樣只能 re-export svc/config */
const SHIMS = new Set(['nw-data.js', 'nw-board-rot.js', 'nw-elite.js', 'nw-side.js', 'nw-events.js', 'oldworld/fb.js', 'teacher/fb.js']);
/* 工作包 G：根目錄舊檔名轉接檔，re-export screens/、app/（畫面層）。位置跟畫面層同層，才能 re-export 它們；
   學生端 index.html 與 teacher/nw.js 照舊從這些舊檔名 import（R6） */
const SCREEN_SHIMS = new Set(['newworld.js', 'nw-village.js', 'nw-board.js', 'nw-battle.js', 'nw-forge.js', 'nw-shop.js', 'nw-rank.js', 'nw-academy.js', 'nw-notice.js', 'nw-preview.js']);
/* teacher/ 底下的舊檔名轉接檔：直接 re-export core/，不算「教師頁繞過 teacher/nw.js」 */
const TEACHER_SHIMS = new Set(['teacher/rank-calc.js', 'teacher/bug-calc.js', 'teacher/ev-calc.js']);
const LAYER = f => {
  if (f.startsWith('config/')) return { name: 'config', n: -1 };
  if (f.startsWith('data/')) return { name: 'data', n: 0 };
  if (f.startsWith('core/')) return { name: 'core', n: 1 };
  if (f.startsWith('svc/')) return { name: 'svc', n: 2 };
  /* 舊檔名的轉接檔（export … from core/、svc/、data/）：路徑為了 R6 保留，位置跟 svc 同層，才能 re-export 它們 */
  if (SHIMS.has(f)) return { name: 'shim', n: 2 };
  if (f === 'nw-access.js') return { name: 'core', n: 1 };
  if (['teacher/rank-calc.js', 'teacher/ev-calc.js', 'teacher/bug-calc.js', 'teacher/ids.js', 'teacher/export-speed.js'].includes(f)) return { name: 'tcore', n: 1 };
  if (['pixel.js', 'nw-ui.js'].includes(f)) return { name: 'art', n: 1 };
  if (f === 'index.html' || f === 'teacher.html' || f.startsWith('app/')) return { name: 'shell', n: 4 };
  if (f.startsWith('teacher/')) return { name: 'teacher', n: 3 };
  if (SCREEN_SHIMS.has(f)) return { name: 'shim', n: 3 };
  /* app/ 是新世界控制器、screens/ 是各畫面；兩者同層（app 組裝 screens，screens 只准用 app/ctx.js 的型別，見下面的專屬規則） */
  if (f.startsWith('app/') || f.startsWith('screens/')) return { name: f.startsWith('app/') ? 'app' : 'screens', n: 3 };
  return { name: 'screens', n: 2 };
};
/* 這幾層是「純邏輯」候選，目標是之後搬進 core/：不該碰瀏覽器全域或 Firestore。 */
const PURE_FILES = new Set(['nw-data.js', 'nw-board-rot.js', 'nw-elite.js', 'nw-side.js', 'teacher/rank-calc.js', 'teacher/ev-calc.js', 'teacher/bug-calc.js']);
/* data/ 全是純資料（config/flags.js 是唯一讀 window 的地方，不算）；core/ 是純邏輯 */
const PURE = { has: f => PURE_FILES.has(f) || f.startsWith('data/') || f.startsWith('core/') };
/* core/ 的硬規則（不走 baseline，一律要 0）：不碰瀏覽器全域、不寫 'mg_ 字串、不直接呼叫 Firestore、不呼叫 Date.now()。
   Date.now() 唯一允許的寫法是「函式參數的預設值」（now = Date.now()），讓呼叫端與測試能傳固定時間，行為與原本相同。
   delete x.y 不在硬規則內（搬家要逐字，行為不能變），照 baseline 棘輪只准減不准增。
   例外清單：檔 → { 規則: 允許幾處 }，每一條都要寫理由。 */
const CORE_HARD = ['envAccess', 'dateNow', 'mgStrings', 'firestoreCalls'];
const CORE_ALLOW = {
  /* normalizeState 與 updateBoards 兩句「顯示給老師看的警告文字」，字串裡提到文件名；不是讀寫集合 */
  'core/ranking/rank-calc.js': { mgStrings: 2 }
};
const DATE_NOW_DEFAULT = /[(,]\s*[A-Za-z_$][\w$]*\s*=\s*Date\.now\(\)/g;
/* 學生端不能 import teacher/ 的例外（R8：已知，P6 解除） */
const STUDENT_TO_TEACHER_OK = new Set(['oldworld/admin.js>teacher/rank-io.js']);

const strip = s => s.replace(/\/\*[\s\S]*?\*\/|(?<![:'"\w/\\])\/\/.*$/gm, m => m.replace(/[^\n]/g, ' '));   // 同一個 regex 由左到右，行註解裡的 /* 不會誤開區塊註解
const count = (t, re) => (t.match(re) || []).length;
const METRICS = {
  firestoreCalls: [/\b(?:setDoc|getDoc|getDocs|writeBatch|updateDoc|deleteDoc|addDoc|onSnapshot|runTransaction)\s*\(/g, '只有 svc/ 可以直接呼叫 Firestore'],
  mgStrings: [/['"`]mg_/g, '只有 svc/ 可以寫 mg_* 集合名'],
  envAccess: [/\b(?:window|document|localStorage|sessionStorage|location)\b|\bfetch\s*\(/g, '純邏輯不碰瀏覽器全域（時間與環境由參數傳入）'],
  dateNow: [/\bDate\.now\s*\(/g, '純邏輯不呼叫 Date.now()（時間由參數傳入）'],
  deleteKey: [/\bdelete\s+[A-Za-z_$][\w$]*(?:\.[\w$]+|\[[^\]]+\])+/g, '刪鍵陷阱：merge 寫入不會把刪除傳到雲端（歸 0 不刪，或送 deleteField()）'],
  sdkImport: [/firebasejs\//g, '只有 svc/fb.js 可以 import Firebase SDK（網址 gstatic.com/firebasejs）'],
  flagReads: [/\bwindow\.__[A-Za-z0-9_]+__/g, '測試旗標只在一處讀（目標：config/flags.js）']
};
const PURE_ONLY = new Set(['envAccess', 'dateNow']);   // 這兩項只對純邏輯檔計算
/* 這幾項「svc/ 才是正確的家」：svc/ 裡不算違規，其他地方照 baseline 棘輪（G 包拆完的畫面檔搬完呼叫點後歸零）；sdkImport 在 svc/ 以外一律 0，不走 baseline */
const SVC_HOME = new Set(['firestoreCalls', 'mgStrings', 'sdkImport']);
const SDK_HARD_ZERO = true;

const g = scan();
const files = listSources();
const cur = { lines: {}, metrics: {}, edges: [], cycles: [] };
for (const f of files) {
  const raw = fs.readFileSync(path.join(ROOT, f), 'utf8');
  const t = strip(raw);
  /* importmap 區塊是 stamp.mjs 產生的，模組越多越長，不算手寫程式的行數 */
  cur.lines[f] = raw.replace(/<!-- importmap:start -->[\s\S]*?<!-- importmap:end -->/, '').split('\n').length;
  const m = {};
  for (const [k, [re]] of Object.entries(METRICS)) {
    if (PURE_ONLY.has(k) && !PURE.has(f)) continue;
    if (SVC_HOME.has(k) && f.startsWith('svc/')) continue;
    // firestoreCalls／mgStrings／deleteKey 的目標是「不在 svc／core 之外出現」，現況都算
    let n = count(t, re);
    if (k === 'dateNow' && f.startsWith('core/')) n -= count(t, DATE_NOW_DEFAULT);   // 預設參數的寫法不算
    if (n) m[k] = n;
  }
  if (Object.keys(m).length) cur.metrics[f] = m;
}
/* 只有「新增的違規」需要靠邊界：import 方向 */
cur.cycles = g.cycles.map(c => c.join(' ⇄ '));
const dirViolations = [];
for (const e of g.edges) {
  if (!g.nodes[e.to]) continue;
  const key = e.from + '>' + e.to;
  const L1 = LAYER(e.from), L2 = LAYER(e.to);
  if (!e.from.startsWith('teacher/') && e.from !== 'teacher.html' && e.to.startsWith('teacher/') && !STUDENT_TO_TEACHER_OK.has(key)) dirViolations.push({ key, why: '學生端 import 了 teacher/' });
  else if (L2.n > L1.n && L1.name !== 'shell') dirViolations.push({ key, why: `${L1.name} 往上 import ${L2.name}` });
  else if (L1.name === 'art' && L2.name !== 'data' && L1.n === L2.n && e.from !== e.to) dirViolations.push({ key, why: 'art 只能依賴 data' });
  if (e.from.startsWith('teacher/') && !e.to.startsWith('teacher/') && !/^(config|data|svc)\//.test(e.to) && !['teacher/nw.js'].includes(e.from) && !TEACHER_SHIMS.has(e.from)) dirViolations.push({ key, why: '教師頁應只透過 teacher/nw.js 取學生端程式（唯一入口）' });
  /* config/ 只能 import config/；data/ 只能 import data/、config/（資料表不依賴任何函式或畫面）；nw-data.js 只能拿 config/、data/ */
  if (e.from.startsWith('config/') && !e.to.startsWith('config/')) dirViolations.push({ key, why: 'config/ 只能 import config/' });
  if (e.from.startsWith('data/') && !/^(config|data)\//.test(e.to)) dirViolations.push({ key, why: 'data/ 只能 import data/、config/' });
  /* core/ 只能 import core/、data/、config/（不能反向拿 svc、舊轉接檔、畫面） */
  if (e.from.startsWith('core/') && !/^(config|data|core)\//.test(e.to)) dirViolations.push({ key, why: 'core/ 只能 import core/、data/、config/' });
  /* screens/ 不准 import app/（靠 X 這個 context 物件傳進來；app/ctx.js 只有 JSDoc 型別，不用 import）。core/ 不准 import screens/、app/ 已由 core 規則擋 */
  if (e.from.startsWith('screens/') && e.to.startsWith('app/') && e.to !== 'app/ctx.js') dirViolations.push({ key, why: 'screens/ 只能用 app/ctx.js 的型別，不能 import app/ 其他檔' });
  if (SCREEN_SHIMS.has(e.from) && !/^(screens|app)\//.test(e.to)) dirViolations.push({ key, why: '畫面轉接檔只能 re-export screens/、app/' });
  /* 轉接檔只能 re-export 新位置，不放自己的邏輯依賴別的舊檔 */
  if (SHIMS.has(e.from) && !/^(config|data|core|svc)\//.test(e.to)) dirViolations.push({ key, why: '轉接檔只能 re-export config/、data/、core/、svc/' });
  if (e.from.startsWith('svc/') && !/^(config|data|core|svc)\//.test(e.to) && e.to !== 'svc/lazy.js') dirViolations.push({ key, why: 'svc/ 只能 import svc/、core/、data/、config/' });
}
cur.edges = [...new Set(dirViolations.map(v => v.key))].sort();
const whyOf = Object.fromEntries(dirViolations.map(v => [v.key, v.why]));

if (a.includes('--update-baseline')) {
  fs.writeFileSync(BASELINE, JSON.stringify({ note: '現況允許清單；數字只准下降。由 check-boundaries.mjs --update-baseline 產生。', commit: 'f086e3d+', ...cur }, null, 2) + '\n');
  console.log('[check-boundaries] 已更新 ' + path.relative(ROOT, BASELINE));
  process.exit(0);
}
if (!fs.existsSync(BASELINE)) { console.log('[check-boundaries] 沒有 baseline.json；先執行 --update-baseline'); process.exit(0); }
const base = JSON.parse(fs.readFileSync(BASELINE, 'utf8'));

const fresh = [];    // 新增違規
const known = {};    // 現況（已允許）統計
const add = (kind, file, msg) => fresh.push({ kind, file, msg });
for (const f of Object.keys(cur.lines)) if (f.startsWith('core/')) {
  const m = cur.metrics[f] || {};
  for (const k of CORE_HARD) { const ok = (CORE_ALLOW[f] || {})[k] || 0; if ((m[k] || 0) > ok) add('core', f, `core/ 不准有 ${METRICS[k][1]}：${m[k]} 處（允許 ${ok}）`); }
  if (cur.lines[f] > 400) add('lines', f, `core/ 每檔 ≤ 400 行，現在 ${cur.lines[f]} 行`);
}
/* 版本紀錄與公告每次發版都在最前面加一筆、舊的不刪（ANNOUNCEMENT-GUIDE），本來就只會變長，不套行數棘輪。
   oldworld/banks.js 是題庫資料（一題一行，跟 assets/banks 同步），加題就會變長；老師 2026-12-09 同意不套 600 行與棘輪 */
const APPEND_ONLY = new Set(['data/versions.js', 'data/notices.js', 'oldworld/banks.js']);
for (const [f, n] of Object.entries(cur.lines)) {
  if (APPEND_ONLY.has(f)) continue;
  const b = base.lines[f];
  if (b === undefined) { const cap = /^(oldworld|screens)\//.test(f) ? 600 : 400; if (n > cap) add('lines', f, `新檔 ${n} 行，超過 ${cap} 行上限`); }   // 舊世界與畫面 600、其餘 400（REBUILD-PLAN 工作包 I）
  else if (n > b) add('lines', f, `行數 ${b} → ${n}（舊大檔只減不增）`);
}
for (const [f, m] of Object.entries(cur.metrics)) for (const [k, n] of Object.entries(m)) {
  const b = k === 'sdkImport' && SDK_HARD_ZERO ? 0 : ((base.metrics[f] || {})[k] || 0);
  if (n > b) add(k, f, `${METRICS[k][1]}：${b} → ${n}`);
  known[k] = (known[k] || 0) + Math.min(n, b);
}
for (const e of cur.edges) if (!base.edges.includes(e)) add('import', e, whyOf[e]);
/* 舊世界拆成 oldworld/* 之後，戰鬥／畫面／存檔互相呼叫形成一圈（原本在同一個檔案裡看不出來）；這一圈先列入 baseline，之後只准拆小不准新增 */
for (const c of g.cycles) { const k = c.join(' ⇄ '); if (!(base.cycles || []).includes(k)) add('cycle', k, '循環依賴'); }
for (const b of g.broken) add('import-name', b.from, `import 了 ${b.to} 沒有的 ${b.name}`);
const newFiles = Object.keys(cur.lines).filter(f => base.lines[f] === undefined);

if (a.includes('--json')) console.log(JSON.stringify({ known, knownEdges: cur.edges.length, fresh }, null, 2));
else {
  const kn = Object.entries(known).map(([k, n]) => `${k} ${n}`).join('、');
  const knownTotal = Object.values(known).reduce((s, n) => s + n, 0) + cur.edges.length;
  console.log(`[check-boundaries] 現況不符目標規則（已列入 baseline，不算新增）：${knownTotal} 處；越層 import ${cur.edges.length} 條；${kn}`);
  for (const e of cur.edges) console.log(`  ・ import ${e}（${whyOf[e]}）`);
  console.log(`[check-boundaries] 新增違規：${fresh.length}` + (newFiles.length ? `（新檔 ${newFiles.length} 個：${newFiles.join('、')}）` : ''));
  for (const v of fresh) console.log(`  ⚠ [${v.kind}] ${v.file}：${v.msg}`);
  const shrunk = [];
  for (const [f, n] of Object.entries(cur.lines)) if (base.lines[f] !== undefined && n < base.lines[f]) shrunk.push(f);
  if (shrunk.length) console.log(`[check-boundaries] 行數比 baseline 少的檔：${shrunk.join('、')}（可用 --update-baseline 收緊）`);
}
if (a.includes('--strict') && fresh.length) process.exit(1);
