import test from 'node:test'; import assert from 'node:assert/strict';
import { GEAR_DEFS, GEAR_TB, POWER_BASE } from '../../data/gear.js';
import { MAT_INFO } from '../../data/mats.js';
test('batch-1 D 新裝備：各色階都有、配方材料存在、圖紙未掛掉落（wip）', () => {
  const news = Object.values(GEAR_DEFS).filter(g => g.wip);
  assert.ok(news.length >= 6);
  const colors = new Set(news.flatMap(g => Object.keys(g.ver)));
  for (const c of ['gray', 'green', 'blue']) assert.ok(colors.has(c), c);
  for (const g of news) {
    assert.ok(g.name.includes('暫代')); assert.ok(MAT_INFO[g.bp], g.bp);
    for (const v of Object.values(g.ver)) for (const [id] of v.mats || []) assert.ok(MAT_INFO[id], id);
  }
});
test('色階曲線不變：下一色 +0 戰力高於上一色（POWER_BASE 遞增、GEAR_TB 遞增）', () => {
  const cs = ['gray', 'green', 'blue', 'purple', 'orange', 'gold'];
  for (let i = 1; i < cs.length; i++) assert.ok(POWER_BASE[cs[i]] > POWER_BASE[cs[i - 1]]);
  for (const t of Object.values(GEAR_TB)) for (let i = 1; i < t.base.length; i++) assert.ok(t.base[i] > t.base[i - 1]);
});
