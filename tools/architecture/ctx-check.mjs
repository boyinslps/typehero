/* C 物件合約檢查（ROADMAP P4-ctx-contract）：app/nw-bridge.js 組裝的鍵、
   app/ctx.js 的 NwHost typedef、docs/architecture/C-CONTRACT.md 的表，三邊要一致。
   now／saveRun 是可選成員（typedef 有、組裝可不給）。
   跑法：node tools/architecture/ctx-check.mjs（exit 0 通過，不一致列差異 exit 1） */
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = p => readFileSync(join(root, p), 'utf8');
const OPTIONAL = new Set(['now', 'saveRun']);

/* nw-bridge.js：initNewWorld({ … }) 裡的頂層鍵（縮排 4 空格那層） */
const bridge = read('app/nw-bridge.js');
const start = bridge.indexOf('initNewWorld({');
const body = bridge.slice(start, bridge.indexOf('\n  });', start));
const assembled = new Set();
for (const line of body.split('\n')) {
  const m = /^ {4}(\$|[A-Za-z]+)(?:,|:)/.exec(line);
  if (m) assembled.add(m[1]);
  const shorthand = /^ {4}((?:\$|[A-Za-z]+)(?:, (?:\$|[A-Za-z]+))+),?$/.exec(line.trimEnd());
  if (shorthand) shorthand[1].split(', ').forEach(k => assembled.add(k));
}

/* ctx.js：NwHost typedef 的 @property */
const ctx = read('app/ctx.js');
const host = ctx.slice(ctx.indexOf('@typedef {object} NwHost'), ctx.indexOf('@typedef {object} NwContext'));
const typed = new Set();
for (const line of host.split('\n')) {
  const at = line.indexOf('@property {'); if (at < 0) continue;
  let depth = 0, i = at + 10;
  for (; i < line.length; i++) { if (line[i] === '{') depth++; else if (line[i] === '}' && --depth === 0) break; }
  const m = /^\s+\[?(\$|[A-Za-z]+)\]?/.exec(line.slice(i + 1));
  if (m) typed.add(m[1]);
}

/* C-CONTRACT.md：表格第一欄 */
const doc = read('docs/architecture/C-CONTRACT.md');
const documented = new Set([...doc.matchAll(/^\| `(\$|[A-Za-z]+)` \|/gm)].map(m => m[1]));

const diff = (a, b) => [...a].filter(k => !b.has(k));
const problems = [];
for (const k of diff(assembled, typed)) problems.push(`nw-bridge 有 ${k}，ctx.js typedef 沒有`);
for (const k of diff(typed, assembled)) if (!OPTIONAL.has(k)) problems.push(`ctx.js typedef 有 ${k}，nw-bridge 沒組裝（不是可選成員）`);
for (const k of diff(typed, documented)) problems.push(`ctx.js typedef 有 ${k}，C-CONTRACT.md 沒寫`);
for (const k of diff(documented, typed)) problems.push(`C-CONTRACT.md 有 ${k}，ctx.js typedef 沒有`);
if (problems.length) { console.error('ctx-check 不一致：\n' + problems.join('\n')); process.exit(1); }
console.log(`✓ ctx-check：C 合約 ${typed.size} 個成員，三邊一致（組裝 ${assembled.size}，可選 ${[...OPTIONAL].join('／')}）`);
