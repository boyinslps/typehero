/* 教師頁寄信的禮物預覽文字：每一種禮物都要有名字，不能顯示成「❓ 新東西」（老師看不出寄了什麼）。
   跑法：node --test tools/unit/teacher-gift-label.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import { GIFT_TYPES, newItem, itemLabel } from '../../teacher/gifts.js';

test('每一種禮物的預覽都不是「新東西」', () => {
  for (const g of GIFT_TYPES) {
    const t = itemLabel(newItem(g.type));
    assert.ok(t && !t.includes('❓'), `${g.type} 的預覽是：${t}`);
  }
});
test('補發任務、補發菁英獎勵顯示任務名與次數', () => {
  const q = newItem('quest');
  assert.match(itemLabel(q), /^📌 補發任務：.+/);
  assert.ok(!itemLabel(q).includes('一個任務'));
  assert.equal(itemLabel({ type: 'elite', n: 2 }), '👑 補發菁英獎勵 ×2');
});
