/* 破紀錄獎勵（screens/hunt-rec.js）：假的 C 回傳 mg_scores 查詢結果（nw.fastMk），驗證發獎條件與只補差額 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { recordReward } from '../../screens/hunt-rec.js';
import { clearFastRecords as clearRankCache } from '../../svc/fast-records.js';
import { huntCoins } from '../../core/economy/rewards.js';
import { regionLv } from '../../core/combat/monsters.js';

const board = fast => ({ v: 1, g: '5', t: 1, week: 1, improve: [], fast, acc: { list: [], more: 0 }, cut: {} });
const row = (c, s, v) => ({ c, s, n: 'x', v, r: 1, up: 0 });
const mkX = (b, nw = {}) => {
  const log = { toast: [], saved: 0, queued: 0, flushed: 0 };
  const X = {
    ME: { className: '五年級3班', seat: 5 }, nw: { coins: 10, rec: {}, ...nw }, toast: t => log.toast.push(t), saveNw: () => { log.saved++; }, queueRun: () => { log.queued++; }, flushRuns: () => { log.flushed++; },
    C: { online: () => true, withTimeout: p => p, db: {}, fb: {
      where: () => 0, orderBy: () => 0, limit: () => 0, documentId: () => 0,
      list: async (db, col) => {
        if (col !== 'mg_scores') return { forEach() {} };   // 暱稱隱藏（mg_bugboard）：沒人隱藏
        const docs = Object.entries(b.fast).flatMap(([k, rows]) => rows.map(r => ({ id: r.c + '_' + r.s, data: () => ({ className: `五年級${+r.c.slice(1)}班`, seat: r.s, nwNick: r.n, nw: { fastMk: { [k]: r.v } } }) })));
        return { forEach: f => docs.sort((a, z) => a.data().nw.fastMk['coo:2'] - z.data().nw.fastMk['coo:2']).forEach(f) };
      } } }
  };
  return { X, log };
};
const res = (o = {}) => ({ valid: true, mk: 'coo', rk: 'grass', star: 2, secs: 40, accuracy: 1, ...o });
const BASE = huntCoins(regionLv('grass', 2), true);
globalThis.window = globalThis.window || { __NW_STAGES__: ['1', '2a', '2b', '3s'], location: { hostname: 'localhost' } };

test('擠進前三名發字元；同一格只補差額、不重複領', async () => {
  clearRankCache();
  const { X, log } = mkX(board({ 'coo:2': [row('501', 1, 30), row('501', 2, 45), row('501', 3, 50)] }));
  await recordReward(X, res({ secs: 40 }), { win: true, sus: [] });
  assert.equal(X.nw.rec['coo:2'], 2);
  assert.equal(X.nw.coins, 10 + BASE * 2, '第 2 名＝贏 2 場的字元');
  assert.equal(log.saved, 1);
  await recordReward(X, res({ secs: 40 }), { win: true, sus: [] });
  assert.equal(X.nw.coins, 10 + BASE * 2, '再打一次同名次不重領');
  await recordReward(X, res({ secs: 20 }), { win: true, sus: [] });
  assert.equal(X.nw.rec['coo:2'], 1);
  assert.equal(X.nw.coins, 10 + BASE * 3, '升到第 1 名補差額（共贏 3 場的字元）');
});

test('不發的情況：沒贏、菁英、正確率不夠、待審、人做不到的秒數、進不了前三、自己的舊紀錄不算擋路', async () => {
  const b = board({ 'coo:2': [row('501', 1, 30), row('501', 2, 45), row('501', 3, 50), row('503', 5, 20)] });
  for (const [r, s] of [[res(), { win: false }], [res({ elite: true }), { win: true }], [res({ accuracy: 0.8 }), { win: true }], [res(), { win: true, sus: ['sum'] }],
    [res({ secs: 3 }), { win: true }], [res({ secs: 60 }), { win: true }], [res({ valid: false }), { win: true }]]) {
    clearRankCache();
    const { X, log } = mkX(b);
    await recordReward(X, r, { sus: [], ...s });
    assert.equal(X.nw.coins, 10, JSON.stringify([r, s]));
    assert.equal(log.saved, 0);
    assert.equal(log.queued, 0, '沒發獎的場次不寫 mg_nw_runs');
  }
  clearRankCache();
  const { X } = mkX(b);   // 自己（503・5）舊紀錄 20 秒在榜上，這場 25 秒：排除自己後比 30 快 → 第 1 名
  await recordReward(X, res({ secs: 25 }), { win: true, sus: [] });
  assert.equal(X.nw.rec['coo:2'], 1);
});

test('mg_nw_runs 只在真的發獎的那一場寫：有每題摘要才排隊、補寫一次', async () => {
  const b = board({ 'coo:2': [row('501', 1, 30), row('501', 2, 45), row('501', 3, 50)] });
  clearRankCache();
  const a = mkX(b);
  await recordReward(a.X, res({ secs: 40, q: [1, 2, 3, 4] }), { win: true, sus: [] });
  assert.equal(a.log.queued, 1); assert.equal(a.log.flushed, 1);
  await recordReward(a.X, res({ secs: 40, q: [1, 2, 3, 4] }), { win: true, sus: [] });   // 同名次不重領 → 不再寫
  assert.equal(a.log.queued, 1);
  clearRankCache();
  const n = mkX(b);   // 測試用的假結果沒有 q：發獎但不排隊
  await recordReward(n.X, res({ secs: 40 }), { win: true, sus: [] });
  assert.equal(n.X.nw.rec['coo:2'], 2); assert.equal(n.log.queued, 0);
});

test('讀不到榜單：不發、不丟錯', async () => {
  clearRankCache();
  const { X } = mkX(null);
  X.C.fb.get = async () => { throw new Error('x'); };
  await recordReward(X, res(), { win: true, sus: [] });
  assert.equal(X.nw.coins, 10);
});
