/* 新世界存檔層：mg_scores/{docId}.nw（雲端）＋ localStorage（本機，鍵 LS.nwSave(docId)＝'mg_nw_{docId}'）。
   從 newworld.js 抽出「載入（本機／雲端擇新）、存檔、立刻存檔」，所有外部相依（Firebase 介面、目前登入者、
   網路狀態、逾時、儲存空間、計時器、時間、normalize）都由 createSave(deps) 明確傳入，所以用假的 fb 就能在 node 單元測試
   （tools/unit/save.test.mjs），不用開瀏覽器。

   【尚未接進 newworld.js】G 包正在拆那個檔；G 合併後照檔尾「接線計畫」一個函式一個函式換，寫入與讀取的路徑、欄位、
   merge 語意與舊版逐字相同（唯一新增行為：刪鍵 diff，旗標 SAVE_DELKEYS 預設開，見下）。

   ── 取代 newworld.js（v3.18.0，行號會隨 G 包移動，以函式名為準）的這些東西 ──
     lkey()（L106）                  → save.localKey()
     docRef()（L107）                → save.path()（路徑字串；讀寫走 fb.get/fb.set，不再拿 SDK 參照）
     loadNw() 的前半（L109–120）      → NW = await save.load()（本機／雲端擇新＋normalizeNw）
                                      後半（重設信件快取、syncClock、syncBoard、checkName、checkWords、flushRuns、setTitle）留在控制器
     saveNw()（L202）                → save.save()
     pushCloud()（L209）             → save.push()
     saveNwNow()（L215）             → save.saveNow()
     syncGear() 讀雲端的那段（L679）  → const c = await save.readCloud(4000, 'nw-gear-sync'); if (c && newer) NW = save.adopt(c)
     其他 C.getDoc(docRef()) 讀 nw 的地方：信件 L1672、禮包 L1835、兌換券 L1892 → save.readCloud(ms, tag)
     giftPending() 讀本機存檔（L2448） → save.readLocal()

   ── 刪鍵 diff（修「本機刪鍵、雲端留舊值」那一類 bug）──
   Firestore 的 setDoc(…, { merge: true }) 會把 map 往下合併：本機 delete 了 nw.mats.x，雲端的 x 還在，
   換電腦或雲端較新時 x 又回來。做法：記住「這份文件上次確定在雲端的鍵集合」（載入時是雲端那份、成功送出後是送出的那份），
   每次 push 比對：從 nw（含巢狀的 map，如 mats、ev、tm、unl、side.p…）消失的鍵，改送 deleteField()。
   不動的地方：陣列整個換掉（merge 本來就會）、值變成 null／0 的鍵（它還在，照常寫）、從沒見過的鍵（別的分頁新加的，不刪）。
   旗標關掉（flags.delKeys() 回 false）＝完全是舊版的純 merge 寫入。 */
import { scoreDoc, LS } from './paths.js';

const isMap = v => !!v && typeof v === 'object' && !Array.isArray(v) && Object.getPrototypeOf(v) === Object.prototype;
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k) && o[k] !== undefined;

/**
 * 鍵集合：map 往下展開成同形狀的樹，其餘（數字、字串、陣列、null）記成 1。
 * @param {any} v
 * @returns {any}
 */
export function keyTree(v) {
  if (!isMap(v)) return 1;
  const t = Object.create(null);
  for (const k of Object.keys(v)) if (v[k] !== undefined) t[k] = keyTree(v[k]);
  return t;
}

/**
 * 把「上次有、現在沒有」的鍵換成 deleteField()，回傳新物件（不改傳入的 cur；沒有要刪的就回 cur 本身）。
 * 只往「兩邊都是 map」的路徑往下比；現在變成非 map（null、數字、陣列）的鍵，整個值會被寫入，不需要刪。
 * @param {any} cur 現在的值
 * @param {any} prev 上次的鍵集合（keyTree 的結果）
 * @param {() => any} del 產生 deleteField() 哨兵
 * @returns {any}
 */
export function withDeletes(cur, prev, del) {
  if (!isMap(cur) || !prev || prev === 1) return cur;
  let out = cur;
  const own = () => { if (out === cur) out = { ...cur }; return out; };
  for (const k of Object.keys(prev)) {
    if (!has(cur, k)) own()[k] = del();
    else if (prev[k] !== 1 && isMap(cur[k])) {
      const sub = withDeletes(cur[k], prev[k], del);
      if (sub !== cur[k]) own()[k] = sub;
    }
  }
  return out;
}

/**
 * 刪了哪些路徑（給測試與除錯看，例 ['mats.x', 'ev.e1.s']）。
 * @param {any} cur
 * @param {any} prev
 * @param {string} [base]
 * @returns {string[]}
 */
export function deletedPaths(cur, prev, base = '') {
  const out = [];
  if (!isMap(cur) || !prev || prev === 1) return out;
  for (const k of Object.keys(prev)) {
    if (!has(cur, k)) out.push(base + k);
    else if (prev[k] !== 1 && isMap(cur[k])) out.push(...deletedPaths(cur[k], prev[k], base + k + '.'));
  }
  return out;
}

/**
 * @typedef {object} SaveDeps
 * @property {{ get: Function, set: Function, deleteField: () => any }} fb  svc/fb.js 的介面（測試放假的）
 * @property {any} db  學生機的 Firestore 實例（fb 的第一個參數）
 * @property {() => { docId: string, className: string, seat: any, name: string }} me  目前登入者（ME）
 * @property {() => boolean} online
 * @property {<T>(p: Promise<T>, ms: number, tag: string) => Promise<T>} withTimeout
 * @property {{ getItem: (k: string) => string|null, setItem: (k: string, v: string) => void }} storage
 * @property {(raw: any) => any} normalize  通常是 core/save/normalize.js 的 normalizeNw
 * @property {() => boolean} [delKeys]  刪鍵 diff 開不開（預設讀旗標由呼叫端傳；沒給＝開）
 * @property {() => number} [now]
 * @property {(fn: () => void, ms: number) => any} [setTimer]
 * @property {(h: any) => void} [clearTimer]
 * @property {number} [delayMs]  save() 的合併寫入延遲，預設 800（跟舊版一樣）
 * @property {(...a: any[]) => void} [warn]
 */

/**
 * @param {SaveDeps} deps
 */
export function createSave(deps) {
  const { fb, db, me, online, withTimeout, storage, normalize } = deps;
  const now = deps.now || (() => Date.now());
  const setTimer = deps.setTimer || ((fn, ms) => setTimeout(fn, ms));
  const clearTimer = deps.clearTimer || (h => clearTimeout(h));
  const delKeysOn = deps.delKeys || (() => true);
  const delayMs = deps.delayMs === undefined ? 800 : deps.delayMs;
  const warn = deps.warn || ((...a) => console.warn(...a));

  /** @type {any} */ let NW = null;
  let timer = 0;
  /* 每份文件「上次確定在雲端」的鍵集合；seq 讓慢的舊請求不會把它蓋回舊的 */
  /** @type {Map<string, { tree: any, seq: number }>} */
  const known = new Map();
  let seqSent = 0;

  const localKey = () => LS.nwSave(me().docId);
  const path = () => scoreDoc(me().docId);
  const setKnown = (id, tree, seq) => { const k = known.get(id); if (!k || seq >= k.seq) known.set(id, { tree, seq }); };

  const readLocal = () => { try { return JSON.parse(storage.getItem(localKey()) || 'null'); } catch (e) { return null; } };
  const writeLocal = () => { try { storage.setItem(localKey(), JSON.stringify(NW)); } catch (e) { /* 空間滿了就只存雲端 */ } };

  /** 讀雲端存檔文件的快照（失敗會丟錯，呼叫端自己 try/catch，跟舊版各處一樣）。 */
  const readSnap = (ms, tag) => withTimeout(fb.get(db, path()), ms, tag);
  /** 雲端的 nw（沒有文件或沒有 nw 回 null）。 */
  async function readCloud(ms, tag) {
    const s = await readSnap(ms, tag);
    return s.exists() ? (s.data().nw || null) : null;
  }

  /** 載入：本機與雲端取較新的（savedAt 大；相等選雲端），整理後成為目前的存檔。 */
  async function load() {
    const local = readLocal();
    let cloud = null;
    if (online()) {
      try { cloud = await readCloud(5000, 'nw-load'); } catch (e) { warn('新世界讀取失敗', e); }
    }
    const pick = (cloud && (!local || (cloud.savedAt || 0) >= (local.savedAt || 0))) ? cloud : local;
    NW = normalize(pick);
    /* 雲端讀到了才有「雲端現在有哪些鍵」可比；讀不到就先不刪，等第一次成功送出再開始比 */
    if (cloud) setKnown(me().docId, keyTree(cloud), 0);
    return NW;
  }

  /** 把較新的雲端存檔換成目前的（syncGear 那種「別的分頁先存了」的情況）。 */
  function adopt(cloud) {
    NW = normalize(cloud);
    setKnown(me().docId, keyTree(cloud), ++seqSent);   // 序號往前：還在路上的舊請求回來時不能把鍵集合蓋回舊的
    writeLocal();
    return NW;
  }

  /** 寫雲端（merge）。回傳的 Promise 一定成功解決（失敗只 warn），跟舊版 pushCloud 一樣。 */
  function push() {
    if (!online() || !NW) return Promise.resolve();
    const m = me(), id = m.docId, seq = ++seqSent;
    const sent = keyTree(NW);   // 送出當下的鍵集合（之後 NW 還會變，成功後才記下來）
    const k = known.get(id);
    const nw = (delKeysOn() && k) ? withDeletes(NW, k.tree, () => fb.deleteField()) : NW;
    return withTimeout(fb.set(db, path(), { className: m.className, seat: m.seat, name: m.name, nwTitle: NW.title || '', nwTitleN: (NW.titleParts || []).length, nwCls: m.className, nwEvDone: NW.evDone || [], nwNick: m.name || '', nw }, { merge: true }), 6000, 'nw-save')
      .then(() => setKnown(id, sent, seq))
      .catch(e => warn('新世界存檔失敗', e));
  }

  /** 一般存檔：寫本機、800ms 後合併寫雲端。 */
  function save() {
    NW.savedAt = now();
    writeLocal();
    clearTimer(timer);
    timer = setTimer(push, delayMs);
  }

  /** 領信、領獎這種「領了就不能反悔」的事：不等延遲，馬上寫雲端。 */
  function saveNow() {
    NW.savedAt = now();
    writeLocal();
    clearTimer(timer);
    return push();
  }

  return {
    load, save, saveNow, push, adopt, readCloud, readSnap, readLocal, localKey, path,
    nw: () => NW,
    /** 測試與除錯用：目前記著的雲端鍵集合 */
    knownTree: () => (known.get(me().docId) || {}).tree || null
  };
}

/* ═══ 接線計畫（G 合併後；newworld.js 的 initNewWorld(C)）═══
   1. 建立：const save = createSave({ fb: C.fb, db: C.db, me: () => ME, online: C.online, withTimeout: C.withTimeout,
        storage: localStorage, normalize: normalizeNw, delKeys: saveDelKeysOn });
      （C.fb 已在 app/nw-bridge.js 的合約物件裡；saveDelKeysOn 來自 core/util/flags.js）
   2. 刪掉 lkey、docRef、pushCloud、saveTimer 與 saveNw、saveNwNow 的本體，改成
        const saveNw = () => save.save();  const saveNwNow = () => save.saveNow();
      35 處 saveNw()／saveNwNow() 呼叫不用動，forgeCtx／shopCtx／createEvents 的 save、saveNow 照舊傳。
   3. loadNw：`NW = await save.load();` 取代 local／cloud／pick／normalizeNw 那幾行，其餘後半不動。
      NW 這個閉包變數要保留（到處在用），所有「NW = …」的地方改成 NW = save.nw() 或 save.adopt()。
   4. syncGear：`const cloud = await save.readCloud(4000, 'nw-gear-sync'); if (cloud && cloud.savedAt > NW.savedAt) { NW = save.adopt(cloud); return true; }`
   5. 信件、禮包、兌換券三處讀雲端存檔：save.readCloud(5000, 'nw-mail-read' …)。giftPending：save.readLocal()。
   6. 驗證：writes-baseline --check 的 login／hunt／craft／shop／mail／bug 應該全同（沒有刪鍵時送出的鍵集合不變）；
      nw7／nw13／nw36／nw5／nw15 全過；再加一支「刪鍵→存→換電腦載入」的瀏覽器測試（材料、ev 子鍵）。 */
