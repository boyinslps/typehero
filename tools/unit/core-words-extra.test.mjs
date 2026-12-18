/* batch-2 F 新增稱號：資料列與條件以 id 對上、條件看既有存檔欄位、老玩家直接補發。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WORD_ROWS_EXTRA } from '../../data/words-extra.js';
import { WORD_FN_EXTRA } from '../../core/progress/words-extra.js';
import { WORDS, checkWords } from '../../core/progress/words.js';
import { normalizeNw } from '../../core/save/normalize.js';

test('每一列新稱號都有條件、id 不跟舊的撞、都進了 WORDS', () => {
  const ids = WORD_ROWS_EXTRA.map(r => r.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) {
    assert.equal(typeof WORD_FN_EXTRA[id]?.test, 'function', id);
    assert.equal(WORDS.filter(w => w.id === id).length, 1, id);
  }
  assert.equal(WORDS.every(w => typeof w.test === 'function'), true);
});

test('條件門檻：差一點不給、到了就給', () => {
  const base = normalizeNw({});
  const has = (patch, id) => WORD_FN_EXTRA[id].test(Object.assign(normalizeNw({}), patch));
  assert.equal(has({ hr: 14 }, 'expert'), false); assert.equal(has({ hr: 15 }, 'expert'), true);
  assert.equal(has({ hr: 40 }, 'master'), true);
  assert.equal(has({ stat: { ...base.stat, wins: 99 } }, 'wins100'), false);
  assert.equal(has({ stat: { ...base.stat, wins: 100, dodgeOk: 100, defOk: 100 } }, 'wins100'), true);
  assert.equal(has({ dex: { coo: 9 } }, 'dex10'), false);
  assert.equal(has({ dex: { coo: 10 } }, 'dex10'), true);
  assert.equal(has({ dex: { wolf: 50 } }, 'dex50'), true);
  assert.equal(has({ perfect: 10 }, 'perfect10'), true);
  assert.equal(has({ forge: { made: 0, ups: 10, top: 0, gift: 0 } }, 'forgeup10'), true);
  assert.equal(has({ elite: { ...base.elite, won: 10 } }, 'elite10'), true);
  assert.equal(has({ shop: { day: 0, buy: {}, spent: 999, n: 0 } }, 'spend1000'), false);
  assert.equal(has({ shop: { day: 0, buy: {}, spent: 1000, n: 0 } }, 'spend1000'), true);
});

test('checkWords：老存檔（次數早就夠）一次補發新稱號，不重複給', () => {
  const nw = normalizeNw({ hr: 16, dex: { coo: 12 }, stat: { wins: 120, dodgeOk: 0, defOk: 0 } });
  const got = checkWords(nw);
  for (const w of ['高手', '老朋友', '常勝']) assert.ok(got.includes(w), w);
  assert.deepEqual(checkWords(nw), []);
});
