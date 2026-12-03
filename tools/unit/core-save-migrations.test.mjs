/* core/save/migrations.js：遷移步驟清單與 schemaLevel（由既有旗標算出，不新增存檔欄位）。
   normalizeNw 的輸出另由 save-snapshots.test.mjs 逐項證明不變；這裡證明「清單」跟 normalizeNw 做的是同一件事。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MIGRATIONS, schemaLevel, pendingMigrations, runMigrations } from '../../core/save/migrations.js';
import { defaultNw, normalizeNw, fixPos, legacyUnlock } from '../../core/save/normalize.js';

console.warn = () => {};

test('清單順序固定：gear → unl → pos → quest（unl 要看整理過的 gear）', () => {
  assert.deepEqual(MIGRATIONS.map(m => m.id), ['gear', 'unl', 'pos', 'quest']);
  assert.equal(MIGRATIONS.find(m => m.id === 'quest').run, null, 'quest 要彈視窗，留給控制器');
});

test('schemaLevel：預設存檔 0；逐步做完遞增；順序是連續的（跳著做完不算）', () => {
  assert.equal(schemaLevel(defaultNw()), 0);
  assert.equal(schemaLevel(null), 0);
  assert.equal(schemaLevel({ gearV: 1 }), 1);
  assert.equal(schemaLevel({ gearV: 1, unlV: 1 }), 2);
  assert.equal(schemaLevel({ gearV: 1, unlV: 1, posV: 2, pos: [3, 4] }), 3);
  assert.equal(schemaLevel({ gearV: 1, unlV: 1, posV: 2, pos: [3, 4], questV: 1 }), 4);
  assert.equal(schemaLevel({ unlV: 1, posV: 2, pos: [3, 4], questV: 1 }), 0, 'gear 沒做就是 0');
  assert.deepEqual(pendingMigrations({ gearV: 1, unlV: 1 }), ['pos', 'quest']);
});

test('pos 的 done：座標格式不對就不算做完', () => {
  const pos = MIGRATIONS.find(m => m.id === 'pos');
  assert.equal(pos.done({ posV: 2, pos: [1, 2] }), true);
  for (const o of [{ posV: 1, pos: [1, 2] }, { posV: 2, pos: [1] }, { posV: 2, pos: [1.5, 2] }, { posV: 2 }, {}]) assert.equal(pos.done(o), false);
});

test('normalizeNw 之後：gear／unl 一定做完；questV 看原存檔；pos 只有座標有效才算', () => {
  for (const raw of [{}, { starter: 'dagger' }, { starter: 'dagger', pos: [3, 4], posV: 2, questV: 1 }, { starter: 'bow', gw: ['testblade'], equip: 'testblade' }]) {
    const n = normalizeNw(raw);
    assert.equal(MIGRATIONS[0].done(n), true);
    assert.equal(MIGRATIONS[1].done(n), true);
    assert.equal(MIGRATIONS[3].done(n), !!raw.questV);
    assert.equal(MIGRATIONS[2].done(n), raw.posV === 2);
  }
});

/* 跟 normalizeNw 比：把「只做了基本欄位整理、還沒做遷移」的存檔交給 runMigrations，gear／unl／pos 的結果要一樣 */
const LEGACY = [
  { starter: 'dagger', gw: ['testblade'], equip: 'testblade', swaps: 1 },
  { starter: 'bow', gw: ['testblade'], equip: '' },
  { starter: 'staff', hunts: 2, hr: 3, intro: { forge: 1 }, pos: [3, 4], posV: 1 },
  { starter: 'dagger', hr: 8, forge: { made: 2, ups: 0, top: 0, gift: 0 }, shop: { day: 1, buy: {}, spent: 10, n: 1 }, pos: [5, 6], posV: 2 },
  { starter: 'crossbow' }
];
test('runMigrations：舊存檔跑完 gear／unl／pos，結果跟 normalizeNw 相同', () => {
  for (const raw of LEGACY) {
    const want = normalizeNw(raw);
    const base = Object.assign(defaultNw(), structuredClone(raw), { unl: {} });   // 模擬「只做了欄位補齊」
    const ran = runMigrations(base, raw);
    assert.ok(ran.includes('gear') && ran.includes('unl'), JSON.stringify(raw));
    for (const k of ['gear', 'eq', 'gearV', 'equip', 'gw', 'unl', 'unlV', 'pos', 'posV', 'forge', 'bpDry']) assert.deepEqual(base[k], want[k], `${k}：${JSON.stringify(raw)}`);
  }
});

test('runMigrations：整理過的存檔再跑一次，什麼都不改（idempotent）', () => {
  for (const raw of LEGACY) {
    const n = normalizeNw(raw), before = structuredClone(n);
    runMigrations(n, n);
    assert.deepEqual(n, before);
  }
});

test('normalizeNw 本身沒變：兩次整理結果相同（快照另在 save-snapshots）', () => {
  for (const raw of LEGACY) assert.deepEqual(normalizeNw(normalizeNw(raw)), normalizeNw(raw));
});

test('fixPos：posV 不是 2 或座標不是兩個整數就丟掉 pos／posV；有效的留著', () => {
  const a = { pos: [3, 4], posV: 1 }; fixPos(a, a); assert.deepEqual(a, {});
  const b = { pos: [3, 4], posV: 2 }; fixPos(b, b); assert.deepEqual(b, { pos: [3, 4], posV: 2 });
  const c = { pos: [3.5, 4], posV: 2 }; fixPos(c, c); assert.deepEqual(c, {});
  /* 判斷看原始存檔 d，丟的是整理後的 o */
  const o = { pos: [1, 2], posV: 2 }; fixPos(o, { posV: 1 }); assert.deepEqual(o, {});
});

test('legacyUnlock：用過或等級夠的建築直接解開（2＝不慶祝）；初心武器不算用過鐵匠鋪', () => {
  const o = Object.assign(defaultNw(), { hr: 1, intro: {}, unl: {}, gear: [{ id: 'g0', k: 'w_dagger', c: 'gray', p: 0, t: 0, s: 1 }] });
  legacyUnlock(o);
  assert.equal(o.unl.forge, undefined);
  const p = Object.assign(defaultNw(), { hr: 1, intro: { forge: 1 }, unl: {}, gear: [] });
  legacyUnlock(p);
  assert.equal(p.unl.forge, 2);
  assert.equal(p.unl.storage, 2, '用過鐵匠鋪連帶用過倉庫');
});
