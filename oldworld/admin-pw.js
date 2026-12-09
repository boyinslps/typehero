/* 舊世界教師控制台與新世界預告「老師模式」的密碼檢查。為什麼有這個檔：密碼原本明碼寫在 oldworld/fb.js（公開網站看原始碼就看得到），
   CLAUDE.md 規定密碼只能存雜湊。這裡只放 SHA-256（前綴 'admin:'），比對時把輸入雜湊後再比。
   注意：這只是畫面上的門；真正能寫資料的是教師用 Firebase email 登入（ensureAdmin），所以 8 位數字被暴力猜到也寫不了東西。
   換密碼：算 sha256('admin:' + 新密碼) 換掉 ADMIN_PW_HASH，不要把明碼寫進 repo。
   瀏覽器測試在 localhost 跑、不能知道真密碼，所以 localhost 另外接受測試用的 'teacher'（正式網站不是 localhost，不受影響）。 */
import { sha256Hex } from '../nw-access.js';

const ADMIN_PW_HASH = '17a4b5dc3cee2c28a50c5658478bdc6f6bcb4b42ad7281674ed7bb77320ef058';   // 老師 2026-12-09 換的
const TEST_PW = 'teacher';

export async function adminPwOk(v) {
  const s = String(v || '');
  if (typeof location !== 'undefined' && location.hostname === 'localhost' && s === TEST_PW) return true;
  return (await sha256Hex('admin:' + s)) === ADMIN_PW_HASH;
}
