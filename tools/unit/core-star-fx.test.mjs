/* 星圖效果（連擊、正確率、多掉材料）：沒點亮要跟接之前的公式完全一樣；點亮了數字對 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { starComboMul, starDmgMul, starMatExtra } from '../../core/combat/star-fx.js';
import { starEffects } from '../../core/progress/starmap.js';

const path = z => Array.from({ length: 7 }, (_, i) => `${z}${i + 1}`);

test('沒點亮：連擊、傷害乘數跟原本的公式逐位元相同；多掉材料不抽亂數', () => {
  const none = starEffects([], 'staff');
  for (let c = 0; c <= 30; c++) assert.ok(Object.is(starComboMul(c, none.comboPct), 1 + Math.min(20, c) * .02), `combo ${c}`);
  for (const d of [undefined, 0]) for (const acc of [0, .5, .95, 1]) assert.ok(Object.is(starDmgMul({ dmgPct: d }, acc), 1 + (d || 0) / 100));
  assert.ok(Object.is(starDmgMul(none, 1), 1));
  let called = 0; const rand = () => { called++; return 0; };
  assert.equal(starMatExtra(none.matChancePct, rand), 0); assert.equal(starMatExtra(0, rand), 0); assert.equal(called, 0);
});
test('專注區：連擊加成 3 顆小星滿連擊 +3%，連擊少時按比例', () => {
  const se = starEffects(path('focus'), 'staff');
  assert.equal(se.comboPct, 3);
  assert.ok(Math.abs(starComboMul(20, se.comboPct) - 1.43) < 1e-12);   // 1＋20×2%＋3%
  assert.ok(Math.abs(starComboMul(10, se.comboPct) - 1.215) < 1e-12);
  assert.ok(Math.abs(starComboMul(99, se.comboPct) - 1.43) < 1e-12);   // 最多算 20
  assert.equal(starComboMul(0, se.comboPct), 1);
});
test('專注區：正確率 95% 以上才加 +6%（2 顆很準）；94.9% 不加；跟 dmgPct 相乘', () => {
  const se = starEffects(path('focus'), 'staff');
  assert.equal(se.accDmgPct, 6);
  assert.ok(Math.abs(starDmgMul(se, .95) - 1.06) < 1e-12);
  assert.equal(starDmgMul(se, .949), 1);
  const both = starEffects([...path('power'), ...path('focus')], 'staff');
  assert.ok(Math.abs(starDmgMul(both, 1) - 1.15 * 1.06) < 1e-12);
  assert.ok(Math.abs(starDmgMul(both, .5) - 1.15) < 1e-12);
});
test('寶藏區：尋寶眼 +15% 機會多掉 1 個；擲中才加', () => {
  const se = starEffects(path('loot'), 'staff');
  assert.equal(se.matChancePct, 15);
  assert.equal(starMatExtra(se.matChancePct, () => .149), 1);
  assert.equal(starMatExtra(se.matChancePct, () => .15), 0);
  let k = 0; const N = 20000; let s = 12345; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < N; i++) k += starMatExtra(15, rnd);
  assert.ok(Math.abs(k / N - .15) < .01);
});
