import { test } from 'node:test';
import assert from 'node:assert/strict';
import { giveQuestGear } from '../../core/progress/quest-gear.js';
import { applyQuestReward } from '../../core/progress/side.js';
import { MAIN_QUEST_ROWS as MAIN_QUESTS } from '../../data/quests.js';
/* 旗標 __NW_LOOT__ 2026-12-14 起預設開；這份測試測的是「旗標關」的舊行為，所以一開始就強制關（要測旗標開的地方自己設 true，用完 OFF() 回來） */
const OFF = () => { globalThis.location = { hostname: 'localhost' }; globalThis.window = { __NW_LOOT__: false }; }; OFF();

const nw = () => ({ starter: 'dagger', coins: 0, bp: [], mats: {}, items: {}, words: [], gear: [{ id: 'g0', k: 'w_dagger', c: 'gray', p: 0, t: 0, s: 1 }], eq: { weapon: 'g0' } });
const flag = on => { if (on) { globalThis.location = { hostname: 'localhost' }; globalThis.window = { __NW_LOOT__: true }; } else { OFF(); } };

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

test('旗標開：sc3（學會 3 張圖紙）隱藏、主線 1-5／2-3 hold；關著都照舊', async () => {
  const { sideVisible } = await import('../../core/progress/side.js');
  const { MAIN_QUESTS } = await import('../../core/progress/quests.js');
  const sc3 = { id: 'sc3', stage: '2b' }, other = { id: 'sc1', stage: '2b' }, n = { quest: { done: [] }, zone: {}, hr: 20, unl: {}, gear: [], forge: {} };
  const q = id => MAIN_QUESTS.find(x => x.id === id);
  assert.equal(sideVisible(sc3), true);
  flag(true);
  try { assert.equal(sideVisible(sc3), false); assert.equal(sideVisible(other), true); assert.equal(q('1-5').hold(n), true); assert.equal(q('2-3').hold(n), true); } finally { flag(false); }
  assert.equal(sideVisible(sc3), true);
});

test('旗標開：主線不會卡住——做到 1-4 或 2-2 的人，下一個任務還會出現（1-5、2-3 被跳過），而且做得完', async () => {
  const { MAIN_QUESTS, currentQuest } = await import('../../core/progress/quests.js');
  const ids = MAIN_QUESTS.map(q => q.id);
  for (const last of ['1-4', '2-2']) {
    const done = ids.slice(0, ids.indexOf(last) + 1);
    const base = { quest: { done: [...done], p: {} }, unl: { forge: 1, rooms: 2 }, gear: [], forge: {}, hr: 99, zone: { grass: 5, forest: 5 }, dex: {}, hunts: 50, mats: {}, bp: [], stage: undefined };
    flag(true);
    try {
      const cur = currentQuest(base);
      assert.ok(cur, `做到 ${last}：旗標開時下一個任務存在`);
      assert.notEqual(cur.id, '1-5'); assert.notEqual(cur.id, '2-3');
    } finally { flag(false); }
  }
});
