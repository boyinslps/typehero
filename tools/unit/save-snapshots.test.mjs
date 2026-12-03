/* 存檔快照：各種形狀的存檔 → normalizeNw → 跟 __snap__/normalizeNw.json 逐項比對。
   為什麼：重建（搬 nw-data.js、拆 core/save）時 normalizeNw 的輸出必須逐字不變；快照是最便宜的證明。
   形狀盡量取自真實存檔與既有測試（nw12／nw13／nw24／nw34／nw36），再加上壞型別。
   更新快照（刻意改了存檔整理邏輯才用）：UPDATE_SNAP=1 node --test tools/unit/save-snapshots.test.mjs
   時間與亂數在這裡凍結：normalizeNw 本身不呼叫，但舊存檔搬移路徑（newGearId 等）有可能用到，凍結才不會哪天變不確定。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SNAP = path.join(HERE, '__snap__', 'normalizeNw.json');
const NOW = 1764720000000;   // 2026-12-03 00:00 UTC，固定值
Date.now = () => NOW;
{ let s = 12345; Math.random = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x80000000; }; }
console.warn = () => {};   // 「裝備資料不見了」是預期的警告，不要污染輸出

const D = await import('../../nw-data.js');

const GEAR = [{ id: 'g1', k: 'w_dagger', c: 'gray', p: 0, s: 1, t: 1 }, { id: 'g2', k: 'cloth_hat', c: 'green', p: 2, t: 2 }];
const RICH = {
  v: 1, savedAt: 5, look: { style: 1, hair: 2, skin: 1 }, starter: 'dagger', hunts: 12, hr: 5, hrExp: 30, stars: 2, coins: 500, title: '', titleParts: [],
  mats: { coo_feather: 6, shroom_cap: 3, frog_slime: 2, coo_down: 4 }, items: { potion: 2, renameCard: 1 },
  bp: ['bp_coo_hat', 'bp_flame_dagger', 'bp_cloth_hat'], zone: { grass: 5, forest: 2 }, dex: { coo: 3, frog: 2, shroom: 1, wolf: 1 },
  fastest: { 'grass:3': 120 }, fastMk: { 'coo:3': 118 }, quest: { done: ['1-0', '1-0a', '1-1', '1-2', '1-3'] }, questV: 1, words: ['novice'],
  tut: { dodge: 1, defend: 1, attack: 1 }, tm: { m_dodge: 1, m_defend: 1, m_attack: 1, m_school: 1 }, intro: { hub: 1, notice: 1, forge: 1, storage: 1, shop: 1 },
  seenNotice: 'n1', nameSet: 1, nameNote: 1, fb: { coo: 1, frog: 1, shroom: 1 },
  gearV: 1, gear: GEAR, eq: { weapon: 'g1', helm: 'g2', armor: null, gloves: null, boots: null },
  forge: { made: 1, ups: 2, top: 2, gift: 0 }, shop: { day: 20000, buy: { coo_feather: 2 }, spent: 80, n: 2 },
  side: { done: { sc1: 1 }, p: { sc2: 3 }, wk: 0, wq: '', wp: {}, wd: 0, wb: 0 }, elite: { d: 0, on: 0, b: '', hm: 1, am: 1, s: 2, sm: 1, n: 0, wk: 0, wn: 0, won: 0, ent: 0 },
  unl: { storage: 2, forge: 2, shop: 2 }, unlV: 1, mail: { m_old: 1 }, evDone: [], seenEv: {}, esc: {}, bugLog: {}, bugsSent: 0
};
const R = patch => Object.assign(structuredClone(RICH), patch);
const board = (o = {}) => Object.assign({ v: 1, seed: 7, day: 20000, n: 3, done: 1, swap: 20000, swapN: 1, swapCoin: 40, lose: 0, last: 'grass:coo:1', recent: ['grass:coo:1'], out: ['grass:frog:2'],
  slots: { a: { id: 'grass:coo:1', k: 'kill', at: 1, m: 2 }, b: { id: 'grass:frog:2', k: 'kill', at: 0, m: 0 }, c: { id: '', k: '', at: 0, m: 0 }, d: { id: '', k: '', at: 0, m: 0 }, e: { id: '', k: '', at: 0, m: 0 } } }, o);

/* 每筆：[名稱, 存檔]。名稱就是快照的鍵，改名等於換快照。 */
const CASES = [
  ['01-空物件', {}],
  ['02-null', null],
  ['03-字串當存檔', 'oops'],
  ['04-預設存檔', D.defaultNw()],
  ['05-最舊：只有初心武器', { starter: 'staff', hunts: 2 }],
  ['06-舊：老師送的武器穿著', { starter: 'dagger', gw: ['testblade'], equip: 'testblade', swaps: 1 }],
  ['07-舊：穿初心武器但有測試者之刃', { starter: 'bow', gw: ['testblade'], equip: '' }],
  ['08-舊：equip 指到沒有的武器', { starter: 'dagger', gw: [], equip: 'ghost_blade' }],
  ['09-舊：換過武器、還沒選武器', { starter: 'crossbow', swaps: 2, hunts: 2 }],
  ['10-舊：nick 詞庫暱稱與 posV 1', { nick: '勇敢的小鳥', nickAt: 5, nameSet: 0, pos: [3, 4], posV: 1, starter: 'dagger' }],
  ['11-豐富存檔（gearV 1）', RICH],
  ['12-gearV 1 但沒有 gear', R({ gear: undefined, eq: undefined })],
  ['13-gear 內有壞項目與超出範圍', R({ gear: [...GEAR, null, { id: 5 }, { id: 'x', k: 'nope', c: 'gray', p: 0 }, { id: 'y', k: 'cloth_hat', c: 'red', p: 0 }, { id: 'z', k: 'cloth_hat', c: 'gray', p: 9 }] })],
  ['14-eq 指到錯的格', R({ eq: { weapon: 'g2', helm: 'g1', armor: 'zz', gloves: null, boots: null } })],
  ['15-委託板：兩張單、有今日刷新', R({ board: board() })],
  ['16-委託板：舊字串 out 與沒有 swapN', R({ board: (() => { const b = board({ out: 'grass:frog:2', swap: 20000 }); delete b.swapN; return b; })() })],
  ['17-委託板：版本不對', R({ board: board({ v: 2 }) })],
  ['18-委託板：重複與壞 id', R({ board: board({ slots: { a: { id: 'grass:coo:1', k: 'kill', at: 1, m: 2 }, b: { id: 'grass:coo:1', k: 'kill', at: 1, m: 2 }, c: { id: 'bad id', k: 'x' }, d: { id: 'grass:wolf:2', ok: 1 } }, recent: ['x', 'grass:coo:1', 'grass:a:1', 'forest:b:2', 'forest:c:3'] }) })],
  ['19-商店：未知與 bp_ 鍵、型別怪', R({ shop: { day: '20000', buy: { coo_feather: 500, bp_dagger: 3, ghost: 1, renameCard: 1.9, coo_down: -3 }, spent: 'NaN', n: -1 } })],
  ['20-商店：陣列與 null', R({ shop: [1, 2] })],
  ['21-支線：壞型別', R({ side: { done: { a: 5, b: 'x', c: -1 }, p: { a: '3', b: [] }, wk: 'x', wq: 'x'.repeat(60), wp: [], wd: -2, wb: 'yes' } })],
  ['22-菁英：超出範圍', R({ elite: { d: 1, on: 9, b: 'y'.repeat(60), hm: 99, am: 0, s: 50, sm: 0, n: '3', wk: null, wn: 1.7, won: 2, ent: 'yes' } })],
  ['23-菁英與支線：陣列', R({ elite: [1], side: [2] })],
  ['24-型別全錯：物件欄位放陣列', R({ mats: [1], items: 'x', dex: 5, fastest: null, bugLog: [], seenEv: [], mail: [], esc: [], ev: [], fastMk: [], cpmHist: [], bp: 'x', words: {}, titleParts: 3, gw: 'x', gifts: 'x', evDone: {}, nameLog: 'x', runQ: 'x' })],
  ['25-nameLog 與 runQ 過濾', R({ nameLog: [{ to: 'a' }, null, { to: 5 }, { to: 'b' }, { to: 'c' }, { to: 'd' }, { to: 'e' }, { to: 'f' }, { to: 'g' }], runQ: [{ rid: 'r1', run: {} }, { rid: 5, run: {} }, null, { rid: 'r2' }, { rid: 'r3', run: { s: 1 } }, { rid: 'r4', run: {} }, { rid: 'r5', run: {} }, { rid: 'r6', run: {} }, { rid: 'r7', run: {} }] })],
  ['26-day（V2 一天帳）：好與壞', R({ day: { d: 20000, n: 2.7, work: 3, st: 1, ws: 120.5 } })],
  ['27-day：型別壞', R({ day: { d: 'x', n: 1, work: 1, ws: 1 } })],
  ['28-村莊座標：posV 2 且座標正常', R({ pos: [10, 12], posV: 2 })],
  ['29-村莊座標：posV 2 但座標壞', R({ pos: [10.5, 12], posV: 2 })],
  ['30-unl：只留認得的值 1 或 2', R({ unl: { storage: 1, forge: 3, shop: 'x', ghost: 2 }, unlV: 1 })],
  ['31-沒有 unlV：舊存檔補解鎖（用過鐵匠鋪）', { starter: 'dagger', hr: 2, forge: { made: 1 }, intro: { forge: 1 } }],
  ['32-沒有 unlV：等級夠就解開', { starter: 'dagger', hr: 12 }],
  ['33-flow 未知與已知', R({ flow: 'nope' })],
  ['34-數字寫成字串', R({ seenNews: '4', seenBug: '2', bugScore: '9', bugs: '3', questV: 'x', nameSet: 'yes', starterPack: 0 })],
  ['35-nw36 風格：材料歸 0 與 esc、ev、bugLog', R({ mats: { coo_feather: 0 }, esc: { 'coo:1': 2 }, ev: { e1: { n: 3 } }, bugLog: { b1: { t: 1 } }, bugsSent: 3 })],
  ['36-含 undefined 與 NaN 欄位', R({ hunts: undefined, coins: NaN, hrExp: Infinity, title: undefined })]
];

/* undefined、NaN、Infinity 在 JSON 裡會悄悄消失或變 null，快照要看得出來，所以先轉成標記字串；鍵排序避免順序造成假差異 */
const enc = v => {
  if (v === undefined) return '__undefined__';
  if (typeof v === 'number' && !Number.isFinite(v)) return '__' + String(v) + '__';
  if (Array.isArray(v)) return v.map(enc);
  if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v).sort().map(k => [k, enc(v[k])]));
  return v;
};
const run = (name, input) => {
  const copy = input && typeof input === 'object' ? structuredClone(input) : input;
  const out = enc(D.normalizeNw(copy));
  /* 輸入不能被改（呼叫端會把同一份物件再拿去存） */
  return out;
};

const actual = Object.fromEntries(CASES.map(([n, v]) => [n, run(n, v)]));

test('存檔快照：案例數量足夠且名稱不重複', () => {
  assert.ok(CASES.length >= 20, `只有 ${CASES.length} 種`);
  assert.equal(new Set(CASES.map(c => c[0])).size, CASES.length);
});

if (process.env.UPDATE_SNAP) {
  fs.writeFileSync(SNAP, JSON.stringify(actual, null, 1) + '\n');
  console.log(`# 已更新快照：${CASES.length} 筆 → ${path.relative(process.cwd(), SNAP)}`);
}
const snap = JSON.parse(fs.readFileSync(SNAP, 'utf8'));

test('存檔快照：快照與案例一一對應（沒有多的或缺的）', () => {
  assert.deepEqual(Object.keys(snap).sort(), Object.keys(actual).sort());
});
for (const [name] of CASES) {
  test(`存檔快照：${name}`, () => assert.deepStrictEqual(actual[name], snap[name]));
}

test('normalizeNw 不改輸入物件', () => {
  for (const [name, v] of CASES) {
    if (!v || typeof v !== 'object') continue;
    const before = JSON.stringify(enc(v));
    D.normalizeNw(v);
    assert.equal(JSON.stringify(enc(v)), before, name + ' 的輸入被改了');
  }
});

test('normalizeNw 連跑兩次結果相同（確定性）', () => {
  for (const [name, v] of CASES) assert.deepStrictEqual(run(name, v), actual[name], name);
});
