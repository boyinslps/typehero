/* 教師頁的 Firebase：薄轉接，SDK 與介面在 svc/fb.js、設定在 config/firebase.js、路徑在 svc/paths.js。
   只開具名 app 'admin'：跟學生機的匿名登入分開存，老師登入不會影響到學生機（SPEC §1.4）；
   svc/fb.js 是「用到才開」，所以教師頁不會順便開出學生用的預設 app。 */
import { adminApp, authOf, dbOf, firebaseConfig, commitAll as commitAllOn, BATCH_MAX, sdkQuery,
         onAuthStateChanged, setPersistence, signInWithEmailAndPassword, signOut, browserLocalPersistence, browserSessionPersistence,
         collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, where, orderBy, limit,
         writeBatch, serverTimestamp, getCountFromServer, documentId, arrayUnion, arrayRemove, deleteField, increment,
         fb } from '../svc/fb.js';

export { firebaseConfig, BATCH_MAX };
export const app = adminApp();
export const auth = authOf(app);
export const db = dbOf(app);

export { onAuthStateChanged, setPersistence, signInWithEmailAndPassword, signOut, browserLocalPersistence, browserSessionPersistence,
         collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, sdkQuery as query, where, orderBy, limit,
         writeBatch, serverTimestamp, getCountFromServer, documentId, arrayUnion, arrayRemove, deleteField, increment };
/* 路徑版介面（svc/fb.js 的 fb）：教師頁的呼叫端用 fb.get(db, P.mail(id))，不再自己組 doc(db, 'mg_…') */
export { fb };

export const commitAll = ops => commitAllOn(db, ops);
