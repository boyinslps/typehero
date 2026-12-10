/* core/progress/title-fx：稱號特效跟著「特效階級最高的詞條」走；舊世界只有字串時要拆得準，拆不準就沒特效。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { titleFxOf, titleIdsFromText, titleFxOfText } from '../../core/progress/title-fx.js';
import { WORD_ROWS } from '../../data/words.js';
import { TITLE_FX_RANK } from '../../data/title-fx.js';

test('titleFxOf：最低階抓蟲新手沒有特效，其餘 bug 系由弱到強', () => {
  assert.equal(titleFxOf(['bug1']), 0);
  assert.deepEqual(['bug3', 'bug5', 'bug10', 'bugking'].map(k => titleFxOf([k])), [1, 2, 3, 4]);
});

test('titleFxOf：多個詞條取階級最高的，不論順序；空的／沒有的＝0', () => {
  assert.equal(titleFxOf(['bug10', 'novice', 'bug3']), 3);
  assert.equal(titleFxOf(['bugking', 'bug1']), 4);
  assert.equal(titleFxOf(['novice', 'brave']), 0);
  assert.equal(titleFxOf([]), 0);
  assert.equal(titleFxOf(undefined), 0);
  assert.equal(titleFxOf(null), 0);
});

test('階級表裡的詞條 id 都真的存在', () => {
  const ids = new Set(WORD_ROWS.map(r => r.id));
  for (const k of Object.keys(TITLE_FX_RANK)) assert.ok(ids.has(k), k);
});

test('titleIdsFromText：把舊世界的稱號字串拆回詞條', () => {
  assert.deepEqual(titleIdsFromText('抓蟲大師', 1), ['bug10']);
  assert.deepEqual(titleIdsFromText('新手職業除錯師', 2), ['novice', 'bugking']);
  assert.deepEqual(titleIdsFromText('新手勇者抓蟲達人', 3), ['novice', 'brave', 'bug5']);
});

test('titleIdsFromText：拆不出來、詞條數對不上、不只一種拆法都回傳 null', () => {
  assert.equal(titleIdsFromText('', 1), null);
  assert.equal(titleIdsFromText('亂寫的稱號', 1), null);
  assert.equal(titleIdsFromText('抓蟲大師', 2), null);      // 字串是 1 個詞條，卻說有 2 個
  assert.equal(titleIdsFromText('抓蟲大師', 0), null);
  assert.equal(titleIdsFromText('抓蟲大師', undefined), null);
});

test('詞條接起來的字串有多種拆法時，每種拆法的特效階級都一樣（不然舊世界會誤判）', () => {
  const seen = new Map();
  const add = (/** @type {any[]} */ a) => { const k = a.length + ':' + a.map(r => r.w).join(''); (seen.get(k) || seen.set(k, new Set()).get(k)).add(a.map(r => r.id)); };
  for (const a of WORD_ROWS) { add([a]); for (const b of WORD_ROWS) { add([a, b]); for (const c of WORD_ROWS) add([a, b, c]); } }
  for (const [k, v] of seen) assert.equal(new Set([...v].map(titleFxOf)).size, 1, k);
  assert.equal(titleIdsFromText('見習鐵匠見習鐵匠', 3), null);   // 真的有這種多義的字串
  assert.equal(titleFxOfText('見習鐵匠見習鐵匠', 3), 0);
});

test('titleFxOfText：舊世界排行榜的字串＋詞條數直接換特效階級', () => {
  assert.equal(titleFxOfText('抓蟲新手', 1), 0);
  assert.equal(titleFxOfText('抓蟲大師', 1), 3);
  assert.equal(titleFxOfText('勇者職業除錯師', 2), 4);
  assert.equal(titleFxOfText('亂寫', 1), 0);
});

test('art/title-fx 的階級取法跟 core 一致，且階級 0 原樣回傳、有階級才包 span（內文不多一個字）', async () => {
  const A = await import('../../art/title-fx.js');
  const ids = WORD_ROWS.map(r => r.id);
  for (const a of ids) for (const b of ['bug1', 'bug10', 'novice']) assert.equal(A.titleFxRankOf([a, b]), titleFxOf([a, b]));
  assert.equal(A.titleFxHtml(['bug1'], '<b>抓蟲新手</b>', '抓蟲新手'), '<b>抓蟲新手</b>');
  const h = A.titleFxHtml(['bugking'], '<b>職業除錯師</b>', '職業除錯師');
  assert.match(h, /class="tfx tfx4"/);
  assert.equal(h.replace(/<[^>]*>/g, ''), '職業除錯師');
  assert.equal(A.titleFxClass(0), '');
});
