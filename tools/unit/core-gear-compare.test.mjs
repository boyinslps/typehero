import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compareToWorn } from '../../core/gear/compare.js';
import { compareHtml } from '../../screens/gear-compare.js';

const nw = () => ({ gear: [{ id: 'a', k: 'cloth_hat', c: 'gray', p: 0, t: 0 }, { id: 'b', k: 'coo_hat', c: 'green', p: 0, t: 0 }, { id: 'c', k: 'cloth_hat', c: 'gray', p: 0, t: 1 }, { id: 'w', k: 'w_dagger', c: 'gray', p: 0, t: 0, s: 1 }],
  eq: { weapon: 'w', helm: 'a', armor: null, gloves: null, boots: null } });

test('比身上的：變好＝1、一樣＝0、身上那件自己＝null、身上沒有那一格＝null', () => {
  assert.equal(compareToWorn(nw(), { id: 'b', k: 'coo_hat', c: 'green', p: 0 }).value.dir, 1);
  assert.equal(compareToWorn(nw(), { id: 'c', k: 'cloth_hat', c: 'gray', p: 0 }).value.dir, 0);
  assert.equal(compareToWorn(nw(), { id: 'a', k: 'cloth_hat', c: 'gray', p: 0 }), null);
  assert.equal(compareToWorn(nw(), { id: 'x', k: 'cloth_vest', c: 'gray', p: 0 }), null);
});
test('變差：身上綠、換灰＝-1', () => {
  const n = nw(); n.eq.helm = 'b';
  const r = compareToWorn(n, { id: 'c', k: 'cloth_hat', c: 'gray', p: 0 });
  assert.equal(r.value.dir, -1); assert.equal(r.power.dir, -1);
});
test('畫面：紅升綠降（好＝紅▲、差＝綠▼）', () => {
  const n = nw(); const e = s => s;
  assert.match(compareHtml(n, { id: 'b', k: 'coo_hat', c: 'green', p: 0 }, e), /#ff6b5e[^<]*">▲/);
  n.eq.helm = 'b';
  assert.match(compareHtml(n, { id: 'c', k: 'cloth_hat', c: 'gray', p: 0 }, e), /#6fcf6f[^<]*">▼/);
  assert.equal(compareHtml(n, { id: 'b', k: 'coo_hat', c: 'green', p: 0 }, e), '');
});
