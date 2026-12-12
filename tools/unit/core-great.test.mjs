/* 大劍力量條（純函式；已接戰鬥，接線的測試在 battle-great.test.mjs 與 nw51）：來回擺動、格子倍率、逾時 ×1、期望倍率、不能換線；不動現有四種武器。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GREAT } from '../../data/weapon-great.js';
import { greatPos, greatZone, greatStop, greatAvg, canDodge } from '../../core/combat/great.js';
import { STARTERS, EXTRA_WEAPONS, GIFT_WEAPONS } from '../../data/weapons.js';

test('格子加起來剛好 1，左右對稱、金色在正中間', () => {
  assert.equal(Math.round(GREAT.zones.reduce((a, z) => a + z[0], 0) * 1e9) / 1e9, 1);
  assert.deepEqual(GREAT.zones.map(z => z[1]), [...GREAT.zones.map(z => z[1])].reverse());
  assert.deepEqual(greatZone(0.5), [3, 'gold']); assert.deepEqual(greatZone(0), [1, 'gray']); assert.deepEqual(greatZone(1), [1, 'gray']);
  assert.deepEqual(greatZone(0.3), [2, 'yellow']);
});
test('位置左右來回：0 秒在左邊、半趟在右邊、一趟回到左邊', () => {
  const P = GREAT.period;
  assert.equal(greatPos(0), 0); assert.equal(greatPos(P / 2), 1); assert.ok(Math.abs(greatPos(P)) < 1e-9);
  assert.ok(Math.abs(greatPos(P / 4) - 0.5) < 1e-9); assert.equal(greatPos(-1), 0);
});
test('按 Enter 停下：金色 ×3；逾時沒按當 ×1', () => {
  assert.equal(greatStop(GREAT.period / 4), 3);
  assert.equal(greatStop(GREAT.timeout), 1); assert.equal(greatStop(GREAT.timeout + 5), 1);
});
test('亂按的期望倍率 1.64（給模擬器）；大劍不能換線，其他武器可以', () => {
  assert.equal(Math.round(greatAvg() * 100) / 100, 1.64);
  assert.equal(canDodge('great'), false); for (const k of ['staff', 'bow', 'dagger', 'crossbow']) assert.equal(canDodge(k), true);
});
test('還沒開放：大劍不在任何學生拿得到的武器表裡', () => {
  for (const t of [STARTERS, EXTRA_WEAPONS, GIFT_WEAPONS]) assert.ok(!('great' in t));
});
