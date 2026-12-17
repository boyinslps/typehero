/* 刷寶改版步驟 B：存檔認得紫橙金與新裝備、新欄位 lv／r／af 的整理、只掉落的裝備不會出現在打造／圖鑑／圖紙裡。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GEAR_COLORS, GEAR_DEFS, GEAR_TB, POWER_BASE, COLOR_MUL, defColors } from '../../data/gear.js';
import { EXTRA_WEAPONS, STARTERS } from '../../data/weapons.js';
import { LOOT_DEFS, LOOT_WEAPONS, LOOT_GEAR, OBTAIN_COLORS, LV_BY_COLOR } from '../../data/gear-loot.js';
import { COLOR_HEX, COLOR_NAME, MAT_INFO } from '../../data/mats.js';
import { buildItemIndex } from '../../data/items.js';
import { normalizeNw, defaultNw } from '../../core/save/normalize.js';
import { cleanGear } from '../../core/gear/legacy.js';
import { cleanAffix, gearFields } from '../../core/gear/fields.js';
import { colorRank, gearDef, itemText } from '../../core/gear/items.js';
import { craftList, doCraft, giveGear, giftGearOk, setStarter } from '../../core/gear/forge.js';
import { weaponBase, weaponInfo, curWeapon } from '../../core/gear/weapons.js';
import { heroLook } from '../../core/gear/look.js';
import { GR } from '../../art/icons.js';
import { W } from '../../art/weapons.js';
import '../../art/gear-sets.js';

const LIVE7 = ['coo_hat', 'coo_gloves', 'shroom_cap', 'frog_vest', 'frog_boots', 'wolf_mail', 'flame_dagger'];
const noUndef = (v, path = '') => {
  if (v === undefined) assert.fail(`${path} 是 undefined（Firestore 不收）`);
  if (Array.isArray(v)) v.forEach((x, i) => { assert.ok(!Array.isArray(x), `${path}[${i}] 是陣列裡的陣列`); noUndef(x, `${path}[${i}]`); });
  else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => noUndef(x, `${path}.${k}`));
};

test('顏色：存檔認得六色，灰綠藍的數字一個都沒變，現在拿得到的只有灰綠藍', () => {
  assert.deepEqual(GEAR_COLORS, ['gray', 'green', 'blue', 'purple', 'orange', 'gold']);
  assert.deepEqual(OBTAIN_COLORS, ['gray', 'green', 'blue']);
  const first3 = o => Object.fromEntries(Object.entries(o).filter(([c]) => OBTAIN_COLORS.includes(c)));
  assert.deepEqual(first3(POWER_BASE), { gray: 10, green: 22, blue: 34 });
  assert.deepEqual(first3(COLOR_MUL), { gray: 1, green: 2, blue: 3 });
  assert.deepEqual(Object.fromEntries(Object.entries(GEAR_TB).map(([s, t]) => [s, t.base.slice(0, 3)])),
    { weapon: [100, 110, 120], helm: [10, 25, 40], armor: [.05, .10, .15], gloves: [.2, .4, .6], boots: [.10, .20, .30] });
  for (const t of Object.values(GEAR_TB)) assert.equal(t.base.length, GEAR_COLORS.length);
  for (const c of GEAR_COLORS) assert.ok(COLOR_HEX[c] && COLOR_NAME[c] && POWER_BASE[c] && COLOR_MUL[c]);
  assert.deepEqual(['gray', 'green', 'blue', 'purple', 'orange', 'gold'].map(colorRank), [0, 1, 2, 3, 4, 5]);
  assert.equal(GEAR_COLORS.every(c => LV_BY_COLOR[c] >= 1), true);
  /* 沒有任何打造配方、任何材料用到紫橙金：哪個畫面的選單都不會因此多出選項 */
  for (const [k, d] of Object.entries(GEAR_DEFS)) assert.ok(defColors(d).every(c => OBTAIN_COLORS.includes(c)), `${k} 的配方顏色`);
  assert.ok(Object.values(MAT_INFO).every(([, c]) => OBTAIN_COLORS.includes(c)), '材料沒有紫橙金（pickAny 的顏色排序因此不變）');
});

test('新裝備資料：防具 18、武器 11、已上線 7 件鍵沒變、沒有圖紙配方屬性、每一件都有圖', () => {
  const armors = Object.entries(LOOT_DEFS).filter(([, d]) => d.slot !== 'weapon'), weapons = Object.entries(LOOT_DEFS).filter(([, d]) => d.slot === 'weapon');
  assert.equal(armors.length, 18); assert.equal(weapons.length, 11);
  assert.deepEqual(Object.keys(LOOT_WEAPONS).sort(), weapons.map(([k]) => k).sort());
  for (const k of LIVE7) assert.ok(GEAR_DEFS[k] || EXTRA_WEAPONS[k], `${k} 還在原來的表`);
  assert.ok(LIVE7.every(k => !LOOT_DEFS[k]), '已上線的鍵不在掉落表');
  for (const [k, d] of Object.entries(LOOT_DEFS)) {
    const g = gearDef(k);
    assert.equal(g, LOOT_GEAR[k]);
    assert.equal(g.bp, null); assert.deepEqual(g.ver, {}); assert.equal(g.elem, undefined);
    assert.ok(!(k in GEAR_DEFS) && !(k in EXTRA_WEAPONS) && !(k in STARTERS), `${k} 不在打造表`);
    assert.ok(GEAR_COLORS.indexOf(d.q[0]) <= GEAR_COLORS.indexOf(d.q[1]));
    assert.deepEqual(defColors(g), [], `${k} 沒有做得出來的顏色`);
    assert.equal(typeof (d.slot === 'weapon' ? W[k] : GR[k]), 'function', `${k} 沒有像素圖`);
    if (d.slot === 'weapon') { assert.equal(g.wk, k); assert.ok(STARTERS[LOOT_WEAPONS[k].base]); assert.equal(LOOT_WEAPONS[k].elem, undefined); }
    else assert.ok(g.look.color && !('wk' in g));
  }
  assert.deepEqual(['coo_f_hat', 'wolf_f_hat', 'shroom_f_hat'].map(k => LOOT_GEAR[k].look.helm), ['coo', 'horn', 'shroom']);
});

test('只掉落的裝備不會出現在打造清單、圖鑑來源、圖紙名單、老師送的裝備驗證', () => {
  const nw = normalizeNw({ starter: 'bow', bp: Object.keys(MAT_INFO).filter(id => id.startsWith('bp_')) });
  const keys = craftList(nw).map(x => x.key);
  assert.ok(keys.length > 3 && keys.every(k => !LOOT_DEFS[k]));
  const items = buildItemIndex();
  assert.ok(!items.some(it => LOOT_DEFS[it.key] || LOOT_WEAPONS[it.key]), '圖鑑索引沒有掉落專用裝備');
  assert.ok(Object.keys(MAT_INFO).every(id => !Object.keys(LOOT_DEFS).some(k => id === 'bp_' + k)), '沒有它們的圖紙');
  assert.equal(giveGear(nw, 'coo_f_hat', 'green', 0, 1), null, '任務獎勵這類呼叫沒做得出的顏色就不給');
  assert.equal(giftGearOk({ key: 'coo_f_hat', c: 'green', p: 0 }), true, '老師 2026-12-17 起信箱可以送掉落專用裝備');
  const gg = giveGear(nw, 'coo_f_hat', 'gold', 2, 1, 1, { lv: 9 });
  assert.deepEqual([gg.k, gg.c, gg.p, gg.lv], ['coo_f_hat', 'gold', 2, 9], '信箱送：任何顏色、指定 Lv');
  assert.equal(doCraft(nw, 'coo_f_hat', 'gray'), null);
});

test('武器：新武器經 weaponInfo／weaponBase 換成弓、刀、杖、弩，人物圖只換掉落武器', () => {
  const base = { coo_bow: 'bow', coo_dagger: 'dagger', shroom_staff: 'staff', shroom_crossbow: 'crossbow', frog_bow: 'bow', frog_dagger: 'dagger', frog_staff: 'staff', frog_crossbow: 'crossbow', wolf_bow: 'bow', wolf_staff: 'staff', wolf_crossbow: 'crossbow' };
  for (const [k, b] of Object.entries(base)) {
    assert.equal(weaponBase(k), b); assert.equal(weaponInfo(k).name, LOOT_WEAPONS[k].name);
    assert.equal(heroLook({}, k).weapon, b);
    assert.ok(!/怕|不怕/.test(weaponInfo(k).desc), '說明不提屬性克制');
  }
  assert.equal(heroLook({}, 'testblade').weapon, 'testblade');   // 測試者之刃有自己的畫法
  assert.deepEqual([heroLook({}, 'flame_dagger').weapon, heroLook({}, 'flame_dagger').wfx], ['dagger', 'fire']);
  assert.equal(heroLook({}, 'staff').weapon, 'staff'); assert.equal(heroLook({}, null).weapon, 'staff');
  const nw = normalizeNw({ gearV: 1, starter: 'bow', gear: [{ id: 'g0', k: 'w_bow', c: 'gray', p: 0, t: 0, s: 1 }, { id: 'x', k: 'coo_bow', c: 'orange', p: 0, t: 1 }], eq: { weapon: 'x' } });
  assert.equal(curWeapon(nw), 'coo_bow');
  assert.match(itemText(nw.gear[1]), /^攻擊力 \d+/);
});

test('存檔：lv／r 補預設、保留、修正；詞條只整理有寫的；舊裝備其他欄位不變', () => {
  const old = [{ id: 'g0', k: 'w_staff', c: 'gray', p: 0, t: 0, s: 1 }, { id: 'a', k: 'coo_hat', c: 'green', p: 3, t: 5 }, { id: 'b', k: 'wolf_mail', c: 'blue', p: 5, t: 6 }];
  const n = normalizeNw({ gearV: 1, starter: 'staff', gear: JSON.parse(JSON.stringify(old)), eq: { weapon: 'g0' } });
  assert.deepEqual(n.gear.map(g => [g.lv, g.r]), [[1, 50], [3, 50], [6, 50]]);
  n.gear.forEach((g, i) => { const { lv, r, ...rest } = g; assert.deepEqual(rest, old[i]); assert.ok(!('af' in g)); });
  const mix = normalizeNw({ gearV: 1, starter: 'staff', gear: [{ id: 'g0', k: 'w_staff', c: 'gray', p: 0, t: 0, s: 1 },
    { id: 'p', k: 'coo_f_vest', c: 'purple', p: 1, t: 1, lv: 8, r: 77, af: [{ k: 'crit', v: 0.05 }] },
    { id: 'o', k: 'coo_bow', c: 'orange', p: 0, t: 2, lv: 10, r: 100 }, { id: 'y', k: 'wolf_f_hat', c: 'gold', p: 0, t: 3 },
    { id: 'bad', k: 'coo_f_hat', c: 'green', p: 0, t: 4, lv: 0, r: 'x', af: 'zz' },
    { id: 'bad2', k: 'coo_f_boots', c: 'green', p: 0, t: 5, lv: 3.5, r: 250.6, af: [null, { k: 1, v: 2 }, { k: 'a', v: NaN }, { k: 'b', v: 2 }, [1], { k: 'c', v: 1 }, { k: 'd', v: 1 }, { k: 'e', v: 1 }] }], eq: { weapon: 'g0' } });
  const by = id => mix.gear.find(g => g.id === id);
  assert.equal(mix.gear.length, 6, '紫、橙、金與新裝備不會被 cleanGear 丟掉');
  assert.deepEqual([by('p').lv, by('p').r, by('p').af], [8, 77, [{ k: 'crit', v: 0.05 }]]);
  assert.deepEqual([by('o').lv, by('o').r, by('y').lv, by('y').r], [10, 100, 12, 50]);
  assert.deepEqual([by('bad').lv, by('bad').r, by('bad').af], [3, 50, []]);
  assert.deepEqual([by('bad2').lv, by('bad2').r, by('bad2').af], [3, 100, [{ k: 'b', v: 2 }, { k: 'c', v: 1 }, { k: 'd', v: 1 }]]);
  noUndef(mix.gear);
  /* 再整理一次結果不變（舊頁面存回來、新頁面再讀，不會越洗越亂） */
  const again = normalizeNw(JSON.parse(JSON.stringify(mix)));
  assert.deepEqual(again.gear, mix.gear);
  /* 本機舊存檔搬格式的路（gearV 0）也補欄位 */
  const o = defaultNw(); o.starter = 'staff'; o.gw = ['testblade']; cleanGear(o, { starter: 'staff', gw: ['testblade'] });
  assert.ok(o.gear.every(g => g.lv >= 1 && g.r === 50));
});

test('gearFields／cleanAffix：不改傳進來的物件、保留不認得的欄位', () => {
  const src = { id: 'z', k: 'coo_hat', c: 'green', p: 1, t: 9, future: { a: 1 } }, copy = JSON.parse(JSON.stringify(src));
  const out = gearFields(src);
  assert.deepEqual(src, copy); assert.notEqual(out, src);
  assert.deepEqual(out, { ...copy, lv: 3, r: 50 });
  assert.deepEqual(cleanAffix(undefined), []);
  assert.deepEqual(cleanAffix([{ k: 'a', v: 1, extra: 9 }]), [{ k: 'a', v: 1 }]);
  assert.equal(gearFields({ id: 'q', k: 'coo_hat', c: 'rainbow', p: 0, t: 0 }).lv, 1);
});

test('新做出來的裝備一開始就有 lv／r（不用等下次讀檔才補）', () => {
  const nw = normalizeNw({ starter: 'staff', coins: 500, mats: { coo_feather: 8 }, bp: ['bp_cloth_hat'] });
  const hat = doCraft(nw, 'cloth_hat', 'gray');
  assert.deepEqual([hat.lv, hat.r], [1, 50]);
  const g = giveGear(nw, 'coo_hat', 'green', 2, 5);
  assert.deepEqual([g.lv, g.r, g.p], [3, 50, 2]);
  setStarter(nw, 'bow');
  assert.ok(nw.gear.every(x => x.lv >= 1 && x.r >= 0));
  noUndef(nw.gear);
});
