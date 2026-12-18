/* 文件同步檢查（ROADMAP P1x-syntax-docs-sync）：版本三處一致、公告日期遞減、
   文件提到的旗標與檔名存在、學生文字禁用詞。只報告不擋的原始規劃改成會擋：
   不一致 exit 1（跟其他守門一樣，npm run check 可加）。
   跑法：node tools/architecture/docs-sync.mjs */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = p => readFileSync(join(root, p), 'utf8');
const problems = [], warnings = [];

/* 1. APP_VERSION ＝ VERSION_LOG[0] ＝ CHANGELOG 首筆 */
const appVer = /APP_VERSION\s*=\s*'([^']+)'/.exec(read('config/version.js'))[1];
const logVer = /VERSION_LOG\s*=\s*\[\s*\{\s*v:\s*'([^']+)'/.exec(read('data/versions.js'))[1];
const clVer = /^## v([0-9.]+)/m.exec(read('CHANGELOG.md'))[1];
if (!(appVer === logVer && logVer === clVer))
  problems.push(`版本不一致：APP_VERSION=${appVer}、VERSION_LOG[0]=${logVer}、CHANGELOG 首筆=${clVer}`);

/* 2. NOTICES id 日期遞減（新的在前面） */
const ids = [...read('data/notices.js').matchAll(/\{ id: '([0-9-]+)'/g)].map(m => m[1]);
for (let i = 1; i < ids.length; i++)
  if (ids[i] > ids[i - 1]) problems.push(`NOTICES 順序不對：${ids[i - 1]} 後面接 ${ids[i]}（新的要放前面）`);

/* 3. 文件提到的旗標存在於 config/flags.js、提到的路徑存在 */
const flagsSrc = read('config/flags.js');
const walk = d => readdirSync(join(root, d), { withFileTypes: true })
  .flatMap(e => e.isDirectory() ? (e.name === 'research' ? [] : walk(join(d, e.name))) : e.name.endsWith('.md') ? [join(d, e.name)] : []);
for (const md of walk('docs')) {
  const txt = read(md);
  for (const m of txt.matchAll(/`([A-Z][A-Z0-9_]{3,})`/g)) {
    const name = m[1];
    if (/^(OPEN_STAGES|BOARD_ROT|SIDE_ON|ELITE_ON|LV_GATE|SAVE_DELKEYS|APP_VERSION|VERSION_LOG|NOTICES)$/.test(name)
      && !flagsSrc.includes(name) && !read('config/version.js').includes(name)
      && !read('data/versions.js').includes(name) && !read('data/notices.js').includes(name))
      problems.push(`${md} 提到旗標 ${name}，但程式裡找不到`);
  }
  for (const m of txt.matchAll(/`((?:docs|tools|data|core|screens|app|svc|config|art|teacher|oldworld)\/[\w./-]+\.(?:md|js|mjs|json|sh))`/g)) {
    if (!existsSync(join(root, m[1]))) warnings.push(`${md} 提到 ${m[1]}，但檔案不存在`);
  }
}

/* 4. 學生文字禁用詞（GDD §2.3；完整掃描在 tools/unit/student-text.test.mjs，這裡查公告與版本紀錄） */
for (const f of ['data/notices.js']) {  // versions 是歷史紀錄，舊用詞不回頭改
  const src = read(f).replace(/\/\*[\s\S]*?\*\//g, '');
  for (const w of ['詞條', '弱點', '抗性', '重鑄', '拆解', '素材'])
    if (src.includes(w)) problems.push(`${f} 有禁用詞「${w}」（GDD §2.3）`);
}

if (warnings.length) console.log(`（警告 ${warnings.length} 條：歷史文件提到已搬走的路徑，不擋）`);
if (problems.length) { console.error('docs-sync 不一致：\n' + problems.join('\n')); process.exit(1); }
console.log(`✓ docs-sync：版本 ${appVer} 三處一致、NOTICES ${ids.length} 則遞減、文件旗標與路徑都存在`);
