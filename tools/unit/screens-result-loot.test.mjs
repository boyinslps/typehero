import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lootSlot } from '../../screens/result-loot.js';

const slot = (inner, extra = '') => `<div style="${extra}">${inner}</div>`;
test('結算掉裝備格：沒有掉＝空字串；掉了顯示名字、顏色、等級；背包滿了寫「背包滿了」', () => {
  assert.equal(lootSlot({}, slot), '');
  const h = lootSlot({ loot: { k: 'coo_f_hat', c: 'purple', lv: 8, r: 50, full: false } }, slot);
  assert.match(h, /疾風盔（紫）Lv 8/); assert.match(h, /新！/);
  assert.match(lootSlot({ loot: { k: 'coo_f_hat', c: 'purple', lv: 8, r: 50, full: true } }, slot), /背包滿了/);
  assert.equal(lootSlot({ loot: { k: 'nope', c: 'gray', lv: 1, r: 1 } }, slot), '');
});
