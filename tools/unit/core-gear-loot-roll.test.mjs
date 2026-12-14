import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COLOR_ODDS, LOOT_TABLE, lootPool, pickLoot, rollColor, rollLoot, gearLv, DROP_BASE } from '../../core/gear/loot.js';
import { GEAR_COLORS } from '../../data/gear.js';
import { gearDef } from '../../core/gear/items.js';
/* 旗標 __NW_LOOT__ 2026-12-14 起預設開；這份測試測的是「旗標關」的舊行為，所以一開始就強制關（要測旗標開的地方自己設 true，用完 OFF() 回來） */
const OFF = () => { globalThis.location = { hostname: 'localhost' }; globalThis.window = { __NW_LOOT__: false }; }; OFF();

/* 可重現的亂數 */
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

test('顏色表：每一列加起來 100，沒有金色', () => {
  for (const [k, t] of Object.entries(COLOR_ODDS)) { assert.equal(Object.values(t).reduce((a, b) => a + b, 0), 100, `列 ${k}`); assert.ok(!('gold' in t)); }
});
test('rollColor：分布大致照表（★5 十萬次）；★1 不會出紫橙；菁英沒有灰', () => {
  const r = mulberry(1), n = 100000, c = {}; for (let i = 0; i < n; i++) { const k = rollColor(5, r); c[k] = (c[k] || 0) + 1; }
  for (const [k, w] of Object.entries(COLOR_ODDS[5])) assert.ok(Math.abs(c[k] / n * 100 - w) < 1, `${k} ${c[k] / n * 100}`);
  const r1 = mulberry(2); for (let i = 0; i < 5000; i++) assert.ok(['gray', 'green', 'blue'].includes(rollColor(1, r1)));
  const re = mulberry(3); for (let i = 0; i < 5000; i++) assert.notEqual(rollColor('elite', re), 'gray');
});
test('裝備表：36 件（新 29＋舊 7），每件都認得、品質區間合理、金色不在區間外掉', () => {
  assert.equal(Object.keys(LOOT_TABLE).length, 36);
  for (const [k, d] of Object.entries(LOOT_TABLE)) { assert.ok(gearDef(k), k); assert.ok(d.lo >= 0 && d.hi <= GEAR_COLORS.indexOf('orange') && d.lo <= d.hi, `${k} 區間`); }
});
test('lootPool：草原咕咕＝咕咕套＋木系武器；森林咕咕＝疾風套；泡泡蛙只有草原有；炎牙狼草原沒有套裝', () => {
  const cg = lootPool('coo', 'grass'), cf = lootPool('coo', 'forest');
  assert.ok(cg.includes('coo_hat') && cg.includes('coo_g_vest') && cg.includes('coo_bow') && !cg.includes('coo_f_hat'));
  assert.ok(cf.includes('coo_f_hat') && cf.includes('coo_dagger') && !cf.includes('coo_hat'));
  assert.ok(lootPool('frog', 'forest').every(k => !LOOT_TABLE[k].set));   // 只剩武器（泡泡蛙不住森林，實際不會打到）
  assert.ok(lootPool('wolf', 'grass').every(k => !LOOT_TABLE[k].set));
});
test('pickLoot：區間內的才會被挑到；沒有就往下降、降到底往上找，不會掉空', () => {
  const r = mulberry(4);
  for (let i = 0; i < 2000; i++) {
    const p = pickLoot(lootPool('wolf', 'forest'), 'gray', [], r);   // 炎牙套最低綠、炎牙狼武器最低藍：灰要往上找
    assert.ok(p && GEAR_COLORS.indexOf(p.c) >= 1);
    const d = LOOT_TABLE[p.k]; assert.ok(d.lo <= GEAR_COLORS.indexOf(p.c) && GEAR_COLORS.indexOf(p.c) <= d.hi);
  }
  const hi = pickLoot(['coo_hat'], 'orange', [], r); assert.equal(hi.c, 'blue');   // 橙降到藍（咕咕帽最高藍）
  assert.equal(pickLoot([], 'gray', [], r), null);
});
test('pickLoot：還沒有的優先（約 7 成）', () => {
  const r = mulberry(5), pool = ['coo_hat', 'coo_gloves']; let fresh = 0; const n = 20000;
  for (let i = 0; i < n; i++) if (pickLoot(pool, 'gray', ['coo_hat'], r).k === 'coo_gloves') fresh++;
  assert.ok(Math.abs(fresh / n - (0.7 + 0.3 * 0.5)) < 0.02, String(fresh / n));
});
test('gearLv：草原 1～5、森林 6～10', () => { assert.deepEqual([1, 5].map(s => gearLv('grass', s)), [1, 5]); assert.deepEqual([1, 5].map(s => gearLv('forest', s)), [6, 10]); });
test('rollLoot：機率起點 22%（長期平均約 35%）；沒掉保底累進、掉了歸 0；菁英一定掉；回傳欄位合法', () => {
  const r = mulberry(6), nw = { bpDry: {}, gear: [] }; let drops = 0; const n = 20000;
  for (let i = 0; i < n; i++) { const o = rollLoot({ bpDry: {}, gear: [] }, { rk: 'grass', mk: 'coo', star: 3 }, r); if (o.drop) { drops++; assert.equal(o.dry, 0); assert.ok(Number.isInteger(o.drop.r) && o.drop.r >= 0 && o.drop.r <= 100 && o.drop.lv >= 1 && o.drop.lv <= 5 && gearDef(o.drop.k)); } }
  assert.ok(Math.abs(drops / n - DROP_BASE) < 0.02, String(drops / n));
  assert.equal(rollLoot({ bpDry: { 'g:coo': 4 } }, { rk: 'grass', mk: 'coo', star: 1 }, () => 0.6).drop !== null, true);   // 0.22＋0.4＝0.62 > 0.6
  assert.equal(rollLoot({ bpDry: {} }, { rk: 'grass', mk: 'coo', star: 1 }, () => 0.99).dry, 1);
  assert.ok(rollLoot({ bpDry: {} }, { rk: 'forest', mk: 'wolf', star: 5, elite: true }, mulberry(7)).drop);
});
test('rollR：0～100 的整數，兩端都出得來', async () => {
  const { rollR } = await import('../../core/gear/loot.js');
  assert.equal(rollR(() => 0), 0); assert.equal(rollR(() => 0.999999), 100);
  const r = mulberry(8); for (let i = 0; i < 2000; i++) { const x = rollR(r); assert.ok(Number.isInteger(x) && x >= 0 && x <= 100); }
});
test('addLoot：放進背包、有 lv／r；背包滿了回 full、不放；lootOn 沒有 window 時是關的', async () => {
  const { addLoot, lootOn } = await import('../../core/gear/loot.js');
  const nw = { gear: [], eq: {} };
  const it = addLoot(nw, { k: 'coo_f_hat', c: 'purple', lv: 8, r: 70 }, 5);
  assert.deepEqual([it.k, it.c, it.lv, it.r, it.p, nw.gear.length], ['coo_f_hat', 'purple', 8, 70, 0, 1]);
  const full = { gear: Array.from({ length: 60 }, (_, i) => ({ id: 'x' + i, k: 'cloth_hat', c: 'gray', p: 0, t: 0 })) };
  assert.equal(addLoot(full, { k: 'coo_hat', c: 'gray', lv: 1, r: 50 }), 'full'); assert.equal(full.gear.length, 60);
  assert.equal(lootOn(), false);
});
test('lootAfterWin：保底寫回 nw.bpDry、掉了放進背包；菁英一定掉；滿了標 full', async () => {
  const { lootAfterWin } = await import('../../core/gear/loot.js');
  const nw = { gear: [], bpDry: { 'g:coo': 7 } };
  const d = lootAfterWin(nw, { rk: 'grass', mk: 'coo', star: 2 }, mulberry(9));
  assert.ok(d && !d.full && nw.gear.length === 1 && nw.bpDry['g:coo'] === 0);
  const miss = lootAfterWin({ gear: [] }, { rk: 'grass', mk: 'frog', star: 1 }, () => 0.99);
  assert.equal(miss, null);
  const e = lootAfterWin({ gear: [] }, { rk: 'forest', mk: 'wolf', star: 5, elite: true }, mulberry(10)); assert.ok(e);
  const full = { gear: Array.from({ length: 60 }, (_, i) => ({ id: 'x' + i, k: 'cloth_hat', c: 'gray', p: 0, t: 0 })), bpDry: { 'g:coo': 7 } };
  assert.equal(lootAfterWin(full, { rk: 'grass', mk: 'coo', star: 1 }, mulberry(11)).full, true);
});

test('掉落率：起點 0.22＋保底每場 0.10，長期平均接近 35%（不是起點 0.35 時的 44.6%）', () => {
  const rate = b => { let sum = 0, pr = 1; for (let n = 0; n < 100 && pr > 1e-12; n++) { sum += pr; pr *= 1 - Math.min(1, b + 0.10 * n); } return 1 / sum; };
  assert.ok(Math.abs(rate(DROP_BASE) - 0.35) < 0.01, String(rate(DROP_BASE)));
  assert.ok(rate(0.35) > 0.44);
  const r = mulberry(11), nw = { bpDry: {}, gear: [] }; let wins = 0, drops = 0;
  for (let i = 0; i < 40000; i++) { const o = rollLoot(nw, { rk: 'grass', mk: 'coo', star: 3 }, r); wins++; nw.bpDry['g:coo'] = o.dry; if (o.drop) drops++; }
  assert.ok(Math.abs(drops / wins - 0.352) < 0.01, String(drops / wins));
});
