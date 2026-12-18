import test from 'node:test'; import assert from 'node:assert/strict';
import { MONSTERS, ATTACKS_V2 } from '../../data/monsters.js';
import { REGIONS } from '../../data/regions.js';
import { boardQuests } from '../../core/board/quests.js';
import { defaultNw } from '../../core/save/normalize.js';
test('batch-1 C 新魔物：每區至少一隻預定、wip 暫代、攻擊表齊', () => {
  const news = Object.entries(MONSTERS).filter(([, m]) => m.wip);
  assert.ok(news.length >= 7);
  for (const rk of Object.keys(REGIONS)) assert.ok(news.some(([, m]) => m.region === rk) || REGIONS[rk].mons.some(mk => MONSTERS[mk].wip), rk);
  for (const [k, m] of news) { assert.ok(m.name.includes('暫代'), k); assert.ok(ATTACKS_V2[k].length, k); assert.ok(m.hpMul > 0.5 && m.hpMul < 2, k); }
});
test('wip 魔物不上委託板', () => {
  const qs = boardQuests(defaultNw());
  assert.ok(!qs.some(q => MONSTERS[q.mk] && MONSTERS[q.mk].wip));
});
