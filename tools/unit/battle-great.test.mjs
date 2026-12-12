/* 大劍進戰鬥的純函式與掛鉤（不開瀏覽器）：停下的倍率與顏色、逾時當 ×1、全對才出力量條、Enter 連發不算、不能換線。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GREAT } from '../../data/weapon-great.js';
import { greatBarHtml, greatResult, greatHooks } from '../../screens/battle-great.js';

test('停在哪格：正中間金色 ×3、旁邊黃色 ×2、兩端灰色 ×1、逾時灰色 ×1', () => {
  const P = GREAT.period;
  assert.deepEqual(greatResult(P / 4), [3, 'gold']);
  assert.deepEqual(greatResult(P * 0.15), [2, 'yellow']);
  assert.deepEqual(greatResult(0), [1, 'gray']);
  assert.deepEqual(greatResult(GREAT.timeout + 1), [1, 'gray']);
});
test('力量條畫面：五格、每格寫倍數', () => {
  const h = greatBarHtml(); assert.equal((h.match(/<i /g) || []).length, 5);
  for (const m of ['×1', '×2', '×3']) assert.ok(h.includes(m));
});
test('掛鉤：全對才出力量條，停下才打；沒全對直接打', () => {
  const hits = []; let T = 10; const S = { over: false, me: { down: false } };
  globalThis.document = { createElement: () => ({ style: {}, querySelector: () => ({ style: {} }), appendChild() {} }) };
  const G = greatHooks(S, { root: { appendChild() {} }, nowS: () => T, hit: (d, n) => hits.push([d, n]), banner() {} });
  assert.equal(G.noDodge, true);
  G.hit(false, 100, ''); assert.deepEqual(hits, [[100, '']]); assert.equal(S.great, null);
  G.hit(true, 100, '3 連擊'); assert.equal(hits.length, 1); assert.ok(S.great);
  assert.equal(G.stop(T + GREAT.period / 4, true), true); assert.ok(S.great, '按住連發不算');
  assert.equal(G.stop(T + GREAT.period / 4, false), true); assert.equal(S.great, null);
  assert.equal(hits[1][0], 300); assert.match(hits[1][1], /×3/);
  assert.equal(G.stop(T, false), false, '沒有力量條時 Enter 照常送出');
  T = 20; G.hit(true, 100, ''); G.tick(T + GREAT.timeout + .1); assert.equal(hits[2][0], 100, '逾時當 ×1');
  T = 30; G.hit(true, 100, ''); S.me.down = true; G.tick(T + .1); assert.equal(hits[3][0], 100 * greatResult(.1)[0], '倒下當場停下');
});
