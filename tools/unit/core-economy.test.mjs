/* core/economy：獎勵比例、一天的帳、獵人經驗與字元、字元回報、改名卡。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { goldenSet } from './_golden.mjs';
import * as R from '../../core/economy/rewards.js';

const G = goldenSet('core-economy');

test('bugCoins／lessonCoins：嚴重度 1～3 倍、教學字元', () => {
  assert.equal(R.bugCoins(1) * 2, R.bugCoins(2));
  assert.equal(R.bugCoins(1) * 3, R.bugCoins(3));
  assert.equal(R.bugCoins(99), R.bugCoins(3));
  assert.equal(R.bugCoins('x'), R.bugCoins(1));
  G.check('bugCoins', [0, 1, 2, 3, 4, '2', null].map(R.bugCoins));
  assert.notEqual(R.lessonCoins('flow'), undefined);
  G.check('lessonCoins', ['flow', 'dodge', 'x'].map(R.lessonCoins));
});

test('huntExp／huntCoins：贏是 1×、輸是一半', () => {
  assert.equal(R.huntExp(10, false) * 2, R.huntExp(10, true));
  assert.equal(R.huntCoins(0, true), 20);
  G.check('huntExp/Coins', [1, 10, 30, 55].flatMap(lv => [R.huntExp(lv, true), R.huntExp(lv, false), R.huntCoins(lv, true), R.huntCoins(lv, false)]));
});

test('rewardRatio：贏＝1；輸／逃走看有在打字的秒數與打掉的血', () => {
  assert.equal(R.rewardRatio(true, 0, 0, 0), 1);
  assert.equal(R.rewardRatio(false, 0, 600, 0), 0);                  // 完全沒打字
  const half = R.rewardRatio(false, 300, 300, 0.5);
  assert.ok(half > 0 && half < 1);
  assert.ok(R.rewardRatio(false, 600, 600, 1) <= 1);
  G.check('rewardRatio', [[false, 0, 600, 0], [false, 100, 300, 0.3], [false, 300, 300, 0.5], [false, 900, 100, 2], [false, 'x', 'y', 'z'], [true, 1, 1, 1]].map(a => R.rewardRatio(...a)));
});

test('dayStep：第 5 場起減半、勤勞只算打字秒數、跨日歸零、不改傳進來的物件', () => {
  const prev = { d: 100, n: 3, work: 0, st: 0, ws: 500 };
  const snap = JSON.stringify(prev);
  const a = R.dayStep(prev, 100, { live: 200, fastWin: true });
  assert.equal(JSON.stringify(prev), snap);
  assert.deepEqual([a.day.n, a.full, a.fast, a.work], [4, true, true, 1]);   // 500＋200 滿 600 → 勤勞 +1，零頭 100
  assert.equal(a.day.ws, 100);
  const b = R.dayStep({ ...prev, n: 4 }, 100, { live: 9999, fastWin: true });
  assert.deepEqual([b.full, b.fast, b.work], [false, false, 0]);             // 第 5 場起沒有 ⚡ 也不累積勤勞
  const c = R.dayStep(prev, 101, { live: 0, newStar: true });
  assert.deepEqual([c.day.d, c.day.n, c.day.st, c.day.work], [101, 1, 1, 0]);
  const d = R.dayStep(null, 5, {});
  assert.deepEqual(d.day, { d: 5, n: 1, work: 0, st: 0, ws: 0 });
  const cap = R.dayStep({ d: 1, n: 0, work: 2, st: 0, ws: 0 }, 1, { live: 6000 });
  assert.deepEqual([cap.work, cap.day.work, cap.day.ws], [0, 2, 0]);          // 勤勞到上限就停、零頭清掉
  G.check('dayStep', [a, b, c, d, cap]);
});

test('giveRenameCard：回新的 items，張數 0～99，不改原物件', () => {
  const nw = { items: { potion: 1, renameCard: 98 } };
  const it = R.giveRenameCard(nw, 5);
  assert.deepEqual(it, { potion: 1, renameCard: 99 });
  assert.equal(nw.items.renameCard, 98);
  assert.deepEqual(R.giveRenameCard(null), { renameCard: 1 });
  assert.deepEqual(R.giveRenameCard({ items: {} }, -3), { renameCard: 0 });
  G.check('giveRenameCard', [R.giveRenameCard({ items: {} }, 2), R.giveRenameCard({ items: { renameCard: 1.9 } }), R.giveRenameCard(undefined, 'x')]);
});
