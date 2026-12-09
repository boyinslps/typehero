/* core/ranking：防作弊判斷、活動純函式、榮譽碑彙總（rank-calc）、抓蟲榜（bug-calc）、活動發獎（ev-calc）。
   nw16／nw17／t2／t7 另外有更大量的情境測試；這裡補「每個匯出至少一次」與黃金快照。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { goldenSet } from './_golden.mjs';
import { qBand, susCheck } from '../../core/ranking/sus.js';
import * as Ev from '../../core/ranking/events.js';
import * as RR from '../../core/ranking/rank-run.js';
import * as RC from '../../core/ranking/rank-calc.js';
import * as Bg from '../../core/ranking/bug-calc.js';
import * as EC from '../../core/ranking/ev-calc.js';

const G = goldenSet('core-ranking');
const HOUR = 3600e3, DAY = 24 * HOUR, WEEK = 7 * DAY, TW = 8 * HOUR;
const BASE = Date.UTC(2026, 9, 19) - TW;                 // 台灣時間 2026-10-19（週一）00:00
const at = (week, day = 0, hour = 12) => BASE + week * WEEK + day * DAY + hour * HOUR;
const NOW = at(5, 2);

test('qBand／susCheck：題目等級與可疑偵測', () => {
  assert.equal(qBand(1, 1), '4:0');
  assert.equal(qBand(3, 12), '6:1');
  assert.equal(qBand(5, 25), '8:2');
  G.check('qBand', [1, 2, 3, 4, 5].flatMap(s => [1, 9, 10, 19, 20, 40].map(lv => qBand(s, lv))));
  const good = { cor: 24, keys: 60, ans: 12, secs: 40, cpm: 60, q: Array.from({ length: 12 }, () => [2, 5, 2000, 2]) };
  assert.deepEqual(susCheck(good, []), []);
  assert.deepEqual(susCheck({ ...good, keys: 20 }, []), ['keys']);            // 打對的字比按鍵數還多一半以上
  assert.deepEqual(susCheck({ ...good, cpm: 9999 }, []), ['fast']);
  assert.deepEqual(susCheck({ ...good, secs: 1 }, []), ['sum']);              // 每題毫秒加總比整場還長
  assert.deepEqual(susCheck({ ...good, cpm: 100 }, [30, 30, 30, 30, 30]), ['jump']);
  assert.deepEqual(susCheck({ ...good, cpm: 100 }, [30, 30, 30]), []);                // 紀錄不到 5 筆不判斷
  assert.deepEqual(susCheck(good, undefined), []);
  G.check('susCheck', [good, { ...good, keys: 20 }, { ...good, cpm: 9999 }, { ...good, secs: 1, ans: 3 }, { ...good, cpm: 100 }, { ...good, q: 'x' }, { cor: 0, keys: 0, ans: 0, secs: 0, cpm: 0 }].map((r, i) => susCheck(r, i === 4 ? [30, 30, 30, 30, 30] : [])));
});

/* ───────────── 活動 ───────────── */
const ev0 = (o) => Ev.normalizeEvent('e1', { type: 'ranking', title: '活動', startAt: at(5, 0), endAt: at(5, 5), metric: 'kills', ...o });

test('events：正規化、時間、判斷', () => {
  assert.equal(Ev.toMs(0), 0);
  assert.equal(Ev.toMs(5), 5);
  assert.equal(Ev.toMs({ toMillis: () => 7 }), 7);
  assert.equal(Ev.toMs({ seconds: 3 }), 3000);
  assert.equal(Ev.normalizeEvent('bad id', { type: 'boost', endAt: 1 }), null);
  assert.equal(Ev.normalizeEvent('a', { type: 'zzz', endAt: 1 }), null);
  assert.equal(Ev.normalizeEvent('a', { type: 'boost' }), null);              // 沒結束時間
  assert.equal(Ev.normalizeEvent('a', { type: 'hunt', endAt: 1 }), null);     // hunt 要有 mk
  assert.equal(Ev.normalizeEvent('a', { type: 'ranking', endAt: 1, metric: 'improve' }), null);   // 進步獎一定要指定魔物
  assert.equal(Ev.normalizeEvent('a', { type: 'ranking', endAt: 1, metric: 'zzz' }), null);
  assert.equal(Ev.normalizeEvent('a', null), null);
  const forms = [
    { type: 'boost', endAt: 5000, startAt: 1000, mul: 9, what: 'coins', title: '加倍' },
    { type: 'hunt', endAt: 5000, mk: 'coo', goal: 3, minStar: 2, items: [{ type: 'coins', n: 5 }, 5, null] },
    { type: 'classwar', endAt: 5000, per: 2, goalPct: 500, clsSize: { '五年級4班': 28 }, cls: ['五年級4班', 5] },
    { type: 'ranking', endAt: 5000, metric: 'improve', mk: 'frog', minRuns: 4 },
    { type: 'ranking', endAt: { seconds: 9 }, metric: 'acc', minRuns: 'x', result: { rows: [] }, awarded: 1 }
  ];
  G.check('normalizeEvent', forms.map((f, i) => Ev.normalizeEvent('ev' + i, f)));
  const ev = ev0();
  assert.equal(Ev.clsMatch({ cls: [] }, 'x'), true);
  assert.equal(Ev.clsMatch({ cls: ['a'] }, 'x'), false);
  assert.deepEqual([at(4), at(5, 2), at(6)].map(t => Ev.phaseOf(ev, t)), ['soon', 'active', 'ended']);
  assert.equal(Ev.runCounts(ev, at(5, 1), at(5, 1)), true);
  assert.equal(Ev.runCounts(ev, at(5, 1), ev.endAt + Ev.GRACE_MS), true);                // 結束後 5 分鐘內打完照算
  assert.equal(Ev.runCounts(ev, at(5, 1), ev.endAt + Ev.GRACE_MS + 1), false);
  assert.equal(Ev.runCounts(ev, at(4, 1), at(4, 2)), false);
  assert.equal(Ev.runMatches(ev0({ mk: 'coo', minStar: 3 }), { result: 'win', mk: 'coo', star: 3 }), true);
  assert.equal(Ev.runMatches(ev0({ mk: 'coo', minStar: 3 }), { result: 'win', mk: 'coo', star: 2 }), false);
  assert.equal(Ev.runMatches(ev0({ mk: 'coo' }), { result: 'lose', mk: 'coo', star: 5 }), false);
  G.check('timeText', [at(4), at(4, 6), at(5, 0), at(5, 4), at(5, 5), at(6)].map(t => Ev.timeText(ev, t)));
  const boosts = [ev0({ type: 'boost', mul: 2, what: 'exp', metric: undefined }), ev0({ type: 'boost', mul: 3, what: 'exp' }), ev0({ type: 'boost', mul: 2, what: 'coins', cls: ['五年級4班'] })];
  assert.equal(Ev.boostFor(boosts, '五年級4班', at(5, 1), at(5, 1)).exp, 3);        // 同種只取最大，不疊加
  G.check('boostFor', [Ev.boostFor(boosts, '五年級4班', at(5, 1), at(5, 1)), Ev.boostFor(boosts, '六年級1班', at(5, 1), at(5, 1)), Ev.boostFor(boosts, 'x', at(1), at(1)), Ev.boostFor([], 'x', 1, 1)]);
});

test('events：進度、榜單、分數合理範圍', () => {
  const run = (o = {}) => ({ result: 'win', mk: 'coo', star: 3, secs: 40.04, accuracy: 0.9, ...o });
  const H = ev0({ type: 'hunt', mk: 'coo', goal: 2, metric: undefined });
  let a = Ev.applyRun(H, undefined, run());
  assert.deepEqual([a.hit, a.reached, a.st.n], [true, false, 1]);
  a = Ev.applyRun(H, a.st, run());
  assert.equal(a.reached, true);
  assert.equal(Ev.applyRun(H, a.st, run({ result: 'lose' })).hit, false);
  assert.equal(Ev.applyRun(H, { n: 1 }, run({ mk: 'wolf' })).hit, false);
  const CW = ev0({ type: 'classwar', per: 2, metric: undefined, mk: '' });
  assert.deepEqual([1, 2, 3].reduce((st, i) => { const r = Ev.applyRun(CW, st.s, run()); return { s: r.st, r: [...st.r, r.reached] }; }, { s: undefined, r: [] }).r, [false, true, false]);
  const metrics = ['kills', 'fastest', 'acc'].map(m => ev0({ metric: m, minRuns: 2 }));
  const imp = ev0({ metric: 'improve', mk: 'coo' });
  const seqs = [...metrics, imp].map(e => [run({ secs: 40.04, accuracy: 0.9 }), run({ secs: 30.06, accuracy: 1 }), run({ secs: 35, accuracy: 0.95 })].reduce((st, r) => Ev.applyRun(e, st, r, 50).st, undefined));
  G.check('applyRun', seqs);
  G.check('scoreText', [['improve', 12], ['kills', 3], ['fastest', 31.2], ['acc', 95], ['acc', NaN], ['acc', null]].map(([m, s]) => Ev.scoreText({ metric: m }, s)));
  assert.deepEqual(['fastest', 'kills', 'improve', 'acc'].map(m => Ev.sortDir({ metric: m })), ['asc', 'desc', 'desc', 'desc']);
  const gaps = [];
  for (const m of ['kills', 'acc', 'fastest', 'improve']) {
    const e = ev0({ metric: m, mk: 'coo', minRuns: 3 });
    gaps.push([null, undefined, { s: 5, n: 3, base: 40, best: 38 }, { s: 2, n: 3, base: 40, best: 39 }, { n: 1 }].map(st => Ev.gapText(e, st, 10)));
    gaps.push(Ev.gapText(e, { s: 3, n: 2, base: 40, best: 39 }, null));
  }
  G.check('gapText', gaps);
  assert.equal(Ev.saneFloor({ mk: 'coo' }) > 0, true);
  assert.equal(Ev.saneFloor({ mk: '' }), Math.min(...[Ev.saneFloor({ mk: 'coo' }), Ev.saneFloor({ mk: 'wolf' }), Ev.saneFloor({ mk: 'frog' }), Ev.saneFloor({ mk: 'shroom' })]));
  assert.equal(Ev.saneScore({ metric: 'kills' }, 99999), true);
  assert.equal(Ev.saneScore({ metric: 'kills' }, NaN), false);
  assert.equal(Ev.saneScore({ metric: 'improve' }, 61), false);
  assert.equal(Ev.saneScore({ metric: 'fastest', mk: 'coo' }, 0.1), false);
  G.check('saneScore', [['improve', 10], ['improve', 60], ['improve', 61], ['fastest', 0.1], ['fastest', 99], ['acc', 100]].map(([m, s]) => Ev.saneScore({ metric: m, mk: 'coo' }, s)));
  /* 合併榜單：雲端前 10 ＋ 自己的本機分數 */
  const K = ev0({ metric: 'kills' });
  const rows = Array.from({ length: 10 }, (_, i) => ({ id: 'c' + i, cls: '504', seat: i + 1, nick: 'n' + i, s: 20 - i }));
  const mine = (s) => ({ s, n: 3 });
  G.check('composeBoard', [
    Ev.composeBoard(K, rows, mine(25), 'me'),      // 自己比第 1 名還高
    Ev.composeBoard(K, rows, mine(5), 'me'),       // 不夠上榜：只說差多少
    Ev.composeBoard(K, rows.slice(0, 3), mine(1), 'me'),
    Ev.composeBoard(K, [...rows.slice(0, 9), { id: 'me', s: 3 }], mine(30), 'me'),
    Ev.composeBoard(ev0({ metric: 'improve', mk: 'coo' }), rows, mine(99), 'me'),   // 超過合理範圍：不上公開榜
    Ev.composeBoard(ev0({ metric: 'fastest' }), [{ id: 'a', s: 30 }, { id: 'b', s: 31 }], mine(29), 'me'),
    Ev.composeBoard(K, [], null, 'me')
  ]);
  assert.deepEqual([0, 5, 28, 30].map(n => Ev.pctOf(n, 28)), [0, 18, 100, 100]);
  assert.equal(Ev.pctOf(1, 0), 0);
  assert.equal(Ev.classReached({ goalPct: 50 }, 14, 28), true);
  assert.equal(Ev.classReached({ goalPct: 50 }, 13, 28), false);
  assert.equal(Ev.classReached({ goalPct: 50 }, 1, 0), false);
  const top = Ev.gradeTop([{ cls: '五年級1班', pct: 50 }, { cls: '五年級2班', pct: 90 }, { cls: '五年級3班', pct: 70 }, { cls: '五年級4班', pct: 10 }], '五年級3班');
  assert.deepEqual(top.map(x => x.cls), ['502', '503', '501']);                 // 前 3 名，不列最後一名
  assert.equal(top[1].mine, true);
  assert.deepEqual(Ev.gradeTop([{ cls: '五年級1班', pct: 5 }], 'x'), []);
  G.check('gradeTop', [top, Ev.gradeTop([], 'x')]);
  assert.deepEqual([0, 1, 2, 3, 4, 10, 11].map(Ev.awardTierOf), ['', 't1', 't23', 't23', 't410', 't410', '']);
  assert.equal(Ev.runsNeed({ metric: 'improve' }), 2);
  assert.equal(Ev.runsNeed({ metric: 'acc', minRuns: 4 }), 4);
  assert.equal(Ev.runsNeed({ metric: 'kills' }), 1);
  assert.equal(Ev.dateText(Date.UTC(2026, 10, 19, 17)), '11 月 20 日');          // UTC 17:00 ＝ 台灣隔天 01:00
});

test('events：規則白話、名單', () => {
  const evs = [ev0({ type: 'boost', mul: 2, what: 'coins' }), ev0({ type: 'hunt', mk: 'coo', goal: 3, items: [{ type: 'coins', n: 1 }], metric: undefined }), ev0({ type: 'classwar', per: 2, goalPct: 60, mk: 'wolf', minStar: 3 }),
    ...['improve', 'kills', 'fastest', 'acc'].map(m => ev0({ metric: m, mk: m === 'improve' ? 'coo' : '', minRuns: 5 }))];
  const lines = evs.map(Ev.ruleLines);
  assert.ok(lines.every(l => Array.isArray(l) && l.length >= 2 && l.every(x => typeof x === 'string')));
  G.check('ruleLines', lines);
  assert.equal(Ev.idLabel('五年級4班_5號'), '504・5號');
  assert.equal(Ev.idLabel('亂寫'), '');
  const result = { metric: 'kills', rows: [{ rank: 1, id: '五年級4班_5號', nick: '甲', s: 9, pos: 1, pick: true }, { rank: 2, id: '五年級4班_6號', nick: '', s: 7, pos: 2, pick: true }, { rank: 11, id: 'x_1號', nick: 'x', s: 1, pos: 3 }, null],
    prizes: { t1: [{ type: 'coins', n: 100 }], t23: [], t410: [] }, part: [{ type: 'coins', n: 1 }], parts: ['五年級4班_5號', '五年級4班_7號'] };
  const e = { ...ev0({ metric: 'kills' }), result, awarded: true };
  G.check('finalRows', [Ev.finalRows(e, '五年級4班_5號'), Ev.finalRows({ result: null }, 'x'), Ev.finalRows({ result: { rows: [] } }, 'x')]);
  G.check('awardList', [Ev.awardList(e, '五年級4班_5號'), Ev.awardList({ ...e, awarded: false }, 'x'), Ev.awardList({ awarded: true }, 'x'), Ev.awardList(e, '五年級4班_7號')]);
  assert.equal(Ev.BOARD_SIZE, 10);
  assert.deepEqual([Ev.EV_TYPES.length, Ev.RANK_METRICS.length], [4, 4]);
  assert.ok(Ev.WINDOW_MS > Ev.GRACE_MS && Ev.KEEP_MS > Ev.WINDOW_MS && Ev.CACHE_MS > 0);
  assert.equal(Ev.METRIC_NAME.kills, '討伐王');
  assert.equal(Ev.METRIC_UNIT.fastest, '秒');
  assert.equal(Ev.TIER_LABEL.t23, '第 2～3 名');
});

/* ───────────── 榮譽碑（rank-run／rank-calc） ───────────── */
let seq = 0;
const mkRun = (o = {}) => {
  const cls = o.cls || '五年級4班', seat = o.seat || 5, cpm = o.cpm || 60, n = o.n || 12, ms = Math.round(120000 / cpm);
  const qq = Array.from({ length: n }, () => [2, 5, ms, 2]), cor = qq.reduce((a, x) => a + x[3], 0), act = qq.reduce((a, x) => a + x[2], 0) / 1000;
  return {
    id: `${cls}_${seat}號`, cls, seat, t: 1700000000000 + (++seq), ts: o.ts === undefined ? at(5, 0) : o.ts, v: 1, mk: o.mk || 'coo', rk: 'grass', star: o.star || 3, lv: o.lv || 6, qb: 'x',
    res: o.res || 'win', secs: Math.round((act + 10) * 10) / 10, acc: o.acc === undefined ? 1 : o.acc, ans: n, cor, typ: cor, keys: n * 5, cpm: 999, sus: o.sus || [], w: 'dagger', pw: 45, q: [].concat(...qq)
  };
};
const series = (o, oldC, newC) => [...oldC.map((c, i) => mkRun({ ...o, cpm: c, ts: at(1 + i, 1) })), ...newC.map((c, i) => mkRun({ ...o, cpm: c, ts: at(4 + (i > 0 ? 1 : 0), 1 + i) }))];

test('rank-run：週、年級、時間戳、q 切回每題、一筆 run 的檢查', () => {
  assert.equal(RR.twWeek(BASE), RR.twWeek(BASE + 6 * DAY));
  assert.equal(RR.twWeek(BASE) + 1, RR.twWeek(BASE + WEEK));
  assert.deepEqual(['五年級4班', '四年級1班', '六年級12班', '三年級1班', '亂寫', null].map(RR.gradeOf), ['5', '4', '6', null, null, null]);
  assert.equal(RR.tsMs(5), 5);
  assert.equal(RR.tsMs({ toMillis: () => 9 }), 9);
  assert.equal(RR.tsMs(new Date(7)), 7);
  assert.equal(RR.tsMs({ seconds: 2, nanoseconds: 5e6 }), 2005);
  assert.ok(Number.isNaN(RR.tsMs('x')) && Number.isNaN(RR.tsMs(null)));
  assert.deepEqual(RR.splitQ([2, 5, 1000, 2, 4, 9, 2000, 4]), [[2, 5, 1000, 2], [4, 9, 2000, 4]]);
  assert.equal(RR.splitQ([1, 2, 3]), null);
  assert.equal(RR.splitQ([2, 5, 1000, 3]), null);                                // 打對比字數多
  assert.equal(RR.splitQ([2, -1, 1000, 1]), null);
  assert.equal(RR.splitQ('x'), null);
  const good = RR.normalizeRun(mkRun());
  assert.equal(good.ok, true);
  assert.equal(good.run.cpm, 60);                                                // cpm 不信 run 寫的，從 q 重算
  assert.equal(good.run.qb, qBand(3, 6));
  G.check('normalizeRun-ok', good.run);
  const bads = [null, { ...mkRun(), ts: 'x' }, { ...mkRun(), cls: '亂寫' }, { ...mkRun(), seat: 0 }, { ...mkRun(), id: 'x' }, { ...mkRun(), t: 0 }, { ...mkRun(), mk: 'toString' }, { ...mkRun(), star: 9 }, { ...mkRun(), lv: 0 },
    { ...mkRun(), secs: 700 }, { ...mkRun(), acc: 2 }, { ...mkRun(), ans: -1 }, { ...mkRun(), q: [1] }, { ...mkRun({ res: 'lose', n: 2 }), res: 'lose' }, { ...mkRun(), _rid: 'zz' }];
  G.check('normalizeRun-bad', bads.map(r => RR.normalizeRun(r).why));
});

test('rank-run：小工具與常數', () => {
  assert.deepEqual(RR.GRADES, ['4', '5', '6']);
  assert.deepEqual([RR.STATE_V, RR.BOARD_V, RR.SCAN_MAX], [1, 1, 50]);
  assert.ok(RR.RANK.keepRuns > 0 && RR.RANK.overlapMs > 0);
  assert.deepEqual([1, NaN, '1', Infinity].map(RR.isNum), [true, false, false, false]);
  assert.deepEqual([[3, 1, 5], [3.5, 1, 5], [9, 1, 5]].map(a => RR.isInt(...a)), [true, false, false]);
  const o = { a: [1, { b: 2 }] };
  const c = RR.clone(o);
  assert.deepEqual(c, o);
  assert.notEqual(c.a, o.a);
  assert.equal(RR.round(1.2345, 2), 1.23);
  assert.deepEqual(['b', 'a', 'a'].sort(RR.cmpStr), ['a', 'a', 'b']);
  assert.equal(RR.cmpStr('a', 'a'), 0);
  assert.deepEqual([{}, [], null, 5].map(RR.isObj), [true, false, false, false]);
});

test('rank-calc：吸收、出榜、增量一致、先不上榜、檢查文件', () => {
  const runs = [
    ...series({ seat: 5 }, [50, 50, 50], [60, 60, 60]),
    ...series({ seat: 6 }, [60, 60, 60], [66, 66, 66]),
    ...series({ cls: '六年級2班', seat: 9, mk: 'frog' }, [40, 40, 40], [48, 48, 48]),
    mkRun({ seat: 7, ts: at(5, 1), acc: 0.5, cpm: 80 }), mkRun({ seat: 8, ts: at(5, 1), cpm: 9000 })
  ];
  const full = RC.updateBoards(null, runs, { now: NOW, people: {} });
  assert.deepEqual(Object.keys(full).sort(), ['boards', 'review', 'states', 'stats', 'view']);
  assert.equal(full.stats.read, runs.length);
  assert.ok(full.boards['5'].improve.length >= 1);
  assert.ok(full.boards['5'].improve.every(x => !('id' in x)));                  // 公開榜單沒有 docId
  G.check('updateBoards', { boards: full.boards, stats: { ...full.stats, bytes: undefined }, review: full.review, viewKeys: Object.keys(full.view['5']) });
  /* ingest ＋ publish ＝ updateBoards */
  const ing = RC.ingest(null, runs, { now: NOW });
  const pub = RC.publish(ing.states, NOW);
  assert.deepEqual(pub.boards, full.boards);
  /* 增量：分兩批吸收，結果與一次算完相同 */
  const cut = at(5, 0);
  const p1 = RC.updateBoards(null, runs.filter(r => r.ts < cut), { now: NOW });
  assert.ok(RC.cursorOf(p1.states) > 0);
  const p2 = RC.updateBoards(p1.states, runs.filter(r => r.ts >= cut - 5000), { now: NOW });
  assert.deepEqual(p2.boards, full.boards);
  assert.equal(RC.cursorOf(null), 0);
  assert.equal(RC.cursorOf({}), 0);
  /* clock 後備：沒給 opts.now 時用 clock（預設是 Date.now()），注入固定值就確定 */
  assert.deepEqual(RC.updateBoards(null, runs, {}, NOW).boards, full.boards);
  /* 先不上榜 */
  const id5 = '五年級4班_5號';
  const blocked = RC.setBlocked(full.states, id5, { until: 0, why: '測試' }, NOW);
  assert.equal(RC.isBlocked(blocked['5'], id5, NOW), true);
  assert.equal(RC.isBlocked(full.states['5'], id5, NOW), false);
  assert.equal(RC.isBlocked(RC.setBlocked(full.states, id5, { until: NOW + 1000, why: 'x' }, NOW)['5'], id5, NOW + 2000), false);   // 期限過了
  assert.equal(RC.isBlocked(RC.setBlocked(blocked, id5, null, NOW)['5'], id5, NOW), false);                                   // 解除
  assert.equal(RC.isBlocked(null, id5, NOW), false);
  const after = RC.updateBoards(blocked, [], { now: NOW });
  assert.ok(JSON.stringify(after.boards['5']).length < JSON.stringify(full.boards['5']).length);
  G.check('setBlocked', RC.setBlocked(null, id5, { until: 5, why: '理由' }, NOW)['5'].blocked);
  /* 老師判決 */
  assert.equal(RC.updateBoards(null, [mkRun({ seat: 6, ts: at(6, 1), sus: ['keys', 'jump'] })], { now: NOW }).stats.held, 0);   // keys／jump 只記錄不擋榜
  const hold = mkRun({ seat: 5, ts: at(5, 1), sus: ['sum'] });
  const held = RC.updateBoards(null, [hold], { now: NOW });
  assert.equal(held.stats.held, 1);
  const rid = `${hold.id}_${hold.t}`;
  assert.equal(RC.updateBoards(held.states, [], { now: NOW, verdicts: { [rid]: 1 } }).stats.released, 1);
  assert.equal(RC.updateBoards(held.states, [], { now: NOW, verdicts: { [rid]: -1 } }).stats.dropped, 1);
  G.check('verdicts', [RC.updateBoards(held.states, [], { now: NOW, verdicts: { [rid]: 1 } }).stats, RC.updateBoards(held.states, [], { now: NOW, verdicts: { [rid]: -1 } }).stats]);
  /* 壞資料不會弄壞狀態 */
  const junk = RC.updateBoards({ '5': 'garbage', '4': { v: 99 } }, [null, 5, { ...mkRun(), cls: 'x' }], { now: NOW });
  assert.equal(junk.boards['5'].improve.length, 0);
  assert.ok(junk.stats.skipped.length >= 2);
  /* 寫進 Firestore 之前的檢查 */
  assert.deepEqual(RC.checkDoc({ a: [1, { b: 2 }], c: null, d: 'x' }), []);
  G.check('checkDoc', [{ a: undefined }, { a: [[1]] }, { a: NaN }, { a: new Date() }, { '': 1 }, { __x__: 1 }, { f() {} }].map(RC.checkDoc));
  assert.deepEqual(RC.safeDoc({ a: 1, b: [1, 2] }), { a: 1, b: [1, 2] });
  assert.throws(() => RC.safeDoc({ a: undefined }), /Firestore/);
});

/* ───────────── 抓蟲榜、活動發獎 ───────────── */
test('bug-calc：分數從回報重算、公開欄位白名單、批次預算', () => {
  assert.equal(Bg.SEV_NAME[3], '大');
  assert.deepEqual([0, 1, 2, 3, 9, 'x', null].map(Bg.clampSev), [1, 1, 2, 3, 3, 1, 1]);
  const dirty = { className: '五年級4班', seat: 5, score: 3, notes: [{ why: '秘密' }], nameOk: true, reports: [{ id: 'a', st: 'approved', sev: 2, t: 1, reply: '好', secret: 1 }, null], zzz: 1 };
  const pub = Bg.publicBoard(dirty);
  assert.equal('notes' in pub, false);
  assert.equal('nameOk' in pub, false);
  assert.deepEqual(pub.reports, [{ id: 'a', st: 'approved', sev: 2, t: 1, reply: '好' }]);
  assert.deepEqual(Bg.BOARD_PUBLIC.includes('score'), true);
  assert.deepEqual(Bg.PRIVATE_FIELDS, ['notes', 'nameOk']);
  G.check('publicBoard', [pub, Bg.publicBoard(null), Bg.publicBoard({})]);
  const rs = [{ id: 'a', st: 'approved', sev: 2, t: 5 }, { id: 'b', st: 'approved', sev: 1, t: 9 }, { id: 'c', st: 'rejected', sev: 3, t: 20 }, { id: 'd', st: 'pending', t: 1 }];
  assert.deepEqual(Bg.boardCalc(rs, 2, []), { score: 5, n: 2, firstAt: 9 });
  assert.deepEqual(Bg.boardCalc([], 0, [{ pts: 3, t: 7 }, { pts: -1, t: 99 }]), { score: 0, n: 0, firstAt: 7 });
  assert.deepEqual(Bg.boardCalc(null, '3', null), { score: 3, n: 0, firstAt: 0 });
  assert.equal(Bg.approvedCount(rs), 2);
  assert.equal(Bg.approvedCount(null), 0);
  assert.deepEqual(Bg.bugText({ did: '按了', what: '壞了' }), { did: '按了', what: '壞了' });
  assert.deepEqual(Bg.bugText({ text: '【我做了什麼】打字\n【錯誤狀況】卡住' }), { did: '打字', what: '卡住' });
  assert.deepEqual(Bg.bugText({ text: '隨便寫' }), { did: '', what: '隨便寫' });
  assert.deepEqual(Bg.bugText({}), { did: '', what: '' });
  const put = Bg.putReport(rs, { id: 'a', st: 'dup' });
  assert.equal(put.length, 4);
  assert.equal(put[put.length - 1].st, 'dup');
  assert.equal(rs[0].st, 'approved');                                            // 不改傳進來的
  assert.equal(Bg.putReport(null, { id: 'z' }).length, 1);
  assert.deepEqual(Bg.dropReport(rs, 'a').map(r => r.id), ['b', 'c', 'd']);
  assert.deepEqual(Bg.dropReport(null, 'a'), []);
  const flags = [{ id: 'f1', docId: '五年級4班_5號', status: 'pending', t: 1 }, { id: 'f2', docId: '五年級4班_5號', status: 'pending', t: 2 }, { id: 'f3', docId: '五年級4班_6號', status: 'pending', t: 3 },
    { id: 'f4', status: 'pending' }, { id: 'f5', docId: 'x', status: 'approved' }, { id: 'f6', docId: '五年級4班_6號', status: 'rejected' }];
  const items = [{ flagId: 'f1', verdict: 'approve', sev: 2 }, { flagId: 'f2', verdict: 'dup', dupOf: 'f1' }, { flagId: 'f3', verdict: 'reject', reply: '謝謝' }, { flagId: 'f4', verdict: 'approve' },
    { flagId: 'f5', verdict: 'approve' }, { flagId: 'nope', verdict: 'approve' }, { flagId: 'f3', verdict: 'dup', dupOf: 'f6' }];
  const plan = Bg.planBulk(items, flags, { '五年級4班_5號': { reports: [{ id: 'old', st: 'approved', sev: 1, t: 0 }], bonus: 0, notes: [] } }, 1, sev => sev * 10);
  assert.deepEqual([plan.counts, plan.coinMails, plan.thanksMails, plan.replyMails], [{ approve: 1, dup: 1, reject: 1 }, 0, 2, 1]);
  assert.equal(plan.skips.length, 4);
  G.check('planBulk', plan);
});

test('ev-calc：活動排行榜資料、名次、快照、發獎信', () => {
  assert.equal(EC.clip('一二三四五', 3), '一二三');
  assert.equal(EC.clip(null, 3), '');
  assert.equal(EC.tierOf(1), 't1');
  assert.deepEqual(EC.TIER_NAME, { t1: '第 1 名', t23: '第 2～3 名', t410: '第 4～10 名' });
  const ev = { id: 'e1', title: '討伐大賽', metric: 'kills' };
  const sc = (id, s, n, extra = {}) => ({ id, className: '五年級4班', seat: +id.slice(-1), nick: 'n' + id, raw: { nw: { ev: { e1: { s, n, ...extra } } } } });
  const scores = [sc('a1', 5, 5), sc('a2', 9, 9), sc('a3', 9, 7), sc('a4', null, 2), sc('a5', 99999, 3), { id: 'zz', raw: {} }];
  const rows = EC.rankingRows(ev, scores);
  assert.deepEqual(rows.map(r => r.id).sort(), ['a1', 'a2', 'a3', 'a4', 'a5']);     // zz 沒有活動分數，不列
  assert.equal(rows[rows.length - 1].id, 'a4');                                      // 沒分數的排最後
  G.check('rankingRows', rows);
  const fast = EC.rankingRows({ ...ev, metric: 'fastest', mk: 'coo' }, [sc('a1', 30, 1), sc('a2', 25, 1), sc('a3', 0.5, 1)]);
  assert.deepEqual(fast.map(r => r.id), ['a3', 'a2', 'a1']);                    // asc；0.5 秒不合理，只標 ⚠，排序仍照分數
  assert.equal(fast[0].warn, true);
  const ranked = EC.rankRows(ev, rows, r => !r.warn);
  assert.deepEqual(ranked.map(r => [r.id, r.rank, r.pos, r.pick]), [['a5', 1, 1, true], ['a2', 2, 2, true], ['a3', 2, 3, true], ['a1', 4, 4, true], ['a4', null, null, false]]);
  const prizes = { t1: [{ type: 'coins', n: 100 }], t23: [{ type: 'coins', n: 50 }] };
  const part = [{ type: 'coins', n: 5 }];
  const snap = EC.buildSnapshot(ev, rows, r => !r.warn, prizes, part, 12345);
  assert.deepEqual([snap.at, snap.metric, snap.rows.length, snap.prizes.t410], [12345, 'kills', 4, []]);
  assert.ok(snap.parts.includes('a1') && snap.parts.includes('a5'));                // ⚠ 的人仍有參加獎
  assert.deepEqual(EC.buildSnapshot(ev, rows, () => true, prizes, [], 1).parts, []);
  G.check('buildSnapshot', snap);
  const mails = EC.snapshotMails(ev, snap);
  assert.deepEqual(mails.map(m => m.id).slice(0, 3), ['ev_e1_1', 'ev_e1_2', 'ev_e1_3']);   // 信件 ID 用位置，同分兩人不會互蓋
  assert.deepEqual(EC.snapshotMails(ev, snap), mails);                               // 同一份快照永遠同樣的信
  assert.ok(mails.every(m => m.data.title.length <= 20 && m.data.body.length <= 200));
  G.check('snapshotMails', mails);
  assert.equal(EC.snapshotSummary(snap, mails), `共 ${mails.length} 封信：第 1 名 1 人、第 2～3 名 2 人、參加獎 ${snap.parts.length} 人`);
  assert.equal(EC.snapshotSummary({ rows: [], prizes: {}, part: [] }, []), '共 0 封信：沒有人要發');
});

test('進步榜（2026-12-09 新規則）：同題目等級「最早 3 場 vs 之後最好 3 場」，不看日曆，至少 6 場', () => {
  const six = series({}, [30, 30, 30], [36, 36, 36]);
  const r = RC.updateBoards(null, six, { now: NOW });
  assert.equal(r.boards['5'].improve.length, 1);
  assert.equal(r.boards['5'].improve[0].v, 20, '36／30 − 1 ＝ 20%');
  assert.equal(RC.updateBoards(null, six.slice(0, 5), { now: NOW }).boards['5'].improve.length, 0, '5 場不夠');
  assert.equal(RC.updateBoards(null, series({}, [30, 30, 30], [30, 30, 30]), { now: NOW }).boards['5'].improve.length, 0, '沒進步不上榜');
});
