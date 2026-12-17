import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dropList, rangeText } from '../../core/gear/drop-list.js';
import { LOOT_TABLE } from '../../core/gear/loot-table.js';
import { MONSTERS } from '../../data/monsters.js';

test('rangeText：同色一個字，不同色「低～高」', () => {
  assert.equal(rangeText('gray', 'gray'), '灰');
  assert.equal(rangeText('gray', 'blue'), '灰～藍');
  assert.equal(rangeText('blue', 'orange'), '藍～橙');
});
test('dropList：材料照魔物 drops；裝備照 LOOT_TABLE，最高色＝hi、不寫死', () => {
  for (const mk of Object.keys(MONSTERS)) {
    const l = dropList(mk);
    assert.equal(l.mats.length, MONSTERS[mk].drops.length);
    assert.equal(l.gear.length, Object.values(LOOT_TABLE).filter(d => d.mk === mk).length, mk);
    l.gear.forEach(g => assert.ok(g.lo && g.hi && g.name && ['gear', 'weapon'].includes(g.kind)));
  }
});
test('dropList：指定區域只留那一區的套裝，主題武器兩區都有', () => {
  const grass = dropList('coo', 'grass').gear, forest = dropList('coo', 'forest').gear;
  assert.ok(grass.every(g => g.region !== 'forest') && forest.every(g => g.region !== 'grass'));
  assert.ok(grass.some(g => g.kind === 'weapon') && forest.some(g => g.kind === 'weapon'));
});
