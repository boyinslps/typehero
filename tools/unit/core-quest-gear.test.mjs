import { test } from 'node:test';
import assert from 'node:assert/strict';
import { giveQuestGear } from '../../core/progress/quest-gear.js';
import { applyQuestReward } from '../../core/progress/side.js';
import { MAIN_QUEST_ROWS as MAIN_QUESTS } from '../../data/quests.js';

const nw = () => ({ starter: 'dagger', coins: 0, bp: [], mats: {}, items: {}, words: [], gear: [{ id: 'g0', k: 'w_dagger', c: 'gray', p: 0, t: 0, s: 1 }], eq: { weapon: 'g0' } });
const flag = on => { if (on) { globalThis.location = { hostname: 'localhost' }; globalThis.window = { __NW_LOOT__: true }; } else { delete globalThis.location; delete globalThis.window; } };

test('giveQuestGear：另外三種初心武器（灰）、自己的初心武器升綠、指定的一件；已經有就換字元', () => {
  const n = nw();
  assert.deepEqual(giveQuestGear(n, [{ starter: 'others', c: 'gray' }]).sort(), ['w_bow', 'w_crossbow', 'w_staff']);
  assert.deepEqual(giveQuestGear(n, [{ starter: 'self', c: 'green' }]), ['w_dagger']);
  assert.ok(n.gear.some(g => g.k === 'w_dagger' && g.c === 'green' && g.lv === 3 && g.r === 50));
  assert.deepEqual(giveQuestGear(n, [{ k: 'wolf_mail', c: 'blue' }]), ['wolf_mail']);
  const before = n.coins; assert.deepEqual(giveQuestGear(n, [{ k: 'wolf_mail', c: 'blue' }]), []); assert.ok(n.coins > before);
});
test('主線獎勵：旗標關＝照舊送圖紙、不送裝備；旗標開＝送裝備、不送圖紙', () => {
  const q = id => MAIN_QUESTS.find(x => x.id === id).reward;
  let n = nw(); applyQuestReward(n, q('2-2'));
  assert.deepEqual([n.bp.includes('bp_wolf_mail'), n.gear.some(g => g.k === 'wolf_mail')], [true, false]);
  flag(true);
  try {
    n = nw(); applyQuestReward(n, q('2-2'));
    assert.deepEqual([n.bp.includes('bp_wolf_mail'), n.gear.some(g => g.k === 'wolf_mail' && g.c === 'blue')], [false, true]);
    n = nw(); applyQuestReward(n, q('1-4')); assert.equal(n.gear.length, 4);
    n = nw(); applyQuestReward(n, q('3-2')); assert.ok(n.gear.some(g => g.k === 'flame_dagger'));
    n = nw(); applyQuestReward(n, q('1-7')); assert.ok(n.gear.some(g => g.k === 'w_dagger' && g.c === 'green'));
  } finally { flag(false); }
});
