/* 魔物紀錄保持人與破紀錄獎勵（core/ranking/records.js）、HR／戰力榜（core/ranking/rank-lv.js）、進步榜新規則 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { recordRank, recPayout, recCoins, REC_WINS } from '../../core/ranking/records.js';
import { levelLists, levelStats } from '../../core/ranking/rank-lv.js';
import { updateBoards } from '../../core/ranking/rank-calc.js';
import { gradeOf } from '../../core/ranking/rank-run.js';

const L = [{ v: 40 }, { v: 45 }, { v: 50 }, { v: 60 }];

test('recordRank：前三名才算；同秒數不算贏；比「人做不到」還快的不算', () => {
  assert.equal(recordRank(L, 39, 'coo'), 1);
  assert.equal(recordRank(L, 42, 'coo'), 2);
  assert.equal(recordRank(L, 49, 'coo'), 3);
  assert.equal(recordRank(L, 50, 'coo'), 0, '同第 3 名的秒數：不算贏');
  assert.equal(recordRank(L, 55, 'coo'), 0);
  assert.equal(recordRank(undefined, 80, 'coo'), 1, '沒有人上榜：第一個');
  assert.equal(recordRank([{ v: 40 }], 41, 'coo'), 2, '榜上不到 3 人：還有位置');
  assert.equal(recordRank(L, 5, 'coo'), 0, '比 FASTEST_FLOOR（coo 9 秒）還快');
  assert.equal(recordRank(L, 0, 'coo'), 0);
  assert.equal(recordRank(L, NaN, 'coo'), 0);
});

test('recCoins／recPayout：第 1／2／3 名＝贏 3／2／1 場；只在名次變好時補差額，不會重複領', () => {
  assert.deepEqual(REC_WINS, { 1: 3, 2: 2, 3: 1 });
  assert.equal(recCoins(1, 50), 150);
  assert.equal(recCoins(0, 50), 0);
  assert.equal(recCoins(1, NaN), 0);
  assert.equal(recPayout(0, 3, 50), 50);
  assert.equal(recPayout(3, 1, 50), 150 - 50, '第 3 名升到第 1 名：補差額');
  assert.equal(recPayout(1, 1, 50), 0, '已經領過第 1 名');
  assert.equal(recPayout(1, 3, 50), 0, '名次掉下來不扣、也不再領');
  assert.equal(recPayout(0, 0, 50), 0);
  assert.equal(recPayout(0, 1, 50) + recPayout(1, 1, 50), 150, '同一格再打破也不會多領');
});

test('levelLists：HR、戰力各前 N 名；同分同名次；先不上榜與別年級不列；神秘獵人', () => {
  const people = {
    '五年級4班_1號': { name: '甲', hide: false, cls: '五年級4班', seat: 1, hr: 12, pw: 90 },
    '五年級4班_2號': { name: '乙', hide: true, cls: '五年級4班', seat: 2, hr: 12, pw: 120 },
    '五年級4班_3號': { name: '丙', hide: false, cls: '五年級4班', seat: 3, hr: 8, pw: 0 },
    '五年級4班_4號': { name: '丁', hide: false, cls: '五年級4班', seat: 4, hr: 20, pw: 200 },
    '六年級1班_1號': { name: '戊', hide: false, cls: '六年級1班', seat: 1, hr: 30, pw: 300 },
    '五年級4班_5號': { name: '己', hide: false, cls: '五年級4班', seat: 5, hr: 1, pw: 5 }
  };
  const r = levelLists(people, '5', gradeOf, id => id.endsWith('_4號'), 3);
  assert.deepEqual(r.hr.map(x => [x.s, x.v, x.r]), [[1, 12, 1], [2, 12, 1], [3, 8, 3]], '丁被先不上榜、戊是別年級；12 同分同名次');
  assert.equal(r.hr[1].n.includes('乙'), false, 'hide 的人不顯示名字');
  assert.deepEqual(r.pw.map(x => [x.s, x.v]), [[2, 120], [1, 90], [5, 5]], '戰力 0 不列');
  assert.deepEqual(levelLists(null, '5', gradeOf, () => false, 3), { hr: [], pw: [] });
});

test('publish：板子帶 hr／pw 前 10 名（老師端 people 給）', () => {
  const people = { '五年級4班_5號': { name: '甲', hide: false, cls: '五年級4班', seat: 5, hr: 7, pw: 60 } };
  const r = updateBoards(null, [], { now: 1795579200000, people });
  assert.equal(r.boards['5'].hr[0].v, 7);
  assert.equal(r.boards['5'].pw[0].v, 60);
  assert.deepEqual(r.boards['4'].hr, []);
});

test('levelStats：主線只算認得的任務、探索＝各區最高星數加總（每區最多 5）', () => {
  assert.deepEqual(levelStats({ hr: 7, quest: { done: ['1-0', '1-1', 'zzz'] }, zone: { grass: 5, forest: 9, coast: 2 } }), { nwHr: 7, nwMain: 2, nwExp: 12 });
  assert.deepEqual(levelStats({}), { nwHr: 0, nwMain: 0, nwExp: 0 });
});
