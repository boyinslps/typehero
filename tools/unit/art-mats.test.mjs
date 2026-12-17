/* 魔物掉的每一種材料都要有自己的圖（art/mats.js），新增材料忘了畫會在這裡被抓到。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MT } from '../../art/mats.js';
import { MONSTERS } from '../../data/monsters.js';

test('每隻魔物的掉落材料都有專屬圖', () => {
  const ids = Object.values(MONSTERS).flatMap(m => (m.drops || []).map(d => d[0]));
  assert.ok(ids.length >= 8);
  assert.deepEqual(ids.filter(id => typeof MT[id] !== 'function'), []);
});
