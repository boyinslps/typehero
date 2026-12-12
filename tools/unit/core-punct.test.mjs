/* 標點短句題庫（nw_punct.json）與出題池：格式、字數分階、標點、注音、不重複、階與星級上限。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { punctPool, PUNCT_CAP } from '../../core/combat/punct.js';
import { MONSTERS_3B } from '../../data/stage-3b.js';
import { MAX_CHARS } from '../../core/combat/monsters.js';

const read = f => JSON.parse(fs.readFileSync(new URL('../../assets/banks/' + f, import.meta.url), 'utf8'));
const Q = read('nw_punct.json')['題目'];
const TIER = { 低: 0, 中: 1, 高: 2 };
const load = Q.map(q => ({ t: q.t, z: q.z, tier: TIER[q['階']] }));   // 跟 oldworld/assets.js 載入後的形狀一樣
const RANGE = { 低: [6, 9, 1, 1], 中: [9, 14, 1, 2], 高: [12, 20, 2, 3] };
const isP = c => '，。！？、；：'.includes(c);

test('已登記進 index.json，約 100～120 題，三階都有', () => {
  assert.equal(read('index.json')['池'].nw_punct, 'nw_punct.json');
  assert.ok(Q.length >= 100 && Q.length <= 120, String(Q.length));
  for (const g of Object.keys(TIER)) assert.ok(Q.filter(q => q['階'] === g).length >= 30, g);
});

test('每題：字數與標點數符合那一階、每題至少 1 個標點、注音數＝字數、標點注音是 -、不重複', () => {
  const seen = new Set();
  for (const q of Q) {
    const ch = [...q.t], z = q.z.trim().split(/\s+/), [lo, hi, pl, ph] = RANGE[q['階']], k = ch.filter(isP).length;
    assert.equal(ch.length, z.length, q.t);
    assert.ok(ch.length >= lo && ch.length <= hi, `${q.t} 字數`);
    assert.ok(k >= 1 && k >= pl && k <= ph, `${q.t} 標點數 ${k}`);
    ch.forEach((c, i) => isP(c) ? assert.equal(z[i], '-', q.t) : assert.ok(/^˙?[ㄅ-ㄩ]+[ˊˇˋ]?$/.test(z[i]), q.t + c));
    assert.ok(!seen.has(q.t), '重複 ' + q.t); seen.add(q.t);
  }
});

test('不跟其他題庫重複', () => {
  const ex = new Set();
  for (const f of ['common_normal', 'common_fine', 'common_epic', 'common_legend', 'special_staff', 'nw_idiom']) read(f + '.json')['題目'].forEach(q => ex.add(q.t));
  for (const q of Q) assert.ok(!ex.has(q.t), q.t);
});

test('punctPool：星級上限（MAX_CHARS）對到句子上限，星級決定最高抽到哪一階', () => {
  assert.deepEqual([4, 6, 8].map(PUNCT_CAP), [9, 14, 20]);
  const ids = new Set(Q.map(q => q.t));
  for (const star of [1, 2, 3, 4, 5]) for (const tier of [0, 1, 2, 3]) {
    const p = punctPool(load, tier, MAX_CHARS(star));
    assert.ok(p.length > 0 && p.every(q => ids.has(q.t) && [...q.t].length <= PUNCT_CAP(MAX_CHARS(star))), `★${star} 階${tier}`);
  }
  assert.ok(punctPool(load, 2, MAX_CHARS(1)).every(q => q.tier === 0), '★1～2：高階戰鬥也只出低階短句');
  assert.ok(punctPool(load, 3, MAX_CHARS(2)).every(q => q.tier === 0));
  assert.ok(punctPool(load, 2, MAX_CHARS(3)).every(q => q.tier === 1 && [...q.t].length <= 14), '★3～4：最多到中階');
  assert.ok(punctPool(load, 0, MAX_CHARS(3)).every(q => q.tier === 0), '低階戰鬥照樣只出低階');
  assert.ok(punctPool(load, 3, MAX_CHARS(5)).every(q => q.tier === 2), '★5 且高階才有高階');
  assert.ok(punctPool(load, 2, MAX_CHARS(5)).every(q => q.tier === 2));
  assert.ok(punctPool(load, 0, MAX_CHARS(5)).every(q => q.tier === 0));
});

test('沒有標點題庫（載入失敗）：回 null，戰鬥退回詞語池', () => {
  assert.equal(punctPool([], 1, 6), null);
  assert.equal(punctPool(undefined, 1, 6), null);
});

test('只有熔岩龜問標點，墨鱗龍問成語，章魚、機械蟹問英文', () => {
  assert.deepEqual(Object.entries(MONSTERS_3B).map(([k, m]) => [k, m.ask]), [['ink', 'idiom'], ['octo', 'english'], ['lava', 'punct'], ['crab', 'english']]);
});
