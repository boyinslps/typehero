import { test } from 'node:test';
import assert from 'node:assert/strict';
import { salvageGain, doSalvage } from '../../core/gear/salvage.js';

const nw = () => ({ coins: 10, mats: { coo_feather: 1 }, eq: { weapon: 'w', helm: 'h' },
  gear: [{ id: 'w', k: 'w_dagger', c: 'gray', p: 0, t: 0, s: 1 }, { id: 'h', k: 'coo_hat', c: 'green', p: 1, t: 0 }, { id: 'a', k: 'coo_f_vest', c: 'purple', p: 0, t: 0 }, { id: 'b', k: 'cloth_hat', c: 'gray', p: 0, t: 0 }, { id: 's2', k: 'w_bow', c: 'gray', p: 0, t: 0, s: 1 }] });

test('salvageGain：材料是那隻魔物的第 1 種、數量 1＋品質；字元 15＋15×品質；沒有魔物的只退字元；綠色以上多一顆低一階的強化石', () => {
  assert.deepEqual(salvageGain({ k: 'coo_f_vest', c: 'purple' }), { mats: { coo_feather: 4, ust_blue: 1 }, coins: 60 });
  assert.deepEqual(salvageGain({ k: 'coo_hat', c: 'green' }), { mats: { coo_feather: 2, ust_gray: 1 }, coins: 30 });
  assert.deepEqual(salvageGain({ k: 'cloth_hat', c: 'blue' }), { mats: { ust_green: 1 }, coins: 45 });
  assert.deepEqual(salvageGain({ k: 'coo_hat', c: 'gray' }), { mats: { coo_feather: 1 }, coins: 15 });
  assert.deepEqual(salvageGain({ k: 'cloth_hat', c: 'gray' }), { mats: {}, coins: 15 });
});
test('doSalvage：穿著的、初心武器、不存在的略過；其他拆掉並加材料字元；同一個 id 只拆一次', () => {
  const n = nw(), r = doSalvage(n, ['a', 'a', 'b', 'h', 's2', 'zzz']);
  assert.deepEqual(r.done, ['a', 'b']); assert.deepEqual(r.skipped.sort(), ['h', 's2', 'zzz']);
  assert.equal(n.gear.length, 3); assert.equal(n.coins, 10 + 60 + 15); assert.equal(n.mats.coo_feather, 1 + 4); assert.equal(n.mats.ust_blue, 1);
  assert.deepEqual(r.mats, { coo_feather: 4, ust_blue: 1 }); assert.equal(r.coins, 75);
});
