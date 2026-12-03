/* svc/save.js：新世界存檔層。用假的 fb（記憶體 Firestore，merge 語意跟真的一樣：map 往下合併、deleteField 刪鍵、陣列整個換）。
   重點：① 載入擇新 ② 寫入欄位與舊版 pushCloud 逐字相同 ③ 刪鍵 diff（本機刪的鍵，另一台電腦載入後也沒有）。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSave, keyTree, withDeletes, deletedPaths } from '../../svc/save.js';
import { normalizeNw } from '../../core/save/normalize.js';

const DEL = { __del: true };
const clone = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const isPlain = v => v && typeof v === 'object' && !Array.isArray(v) && !v.__del;
function merge(a, b) {
  for (const k of Object.keys(b)) {
    if (b[k] && b[k].__del) delete a[k];
    else a[k] = isPlain(b[k]) && isPlain(a[k]) ? merge(a[k], b[k]) : (isPlain(b[k]) ? merge({}, b[k]) : b[k]);
  }
  return a;
}
/* 假 Firestore：記錄每次 set 的原始 data（含 deleteField 哨兵），方便檢查「送了什麼」 */
function fakeFb(store = {}, o = {}) {
  const writes = [];
  return {
    store, writes,
    deleteField: () => DEL,
    async get(db, path) { if (o.failGet) throw new Error('offline'); return { exists: () => path in store, data: () => clone(store[path]) }; },
    async set(db, path, data, opt) {
      if (o.failSet) throw new Error('offline');
      writes.push({ path, data, opt });
      store[path] = opt && opt.merge ? merge(store[path] || {}, clone(data)) : clone(data);
    }
  };
}
const ME = { docId: '五年級3班_5號', className: '五年級3班', seat: 5, name: '小明' };
const DOC = 'mg_scores/' + ME.docId, LKEY = 'mg_nw_' + ME.docId;
function mk(fb, o = {}) {
  const ls = o.ls || {};
  const timers = [];
  const sv = createSave({
    fb, db: {}, me: () => ME, online: () => o.online !== false, withTimeout: p => p,
    storage: { getItem: k => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = v; } },
    normalize: normalizeNw, delKeys: () => o.delKeys !== false, now: () => (o.t = (o.t || 100) + 1),
    setTimer: fn => { timers.push(fn); return timers.length; }, clearTimer: h => { if (h) timers[h - 1] = null; }, warn: () => {}
  });
  return { sv, ls, timers, fire: () => timers.splice(0).forEach(f => f && f()) };
}
const cloudDoc = nw => ({ className: ME.className, seat: 5, name: ME.name, nw });
const settle = () => new Promise(r => setTimeout(r, 0));

test('load：本機較新選本機、雲端較新選雲端、相等選雲端', async () => {
  const f1 = fakeFb({ [DOC]: cloudDoc({ savedAt: 5, hunts: 1 }) });
  assert.equal((await mk(f1, { ls: { [LKEY]: JSON.stringify({ savedAt: 9, hunts: 2 }) } }).sv.load()).hunts, 2);
  assert.equal((await mk(f1, { ls: { [LKEY]: JSON.stringify({ savedAt: 3, hunts: 2 }) } }).sv.load()).hunts, 1);
  assert.equal((await mk(f1, { ls: { [LKEY]: JSON.stringify({ savedAt: 5, hunts: 2 }) } }).sv.load()).hunts, 1);
});

test('load：離線、雲端讀失敗、沒有文件、本機壞掉都能走完（回整理過的預設存檔）', async () => {
  const local = JSON.stringify({ savedAt: 4, hunts: 7 });
  assert.equal((await mk(fakeFb({ [DOC]: cloudDoc({ savedAt: 9, hunts: 1 }) }), { online: false, ls: { [LKEY]: local } }).sv.load()).hunts, 7);
  assert.equal((await mk(fakeFb({}, { failGet: true }), { ls: { [LKEY]: local } }).sv.load()).hunts, 7);
  assert.equal((await mk(fakeFb({})).sv.load()).hunts, 0);
  assert.equal((await mk(fakeFb({}), { ls: { [LKEY]: '{壞掉' } }).sv.load()).hunts, 0);
  assert.equal((await mk(fakeFb({ [DOC]: { name: 'x' } })).sv.load()).hunts, 0);   // 有文件沒有 nw
});

test('save：寫本機、800ms 合併成一次雲端寫入；欄位與舊版 pushCloud 逐字相同', async () => {
  const fb = fakeFb(), { sv, ls, timers, fire } = mk(fb);
  const nw = await sv.load();
  nw.title = '勇者'; nw.titleParts = ['a', 'b']; nw.evDone = ['e|c'];
  sv.save(); sv.save(); sv.save();
  assert.ok(JSON.parse(ls[LKEY]).savedAt > 0, '本機馬上寫');
  assert.equal(fb.writes.length, 0);
  assert.equal(timers.filter(Boolean).length, 1, '前兩個計時器被取消');
  fire(); await settle();
  assert.equal(fb.writes.length, 1);
  const w = fb.writes[0];
  assert.equal(w.path, DOC);
  assert.deepEqual(w.opt, { merge: true });
  assert.deepEqual(Object.keys(w.data), ['className', 'seat', 'name', 'nwTitle', 'nwTitleN', 'nwCls', 'nwEvDone', 'nwNick', 'nw']);
  assert.deepEqual([w.data.nwTitle, w.data.nwTitleN, w.data.nwCls, w.data.nwNick, w.data.nwEvDone], ['勇者', 2, ME.className, '小明', ['e|c']]);
  assert.equal(w.data.nw, nw, '沒有要刪的鍵時，送的就是同一個物件（跟舊版一樣）');
});

test('saveNow：不等計時器、取消排隊中的寫入、回傳可等待', async () => {
  const fb = fakeFb(), { sv, timers } = mk(fb);
  await sv.load();
  sv.save();
  await sv.saveNow();
  assert.equal(fb.writes.length, 1);
  assert.equal(timers.filter(Boolean).length, 0);
});

test('離線不寫雲端；寫失敗只 warn、不丟錯', async () => {
  const off = fakeFb(), a = mk(off, { online: false });
  await a.sv.load(); await a.sv.saveNow();
  assert.equal(off.writes.length, 0);
  const bad = fakeFb({}, { failSet: true }), b = mk(bad);
  await b.sv.load();
  await assert.doesNotReject(b.sv.saveNow());
});

test('刪鍵 diff：巢狀 map 消失的鍵送 deleteField，另一台電腦載入後也沒有', async () => {
  const store = { [DOC]: cloudDoc({ savedAt: 1, mats: { a: 3, b: 2 }, ev: { e1: { s: 5, p: 1 }, e2: { s: 1 } }, tm: { x: 1 }, items: { potion: 2 } }) };
  const fb = fakeFb(store), A = mk(fb);
  const nw = await A.sv.load();
  delete nw.mats.b; delete nw.ev.e1.s; delete nw.ev.e2; nw.items.potion = 0;
  await A.sv.saveNow();
  const sent = fb.writes[0].data.nw;
  assert.equal(sent.mats.b, DEL);
  assert.equal(sent.ev.e1.s, DEL);
  assert.equal(sent.ev.e2, DEL);
  assert.equal(sent.items.potion, 0, '歸 0 不是刪');
  assert.ok(!('tm' in sent && sent.tm === DEL), '沒動的 map 不動');
  assert.equal(nw.mats.a, 3, '本機的存檔物件沒被改（哨兵只在送出的副本裡）');
  assert.ok(!JSON.stringify(nw).includes('__del'));
  const cloud = store[DOC].nw;
  assert.deepEqual(cloud.mats, { a: 3 });
  assert.deepEqual(cloud.ev, { e1: { p: 1 } });
  assert.deepEqual(cloud.tm, { x: 1 });
  /* 另一台電腦（沒有本機存檔）載入：刪掉的鍵不會回來 */
  const B = mk(fakeFb(store)), nwB = await B.sv.load();
  assert.deepEqual(nwB.mats, { a: 3 });
  assert.equal(nwB.ev.e2, undefined);
});

test('刪鍵 diff：頂層鍵消失（舊座標 pos）也會刪；整張 map 換成 null 不送刪除、直接寫 null', async () => {
  const store = { [DOC]: cloudDoc({ savedAt: 1, pos: [3, 4], posV: 1, board: { v: 1, seed: 1, slots: {} }, hunts: 3 }) };
  const fb = fakeFb(store), A = mk(fb);
  const nw = await A.sv.load();
  assert.equal(nw.pos, undefined, 'normalizeNw 丟掉舊座標');
  await A.sv.saveNow();
  assert.equal(fb.writes[0].data.nw.pos, DEL);
  assert.equal(fb.writes[0].data.nw.posV, DEL);
  assert.equal('pos' in store[DOC].nw, false);
  nw.board = null; nw.hunts = 4;
  await A.sv.saveNow();
  assert.equal(fb.writes[1].data.nw.board, null);
  assert.equal(store[DOC].nw.board, null);
});

test('刪鍵 diff：沒見過的鍵（別的分頁新加的）不會被刪', async () => {
  const store = { [DOC]: cloudDoc({ savedAt: 1, mats: { a: 1 } }) };
  const A = mk(fakeFb(store)); const nw = await A.sv.load();
  store[DOC].nw.mats.fromOtherTab = 9;   // 載入之後，別的分頁寫進雲端
  nw.mats.a = 2;
  await A.sv.saveNow();
  assert.equal(store[DOC].nw.mats.fromOtherTab, 9);
  assert.equal(store[DOC].nw.mats.a, 2);
});

test('刪鍵 diff：本機自己新增再刪掉的鍵，第一次送出後才開始追蹤', async () => {
  const fb = fakeFb(), A = mk(fb), nw = await A.sv.load();
  nw.mats.t = 1; await A.sv.saveNow();
  assert.equal(fb.store[DOC].nw.mats.t, 1);
  delete nw.mats.t; await A.sv.saveNow();
  assert.deepEqual(fb.store[DOC].nw.mats, {});
});

test('刪鍵 diff：寫失敗時鍵集合不前進，下次還會補送刪除', async () => {
  const store = { [DOC]: cloudDoc({ savedAt: 1, mats: { a: 1, b: 2 } }) };
  const o = { failSet: true }, fb = fakeFb(store, o), A = mk(fb), nw = await A.sv.load();
  delete nw.mats.b;
  await A.sv.saveNow();                  // 失敗
  assert.equal(store[DOC].nw.mats.b, 2);
  o.failSet = false;
  await A.sv.saveNow();                  // 重送，還是要刪
  assert.deepEqual(store[DOC].nw.mats, { a: 1 });
});

test('刪鍵 diff：旗標關掉＝送的就是原物件（跟舊版一樣，雲端保留舊鍵）', async () => {
  const store = { [DOC]: cloudDoc({ savedAt: 1, mats: { a: 1, b: 2 } }) };
  const fb = fakeFb(store), A = mk(fb, { delKeys: false }), nw = await A.sv.load();
  delete nw.mats.b;
  await A.sv.saveNow();
  assert.equal(fb.writes[0].data.nw, nw);
  assert.equal(store[DOC].nw.mats.b, 2);
});

test('刪鍵 diff：離線載入（沒讀到雲端）時不刪；第一次成功送出後才開始比', async () => {
  const store = { [DOC]: cloudDoc({ savedAt: 1, mats: { a: 1, b: 2 } }) };
  const fb = fakeFb(store, { failGet: true }), A = mk(fb, { ls: { [LKEY]: JSON.stringify({ savedAt: 5, mats: { a: 1 } }) } });
  await A.sv.load();
  assert.equal(A.sv.knownTree(), null);
  await A.sv.saveNow();
  assert.equal(store[DOC].nw.mats.b, 2, '不知道雲端有什麼，就不亂刪');
  assert.ok(A.sv.knownTree());
});

test('adopt：換成較新的雲端存檔、同步本機、鍵集合跟著雲端', async () => {
  const store = { [DOC]: cloudDoc({ savedAt: 1, mats: { a: 1 } }) };
  const A = mk(fakeFb(store)); await A.sv.load();
  const cloud = { savedAt: 50, hunts: 9, mats: { a: 1, z: 4 } };
  const nw = A.sv.adopt(cloud);
  assert.equal(nw.hunts, 9);
  assert.equal(A.sv.nw(), nw);
  assert.equal(JSON.parse(A.ls[LKEY]).hunts, 9);
  delete nw.mats.z; await A.sv.saveNow();
  assert.equal(store[DOC].nw.mats.z, undefined);
});

test('readCloud／readLocal／localKey／path', async () => {
  const store = { [DOC]: cloudDoc({ savedAt: 8, hunts: 5 }) };
  const A = mk(fakeFb(store), { ls: { [LKEY]: JSON.stringify({ hunts: 1 }) } });
  assert.equal((await A.sv.readCloud(100, 't')).hunts, 5);
  assert.equal(A.sv.readLocal().hunts, 1);
  assert.equal(A.sv.localKey(), LKEY);
  assert.equal(A.sv.path(), DOC);
  assert.equal(await mk(fakeFb({})).sv.readCloud(100, 't'), null);
});

test('keyTree／withDeletes／deletedPaths', () => {
  const prev = keyTree({ a: 1, m: { x: 1, y: { z: 1 } }, arr: [1, 2], n: null, u: undefined });
  assert.deepEqual(JSON.parse(JSON.stringify(prev)), { a: 1, m: { x: 1, y: { z: 1 } }, arr: 1, n: 1 });
  const cur = { a: 2, m: { x: 1 }, arr: [], n: { now: 'map' } };
  assert.deepEqual(deletedPaths(cur, prev), ['m.y']);
  const D = () => 'DEL';
  assert.deepEqual(withDeletes(cur, prev, D), { a: 2, m: { x: 1, y: 'DEL' }, arr: [], n: { now: 'map' } });
  assert.equal(withDeletes({ a: 1, m: { x: 1, y: { z: 1 } }, arr: 1, n: 1 }, prev, D).m.y.z, 1, '沒變就回原物件');
  const same = { a: 1, m: { x: 1, y: { z: 1 } }, arr: [], n: null };
  assert.equal(withDeletes(same, prev, D), same);
  assert.equal(withDeletes('str', prev, D), 'str');
  assert.deepEqual(withDeletes({}, null, D), {});
});

test('慢的舊請求晚回來，不會把鍵集合蓋回舊的', async () => {
  const store = { [DOC]: cloudDoc({ savedAt: 1, mats: { a: 1, b: 2, c: 3 } }) };
  const fb = fakeFb(store), pend = [];
  const slow = { ...fb, set: (db, path, data, opt) => new Promise(r => pend.push(() => r(fb.set(db, path, data, opt)))) };
  const sv = createSave({ fb: slow, db: {}, me: () => ME, online: () => true, withTimeout: p => p, storage: { getItem: () => null, setItem() {} }, normalize: normalizeNw, warn() {} });
  const nw = await (async () => { fb.store[DOC] = store[DOC]; return sv.load(); })();
  delete nw.mats.b; const p1 = sv.push();      // 送 b 的刪除（慢）
  delete nw.mats.c; const p2 = sv.push();      // 送 c 的刪除
  pend[1](); await p2; pend[0](); await p1;    // 後送的先回來
  assert.deepEqual(JSON.parse(JSON.stringify(sv.knownTree().mats)), { a: 1 });
});
