/* core/board：委託板（排單、撤下、補滿、刷新、畫面資料）。nw24 另外拿它跟 tools/nw-sim/board.mjs 逐字比對；
   這裡補「每個匯出函式至少一次」與黃金快照。同樣的 nw、now、seed 一定排出同樣的板子，所以可以存快照。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { goldenSet, sampleNw } from './_golden.mjs';
import { boardQuests } from '../../core/board/quests.js';
import * as B from '../../core/board/rot.js';
import { fits, ORDER } from '../../core/board/rot-goal.js';
import { BOARD } from '../../data/board.js';
import { hash32 } from '../../core/util/hash.js';
import { twDay } from '../../core/util/time.js';
/* 旗標 __NW_LOOT__ 2026-12-14 起預設開；這份測試測的是「旗標關」的舊行為，所以一開始就強制關（要測旗標開的地方自己設 true，用完 OFF() 回來） */
const OFF = () => { globalThis.location = { hostname: 'localhost' }; globalThis.window = { __NW_LOOT__: false }; }; OFF();

const G = goldenSet('core-board');
const NOW = 1764720000000;
const mid = () => sampleNw({ zone: { grass: 3, forest: 0 }, dex: { coo: 3, frog: 2, shroom: 1 }, fastMk: { 'coo:3': 118, 'frog:2': 90 }, quest: { done: ['1-0', '1-0a', '1-1', '1-2', '1-3', '1-4'] }, board: null });
const late = () => sampleNw({ zone: { grass: 5, forest: 5 }, dex: { coo: 9, frog: 9, shroom: 9, wolf: 9 }, fastMk: { 'coo:3': 40, 'wolf:5': 80 }, quest: { done: ['1-0'] } });

test('boardQuests：每個區域每隻魔物到「最高星＋1」，沒開的區域只放鎖', async () => {
  const nw = await mid();
  const list = boardQuests(nw, twDay(NOW));
  assert.ok(list.some(q => q.locked && q.rk === 'forest'));
  assert.ok(list.filter(q => !q.locked).every(q => q.star <= Math.min(5, (nw.zone[q.rk] || 0) + 1)));
  assert.ok(list.findIndex(q => q.locked) > list.findIndex(q => !q.locked));   // 鎖住的排後面
  G.check('boardQuests-mid', list);
  G.check('boardQuests-late', boardQuests(await late(), twDay(NOW), false));
});

test('小工具：Eof、parseId、mulberry', () => {
  assert.equal(B.Eof('grass', 1), 1);
  assert.equal(B.Eof('forest', 1), 6);
  assert.deepEqual(B.parseId('forest:wolf:3'), { id: 'forest:wolf:3', rk: 'forest', mk: 'wolf', star: 3 });
  assert.deepEqual(B.parseId(null), { id: null, rk: '', mk: undefined, star: NaN });
  const r = B.mulberry(123), r2 = B.mulberry(123);
  const xs = [r(), r(), r()];
  assert.deepEqual(xs, [r2(), r2(), r2()]);
  assert.ok(xs.every(x => x >= 0 && x < 1));
  G.check('mulberry', xs);
  assert.equal(B.dayOf(NOW), twDay(NOW));
  assert.equal(typeof hash32, 'function');
});

test('進度：cands、frontier、phiHat、pHat、band', async () => {
  const nw = await mid();
  assert.ok(B.cands(nw).every(q => !q.locked));
  const F = B.frontier(nw);
  assert.deepEqual([F.Ef, F.cleared], [3, false]);
  assert.equal(F.En, 4);
  G.check('frontier-mid', F);
  const L = await late();
  G.check('frontier-late', B.frontier(L));
  G.check('frontier-late-tlim', B.frontier(L, 120));
  const phi = B.phiHat(nw);
  assert.ok(phi >= 0.2 && phi <= 6);
  assert.equal(B.phiHat(await sampleNw({ fastMk: {}, fastest: {} })), BOARD.phi0);
  G.check('phiHat', [phi, B.phiHat(L), B.phiHat(await sampleNw({ fastMk: {}, fastest: { 'grass:3': 120, 'forest:2': 99999 } }))]);
  const q = B.parseId('grass:coo:2');
  assert.ok(B.pHat(q, phi, 480) > B.pHat(q, phi, 20));
  G.check('pHat', [[1, 480], [2, 480], [1, 30]].map(([p, t]) => B.pHat(q, p, t)));
  G.check('band', B.cands(nw).map(c => [c.id, B.band(nw, c)]));
  assert.equal(B.band(nw, B.parseId('grass:coo:1'), { Ef: 0, En: null, cleared: false }), 'mid');
});

test('目標、角色、填單', async () => {
  const nw = await mid(), F = B.frontier(nw), phi = B.phiHat(nw);
  const ctx = B.ctxOf(nw, { slots: {}, recent: [], out: [], lose: 0 }, NOW, [], 480);
  assert.deepEqual(Object.keys(ctx).sort(), ['F', 'board', 'goals', 'phi', 'tlim']);
  G.check('goalCards', ctx.goals.map(g => ({ id: g.id, kind: g.kind, why: g.why, q: g.q })));
  const evs = [{ id: 'e1', mk: 'frog', minStar: 2 }, { id: 'e2', mk: 'coo' }];
  const withEv = B.goalCards(nw, evs, { F, phi, tlim: 480, board: {} });
  assert.ok(withEv.length <= 2);
  G.check('goalCards-events', withEv.map(g => ({ id: g.id, kind: g.kind, ev: g.ev })));
  G.check('roleList', [B.roleList(nw, [], F), B.roleList(nw, ctx.goals, F), B.roleList(nw, withEv, F)]);
  const taken = [];
  const ids = ['goal0', 'hard', 'mid', 'easy'].map(k => { const id = B.fillOne(nw, k, ctx, taken, B.mulberry(5)); if (id) taken.push(id); return id; });
  assert.equal(new Set(ids.filter(Boolean)).size, ids.filter(Boolean).length);   // 不重複
  G.check('fillOne', ids);
});

test('排板、整理、進看板、打完、補滿、刷新', async () => {
  const nw = await mid();
  const b = B.pickBoard(nw, NOW, 7);
  assert.equal(b.v, 1);
  assert.ok(BOARD.keys.every(k => b.slots[k]));
  assert.deepEqual(b, B.pickBoard(nw, NOW, 7));                        // 純函式：同樣輸入同樣的板子
  assert.notDeepEqual(b.slots, B.pickBoard(nw, NOW, 8).slots);
  G.check('pickBoard', b);
  const rep = B.repair(nw, b, NOW, [], 480, 0);
  G.check('repair-noop', { board: rep.board, changed: rep.changed });
  const forced = B.repair(nw, b, NOW, [], 480, 0, [BOARD.keys[0]]);
  G.check('repair-force', { board: forced.board.slots, changed: forced.changed });
  /* ensureBoard：沒有板子→新排；同日→不動；隔天→整理；壞格→修 */
  const e1 = B.ensureBoard(nw, NOW, [], 480, 7);
  assert.equal(e1.why, 'new');
  nw.board = e1.board;
  assert.equal(B.ensureBoard(nw, NOW, [], 480, 7).why, 'same');
  const next = B.ensureBoard(nw, NOW + 86400000, [], 480, 7);
  assert.ok(['day', 'refill'].includes(next.why));
  G.check('ensureBoard', [e1.why, next.why, next.changed]);
  nw.board.slots[BOARD.keys[0]].id = 'forest:wolf:5';                    // 還沒開放的單子
  const fixed = B.ensureBoard(nw, NOW, [], 480, 7);
  assert.equal(fixed.why, 'fix');
  G.check('ensureBoard-fix', { why: fixed.why, changed: fixed.changed });
  nw.board = e1.board;
  /* 打完一場 */
  const target = nw.board.slots[BOARD.keys.find(k => nw.board.slots[k].id)].id;
  assert.deepEqual(B.afterRun(nw, nw.board, { valid: false, id: target }, NOW, [], 480), { board: nw.board, changed: [] });
  assert.deepEqual(B.afterRun(nw, nw.board, { valid: true, id: 'nope', win: true }, NOW, [], 480).changed, []);
  const lost = B.afterRun(nw, nw.board, { valid: true, id: target, win: false }, NOW, [], 480);
  assert.ok(JSON.stringify(lost.board).includes('"m":1'));
  G.check('afterRun-lose', lost);
  const won = B.afterRun(nw, nw.board, { valid: true, id: target, win: true }, NOW, [], 480);
  assert.equal(won.board.done, 1);
  assert.equal(won.board.last, target);
  assert.ok(!BOARD.keys.some(k => won.board.slots[k].id === target) || won.changed.length > 0);
  G.check('afterRun-win', won);
  /* 剩餘張數、全部打完、貼目標、補滿 */
  const ctx = B.ctxOf(nw, nw.board, NOW, [], 480);
  const left = B.leftCards(nw, nw.board, ctx);
  assert.ok(left.length >= 1);
  G.check('leftCards', left.length);
  assert.equal(B.allDone(nw, nw.board, [], 480), false);
  const empty = JSON.parse(JSON.stringify(nw.board)); BOARD.keys.forEach(k => { empty.slots[k] = { id: '', k: '', at: 0, m: 0 }; });
  assert.equal(B.allDone(nw, empty, []), true);
  const pg = B.postGoal(nw, empty, NOW, [], 480);
  G.check('postGoal', pg);
  const all = B.refillAll(nw, empty, NOW, [], 480, 'all');
  assert.equal(all.all, true);
  assert.ok(BOARD.keys.filter(k => all.board.slots[k].id).length >= 1);
  G.check('refillAll-all', { board: all.board.slots, changed: all.changed, cost: all.cost });
  /* 手動刷新：付費、一天最多 swapCost.length 次 */
  const sw = B.swapState(nw, nw.board, NOW);
  assert.deepEqual([sw.ok, sw.cost, sw.left], [true, BOARD.swapCost[0], BOARD.swapCost.length]);
  const r1 = B.refillAll(nw, nw.board, NOW, [], 480, 'swap');
  assert.equal(r1.cost, BOARD.swapCost[0]);
  assert.equal(r1.board.swapN, 1);
  G.check('refillAll-swap', { board: r1.board, changed: r1.changed, cost: r1.cost });
  let cur = nw.board, used = 0, lastRefused = '';
  for (let i = 0; i < BOARD.swapCost.length + 1; i++) { const r = B.refillAll(nw, cur, NOW, [], 480, 'swap'); if (r.refused) { lastRefused = r.refused; break; } cur = r.board; used++; }
  assert.ok(used <= BOARD.swapCost.length);
  assert.ok(['used', 'none'].includes(lastRefused));
  G.check('swapState-after', [B.swapState(nw, cur, NOW), B.swapState(nw, nw.board, NOW + 86400000)]);
});

test('firestoreOk：Firestore 不收 undefined、陣列裡的陣列、NaN', () => {
  assert.equal(B.firestoreOk({ a: 1, b: [1, 2], c: { d: 'x' }, e: null }), true);
  assert.equal(B.firestoreOk({ a: undefined }), false);
  assert.equal(B.firestoreOk({ a: [[1]] }), false);
  assert.equal(B.firestoreOk({ a: NaN }), false);
  assert.equal(B.firestoreOk([1, { x: [2] }]), true);
});

test('boardView：畫面要的卡片、鎖、活動說明', async () => {
  const nw = await mid();
  const b = B.pickBoard(nw, NOW, 7);
  const v = B.boardView(nw, b, [], 480, twDay(NOW));
  assert.equal(v.cards.length, BOARD.keys.filter(k => b.slots[k].id).length);
  assert.ok(v.locks.length >= 1 && v.locks[0].rk === 'forest');
  assert.ok(v.cards.every(c => ['easy', 'mid', 'hard'].includes(c.role)));
  G.check('boardView', { cards: v.cards.map(c => [c.key, c.id, c.role, c.tag, c.both]), locks: v.locks, notes: v.notes, cleared: v.cleared, left: v.left, goals: v.goals.map(g => g.id) });
  const ev = B.boardView(nw, b, [{ id: 'x', mk: 'wolf', title: '狼之日' }, { id: 'y', mk: 'frog', title: '蛙之日', minStar: 5 }], 480, twDay(NOW));
  G.check('boardView-events', ev.notes);
});

test('rot-goal：fits（rot.js 拆檔後內部共用）與 rot.js 對外匯出名單', async () => {
  const nw = await mid(), F = B.frontier(nw), phi = B.phiHat(nw);
  const ctx = { F, phi, tlim: 480, board: {}, goals: [] };
  const res = B.cands(nw).map(c => [c.id, fits(nw, c.id, 'easy', ctx, []), fits(nw, c.id, 'hard', ctx, [])]);
  G.check('fits', res);
  assert.ok(ORDER.includes('grass'));
  assert.equal('fits' in B, false);                       // 內部用的不外露，對外名單跟拆檔前一樣
});
