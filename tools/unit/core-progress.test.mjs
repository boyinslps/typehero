/* core/progress：獵人等級、區域與星級、建築解鎖、主線／試玩任務、稱號、支線與每週任務。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { goldenSet, sampleNw } from './_golden.mjs';
import * as H from '../../core/progress/hr.js';
import * as Z from '../../core/progress/zones.js';
import * as U from '../../core/progress/unlocks.js';
import * as Q from '../../core/progress/quests.js';
import * as Wd from '../../core/progress/words.js';
import * as SD from '../../core/progress/side-data.js';
import * as S from '../../core/progress/side.js';
import { twDay, twWeek } from '../../core/util/time.js';
import { VILLAGE } from '../../data/village.js';
import { HR_MAX } from '../../data/balance.js';
/* 旗標 __NW_LOOT__ 2026-12-14 起預設開；這份測試測的是「旗標關」的舊行為，所以一開始就強制關（要測旗標開的地方自己設 true，用完 OFF() 回來） */
const OFF = () => { globalThis.location = { hostname: 'localhost' }; globalThis.window = { __NW_LOOT__: false }; }; OFF();

const G = goldenSet('core-progress');
const T0 = 1764720000000;
const WEEK = 7 * 86400000;

test('hr：升級所需經驗、加經驗升級（滿級歸零）', async () => {
  assert.deepEqual([1, 2, 3, 10].map(H.hrNeed), [20, 35, 50, 155]);
  assert.equal(H.expTotal(1), 0);
  assert.equal(H.expTotal(3, 5), 20 + 35 + 5);
  const nw = await sampleNw({ hr: 1, hrExp: 0, stars: 0 });
  assert.equal(H.addHrExp(nw, 19), 0);
  assert.equal(H.addHrExp(nw, 1), 1);
  assert.deepEqual([nw.hr, nw.hrExp, nw.stars], [2, 0, 1]);
  assert.equal(H.addHrExp(nw, 35 + 50 + 5), 2);                      // 一次連升兩級，零頭留著
  assert.deepEqual([nw.hr, nw.hrExp], [4, 5]);
  G.check('addHrExp', await (async () => { const n = await sampleNw({ hr: 1, hrExp: 3, stars: 0 }); return [H.addHrExp(n, 500), n.hr, n.hrExp, n.stars]; })());
  const top = await sampleNw({ hr: HR_MAX, hrExp: 10 });
  H.addHrExp(top, 99999);
  assert.deepEqual([top.hr, top.hrExp], [HR_MAX, 0]);                    // 滿級經驗歸零
  G.check('expTotal', [[1], [5], [10, 7], [HR_MAX]].map(a => H.expTotal(...a)));
});

test('zones：區域解鎖、星級、新星級一天最多開幾個', async () => {
  const nw = await sampleNw({ zone: { grass: 5, forest: 0 } });
  assert.equal(Z.zoneOpen(nw, 'grass'), true);
  assert.equal(Z.zoneOpen(nw, 'forest'), true);                      // 草原 ★5 打贏才開
  assert.equal(Z.zoneOpen(await sampleNw({ zone: { grass: 4 } }), 'forest'), false);
  assert.equal(Z.zoneOpen(nw, 'nowhere'), false);
  assert.equal(Z.starOpen(nw, 'forest', 1), true);
  assert.equal(Z.starOpen(nw, 'forest', 2), false);
  assert.equal(Z.starOpen(nw, 'grass', 5), true);
  const d = twDay(T0);
  nw.day = { d, n: 1, work: 0, st: 2, ws: 0 };
  assert.equal(Z.newStarLocked(nw, 'forest', 1, d, true), true);     // 新星級今天開滿了
  assert.equal(Z.newStarLocked(nw, 'grass', 5, d, true), false);     // 打贏過的星級隨時可重打
  assert.equal(Z.newStarLocked(nw, 'forest', 1, d, false), false);
  assert.equal(Z.newStarLocked(nw, 'forest', 1, d + 1, true), false);
  assert.equal(Z.newStarLocked(nw, 'forest', 1, null, true), false);
  G.check('newStarLocked', [[d, true], [d, false], [d + 1, true], [undefined, true]].map(([x, on]) => Z.newStarLocked(nw, 'forest', 1, x, on)));
});

test('unlocks：建築等級鎖、老師解鎖、下一棟', async () => {
  const b = Object.fromEntries(VILLAGE.buildings.map(x => [x.id, x]));
  const nw = await sampleNw({ hr: 1, unl: {}, unlV: 1 });
  assert.equal(U.lvOk(nw, 'forge', undefined), true);                // 沒有等級限制
  assert.equal(U.lvOk(nw, 'forge', 5), false);
  nw.hr = 5; assert.equal(U.lvOk(nw, 'forge', 5), true);
  nw.hr = 1; nw.unl.forge = 1; assert.equal(U.lvOk(nw, 'forge', 5), true);   // 解開就不收回
  assert.ok(U.lvBuildings().length >= 2);
  G.check('lvBuildings', U.lvBuildings().map(x => [x.id, x.lv]));
  const n2 = await sampleNw({ hr: 1, unl: {}, unlV: 1 });
  G.check('buildingOpen/Locked', VILLAGE.buildings.map(x => [x.id, U.buildingOpen(n2, x), U.buildingLocked(n2, x)]));
  const open = VILLAGE.buildings.filter(x => U.buildingOpen(n2, x));
  assert.ok(open.every(x => !x.lv || (n2.hr || 1) >= x.lv));
  const lockedNow = VILLAGE.buildings.filter(x => U.buildingLocked(n2, x));
  assert.ok(lockedNow.length > 0 && lockedNow.every(x => !U.buildingOpen(n2, x)));
  /* syncUnlocks：等級到了的記成 1；回傳新解開的 */
  const n3 = await sampleNw({ hr: 99, unl: {}, unlV: 1 });
  const got = U.syncUnlocks(n3);
  assert.ok(got.length > 0 && got.every(id => n3.unl[id] === 1));
  assert.deepEqual(U.syncUnlocks(n3), []);
  G.check('syncUnlocks', got);
  /* grantUnlock：'*' ＝ 段有開的全部，只動 act 的 */
  const n4 = await sampleNw({ hr: 1, unl: {}, unlV: 1 });
  assert.deepEqual(U.grantUnlock(n4, 'nope'), []);
  const g1 = U.grantUnlock(n4, '*');
  assert.ok(g1.length > 0);
  assert.deepEqual(U.grantUnlock(n4, '*'), []);
  G.check('grantUnlock', g1);
  const nl = U.nextLock(n2);
  assert.ok(nl && nl.need >= 0);
  assert.equal(U.nextLock(n3), null);
  G.check('nextLock', nl && { id: nl.b.id, need: nl.need });
  G.check('unlockedNames', [U.unlockedNames(n2), U.unlockedNames(n3)]);
  assert.deepEqual(U.doorTile({ x: 3, y: 4 }), [4, 7]);
  assert.ok(b.hub || b.forge);
});

test('quests：試玩任務、主線任務表、補經驗目標（時間可注入）、目前目標', async () => {
  G.check('TESTER_MISSIONS', Q.TESTER_MISSIONS.map(m => [m.id, m.coins, typeof m.test]));
  const nw = await sampleNw({ dex: { coo: 1, frog: 1, shroom: 1 }, tm: {}, bugs: 5, fb: {}, coins: 0 });
  nw.tut = { dodge: 1, defend: 1, attack: 1 };
  const got = Q.checkMissions(nw);
  assert.ok(got.length >= 4);
  assert.equal(nw.coins, got.reduce((a, m) => a + m.coins, 0));
  assert.deepEqual(Q.checkMissions(nw), []);                         // 只領一次
  G.check('checkMissions', got.map(m => m.id));
  G.check('MAIN_QUESTS', Q.MAIN_QUESTS.map(q => [q.id, q.ch, q.t, q.unlock || '', !!q.hold, !!q.test, !!q.target || !!q.targetOf]));
  const uq = Q.MAIN_QUESTS.find(q => q.unlock);
  assert.ok(uq && typeof uq.tOf === 'function');
  assert.equal(Q.qText({}, { t: 'abc' }), 'abc');
  assert.equal(Q.qText({}, { t: 'abc', tOf: () => 'xyz' }), 'xyz');
  const low = await sampleNw({ hr: 1, hrExp: 0, zone: { grass: 0 }, dex: {}, quest: { done: ['1-0', '1-0a', '1-1', '1-2'] } });
  const u1 = Q.unlockTarget(low, uq, T0), u2 = Q.unlockTarget(low, uq, T0 + 3 * 86400000);
  assert.ok(u1.n >= 1 && u1.n <= 3);
  assert.equal(typeof u1.X, 'string');
  G.check('unlockTarget', [u1, u2, Q.unlockTarget(await sampleNw({ hr: 5, hrExp: 0 }), uq, T0)]);
  G.check('uq-getters', [uq.t, uq.hint, uq.rewardText, uq.tOf(low), uq.prog(low), uq.test(low)]);
  const cq = Q.currentQuest(low);
  assert.ok(cq);
  G.check('currentQuest', [cq.id, Q.currentQuest(await sampleNw({ quest: { done: Q.MAIN_QUESTS.map(q => q.id) } }))]);
  const goal = Q.goalOf(low);
  G.check('goalOf', goal && { text: goal.text, building: goal.building, match: [{ rk: 'grass', mk: 'frog', star: 1 }, { rk: 'forest', mk: 'wolf', star: 5 }].map(goal.match) });
  assert.equal(Q.goalOf(await sampleNw({ quest: { done: Q.MAIN_QUESTS.map(q => q.id) } })), null);
});

test('words：稱號詞條、開放條件、組稱號', async () => {
  assert.ok(Wd.WORDS.length > 20);
  G.check('WORDS', Wd.WORDS.map(w => [w.id, w.w, w.g, !!w.wip, typeof w.test]));
  assert.equal(Wd.wordById('novice').w.length > 0, true);
  assert.equal(Wd.wordById('nope'), undefined);
  assert.equal(Wd.wordOpen({ wip: false }), true);
  assert.equal(Wd.wordOpen({ wip: '3s' }), true);
  assert.equal(Wd.wordOpen({ wip: '9z' }), false);
  const nw = await sampleNw({ words: [] });
  const got = Wd.checkWords(nw);
  assert.ok(got.length >= 1 && got.length === nw.words.length);
  assert.deepEqual(Wd.checkWords(nw), []);
  G.check('checkWords', [got, nw.words]);
  Wd.setTitleParts(nw, ['novice', 'novice', 'nope', 'rookie', 'skilled', 'senior']);
  assert.deepEqual(nw.titleParts.length <= 3, true);
  assert.equal(nw.title, nw.titleParts.map(id => Wd.wordById(id).w).join(''));
  G.check('setTitleParts', [nw.titleParts, nw.title]);
});

test('side-data：支線與每週任務表、popc', () => {
  assert.deepEqual([0, 1, 3, 7, 255, -1].map(S.popc ? SD.popc : SD.popc), [0, 1, 2, 3, 8, 32]);
  G.check('SIDE_QUESTS', SD.SIDE_QUESTS.map(q => [q.id, q.stage, q.need, !!q.on, !!q.test, !!q.prog]));
  G.check('SIDE_WEEKLY', SD.SIDE_WEEKLY.map(q => [q.id, q.stage || '', !!q.elite, !!q.on, typeof q.t, typeof q.need]));
});

test('side：領獎、換週抽三張、事件進度、完成', async () => {
  const nw = await sampleNw({ mats: {}, coins: 0, items: {}, bp: [], side: undefined });
  /* 獎勵發放 */
  const r = S.applyQuestReward(nw, { coins: 50, hrExp: 5, items: { potion: 2 }, mats: { coo_feather: 3, nope: 1 }, bp: ['bp_coo_hat'], word: 'novice', pickGreen: 1 });
  assert.equal(nw.coins, 50);
  assert.equal(nw.items.potion, 2);
  assert.equal(nw.mats.coo_feather >= 3, true);
  assert.equal('nope' in nw.mats, false);                            // 不認得的材料不給
  assert.deepEqual(nw.bp, ['bp_coo_hat']);
  assert.equal(r.green.length <= 1, true);
  G.check('applyQuestReward', { r, coins: nw.coins, mats: nw.mats, items: nw.items, bp: nw.bp, words: nw.words, hrExp: nw.hrExp });
  S.applyQuestReward(nw, { bp: ['bp_coo_hat'], dupCoins: true });
  assert.equal(nw.coins > 50, true);                                 // 重複圖紙換字元
  assert.deepEqual(S.applyQuestReward(nw, null), { green: [] });
  /* 自選綠材料 */
  const gn = await sampleNw({ dex: { coo: 1, frog: 1 }, mats: { coo_down: 5, frog_skin: 1 } });
  G.check('leastGreen', [S.leastGreen(gn), S.leastGreen(await sampleNw({ dex: {} }))]);
  G.check('greenChoices', S.greenChoices(gn));
  const mv = await sampleNw({ mats: { coo_down: 2 } });
  assert.equal(S.moveGreen(mv, 'coo_down', 'frog_skin'), true);
  assert.deepEqual([mv.mats.coo_down, mv.mats.frog_skin], [1, 1]);
  assert.equal(S.moveGreen(mv, 'coo_down', 'coo_down'), false);
  assert.equal(S.moveGreen(mv, 'frog_slime', 'frog_skin'), false);
  assert.equal(S.moveGreen(mv, 'coo_down', 'bp_coo_hat'), false);
  /* 每週：全校同一組 */
  const wk = twWeek(T0);
  assert.equal(S.weekIds(wk).length, 3);
  assert.deepEqual(S.weekIds(wk), S.weekIds(wk));
  G.check('weekIds', [wk, wk + 1, wk + 2].map(S.weekIds));
  const a = await sampleNw(), b = await sampleNw();
  assert.equal(S.sideRoll(a, T0), true);
  assert.equal(S.sideRoll(a, T0 + 1000), false);                     // 同一週不重抽
  assert.equal(S.sideRoll(b, T0 + WEEK), true);
  assert.equal(a.side.wk, wk);
  assert.equal(a.side.wq.split(',').length, 3);
  G.check('sideRoll', [a.side, b.side]);
  const wl = S.weeklyList(a);
  assert.equal(wl.length, 3);
  assert.ok(wl.every(w => w.n === 0 && !w.done && typeof w.t === 'string' && w.need >= 1));
  G.check('weeklyList', wl.map(w => [w.id, w.i, w.need, w.n, w.t]));
  assert.equal(S.weeklyRewardText(a), '灰色材料 ×2、獵人經驗 +20');
  /* 一次性支線 */
  const q1 = SD.SIDE_QUESTS[0];
  G.check('side-visible/zone/prog', SD.SIDE_QUESTS.map(q => [q.id, S.sideVisible(q), S.sideNeedsZone(a, q), S.sideProg(a, q)]));
  assert.equal(S.sideVisible(q1), true);
  /* 事件：送 run → 進度，達標就領獎；回傳完成清單 */
  const ev = await sampleNw({ side: { done: {}, p: {}, wk: 0, wq: '', wp: {}, wd: 0, wb: 0 }, dex: { coo: 3, frog: 2, shroom: 1, wolf: 1 }, zone: { grass: 5, forest: 5 } });
  const first = S.sideEvent(ev, 'run', { win: true, rk: 'forest', mk: 'wolf', star: 5, hits: 0, accuracy: 1, prevBest: 100, secs: 50, weapon: 'dagger', flow: 'guard' }, T0);
  G.check('sideEvent-run', { first, side: ev.side, coins: ev.coins, mats: ev.mats });
  const again = S.sideEvent(ev, 'run', { win: true, rk: 'forest', mk: 'wolf', star: 5, hits: 0, accuracy: 1, prevBest: 100, secs: 50, weapon: 'dagger', flow: 'guard' }, T0 + 1000);
  G.check('sideEvent-run2', { again, side: ev.side });
  G.check('sideEvent-buy-up', [S.sideEvent(ev, 'buy', { c: 'gray' }, T0), S.sideEvent(ev, 'up', {}, T0), S.sideEvent(ev, 'tp', {}, T0), S.sideEvent(ev, 'dex', {}, T0), S.sideEvent(ev, 'elite', { win: true }, T0)]);
  G.check('checkSide', S.checkSide(await sampleNw({ mats: { coo_down: 9, wolf_fang: 9 } }), T0));
  /* 這週抽到已刪掉的 w7（v3.18.2 前抽的）：只列 2 張，2 張做完就該拿全勤獎，不能卡在「要 3 張」 */
  const gone = await sampleNw({ side: { done: {}, p: {}, wk: twWeek(T0), wq: 'w5,w7,w6', wp: {}, wd: 0b101, wb: 0 } });
  assert.equal(S.weeklyList(gone).length, 2);
  const bonus = S.checkSide(gone, T0);
  assert.equal(gone.side.wb, 1);
  assert.ok(bonus.some(x => x.green === 1 || /任務都完成了/.test(x.t)));
  /* 旗標關掉＝什麼都不做 */
  const save = { location: globalThis.location, window: globalThis.window };
  try {
    globalThis.location = { hostname: 'localhost' }; globalThis.window = { __NW_SIDE__: false };
    assert.deepEqual(S.sideEvent(await sampleNw(), 'run', { win: true }, T0), []);
  } finally { for (const [k, v] of Object.entries(save)) { if (v === undefined) delete globalThis[k]; else globalThis[k] = v; } }
  void twDay;
});
