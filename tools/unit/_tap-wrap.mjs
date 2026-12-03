/* 把「用 ok() 印 PASS／FAIL 行」的舊測試檔包進 node:test。
   為什麼用子程序而不是 import：舊檔是頂層 IIFE 加 process.exit，沒辦法 import；
   原檔不動（瀏覽器測試與 run-tests.sh 還在用），這裡只負責把每一行 PASS／FAIL 變成一個子測試。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

export function wrapLegacy(name, file) {
  test(name, async t => {
    const r = spawnSync(process.execPath, [path.join(ROOT, file)], { cwd: ROOT, encoding: 'utf8', timeout: 120000 });
    const lines = (r.stdout || '').split('\n');
    const checks = lines.filter(l => /^(PASS|FAIL) /.test(l) && !/^FAIL 0(\D|$)/.test(l));
    assert.ok(checks.length > 0, `沒有任何 PASS／FAIL 行，stderr：${(r.stderr || '').slice(0, 300)}`);
    for (const l of checks) {
      await t.test(l.slice(5, 90), () => assert.ok(l.startsWith('PASS '), l));
    }
    assert.equal(r.status, 0, `退出碼 ${r.status}：${(r.stderr || '').slice(0, 300)}`);
  });
}
