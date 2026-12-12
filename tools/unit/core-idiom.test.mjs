/* 成語題庫（nw_idiom.json）與出題池：格式、字數、注音、不重複、階與字數上限。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { idiomPool, IDIOM_TIERS } from '../../core/combat/idiom.js';
import { MONSTERS_3B } from '../../data/stage-3b.js';

const read = f => JSON.parse(fs.readFileSync(new URL('../../assets/banks/' + f, import.meta.url), 'utf8'));
const Q = read('nw_idiom.json')['題目'];
const load = Q.map(q => ({ t: q.t, z: q.z, tier: IDIOM_TIERS[q['階']] }));   // 跟 oldworld/assets.js 載入後的形狀一樣

test('已登記進 index.json，約 120～150 題', () => {
  assert.equal(read('index.json')['池'].nw_idiom, 'nw_idiom.json');
  assert.ok(Q.length >= 120 && Q.length <= 150, String(Q.length));
});

test('每題：低／中階剛好 4 字、高階 5～8 字、注音數＝字數、沒有標點、不重複', () => {
  const seen = new Set();
  for (const q of Q) {
    const ch = [...q.t], z = q.z.trim().split(/\s+/);
    assert.equal(ch.length, z.length, q.t);
    assert.ok(!/[\p{P}\p{S}\s]/u.test(q.t), q.t);
    assert.ok(z.every(x => /^˙?[ㄅ-ㄩ]+[ˊˇˋ]?$/.test(x)), q.t);
    assert.ok(q['階'] in IDIOM_TIERS, q.t);
    if (q['階'] === '高') assert.ok(ch.length >= 5 && ch.length <= 8, q.t); else assert.equal(ch.length, 4, q.t);
    assert.ok(!seen.has(q.t), '重複 ' + q.t); seen.add(q.t);
  }
  for (const g of ['低', '中', '高']) assert.ok(Q.filter(q => q['階'] === g).length >= 30, g);
});

test('不跟 common_*／special_staff 重複', () => {
  const ex = new Set();
  for (const f of ['common_normal', 'common_fine', 'common_epic', 'common_legend', 'special_staff']) read(f + '.json')['題目'].forEach(q => ex.add(q.t));
  for (const q of Q) assert.ok(!ex.has(q.t), q.t);
});

test('idiomPool：取出的都是成語池的題、不超過字數上限、依階退回低階', () => {
  const ids = new Set(Q.map(q => q.t));
  for (const [tier, max] of [[0, 4], [1, 4], [2, 4], [3, 4], [2, 6], [2, 8], [1, 8]]) {
    const p = idiomPool(load, tier, max);
    assert.ok(p.length > 0 && p.every(q => ids.has(q.t) && [...q.t].length <= max), `${tier}/${max}`);
  }
  assert.ok(idiomPool(load, 2, 8).every(q => q.tier === 2), '高階且字數夠：只出高階');
  assert.ok(idiomPool(load, 2, 4).every(q => q.tier === 1), '字數上限 4 擋掉整階短句：退回中階');
  assert.ok(idiomPool(load, 0, 8).every(q => q.tier === 0));
});

test('沒有成語題庫（載入失敗）：回 null，戰鬥退回詞語池', () => {
  assert.equal(idiomPool([], 1, 6), null);
  assert.equal(idiomPool(undefined, 1, 6), null);
});

test('只有墨鱗龍問成語（熔岩龜問標點、章魚與機械蟹問英文）', () => {
  assert.deepEqual(Object.entries(MONSTERS_3B).map(([k, m]) => [k, m.ask]), [['ink', 'idiom'], ['octo', 'english'], ['lava', 'punct'], ['crab', 'english']]);
});
