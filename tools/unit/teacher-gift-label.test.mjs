/* 教師頁寄信的禮物預覽文字：每一種禮物都要有名字，不能顯示成「❓ 新東西」（老師看不出寄了什麼）。
   跑法：node --test tools/unit/teacher-gift-label.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import { GIFT_TYPES, newItem, itemLabel, itemError, fixGear, giftType } from '../../teacher/gifts.js';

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

/* 老師 2026-12-17：教師端要能送全部裝備、任何顏色、任何 Lv */
test('裝備禮物：每一件（含只掉落的）、每種顏色、Lv 1～10 都過檢查，預覽帶 Lv', () => {
  const keys = giftType('gear').pick().map(o => o.value);
  assert.ok(keys.length > 20);
  for (const key of keys) for (const c of ['gray', 'blue', 'gold']) {
    const it = { type: 'gear', key, c, p: 0, lv: 10 }; fixGear(it);
    assert.equal(itemError(it), '', `${key} ${c}`);
  }
  assert.match(itemLabel({ type: 'gear', key: keys[0], c: 'gold', p: 2, lv: 8 }), / \+2 Lv16$/);
});
test('裝備禮物：fixGear 補預設 Lv、擋掉不合法的 Lv／顏色', () => {
  const it = { type: 'gear', key: giftType('gear').pick()[0].value, c: 'blue' }; fixGear(it);
  assert.equal(it.lv, 6); assert.equal(it.p, 0);
  assert.notEqual(itemError({ ...it, lv: 11 }), '');
  assert.notEqual(itemError({ ...it, c: 'rainbow' }), '');
});
