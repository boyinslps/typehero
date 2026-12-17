/* core/gear：裝備資料、屬性加總、外觀、材料挑選、打造／強化／穿上、舊存檔搬移。
   時間與亂數一律用參數凍結（now、rnd），不動全域。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { goldenSet, sampleNw } from './_golden.mjs';
import * as I from '../../core/gear/items.js';
import * as W from '../../core/gear/weapons.js';
import * as S from '../../core/gear/stats.js';
import * as L from '../../core/gear/look.js';
import * as M from '../../core/gear/materials.js';
import * as Lg from '../../core/gear/legacy.js';
import * as F from '../../core/gear/forge.js';
import { defaultNw } from '../../core/save/normalize.js';
import { defColors } from '../../data/gear.js';
/* 旗標 __NW_LOOT__ 2026-12-14 起預設開；這份測試測的是「旗標關」的舊行為，所以一開始就強制關（要測旗標開的地方自己設 true，用完 OFF() 回來） */
const OFF = () => { globalThis.location = { hostname: 'localhost' }; globalThis.window = { __NW_LOOT__: false }; }; OFF();

const G = goldenSet('core-gear');
const NOW = 1764720000000;
const seq = (...xs) => { let i = 0; return () => xs[i++ % xs.length]; };
const rich = (p) => sampleNw(Object.assign({ bp: ['bp_coo_hat', 'bp_flame_dagger', 'bp_cloth_hat', 'bp_cloth_vest'], mats: { coo_feather: 20, coo_down: 10, shroom_cap: 6, shroom_spore: 6, frog_slime: 8, wolf_fang: 8, wolf_fur: 8 }, coins: 2000 }, p));

test('items：數值公式與一件裝備的查詢', async () => {
  assert.equal(I.colorRank('blue'), 2);
  assert.equal(I.colorRank('purple'), 3);                           // 存檔認得紫橙金（接在藍後面），不認得的顏色才是 -1
  assert.equal(I.colorRank('rainbow'), -1);
  assert.equal(I.slotValue('weapon', 'gray', 0), 100);
  assert.equal(I.slotValue('weapon', 'green', 5), 120);          // 下一色 +0 ＝ 上一色 +5
  assert.equal(I.slotValue('weapon', 'blue', 0, 112), 112);       // fixed 取代 base
  assert.equal(I.gearPowerOf('gray', 5), 20);
  assert.ok(I.gearPowerOf('green', 0) > I.gearPowerOf('gray', 5));
  G.check('slotValue', ['weapon', 'helm', 'armor', 'gloves', 'boots'].flatMap(s => ['gray', 'green', 'blue'].map(c => I.slotValue(s, c, 3))));
  assert.equal(I.gearDef('nope'), null);
  assert.equal(I.gearDef(5), null);
  assert.equal(I.gearDef('cloth_hat').slot, 'helm');
  const tb = I.gearDef('testblade');                              // 老師送的武器現場組成裝備定義
  assert.deepEqual([tb.slot, tb.gift, tb.fixed.c], ['weapon', true, 'green']);
  G.check('gearDef', ['w_staff', 'coo_hat', 'testblade', 'flame_dagger', 'wolf_mail'].map(I.gearDef));
  assert.deepEqual(I.gearKeys(), Object.keys((await import('../../data/gear.js')).GEAR_DEFS));
  assert.equal(I.defColors, defColors);                           // 同一個函式（data/ 與 core/ 共用，不是兩份）
  assert.deepEqual(I.defColors(I.gearDef('cloth_hat')), ['gray']);
  assert.deepEqual(I.defColors(I.gearDef('testblade')), ['green']);
  assert.deepEqual(I.defColors(null), []);
  assert.equal(I.defTopColor(I.gearDef('coo_hat')), 'green');
  assert.equal(I.defTopColor(null), 'gray');
  const nw = await rich();
  assert.equal(I.gearItem(nw, 'g2').k, 'cloth_hat');
  assert.equal(I.gearItem(nw, 'zz'), null);
  assert.equal(I.gearItem(null, 'g2'), null);
  assert.equal(I.equippedItem(nw, 'helm').id, 'g2');
  assert.equal(I.equippedItem(nw, 'armor'), null);
  assert.equal(I.equippedItem({}, 'helm'), null);
  const it = I.gearItem(nw, 'g2');
  assert.equal(I.itemName(it), '布帽 +2');
  assert.equal(I.itemName({ k: 'xx', p: 0 }), '？？？');
  assert.equal(I.itemPower(it), I.gearPowerOf('green', 2));
  G.check('itemValue', nw.gear.map(I.itemValue));
  G.check('valueText', ['weapon', 'helm', 'armor', 'gloves', 'boots'].map(s => I.valueText(s, 12.5)));
  G.check('itemText', nw.gear.map(I.itemText));
  assert.equal(I.itemText({ k: 'xx', c: 'gray', p: 0 }), '');
});

test('weapons：初心／老師送／加碼武器的查詢與目前武器', async () => {
  assert.equal(W.weaponInfo('dagger').name.length > 0, true);
  assert.equal(W.weaponInfo('testblade').name, '測試者之刃');
  assert.equal(W.weaponBase('flame_dagger'), 'dagger');
  assert.equal(W.weaponBase('staff'), 'staff');
  G.check('weaponInfo', ['staff', 'bow', 'dagger', 'crossbow', 'testblade', 'flame_dagger', 'zzz'].map(W.weaponInfo));
  const nw = await rich();
  assert.equal(W.curWeapon(nw), 'dagger');
  nw.gear.push({ id: 'g9', k: 'flame_dagger', c: 'blue', p: 0, t: 1 }); nw.eq.weapon = 'g9';
  assert.equal(W.curWeapon(nw), 'flame_dagger');
  assert.equal(W.curWeapon({ starter: 'bow', equip: '', gw: [] }), 'bow');                          // 沒轉成裝備格式的舊資料
  assert.equal(W.curWeapon({ starter: 'bow', equip: 'testblade', gw: ['testblade'] }), 'testblade');
});

test('stats：五格加總、屬性倍率、防具說明', async () => {
  const nw = await rich();
  const gs = S.gearStats(nw);
  assert.deepEqual(gs, { atk: 100, elem: null, hp: 31, cut: 0, shield: 0, warn: 0, pw: 10 + I.gearPowerOf('green', 2) });
  G.check('gearStats-rich', gs);
  nw.gear.push({ id: 'g9', k: 'flame_dagger', c: 'blue', p: 5, t: 1 }); nw.eq.weapon = 'g9';
  const hot = S.gearStats(nw);
  assert.equal(hot.elem, 'fire');
  G.check('gearStats-flame', hot);
  assert.deepEqual(S.gearStats({ gear: [], eq: {} }), { atk: 100, elem: null, hp: 0, cut: 0, shield: 0, warn: 0, pw: 0 });
  assert.equal(S.elemMulOf(null, 'coo'), 1);
  assert.equal(S.elemMulOf('fire', 'nobody'), 1);
  G.check('elemMulOf', ['coo', 'frog', 'shroom', 'wolf'].map(mk => S.elemMulOf('fire', mk)));
  G.check('gearMul', ['coo', 'wolf'].map(mk => S.gearMul(hot, mk)));
  assert.ok(S.gearMul({ atk: 999, elem: null }, 'coo') <= 1.37);   // GEAR_CAP
  assert.equal(S.monShortName('wolf').includes('（'), false);
  assert.equal(S.monShortName('xx'), 'xx');
  G.check('attackingMons', S.attackingMons());
  assert.equal(S.slotNote('weapon'), '打對的字，傷害會變多。');
  assert.match(S.slotNote('helm'), /對會攻擊你的魔物才有用/);
  G.check('slotNote', ['weapon', 'helm', 'armor'].map(S.slotNote));
});

test('look：外觀', async () => {
  const look = L.heroLook({ style: 1, hair: 2, skin: 1 }, 'flame_dagger');
  assert.deepEqual([look.weapon, look.wfx], ['dagger', 'fire']);
  assert.equal(L.heroLook(null, null).weapon, 'staff');
  assert.equal(L.heroLook(null, 'bow', { armor: '#123456' }).armor, '#123456');   // gear 參數蓋掉預設
  G.check('heroLook', [L.heroLook({ style: 1, hair: 2, skin: 1 }, 'bow'), look, L.heroLook(undefined, undefined)]);
  assert.equal(L.shadeHex('#808080', -0.5), '#404040');
  assert.equal(L.shadeHex('#000000', 1), '#ffffff');
  const nw = await rich();
  nw.gear.push({ id: 'g4', k: 'cloth_vest', c: 'gray', p: 5, t: 4 }); nw.eq.armor = 'g4';
  const gl = L.gearLook(nw);
  assert.equal(gl.trim, '#e8b64c');                                 // +5 金色花邊
  assert.equal(gl.helm, 'cloth');
  G.check('gearLook', gl);
  assert.deepEqual(L.gearLook({ gear: [], eq: {} }), {});
});

test('materials：挑材料、圖紙、id 判斷', async () => {
  const nw = await rich();
  const a = M.pickAny(nw, 'gray', 5);
  assert.equal(a.ok, true);
  assert.equal(Object.values(a.use).reduce((x, y) => x + y, 0), 5);
  assert.ok(a.cand.every(c => c.color === 'gray' || c.color === 'green' || c.color === 'blue'));
  G.check('pickAny-gray5', a);
  G.check('pickAny-green-exact', M.pickAny(nw, 'green', 4, { exact: true }));
  G.check('pickAny-prefer', M.pickAny(nw, 'gray', 3, { prefer: ['shroom_cap'] }));
  const none = M.pickAny({ mats: {} }, 'gray', 2);
  assert.deepEqual([none.ok, none.short, none.have], [false, 2, 0]);
  assert.equal(M.usedText({ coo_feather: 2, shroom_cap: 1 }).includes('×2'), true);
  G.check('usedText', M.usedText({ coo_feather: 2, shroom_cap: 1, ghost: 3 }));
  assert.equal(M.bpKnown(nw, I.gearDef('coo_hat')), true);
  assert.equal(M.bpKnown(nw, I.gearDef('shroom_cap')), false);
  assert.equal(M.bpKnown(nw, I.gearDef('w_dagger')), true);        // 自己的初心武器免圖紙
  assert.equal(M.bpKnown(nw, null), true);
  assert.equal(M.isBpId('bp_coo_hat'), true);
  assert.equal(M.isBpId('coo_feather'), false);
  assert.equal(M.isMatId('coo_feather'), true);
  assert.equal(M.isMatId('bp_coo_hat'), false);
  assert.equal(M.isMatId('nope'), false);
  assert.equal(M.isMatId(5), false);
});

test('legacy：舊存檔搬成裝備格式、舊欄位照寫', async () => {
  const o = defaultNw(); o.starter = 'staff'; o.gw = ['testblade']; o.equip = 'testblade';
  const d = { starter: 'staff', gw: ['testblade'], equip: 'testblade' };
  Lg.cleanGear(o, d);
  assert.equal(o.gearV, 1);
  assert.deepEqual(o.gear.map(g => g.id), ['g0', 'gw_testblade']);
  assert.equal(o.eq.weapon, 'gw_testblade');
  assert.equal(o.equip, 'testblade');
  G.check('cleanGear-legacy', { gear: o.gear, eq: o.eq, gw: o.gw, equip: o.equip });
  /* gearV 1 但裝備資料不見：只放初心武器，不重搬 */
  const w = console.warn; let warned = 0; console.warn = () => { warned++; };
  const o2 = defaultNw(); o2.starter = 'bow';
  Lg.cleanGear(o2, { gearV: 1 });
  console.warn = w;
  assert.equal(warned, 1);
  assert.deepEqual(o2.gear.map(g => g.k), ['w_bow']);
  /* gearV 1 有壞項目：只留合法的、eq 指到錯格的清掉 */
  const o3 = defaultNw(); o3.starter = 'dagger';
  const d3 = { gearV: 1, gear: [{ id: 'g1', k: 'w_dagger', c: 'gray', p: 0, s: 1 }, { id: 'g2', k: 'cloth_hat', c: 'green', p: 2 }, { id: 'x', k: 'nope', c: 'gray', p: 0 }, null, { id: 'y', k: 'cloth_hat', c: 'gray', p: 9 }], eq: { weapon: 'g2', helm: 'g1' } };
  Lg.cleanGear(o3, d3);
  assert.deepEqual(o3.gear.map(g => g.id), ['g1', 'g2']);
  assert.deepEqual(o3.eq, { weapon: 'g1', helm: null, armor: null, gloves: null, boots: null });
  G.check('cleanGear-mixed', { gear: o3.gear, eq: o3.eq });
  const n = defaultNw(); n.gear = [{ id: 'a', k: 'testblade', c: 'green', p: 0 }, { id: 'b', k: 'testblade', c: 'green', p: 1 }, { id: 'c', k: 'w_staff', c: 'gray', p: 0 }]; n.eq.weapon = 'b';
  Lg.syncLegacy(n);
  assert.deepEqual([n.equip, n.gw], ['testblade', ['testblade']]);
  n.eq.weapon = 'c'; Lg.syncLegacy(n);
  assert.equal(n.equip, '');
});

test('forge：打造、強化、穿上、配方清單、提示', async () => {
  const nw = await rich();
  const ck = F.craftCheck(nw, 'coo_hat', 'green');
  assert.equal(ck.ok, true);
  G.check('craftCheck-ok', { ...ck, def: undefined });
  const no = F.craftCheck(nw, 'wolf_mail', 'blue');                 // 沒學圖紙
  assert.deepEqual([no.ok, no.blocked], [false, true]);
  assert.equal(no.why, '還沒學會這張圖紙');
  assert.equal(F.craftCheck(nw, 'nope', 'gray').why, '這個做不出來');
  assert.equal(F.craftCheck(nw, 'coo_hat', 'blue').why, '這個做不出來');
  const poor = await rich({ coins: 0, mats: {} });
  assert.equal(F.craftCheck(poor, 'coo_hat', 'green').lack[0].what, '字元');
  G.check('craftCheck-poor', { ...F.craftCheck(poor, 'coo_hat', 'green'), def: undefined });
  /* newGearId：注入時間；亂數凍結 */
  const mr = Math.random; Math.random = () => 0.5;
  try { assert.equal(F.newGearId({ gear: [] }, NOW), 'g' + Math.floor(0.5 * 36 ** 4).toString(36).padStart(4, '0')); } finally { Math.random = mr; }
  const used = { gear: Array.from({ length: 1 }, () => ({ id: 'g' + Math.floor(0.25 * 36 ** 4).toString(36).padStart(4, '0') })) };
  Math.random = () => 0.25;
  try { assert.equal(F.newGearId(used, NOW), 'g' + NOW.toString(36)); } finally { Math.random = mr; }   // 50 次都撞號才退回時間
  /* doCraft：扣材料與字元、放進一件 +0；不夠回 null 且什麼都不動 */
  const before = JSON.stringify(poor);
  assert.equal(F.doCraft(poor, 'coo_hat', 'green', undefined, 5), null);
  assert.equal(JSON.stringify(poor), before);
  const made = F.doCraft(nw, 'coo_hat', 'green', undefined, 777, NOW);
  assert.deepEqual([made.k, made.c, made.p, made.t], ['coo_hat', 'green', 0, 777]);
  assert.equal(nw.forge.made, 3);
  assert.equal(F.doCraft(nw, 'cloth_vest', 'gray', undefined, 0, NOW).t, NOW);   // t 沒給 → 用注入的時間
  assert.equal(nw.coins, 2000 - ck.coins - F.craftCheck(await rich(), 'cloth_vest', 'gray').coins);
  G.check('doCraft-nw', { coins: nw.coins, mats: nw.mats, forge: nw.forge, ids: nw.gear.map(g => g.k + g.c) });
  /* 強化 */
  assert.equal(F.upCost({ p: 5, c: 'gray' }), null);
  assert.deepEqual(F.upCost({ p: 0, c: 'blue' }), { coins: 60, mats: 1 });
  G.check('upCost', [0, 1, 2, 3, 4, 5].map(p => F.upCost({ p, c: 'green' })));
  const up = F.upCheck(nw, 'g3');                                   // g3 已是 +5
  assert.equal(up.ok, false);
  assert.match(up.why, /\+5/);
  assert.equal(F.upCheck(nw, 'zz').why, '找不到這件裝備');
  const g2 = F.upCheck(nw, 'g2');
  assert.equal(g2.ok, true);
  G.check('upCheck', { ...g2, it: undefined });
  const c0 = nw.coins, top = nw.forge.top;
  const upd = F.doUpgrade(nw, 'g2');
  assert.equal(upd.p, 3);
  assert.equal(nw.coins, c0 - g2.coins);
  assert.equal(nw.forge.ups, 3);
  assert.equal(nw.forge.top, Math.max(top, 3));
  assert.equal(F.doUpgrade(nw, 'g3'), null);
  G.check('doUpgrade-mats', nw.mats);
  /* 穿上與戰力 */
  assert.equal(F.doEquip(nw, 'g3'), true);
  assert.equal(nw.eq.helm, 'g3');
  assert.equal(F.doEquip(nw, 'nope'), false);
  assert.equal(F.powerGain(nw, 'g2'), I.itemPower(I.gearItem(nw, 'g2')) - I.itemPower(I.gearItem(nw, 'g3')));
  assert.equal(F.powerGain(nw, 'nope'), 0);
  assert.equal(F.gearPower(nw), S.gearStats(nw).pw);
  /* 清單與提示 */
  const list = F.craftList(await rich());
  assert.ok(list.length > 3);
  assert.ok(list[0].can || list.every(x => !x.can));
  G.check('craftList', list.map(x => [x.key, x.can, x.vers.map(v => [v.c, v.ck.ok])]));
  G.check('forgeHint-can', F.forgeHint(await rich()));
  G.check('forgeHint-near', F.forgeHint(await rich({ coins: 0, mats: { coo_feather: 3 } })));
  G.check('forgeHint-null', F.forgeHint(await rich({ coins: 0, mats: {}, bp: [], starter: 'dagger' })));
  /* 圖紙：機率與保底（rnd 注入） */
  const nb = await rich({ bp: [] });
  assert.deepEqual(F.rollBlueprints(nb, 'coo', seq(0.99)), []);
  assert.equal(nb.bpDry.coo, 1);
  const got = F.rollBlueprints(nb, 'coo', seq(0));
  assert.equal(got.length >= 1, true);
  assert.equal(nb.bpDry.coo, 0);
  assert.deepEqual(F.rollBlueprints(nb, 'nobody', seq(0)), []);
  const pity = await rich({ bp: [], bpDry: { coo: 999 } });
  assert.equal(F.rollBlueprints(pity, 'coo', seq(0.99, 0.5)).length, 1);   // 保底必掉一張
  G.check('rollBlueprints', { got, bp: nb.bp, pity: pity.bp });
  const cl = await rich({ bp: [] });
  const cb = F.giveClothBps(cl);
  assert.equal(cb.length, 4);
  assert.deepEqual(F.giveClothBps(cl), []);                          // 只送一次
  /* 換初心武器 */
  const st = await rich();
  F.setStarter(st, 'staff');
  assert.deepEqual([st.starter, st.gear.find(g => g.s).k], ['staff', 'w_staff']);
  const fresh = defaultNw(); F.setStarter(fresh, 'bow');
  assert.deepEqual([fresh.gear.length, fresh.eq.weapon, fresh.gear[0].k], [1, 'g0', 'w_bow']);
  /* 老師送的裝備 */
  const gv = await rich();
  const gi = F.giveGear(gv, 'cloth_hat', 'blue', 9, 5, NOW);        // 顏色不在做得出的清單 → 改成最低色；強化封頂 5
  assert.deepEqual([gi.c, gi.p, gi.t], ['gray', 5, 5]);
  assert.equal(F.giveGear(gv, 'coo_hat', 'green', 0, undefined, NOW).t, NOW);
  assert.equal(F.giveGear(gv, 'nope', 'gray', 0), null);
  gv.gear = Array.from({ length: 60 }, (_, i) => ({ id: 'x' + i, k: 'w_staff', c: 'gray', p: 0 }));
  assert.equal(F.giveGear(gv, 'coo_hat', 'gray', 0), 'full');
  assert.equal(F.giftGearOk({ key: 'coo_hat', c: 'green', p: 2 }), true);
  assert.equal(F.giftGearOk({ key: 'coo_hat', c: 'blue', p: 2 }), true, '信箱可以送任何顏色');
  assert.equal(F.giftGearOk({ key: 'coo_hat', c: 'rainbow', p: 2 }), false);
  assert.equal(F.giftGearOk({ key: 'coo_hat', c: 'gold', p: 2, lv: 11 }), false);
  assert.equal(F.giftGearOk({ key: 'coo_hat', c: 'gold', p: 2, lv: 10 }), true);
  assert.equal(F.giftGearOk({ key: 'coo_hat', c: 'green', p: 6 }), false);
  assert.equal(F.giftGearOk(null), false);
});
