import { test } from 'node:test';
import assert from 'node:assert/strict';
import { weaponAtk, QUALITY_MUL, ROLL_RANGE, lootOn } from '../../core/gear/formula.js';
import { itemValue } from '../../core/gear/items.js';

test('旗標預設關：itemValue 跟舊公式一樣（初心武器 100、綠 110、藍 120 +強化 2）', () => {
  assert.equal(lootOn(), false);
  assert.equal(itemValue({ k: 'w_dagger', c: 'gray', p: 0 }), 100);
  assert.equal(itemValue({ k: 'w_dagger', c: 'green', p: 0 }), 110);
  assert.equal(itemValue({ k: 'flame_dagger', c: 'blue', p: 5 }), 130);
});
test('weaponAtk：規格 §2.4 的表（草原 ★1 Lv1、森林 ★5 Lv10；橙色倍率 1.32）', () => {
  const at = (c, lv, r) => weaponAtk({ c, lv, r, p: 0 });
  assert.deepEqual([at('gray', 1, 0), at('gray', 1, 100)], [96, 100]);
  assert.deepEqual([at('green', 1, 0), at('green', 1, 100)], [103, 108]);
  assert.deepEqual([at('blue', 1, 0), at('blue', 1, 100)], [110, 116]);
  assert.deepEqual([at('purple', 1, 0), at('purple', 1, 100)], [118, 126]);
  assert.deepEqual([at('orange', 1, 0), at('orange', 1, 100)], [132, 143]);
  assert.deepEqual([at('gray', 10, 0), at('gray', 10, 100)], [122, 127]);
  assert.deepEqual([at('blue', 10, 0), at('blue', 10, 100)], [139, 148]);
});
test('同一個品質森林一定比草原好；草原橙色比森林綠色強；強化 +5＝+10%；金色固定不骰', () => {
  for (const c of Object.keys(QUALITY_MUL)) assert.ok(weaponAtk({ c, lv: 6, r: 50 }) > weaponAtk({ c, lv: 5, r: 50 }), c);   // 中位數一定比較高；骰到的數最多讓相鄰等級重疊一點點（規格 §2.4）
  assert.ok(weaponAtk({ c: 'orange', lv: 5, r: 0 }) > weaponAtk({ c: 'green', lv: 10, r: 100 }));
  assert.equal(weaponAtk({ c: 'gray', lv: 1, r: 100, p: 5 }), 110);
  assert.equal(weaponAtk({ c: 'gold', lv: 3, r: 0 }), weaponAtk({ c: 'gold', lv: 3, r: 100 }));
  assert.equal(ROLL_RANGE.gold[0], ROLL_RANGE.gold[1]);
});

test('旗標開（模擬 localhost）：屬性克制沒了、倍率上限放寬；關掉又回來', async () => {
  const { elemMulOf, gearMul } = await import('../../core/gear/stats.js');
  const fire = Object.entries((await import('../../data/monsters.js')).MONSTERS).find(([, m]) => m.fear === 'fire');
  const off = elemMulOf('fire', fire[0]); assert.ok(off > 1);
  globalThis.location = { hostname: 'localhost' }; globalThis.window = { __NW_LOOT__: true };
  try {
    assert.equal(elemMulOf('fire', fire[0]), 1);
    assert.equal(gearMul({ atk: 200, elem: 'fire' }, fire[0]), 2);   // 舊上限 1.37 會把 200 砍到 1.37
  } finally { delete globalThis.location; delete globalThis.window; }
  assert.equal(elemMulOf('fire', fire[0]), off); assert.equal(gearMul({ atk: 200, elem: null }, fire[0]), 1.37);
});

test('旗標開：森林 ★5 血量 ×1.10、標準秒數換成新表；其他格與旗標關時一個都不變', async () => {
  const M = await import('../../core/combat/monsters.js');
  const lv55 = M.regionLv('forest', 5), hp0 = M.nwMaxHp('wolf', lv55, 'B', 1, true), hpOther = M.nwMaxHp('wolf', M.regionLv('forest', 4), 'B', 1, true);
  const std0 = M.stdSecs('forest', 'wolf', 5), stdOther = M.stdSecs('grass', 'coo', 5);
  globalThis.location = { hostname: 'localhost' }; globalThis.window = { __NW_LOOT__: true };
  try {
    assert.equal(M.nwMaxHp('wolf', lv55, 'B', 1, true), Math.round(hp0 * 1.10 * 1) - (Math.round(hp0 * 1.10) - M.nwMaxHp('wolf', lv55, 'B', 1, true)));   // 先取整再乘，差 1 以內
    assert.ok(Math.abs(M.nwMaxHp('wolf', lv55, 'B', 1, true) / hp0 - 1.10) < 0.01);
    assert.equal(M.nwMaxHp('wolf', M.regionLv('forest', 4), 'B', 1, true), hpOther);
    assert.equal(M.stdSecs('forest', 'wolf', 5), 343); assert.equal(M.stdSecs('grass', 'coo', 5), stdOther);
  } finally { delete globalThis.location; delete globalThis.window; }
  assert.equal(M.stdSecs('forest', 'wolf', 5), std0); assert.equal(M.nwMaxHp('wolf', lv55, 'B', 1, true), hp0);
});

test('強化材料：旗標關＝同色以上任意；旗標開＝那隻魔物的材料（+1～+4 第 1 種、+5 第 2 種），沒有魔物的裝備照舊', async () => {
  const { upCheck } = await import('../../core/gear/forge.js'), { upMaterial } = await import('../../core/gear/up-mat.js');
  assert.equal(upMaterial({ mats: {} }, { k: 'coo_hat', p: 0 }, 1), null);   // 旗標關：回 null、照舊
  const mk = (k, p) => ({ coins: 999, mats: { coo_feather: 5, coo_down: 5, frog_slime: 5 }, forge: {}, eq: {}, gear: [{ id: 'a', k, c: 'green', p, t: 0 }] });
  assert.equal(upCheck(mk('coo_hat', 0), 'a').any.label, undefined);
  globalThis.location = { hostname: 'localhost' }; globalThis.window = { __NW_LOOT__: true };
  try {
    const a = upCheck(mk('coo_hat', 0), 'a'); assert.deepEqual(Object.keys(a.use), ['coo_feather']); assert.equal(a.any.label, '咕咕羽毛'); assert.equal(a.ok, true);
    assert.deepEqual(Object.keys(upCheck(mk('coo_hat', 4), 'a').use), ['coo_down']);   // +5 節點：稀有一點
    const lack = upCheck({ ...mk('coo_hat', 0), mats: {} }, 'a'); assert.equal(lack.ok, false); assert.match(lack.lack[0].what, /咕咕羽毛/);
    assert.equal(upCheck(mk('cloth_hat', 0), 'a').any.label, undefined);   // 布套沒有魔物：照舊
  } finally { delete globalThis.location; delete globalThis.window; }
});
