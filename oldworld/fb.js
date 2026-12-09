/* 學生端 Firebase 入口：薄轉接，真正的 SDK 與介面在 svc/fb.js、路徑在 svc/paths.js。
   讀寫一律用 svc/fb.js 的 fb（路徑版介面），這裡只留「開 app、拿 db 與 auth」與登入用的 SDK 函式。 */
import { studentApp, adminApp, authOf, dbOf, signInAnonymously, onAuthStateChanged, signInWithEmailAndPassword, signOut,
         setPersistence, browserLocalPersistence, browserSessionPersistence } from '../svc/fb.js';

/* 先開預設 app 再開 admin，順序跟拆檔前一樣 */
export const auth = authOf(studentApp());
export const db = dbOf(studentApp());
export const adminAuth = authOf(adminApp());
export const adminDb = dbOf(adminApp());

export const ADMIN_PASSWORD = '';   // 密碼改存雜湊（oldworld/admin-pw.js）；名字留給舊分頁 import（R6），值清空不再當密碼

export { browserLocalPersistence, browserSessionPersistence, onAuthStateChanged, setPersistence, signInAnonymously, signInWithEmailAndPassword, signOut };
