/* Firebase 網頁設定。這是公開的前端設定（不是密鑰），可以留在 repo；
   存取控制靠 firestore-rules.txt，不靠藏這串字。
   為什麼獨立一檔：以前學生端與教師頁各抄一份，要一起改；現在只有這一份，svc/fb.js 讀它。 */
export const firebaseConfig = {
  apiKey: "AIzaSyDGmJcE6A_gLVcMbmuCQTZ4Ny5eGKQ6bsw",
  authDomain: "school-4c9bf.firebaseapp.com",
  projectId: "school-4c9bf",
  storageBucket: "school-4c9bf.firebasestorage.app",
  messagingSenderId: "726465099395",
  appId: "1:726465099395:web:2143179e6fd8a919050db6"
};

/* 老師身分用另一個具名 app：學生機的匿名登入完全不動，兩邊的登入狀態分開存。 */
export const ADMIN_APP_NAME = 'admin';
