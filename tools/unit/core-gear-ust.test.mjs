/* 強化石（core/gear/ust.js、data/ust.js）：補幾個、用哪幾顆、分解掉哪一顆，以及一般的「任意材料」不會挑到它 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isUst, ustFill, ustSalvage } from '../../core/gear/ust.js';
import { pickAny } from '../../core/gear/materials.js';
import { MAT_INFO } from '../../data/mats.js';

test('isUst／MAT_INFO：三色強化石都登記了、名字是白話', () => {
  assert.ok(isUst('ust_gray') && !isUst('coo_feather') && !isUst(null));
  assert.deepEqual(['ust_gray', 'ust_green', 'ust_blue'].map(id => MAT_INFO[id]), [['灰強化石', 'gray'], ['綠強化石', 'green'], ['藍強化石', 'blue']]);
});
test('ustFill：那隻魔物的裝備最多補一半（捨去）、+5 不能補；沒有魔物的整份都能補；只用同色以上、先用低的', () => {
  const nw = { mats: { ust_gray: 5, ust_green: 1, ust_blue: 2 } };
  assert.equal(ustFill(nw, { c: 'gray', p: 0 }, { have: 0 }, 1, true).max, 0, '+1 要 1 個：一定要打魔物');
  const f = ustFill(nw, { c: 'gray', p: 2 }, { have: 0 }, 2, true);
  assert.deepEqual([f.max, f.n, f.use], [1, 1, { ust_gray: 1 }]);
  assert.equal(ustFill(nw, { c: 'gray', p: 4 }, { have: 0 }, 3, true).max, 0, '+5 那一級不能補');
  const g = ustFill(nw, { c: 'green', p: 0 }, { have: 0 }, 2, false);
  assert.deepEqual([g.max, g.n, g.use, g.have], [2, 2, { ust_green: 1, ust_blue: 1 }, 3], '綠裝備不能用灰石頭');
  assert.equal(ustFill(nw, { c: 'gray', p: 0 }, { have: 1 }, 1, false).n, 0, '材料夠就不用石頭');
  assert.equal(ustFill(nw, { c: 'purple', p: 0 }, { have: 0 }, 2, false).max, 0, '紫以上沒有對應的石頭');
});
test('ustSalvage：綠以上掉低一階的、灰不掉、紫以上給藍', () => {
  assert.deepEqual([ustSalvage('gray'), ustSalvage('green'), ustSalvage('blue'), ustSalvage('purple'), ustSalvage('gold')], [{}, { ust_gray: 1 }, { ust_green: 1 }, { ust_blue: 1 }, { ust_blue: 1 }]);
});
test('pickAny：「同色以上任意材料」不會挑到強化石', () => {
  const r = pickAny({ mats: { ust_gray: 9, coo_feather: 1 } }, 'gray', 2);
  assert.equal(r.ok, false); assert.deepEqual(r.use, { coo_feather: 1 });
});
