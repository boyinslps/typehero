/* core/save：存檔預設值與整理（normalize*）；typedef 的鍵名要跟 defaultNw 一致。
   normalizeNw 是學生資料的最後一道關卡，輸出逐項存快照，之後改它會立刻看到差異。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { goldenSet } from './_golden.mjs';
import { defaultNw, normalizeNw, normalizeSide, normalizeElite, normalizeShop, normalizeBoard } from '../../core/save/normalize.js';

const G = goldenSet('core-save');

test('NwSave typedef 的鍵名跟 defaultNw 一致（pos／posV／day／perfect 是選填，不在預設值裡）', () => {
  const src = fs.readFileSync(new URL('../../core/save/types.js', import.meta.url), 'utf8');
  const block = src.slice(src.indexOf('@typedef {object} NwSave'));
  const keys = [...block.matchAll(/@property \{[^\n]*?\} (\[)?(\w+)\]?/g)].map(m => ({ k: m[2], opt: !!m[1] }));
  const req = keys.filter(x => !x.opt).map(x => x.k).sort();
  assert.deepEqual(req, Object.keys(defaultNw()).sort());
  assert.deepEqual(keys.filter(x => x.opt).map(x => x.k).sort(), ['day', 'perfect', 'pos', 'posV']);
});

test('defaultNw：每次回新物件，不會共用內部的物件', () => {
  const a = defaultNw(), b = defaultNw();
  assert.notEqual(a.mats, b.mats);
  a.zone.grass = 3;
  assert.equal(b.zone.grass, 0);
  G.check('defaultNw', defaultNw());
});

test('normalizeNw：壞資料回預設值、缺的欄位補齊、不信任型別', () => {
  assert.deepEqual(normalizeNw(null), defaultNw());
  assert.deepEqual(normalizeNw('x'), defaultNw());
  assert.deepEqual(Object.keys(normalizeNw({})).sort(), Object.keys(defaultNw()).sort());
  const dirty = { coins: -5, hr: 'x', zone: { grass: 2.9, forest: 'z' }, mats: { a: 3, b: -1, c: 'x' }, bp: 'x', dex: [1], gear: [null, { id: 'g1', k: 'nope', c: 'gray', p: 99, t: 1 }], flags: 7, title: 5, words: ['a', 5], pos: [1, 2], posV: 2, nick: 'abc' };
  const out = normalizeNw(dirty);
  assert.ok(Array.isArray(out.bp));
  assert.equal('nick' in out, false);                                              // 舊的暱稱欄位整理掉
  G.check('normalizeNw-dirty', out);
  G.check('normalizeNw-twice', normalizeNw(JSON.parse(JSON.stringify(out))));      // 再整理一次不能變（冪等）
  assert.deepEqual(normalizeNw(JSON.parse(JSON.stringify(out))), out);
});

test('normalizeSide／normalizeElite／normalizeShop：夾住範圍', () => {
  assert.deepEqual(normalizeSide(null), { done: {}, p: {}, wk: 0, wq: '', wp: {}, wd: 0, wb: 0 });
  G.check('normalizeSide', [{ done: { a: 5, b: 0, c: -1 }, p: { x: 3.7 }, wk: 5, wq: 'x'.repeat(99), wp: { y: 'z' }, wd: 2, wb: 1 }, [], undefined].map(normalizeSide));
  assert.deepEqual(normalizeElite(null), defaultNw().elite);
  const e = normalizeElite({ on: 9, hm: 99, am: 0, s: 99, sm: 0, ent: 5, b: 'y'.repeat(99) });
  assert.deepEqual([e.on, e.hm, e.am, e.s, e.sm, e.ent, e.b.length], [2, 3, 1, 6, 1, 1, 40]);
  G.check('normalizeElite', [{ d: 5, on: 1, hm: 2.5, am: 3, s: 4, sm: 2, won: 3 }, 'x', undefined].map(normalizeElite));
  assert.deepEqual(normalizeShop(null), defaultNw().shop);
  const sh = normalizeShop({ day: 3, spent: -1, n: 2.5, buy: { renameCard: 200, bp_x: 1, nope: 4 } });
  assert.deepEqual([sh.day, sh.spent, sh.n, sh.buy.renameCard, 'bp_x' in sh.buy, 'nope' in sh.buy], [3, 0, 2, 99, false, false]);
  G.check('normalizeShop', [sh, normalizeShop([]), normalizeShop({ buy: [] })]);
});

test('normalizeBoard：沒有板子是 null，格子照 BOARD.keys 補齊', () => {
  assert.equal(normalizeBoard(null), null);
  assert.equal(normalizeBoard('x'), null);
  const b = normalizeBoard({ v: 1, seed: 5, day: 3, n: 2, done: 1, slots: { s1: { id: 'grass:coo:1', k: 'easy', at: 5, m: 0 } }, recent: ['a', 5], out: 'x' });
  assert.ok(b && b.slots);
  G.check('normalizeBoard', [b, normalizeBoard({ v: 1 }), normalizeBoard({})]);
});
