/* core/gear/show-lv：裝備存的 lv（1～10）換算成畫面上的 Lv（＝掉它的魔物等級）。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gearShowLv, lvTag } from '../../core/gear/show-lv.js';

test('gearShowLv：草原 1～5 → 魔物 Lv 1、4、7、9、12；森林 6～10 → 10、13、16、19、22', () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(lv => gearShowLv({ lv })), [1, 4, 7, 9, 12]);
  assert.deepEqual([6, 7, 8, 9, 10].map(lv => gearShowLv({ lv })), [10, 13, 16, 19, 22]);
});

test('gearShowLv：沒有 lv 當 1；還沒開放的區域照每級加 3', () => {
  assert.equal(gearShowLv({}), 1);
  assert.equal(gearShowLv({ lv: 0 }), 1);
  assert.equal(gearShowLv({ lv: 11 }), 25);
});

test('lvTag：Lv 加數字', () => {
  assert.equal(lvTag({ lv: 3 }), 'Lv7');
});
