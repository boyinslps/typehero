/* Firebase 轉接層：全專案唯一 import Firebase SDK 的地方（守門腳本會擋別處 import）。
   為什麼要有它：
   ① 瀏覽器測試靠「攔截三個 gstatic 網址、換成假資料庫」運作，網址（11.0.1）一個字都不能改，也只能在這一處維護。
   ② 路徑一律來自 svc/paths.js，呼叫端不再手寫 'mg_…'；要換成別的後端或記憶體版（模擬器），只動這一檔。
   ③ svc/save.js 這類「接存檔」的程式只依賴下面 `fb` 這個小介面，單元測試用假的 fb 就能跑，不用開瀏覽器。

   介面（db 一律當第一個參數：學生機用預設 app，老師用具名 app 'admin'，同一頁可以同時有兩個）：
     get(db, path) → 文件快照      set(db, path, data, opt) update(db, path, data) del(db, path)
     list(db, colPath, ...限制) → 查詢快照    count(db, colPath, ...限制) → 筆數    query(db, colPath, ...限制) → 查詢
     batch(db) → { set(path,data,opt) update(path,data) delete(path) commit() }（路徑版，不用先 doc()）
     onSnap(db, 路徑或查詢, next, err) → 取消監聽    now() 本機毫秒    serverTs() 伺服器時間    deleteField()
   寫入語意（merge、deleteField、increment、serverTimestamp）完全是 SDK 原樣，這層不改資料。

   還沒搬完的舊檔（newworld.js 與 nw-*.js 畫面，由 G 包拆）仍拿到 SDK 同名函式（doc、getDoc、setDoc…），
   由 app/nw-bridge.js 放進合約物件 C；等 G 合併後改用上面的介面，就能把下面「SDK 同名」那一段整批刪掉。 */
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-app.js";
import { getAuth, signInAnonymously, onAuthStateChanged, signInWithEmailAndPassword, signOut, setPersistence,
         browserLocalPersistence, browserSessionPersistence } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-auth.js";
import { getFirestore, doc, collection, setDoc, getDoc, getDocs, updateDoc, deleteDoc,
         onSnapshot, query as sdkQuery, orderBy, where, serverTimestamp,
         increment, arrayUnion, arrayRemove, deleteField, documentId, limit, getCountFromServer, writeBatch }
  from "https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js";
import { firebaseConfig, ADMIN_APP_NAME } from '../config/firebase.js';

/* ── app 與登入：每個名字只開一次，而且「用到才開」──
   教師頁只會開 admin，不會順便開出學生用的預設 app（兩邊的登入狀態是分開存的）。 */
const apps = {};
/** @param {string} [name] 不給＝預設 app（學生匿名登入） */
export function appOf(name) {
  const k = name || '[DEFAULT]';
  return apps[k] || (apps[k] = name ? initializeApp(firebaseConfig, name) : initializeApp(firebaseConfig));
}
export const studentApp = () => appOf();
export const adminApp = () => appOf(ADMIN_APP_NAME);
export const authOf = app => getAuth(app);
export const dbOf = app => getFirestore(app);
export { firebaseConfig };

/* ── 讀寫介面 ── */
export const ref = (db, path) => doc(db, path);
export const col = (db, path) => collection(db, path);
export const get = (db, path) => getDoc(doc(db, path));
export const set = (db, path, data, opt) => (opt === undefined ? setDoc(doc(db, path), data) : setDoc(doc(db, path), data, opt));
export const update = (db, path, data) => updateDoc(doc(db, path), data);
export const del = (db, path) => deleteDoc(doc(db, path));
/* 沒給限制時也包一層 query：SDK 與假資料庫都認，而且回傳型別一致 */
export const query = (db, colPath, ...cons) => sdkQuery(collection(db, colPath), ...cons);
export const list = (db, colPath, ...cons) => getDocs(sdkQuery(collection(db, colPath), ...cons));
export const count = (db, colPath, ...cons) => getCountFromServer(sdkQuery(collection(db, colPath), ...cons));
export function batch(db) {
  const b = writeBatch(db);
  const w = {
    set(path, data, opt) { if (opt === undefined) b.set(doc(db, path), data); else b.set(doc(db, path), data, opt); return w; },
    update(path, data) { b.update(doc(db, path), data); return w; },
    delete(path) { b.delete(doc(db, path)); return w; },
    commit: () => b.commit()
  };
  return w;
}
/* 一批最多 500 個寫入；留一點空間。ops 是 [batch => batch.set(路徑, …)] 的陣列，分批送出 */
export const BATCH_MAX = 400;
export async function commitAll(db, ops) {
  for (let i = 0; i < ops.length; i += BATCH_MAX) {
    const b = batch(db);
    ops.slice(i, i + BATCH_MAX).forEach(f => f(b));
    await b.commit();
  }
}
/** @param {any} target 字串＝文件路徑；物件＝query()／col() 的結果 */
export const onSnap = (db, target, next, err) => onSnapshot(typeof target === 'string' ? doc(db, target) : target, next, err);
export const now = () => Date.now();
export const serverTs = () => serverTimestamp();
export { deleteField };

/** 存檔層（svc/save.js）與測試共用的介面型別；假的 fb 只要實作這幾個就能代替。
 * @typedef {{ get: Function, set: Function, deleteField: () => any, serverTs: () => any, now: () => number }} FbPort */
/** @type {FbPort & Record<string, any>} */
export const fb = { get, set, update, del, query, list, count, batch, onSnap, now, serverTs, deleteField, ref, col, commitAll, where, orderBy, limit, documentId };

/* ── SDK 同名（過渡用）：還沒搬完的檔案、以及需要「查詢條件」的呼叫端用 ── */
export { doc, collection, getDoc, getDocs, setDoc, updateDoc, deleteDoc, onSnapshot, orderBy, where, limit, documentId,
         increment, arrayUnion, arrayRemove, serverTimestamp, getCountFromServer, writeBatch };
export { signInAnonymously, onAuthStateChanged, signInWithEmailAndPassword, signOut, setPersistence, browserLocalPersistence, browserSessionPersistence };
export { sdkQuery };
