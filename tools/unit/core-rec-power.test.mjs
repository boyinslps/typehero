/* 組隊房間的建議戰力與加入門檻（core/combat/rec-power.js）。跑法：node --test tools/unit/core-rec-power.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import { recPower, powerOk } from '../../core/combat/rec-power.js';

test('recPower：等級越高越高，跨段不倒退', () => {
  let prev = 0;
  for (let lv = 1; lv <= 55; lv++) { const r = recPower(lv); assert.ok(r > prev, `Lv${lv}`); prev = r; }
  assert.equal(recPower(1), 14); assert.equal(recPower(10), 60); assert.equal(recPower(20), 110);
  assert.equal(recPower(0), recPower(1)); assert.equal(recPower('x'), recPower(1));
});
test('powerOk：戰力 ≥ 建議的一半才能加入', () => {
  assert.equal(powerOk(7, 1), true); assert.equal(powerOk(6, 1), false);
  assert.equal(powerOk(0, 1), false); assert.equal(powerOk(undefined, 5), false);
  assert.equal(powerOk(55, 20), true); assert.equal(powerOk(54, 20), false);
});
