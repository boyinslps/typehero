/* 守門員：core/ 每個匯出的函式，都要在某個 core-*.test.mjs 裡出現過名字。
   為什麼：D 包的承諾是「每個匯出函式至少一次測試」；之後有人在 core/ 加函式卻沒加測試，這裡會直接紅。
   只看名字有沒有出現（不證明測得夠好），夠好與否靠 code review。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CORE = path.join(HERE, '..', '..', 'core');
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.js') ? [path.join(d, e.name)] : []);
const tests = fs.readdirSync(HERE).filter(f => /^core-(?!exports).*\.test\.mjs$/.test(f)).map(f => fs.readFileSync(path.join(HERE, f), 'utf8')).join('\n');

test('core/ 的每個匯出函式都有測試提到', async () => {
  const missing = [];
  let n = 0;
  for (const f of walk(CORE)) {
    const mod = await import(pathToFileURL(f).href);
    for (const [k, v] of Object.entries(mod)) {
      if (typeof v !== 'function') continue;
      n++;
      if (!new RegExp(`(?<![\\w$])${k.replace(/\$/g, '\\$')}(?![\\w$])`).test(tests)) missing.push(`${path.relative(CORE, f)}:${k}`);
    }
  }
  assert.ok(n > 150, `只找到 ${n} 個匯出函式，路徑可能不對`);
  assert.deepEqual(missing, []);
});
