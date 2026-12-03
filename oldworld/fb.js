/* 學生端 Firebase 入口：薄轉接，真正的 SDK 與介面在 svc/fb.js、路徑在 svc/paths.js。
   保留原本的匯出名字，是因為 app/nw-bridge.js 要把 SDK 同名函式交給 newworld.js 的合約物件 C
   （那幾個畫面檔由 G 包拆，拆完才改用 svc/fb.js 的介面）。 */
import { studentApp, adminApp, authOf, dbOf, ref, col, sdkQuery, doc, collection, setDoc, getDoc, getDocs, deleteDoc, updateDoc,
         onSnapshot, orderBy, where, serverTimestamp, increment, arrayUnion, arrayRemove, deleteField, documentId, limit,
         getCountFromServer, writeBatch, signInAnonymously, onAuthStateChanged, signInWithEmailAndPassword, signOut,
         setPersistence, browserLocalPersistence, browserSessionPersistence } from '../svc/fb.js';
import { settingsDoc, roundDoc, scoresCol } from '../svc/paths.js';

/* 先開預設 app 再開 admin，順序跟拆檔前一樣 */
export const auth = authOf(studentApp());
export const db = dbOf(studentApp());
export const adminAuth = authOf(adminApp());
export const adminDb = dbOf(adminApp());

export const ADMIN_PASSWORD = 'teacher';

/* 新集合，完全不動舊站的 competition / scores */
export const REF = {
  config: ref(db, settingsDoc()),
  round:  ref(db, roundDoc()),
  scores: col(db, scoresCol())
};
export { arrayRemove, arrayUnion, browserLocalPersistence, browserSessionPersistence, collection, deleteDoc, updateDoc, deleteField, doc, documentId, getCountFromServer, getDoc, getDocs, increment, limit, onAuthStateChanged, onSnapshot, orderBy, sdkQuery as query, serverTimestamp, setDoc, setPersistence, signInAnonymously, signInWithEmailAndPassword, signOut, where, writeBatch };
