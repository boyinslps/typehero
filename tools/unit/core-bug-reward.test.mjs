import test from 'node:test';
import assert from 'node:assert/strict';
import { bugRewardItems, bugRewardText } from '../../core/economy/bug-reward.js';
import { MAT_INFO } from '../../data/mats.js';
import { MONSTERS } from '../../data/monsters.js';

const seeded = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const names = k => (MAT_INFO[k] || [k])[0];

test('抓蟲獎勵：種類數照嚴重度，沒有武器、裝備', () => {
  for (const sev of [1, 2, 3]) for (let i = 1; i <= 40; i++) {
    const it = bugRewardItems({ dex: { coo: 1, frog: 1, wolf: 1 } }, sev, seeded(i));
    assert.equal(it.length, sev);
    for (const r of it) assert.ok(['coins', 'mat'].includes(r.type), r.type);
    assert.ok(it.every(r => r.n >= 1 && Number.isInteger(r.n)));
    assert.ok(it.filter(r => r.type === 'mat').every(r => MAT_INFO[r.key]), '材料 id 要存在');
  }
});

test('抓蟲獎勵：只給打過的魔物掉的材料，強化石顏色不超過進度', () => {
  for (let i = 1; i <= 60; i++) {
    const it = bugRewardItems({ dex: { coo: 1, frog: 1, shroom: 1 } }, 3, seeded(i));
    const own = new Set(['coo', 'frog', 'shroom'].flatMap(id => MONSTERS[id].drops.map(d => d[0])));
    for (const r of it.filter(x => x.type === 'mat' && !x.key.startsWith('ust_'))) assert.ok(own.has(r.key), r.key);
    assert.ok(!it.some(r => r.key === 'ust_blue'), '沒打過炎牙狼不給藍強化石');
  }
});

test('抓蟲獎勵：圖鑑是空的也能給（強化石＋字元），文字可讀', () => {
  const it = bugRewardItems({ dex: {} }, 3, seeded(7));
  assert.deepEqual(it.map(r => r.type).sort(), ['coins', 'mat']);
  assert.match(bugRewardText(it, names), /強化石 ×1/);
  assert.equal(bugRewardItems(null, 1, seeded(3)).length, 1);
});
