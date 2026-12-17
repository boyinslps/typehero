/* 魔物圖鑑收集（batch-2 F）：打倒 1／10／50 次開資料頁，計數用既有 nw.dex、不新增欄位。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEX_TIERS, dexTier, dexNext, dexProgressText } from '../../core/progress/dex.js';
import { dexInfoHtml } from '../../screens/dex-info.js';

test('dexTier：1／10／50 三個門檻，壞資料夾成 0', () => {
  assert.deepEqual(DEX_TIERS, [1, 10, 50]);
  assert.deepEqual([0, 1, 9, 10, 49, 50, 999].map(dexTier), [0, 1, 1, 2, 2, 3, 3]);
  assert.deepEqual([-3, 'x', undefined, null, 10.9].map(dexTier), [0, 0, 0, 0, 2]);
});

test('dexNext／dexProgressText：下一層還差幾次，開滿就不再催', () => {
  assert.deepEqual(dexNext(0), { need: 1, left: 1 });
  assert.deepEqual(dexNext(7), { need: 10, left: 3 });
  assert.deepEqual(dexNext(49), { need: 50, left: 1 });
  assert.equal(dexNext(50), null);
  assert.match(dexProgressText(0), /還沒打倒過/);
  assert.match(dexProgressText(7), /打倒 7 次 ★☆☆・再 3 次開新資料/);
  assert.match(dexProgressText(60), /資料全開了/);
});

test('dexInfoHtml：每一層只多開該層的資料，沒開的不劇透', () => {
  assert.equal(dexInfoHtml('coo', 0), '');
  assert.equal(dexInfoHtml('nope', 99), '');
  const t1 = dexInfoHtml('coo', 1);
  assert.match(t1, /data-dex-tier="1"/); assert.match(t1, /牠的本事/);
  assert.doesNotMatch(t1, /招式：|會掉的材料/); assert.match(t1, /再打倒 9 次（共 10 次）/);
  const t2 = dexInfoHtml('coo', 10);
  assert.match(t2, /data-dex-tier="2"/); assert.match(t2, /招式：/); assert.match(t2, /咕咕羽毛/);
  assert.doesNotMatch(t2, /博士的話/); assert.match(t2, /再打倒 40 次（共 50 次）/);
  const t3 = dexInfoHtml('coo', 50);
  assert.match(t3, /data-dex-tier="3"/); assert.match(t3, /博士的話/); assert.doesNotMatch(t3, /🔒/);
});
