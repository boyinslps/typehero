/* batch-2 E 載入效能：量測腳本的閉包算法、延後載入清單、快取旗標與版本戳守門。
   延後清單寫死在這裡：有人把這些大檔改回靜態 import，首屏變重，這支會先叫。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { closure, cssOf, measure } from '../perf/measure.mjs';
import { cacheName, cacheFirst } from '../../svc/cache.js';
import { CACHE_ON } from '../../config/flags.js';

test('closure：只沿指定種類的邊走，dynamic 的不算首屏', () => {
  const edges = [
    { from: 'index.html', to: 'a.js', kind: 'static' },
    { from: 'a.js', to: 'b.js', kind: 'static' },
    { from: 'a.js', to: 'big.js', kind: 'dynamic' },
    { from: 'big.js', to: 'b.js', kind: 'static' },
  ];
  assert.deepEqual([...closure(edges, 'index.html')].sort(), ['a.js', 'b.js']);
});

test('cssOf：只抓本機 stylesheet，版本戳不算進檔名', () => {
  const html = '<link rel="stylesheet" href="assets/app.css?v=1"><link rel="icon" href="x.png">';
  assert.deepEqual(cssOf(html), ['assets/app.css']);
});

test('首屏延後載入：題庫、版本紀錄、預告、教師三個分頁都不在首屏', () => {
  const m = measure();
  for (const f of ['oldworld/banks.js', 'data/versions.js', 'screens/preview.js',
    'oldworld/adminproof.js', 'oldworld/adminscores.js', 'oldworld/adminviz.js']) {
    assert.ok(m.deferredRoots.includes(f), f + ' 應該是延後載入');
    assert.ok(!m.files.includes(f), f + ' 不應該在首屏檔案裡');
  }
  assert.ok(m.scriptCount > 0 && m.firstScreenBytes > m.jsBytes);
});

test('快取旗標預設關；只有帶目前版本戳的檔案可以先用快取', () => {
  assert.equal(CACHE_ON, false);
  assert.equal(cacheName('3.18.24'), 'typehero-3.18.24');
  assert.equal(cacheFirst('https://x.example/app/main.js?v=3.18.24', '3.18.24'), true);
  assert.equal(cacheFirst('https://x.example/app/main.js?v=3.18.23', '3.18.24'), false, '舊版本戳不能用快取');
  assert.equal(cacheFirst('https://x.example/index.html', '3.18.24'), false, 'index.html 一律先抓新的');
  assert.equal(cacheFirst('不是網址', '3.18.24'), false);
});
