/* core/board/regions.js、core/save/boards.js：委託板每區一塊（步驟 C）。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sampleNw } from './_golden.mjs';
import * as R from '../../core/board/regions.js';
import { cands, frontier, band, parseId } from '../../core/board/rot-goal.js';
import { firestoreOk, afterRun } from '../../core/board/rot.js';
import { normalizeBoards, normalizeBoard } from '../../core/save/boards.js';
import { normalizeNw } from '../../core/save/normalize.js';
import { BOARD } from '../../data/board.js';
import { twDay } from '../../core/util/time.js';

const NOW = 1764720000000, T = 480;
const both = () => sampleNw({ zone: { grass: 5, forest: 0 }, dex: { coo: 9, frog: 9, shroom: 9 }, fastMk: { 'coo:3': 60, 'frog:2': 50 }, quest: { done: ['1-0', '1-0a', '1-1', '1-2', '1-3', '1-4'] }, board: null, boards: {} });
const ids = b => BOARD.keys.map(k => b.slots[k].id).filter(Boolean);

test('區域：開放的區域、預設最高、scopeNw 只留那一區的單子，進度 Ef 仍看全部', async () => {
  const nw = await both();
  assert.deepEqual(R.boardRegions(nw), ['grass', 'forest']);
  assert.equal(R.topBoardRegion(nw), 'forest');
  assert.equal(R.topBoardRegion(await sampleNw({ zone: { grass: 2 } })), 'grass');
  const g = R.scopeNw(nw, 'grass'), f = R.scopeNw(nw, 'forest');
  assert.ok(cands(g).length && cands(g).every(q => q.rk === 'grass'));
  assert.ok(cands(f).length && cands(f).every(q => q.rk === 'forest'));
  assert.ok(cands(nw).some(q => q.rk === 'grass') && cands(nw).some(q => q.rk === 'forest'), '沒有區域限制時兩區都在（舊行為）');
  assert.equal(frontier(g).Ef, frontier(nw).Ef); assert.equal(frontier(f).Ef, 5);
  /* 森林還沒打過任何一星：第一顆星的三隻都算剛好（不然板子只剩一張挑戰單）；草原那塊板上沒有挑戰 */
  assert.ok(cands(f).every(q => band(f, q, frontier(f)) === 'mid'));
  assert.ok(cands(g).every(q => band(g, q, frontier(g)) !== 'hard'));
  /* 森林打過 ★1 以後，下一顆星（★2）才是挑戰；沒有區域限制的舊算法照舊 */
  const f1 = R.scopeNw(await sampleNw({ zone: { grass: 5, forest: 1 }, dex: { coo: 9, wolf: 1 } }), 'forest');
  assert.deepEqual(cands(f1).filter(q => band(f1, q, frontier(f1)) === 'hard').map(q => q.star), [2, 2, 2]);
  const g0 = await sampleNw({ zone: { grass: 5, forest: 0 } });
  assert.ok(cands(g0).filter(q => q.rk === 'forest').every(q => band(g0, q, frontier(g0)) === 'hard'), '舊的一塊板：森林 ★1 照舊是挑戰');
  assert.equal(nw.board, null); assert.equal(g.board, null);
});

test('排板：每區一塊，單子都屬於自己那一區，兩塊板互不影響、換日也各自整理', async () => {
  const nw = await both();
  const eg = R.ensureRegionBoard(nw, 'grass', NOW, [], T, 7), ef = R.ensureRegionBoard(nw, 'forest', NOW, [], T, 7);
  assert.equal(eg.why, 'new'); assert.equal(ef.why, 'new');
  assert.ok(ids(eg.board).length >= 3 && ids(eg.board).every(id => id.startsWith('grass:')));
  assert.ok(ids(ef.board).length >= 3 && ids(ef.board).every(id => id.startsWith('forest:')));
  assert.notEqual(eg.board.seed, ef.board.seed, '種子每區不同');
  R.setRegionBoard(nw, 'grass', eg.board); R.setRegionBoard(nw, 'forest', ef.board);
  assert.equal(R.ensureRegionBoard(nw, 'forest', NOW, [], T, 7).why, 'same');
  assert.equal(R.ensureRegionBoard(nw, 'grass', NOW + 86400000, [], T, 7).why, 'day');
  assert.equal(nw.board, null, '舊的 nw.board 不碰');
  assert.ok(firestoreOk(nw.boards));
  const v = R.regionBoardView(nw, 'forest', [], T, twDay(NOW));
  assert.equal(v.rk, 'forest'); assert.equal(v.cleared, false);
  assert.ok(v.cards.length && v.cards.every(c => c.rk === 'forest'));
  assert.equal(R.regionBoardView(nw, 'grass', [], T, twDay(NOW)).cleared, true, '草原 ★5 都打贏了');
});

test('打完一場：只動那一區的板子', async () => {
  const nw = await both();
  R.setRegionBoard(nw, 'grass', R.ensureRegionBoard(nw, 'grass', NOW, [], T, 3).board);
  R.setRegionBoard(nw, 'forest', R.ensureRegionBoard(nw, 'forest', NOW, [], T, 3).board);
  const gBefore = JSON.stringify(nw.boards.grass), id = ids(nw.boards.forest)[0];
  const r = R.afterRegionRun(nw, 'forest', { id, win: true, valid: true, wasHard: false }, NOW, [], T);
  assert.ok(!ids(r.board).includes(id) && r.board.done === 1);
  assert.equal(JSON.stringify(nw.boards.grass), gBefore);
  const lose = R.afterRegionRun(nw, 'forest', { id, win: false, valid: true, wasHard: false }, NOW, [], T);
  assert.ok(ids(lose.board).includes(id));
  assert.deepEqual(afterRun(R.scopeNw(nw, 'forest'), nw.boards.forest, { id, win: true, valid: true, wasHard: false }, NOW, [], T).board, r.board);
});

test('刷新：每天全部的板子合起來算，不會每區多一份免費次數', async () => {
  const nw = await both(); nw.coins = 9999;
  for (const rk of ['grass', 'forest']) R.setRegionBoard(nw, rk, R.ensureRegionBoard(nw, rk, NOW, [], T, 5).board);
  assert.equal(R.swapUsedToday(nw, NOW), 0);
  const total = BOARD.swapCost.length;
  let used = 0;
  for (let i = 0; i < total; i++) {
    const rk = i % 2 ? 'forest' : 'grass', st = R.regionSwapState(nw, rk, NOW, [], T);
    assert.equal(st.cost, BOARD.swapCost[used], `第 ${i + 1} 次的價錢兩區一起算`);
    const r = R.regionRefill(nw, rk, NOW, [], T);
    if (r.refused) break;
    R.setRegionBoard(nw, rk, r.board); used++;
    assert.equal(R.swapUsedToday(nw, NOW), used);
  }
  assert.ok(used >= 2, '至少換得成幾次');
  if (used === total) { assert.equal(R.regionSwapState(nw, 'grass', NOW, [], T).why, 'used'); assert.equal(R.regionSwapState(nw, 'forest', NOW, [], T).why, 'used'); }
  assert.equal(R.swapUsedToday(nw, NOW + 86400000), 0, '隔天歸零');
});

test('存檔：boards 整理、舊的一塊板只搬一次到最高區域、nw.board 不動', async () => {
  const nw0 = await both();
  const legacy = R.ensureRegionBoard({ ...nw0, boards: {} }, 'grass', NOW, [], T, 9).board;
  legacy.swapN = 2; legacy.swap = twDay(NOW); legacy.swapCoin = 40;
  const old = { ...JSON.parse(JSON.stringify(nw0)), board: legacy };
  const n = normalizeNw(old);
  assert.deepEqual(Object.keys(n.boards), ['forest'], '搬進最高的開放區域');
  assert.deepEqual(n.boards.forest, n.board); assert.deepEqual(n.board, normalizeBoard(legacy), 'nw.board 原樣');
  assert.equal(n.boards.forest.swapN, 2, '種子、刷新次數都帶著');
  /* 再整理一次、或 boards 已經有東西：不再搬 */
  assert.deepEqual(normalizeNw(JSON.parse(JSON.stringify(n))).boards, n.boards);
  const only = normalizeNw({ ...JSON.parse(JSON.stringify(old)), boards: { grass: normalizeBoard(legacy) } });
  assert.deepEqual(Object.keys(only.boards), ['grass']);
  /* 壞資料 */
  assert.deepEqual(normalizeBoards(null, null, n), {}); assert.deepEqual(normalizeBoards([], null, n), {});
  assert.deepEqual(Object.keys(normalizeBoards({ grass: { v: 2 }, nowhere: normalizeBoard(legacy), forest: 5 }, null, n)), []);
  assert.deepEqual(normalizeBoards(undefined, null, n), {});
  assert.deepEqual(Object.keys(normalizeBoards(undefined, legacy, await sampleNw({ zone: { grass: 1 } }))), ['grass'], '只開草原：搬進草原');
  assert.ok(firestoreOk(n.boards));
  assert.deepEqual(normalizeNw({}).boards, {});
});
