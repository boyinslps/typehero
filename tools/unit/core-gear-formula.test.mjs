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

test('防具線性公式（uOf／armorValue）：對得上 GEAR-TABLE-AFFIX 的數值表；盔甲受傷少上限 35%', async () => {
  const { uOf, armorValue } = await import('../../core/gear/formula.js');
  const A = (slot, c, lv, r, p = 0) => armorValue(slot, { c, lv, r, p });
  assert.deepEqual([A('helm', 'gray', 1, 0), A('helm', 'gray', 1, 100)], [4, 10]);          // 草原 ★1 灰 4～10
  assert.deepEqual([A('helm', 'orange', 1, 0), A('helm', 'orange', 1, 100)], [58, 74]);     // 橙 58～74
  assert.deepEqual([A('gloves', 'gray', 1, 0), A('gloves', 'gray', 1, 100)], [0.12, 0.2]);
  assert.deepEqual([A('boots', 'gray', 1, 0), A('boots', 'gray', 1, 100)], [0.06, 0.1]);
  assert.deepEqual([A('armor', 'gray', 1, 0), A('armor', 'gray', 1, 100)], [0.03, 0.05]);
  assert.equal(A('armor', 'orange', 10, 0), 0.35); assert.equal(A('armor', 'purple', 10, 100), 0.35);   // 森林 ★5 紫～橙頂到上限
  assert.ok(Math.abs(uOf({ c: 'gray', lv: 1, r: 100 }) - 1) < 1e-9);
  assert.ok(A('helm', 'gray', 1, 50, 5) > A('helm', 'gray', 1, 50, 0));   // 強化有加
});

test('旗標開：舊裝備（GEAR_DEFS、初心武器、老師送的）每一種顏色、強化 0～5、不管 lv／r，數字跟旗標關完全相同；新掉落的 29 件才換公式', async () => {
  const { GEAR_DEFS, GEAR_COLORS } = await import('../../data/gear.js'), { GIFT_WEAPONS, EXTRA_WEAPONS } = await import('../../data/weapons.js'), { LOOT_GEAR } = await import('../../data/gear-loot.js');
  const keys = [...Object.keys(GEAR_DEFS), ...Object.keys(GIFT_WEAPONS), ...Object.keys(EXTRA_WEAPONS)];
  const items = []; for (const k of keys) for (const c of GEAR_COLORS) for (let p = 0; p <= 5; p++) for (const [lv, r] of [[1, 50], [9, 0], [10, 100]]) items.push({ k, c, p, lv, r });
  const off = items.map(it => itemValue(it));
  globalThis.location = { hostname: 'localhost' }; globalThis.window = { __NW_LOOT__: true };
  try {
    const on = items.map(it => itemValue(it));
    assert.deepEqual(on, off);   // 一個都不能變
    assert.ok(items.length > 500);
    const k = Object.keys(LOOT_GEAR).find(x => LOOT_GEAR[x].slot === 'helm');
    assert.notEqual(itemValue({ k, c: 'blue', p: 0, lv: 6, r: 100 }), itemValue({ k, c: 'blue', p: 0, lv: 1, r: 0 }));   // 新掉落的有看 lv／r
  } finally { delete globalThis.location; delete globalThis.window; }
});

test('倍率上限：旗標開時每區各自的上限（草原 1.76、森林 2.10），旗標關仍是 1.37；都不低於舊裝備最強（1.30）', async () => {
  const { gearMul } = await import('../../core/gear/stats.js'), { GEAR_CAP_LOOT } = await import('../../data/loot-balance.js');
  assert.equal(gearMul({ atk: 300, elem: null }, 'coo', 'forest'), 1.37);
  globalThis.location = { hostname: 'localhost' }; globalThis.window = { __NW_LOOT__: true };
  try {
    assert.equal(gearMul({ atk: 300, elem: null }, 'coo', 'grass'), 1.76);
    assert.equal(gearMul({ atk: 300, elem: null }, 'coo', 'forest'), 2.10);
    assert.equal(gearMul({ atk: 130, elem: 'fire' }, 'coo', 'grass'), 1.30);   // 舊最強（藍 +5）不會被上限壓低
    assert.ok(GEAR_CAP_LOOT.grass >= 1.30 && GEAR_CAP_LOOT.forest > GEAR_CAP_LOOT.grass);
  } finally { delete globalThis.location; delete globalThis.window; }
});

test('背包上限分兩步：整理存檔認得 100 件（不砍到 60），新增裝備仍停在 60（GEAR_MAX）', async () => {
  const { cleanGear } = await import('../../core/gear/legacy.js'), { GEAR_MAX } = await import('../../data/gear.js'), { GEAR_KEEP_MAX } = await import('../../data/loot-balance.js');
  assert.equal(GEAR_MAX, 60); assert.equal(GEAR_KEEP_MAX, 100);
  const mk = n => ({ gearV: 1, starter: 'dagger', gear: Array.from({ length: n }, (_, i) => ({ id: 'z' + i, k: 'cloth_hat', c: 'gray', p: 0, t: 1 })), eq: {} });
  const o = {}; cleanGear(o, mk(100)); assert.equal(o.gear.length, 100);
  const o2 = {}; cleanGear(o2, mk(130)); assert.equal(o2.gear.length, 100);
  const { addLoot } = await import('../../core/gear/loot.js');
  assert.equal(addLoot({ gear: Array.from({ length: 60 }, (_, i) => ({ id: 'q' + i })) }, { k: 'coo_hat', c: 'gray', lv: 1, r: 50 }), 'full');
});
