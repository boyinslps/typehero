/* 第 3b 段（珊瑚海岸、熔岩火山）先做好不開放：沒開 3b 時表一個字都不差；開了（localhost 覆寫）才攤進去、而且資料完整。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { MONSTERS, ATTACKS_V2, ATTACK_DMG } from '../../data/monsters.js';
import { REGIONS } from '../../data/regions.js';
import { STD_SECS, FASTEST_FLOOR } from '../../data/std-secs.js';
import { BIGMAP } from '../../data/bigmap.js';
import { ELITE } from '../../data/side.js';
import { MAT_INFO } from '../../data/mats.js';
import { S3B, MONSTERS_3B, REGIONS_3B, STD_SECS_3B } from '../../data/stage-3b.js';

const NEW = Object.keys(MONSTERS_3B);
test('正式站（沒開 3b）：新魔物、新區域、新材料都不在表裡', () => {
  assert.equal(S3B, false);
  assert.deepEqual(Object.keys(MONSTERS), ['coo', 'frog', 'shroom', 'wolf']);
  for (const k of NEW) { assert.ok(!(k in ATTACKS_V2) && !(k in ATTACK_DMG) && !(k in FASTEST_FLOOR) && !(k in ELITE.names), k); }
  assert.deepEqual(REGIONS.coast, { name: '珊瑚海岸', icon: '🌊', wip: 3 });
  assert.deepEqual(REGIONS.volcano, { name: '熔岩火山', icon: '🌋', wip: 3 });
  assert.ok(!Object.keys(STD_SECS).some(k => /^(coast|volcano):/.test(k)));
  assert.ok(!Object.keys(BIGMAP.spots).some(k => /^(coast|volcano):/.test(k)));
  for (const m of Object.values(MONSTERS_3B)) for (const [id] of m.drops) assert.ok(!(id in MAT_INFO), id);
});

test('新魔物不掉圖紙、每隻都有攻擊表與 5 個星級的標準秒數', () => {
  for (const [k, m] of Object.entries(MONSTERS_3B)) { assert.deepEqual(m.rare, [], k); assert.ok(m.attacks.length >= 2, k); }
  for (const [rk, r] of Object.entries(REGIONS_3B)) for (const mk of r.mons) {
    const s = STD_SECS_3B[`${rk}:${mk}`]; assert.equal(s.length, 5); assert.ok(s.every(x => x > 0), `${rk}:${mk}`);
  }
});

test('localhost 開了 3b：攤進去、區域沒有 wip、海岸 ★1 魔物等級 16', () => {
  const root = fileURLToPath(new URL('../../', import.meta.url));
  const code = `globalThis.location={hostname:'localhost'};globalThis.window=globalThis;globalThis.__NW_STAGES__=['1','3b'];
    const { MONSTERS, ATTACKS_V2 } = await import('./data/monsters.js'); const { REGIONS } = await import('./data/regions.js');
    const { MAT_INFO } = await import('./data/mats.js'); const { zoneOpen } = await import('./core/progress/zones.js'); const { regionLv, stdSecs } = await import('./core/combat/monsters.js');
    const nw = { zone: { grass: 5, forest: 5 } };
    console.log(JSON.stringify({ mons: Object.keys(MONSTERS), atk: ATTACKS_V2.lava, coast: REGIONS.coast.wip === undefined, mat: MAT_INFO.ink_pearl,
      open: zoneOpen(nw, 'coast') && zoneOpen(nw, 'volcano'), shut: zoneOpen({ zone: { forest: 4 } }, 'coast'), lv: regionLv('coast', 1), std: stdSecs('volcano', 'crab', 5) }));`;
  const out = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', code], { cwd: root, env: { ...process.env, NODE_NO_WARNINGS: '1' } }).toString());
  assert.deepEqual(out.mons, ['coo', 'frog', 'shroom', 'wolf', 'ink', 'octo', 'lava', 'crab']);
  assert.deepEqual(out.atk, ['slam']);
  assert.equal(out.coast, true); assert.deepEqual(out.mat, ['黑珍珠', 'blue']);
  assert.equal(out.open, true, '森林 ★5 打贏就開海岸與火山'); assert.equal(out.shut, false);
  assert.equal(out.lv, 16); assert.equal(out.std, STD_SECS_3B['volcano:crab'][4]);
});

test('第 4 章主線（海岸與火山）：沒開 3b 不在 MAIN_QUESTS；開了才有、順序接在後面、能照存檔判斷完成', () => {
  const root = fileURLToPath(new URL('../../', import.meta.url));
  const run = stages => JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', `globalThis.location={hostname:'localhost'};globalThis.window=globalThis;globalThis.__NW_STAGES__=${JSON.stringify(stages)};
    const { MAIN_QUESTS } = await import('./core/progress/quests.js');
    const q = id => MAIN_QUESTS.find(x => x.id === id);
    const nw = { zone: { grass: 5, forest: 5, coast: 5, volcano: 1 }, fastMk: { 'ink:4': 30 } };
    console.log(JSON.stringify({ ids: MAIN_QUESTS.map(x => x.id).filter(x => x.startsWith('4-')), t: ['4-1', '4-2', '4-3', '4-4', '4-5'].map(id => q(id) ? !!q(id).test(nw) : null), ch: q('4-1') && q('4-1').ch }));`],
    { cwd: root, env: { ...process.env, NODE_NO_WARNINGS: '1' } }).toString());
  assert.deepEqual(run(['1', '2b']).ids, []);
  const on = run(['1', '2b', '3b']);
  assert.deepEqual(on.ids, ['4-1', '4-2', '4-3', '4-4', '4-5']); assert.equal(on.ch, 4);
  assert.deepEqual(on.t, [true, true, true, true, false]);   // 火山只到 ★1：4-5 還沒完成
});
