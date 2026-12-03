/* Firebase 初始化（學生匿名 app 與老師具名 app）與集合路徑。其他模組不直接 import SDK。 */
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-app.js";
import { getAuth, signInAnonymously, onAuthStateChanged, signInWithEmailAndPassword, signOut, setPersistence,
         browserLocalPersistence, browserSessionPersistence } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-auth.js";
import { getFirestore, doc, collection, setDoc, getDoc, getDocs, deleteDoc,
         onSnapshot, query, orderBy, where, serverTimestamp,
         increment, arrayUnion, arrayRemove, deleteField, documentId, limit, getCountFromServer, writeBatch }
  from "https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js";

/* ══════════════════════════════════════════════════════════════
   主程式：Firebase、登入、同步開戰、遊戲迴圈
   ══════════════════════════════════════════════════════════════ */

const firebaseConfig = {
  apiKey: "AIzaSyDGmJcE6A_gLVcMbmuCQTZ4Ny5eGKQ6bsw",
  authDomain: "school-4c9bf.firebaseapp.com",
  projectId: "school-4c9bf",
  storageBucket: "school-4c9bf.firebasestorage.app",
  messagingSenderId: "726465099395",
  appId: "1:726465099395:web:2143179e6fd8a919050db6"
};
const fbApp = initializeApp(firebaseConfig);
export const auth = getAuth(fbApp);
export const db = getFirestore(fbApp);

/* 老師身分用另一個具名 app：學生機的匿名登入完全不動，兩邊的登入狀態分開存。
   正式規則下，開戰、設定、序號、清空成績都只有老師帳號寫得進去。 */
const adminApp = initializeApp(firebaseConfig, 'admin');
export const adminAuth = getAuth(adminApp);
export const adminDb = getFirestore(adminApp);

export const ADMIN_PASSWORD = 'teacher';

/* 新集合，完全不動舊站的 competition / scores */
export const REF = {
  config: doc(db, 'mg_config', 'settings'),
  round:  doc(db, 'mg_round', 'current'),
  scores: collection(db, 'mg_scores')
};
/* 其他模組不直接 import Firebase SDK，一律從這裡拿。測試是靠攔截這三個 gstatic 網址換成假資料庫，所以網址一個字都不能改。 */
export { arrayRemove, arrayUnion, browserLocalPersistence, browserSessionPersistence, collection, deleteDoc, deleteField, doc, documentId, getCountFromServer, getDoc, getDocs, increment, limit, onAuthStateChanged, onSnapshot, orderBy, query, serverTimestamp, setDoc, setPersistence, signInAnonymously, signInWithEmailAndPassword, signOut, where, writeBatch };
