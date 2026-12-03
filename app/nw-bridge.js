/* 舊世界與新世界的接合處：新世界預告／提名投票、以及交給 newworld.js 的合約物件（C）。 */
import { initNwPreview } from '../nw-preview.js';
import { initNewWorld } from '../newworld.js';
import { ensureAdmin } from '../oldworld/admin.js';
import { db, doc, onSnapshot, setDoc, arrayUnion, arrayRemove, increment, deleteField, ADMIN_PASSWORD, getDoc, deleteDoc, collection, getDocs, query, where, documentId, REF, orderBy, limit, getCountFromServer, serverTimestamp, auth } from '../oldworld/fb.js';
import { readLocalHist, writeLocalHist } from '../oldworld/hist.js';
import { gotoLobby } from '../oldworld/lobby.js';
import { paintWho, myBestLevel, setNwTitle } from '../oldworld/profile.js';
import { questionUnits, judge, canon, splitZhuyin, IS_PUNCT } from '../oldworld/questions.js';
import { ME, CFG, BANK, DEFAULT_BANK, S } from '../oldworld/state.js';
import { BALANCE } from '../oldworld/tuning.js';
import { $, normSeat, show, toast, escHtml, setTxt, withTimeout } from '../oldworld/ui.js';
import { LS } from '../svc/paths.js';
import { fb } from '../svc/fb.js';
import { APP_VERSION } from '../config/version.js';

// 新世界預告＋提名投票的畫面與資料在 nw-preview.js（資料在 mg_config/nw_vote）
function nwWho() {
  const cls = ME.className || ($('in-grade').value + $('in-class').value);
  const seat = ME.seat || normSeat($('in-seat').value);
  const name = (ME.name || $('in-name').value || '').trim();
  return (cls && seat && name) ? { cls, seat, name } : null;
}
export function initNw() {
  initNwPreview({
    $, show, toast, escHtml, setTxt, db, doc, onSnapshot, setDoc, arrayUnion, arrayRemove, increment, deleteField, withTimeout,
    adminDb: ensureAdmin,
    online: () => S.ONLINE, who: nwWho, adminPw: ADMIN_PASSWORD
  });
}
/* 把舊世界的功能與狀態交給新世界的「合約物件」（C）。獨立成一個函式，是因為原本藏在 wireEvents 開頭，
   拆檔後 main.js 的事件綁定不該知道合約長什麼樣子。 */
export function initNwBridge() {
  S.NWG = initNewWorld({
    $, show, toast, escHtml, ME, db, fb, doc, getDoc, setDoc, deleteDoc, collection, getDocs, query, where, documentId, increment, REF, withTimeout, gotoLobby,
    orderBy, limit, getCountFromServer, serverTimestamp, adminDb: ensureAdmin,
    online: () => S.ONLINE,
    /* 每場紀錄（mg_nw_runs）要帶匿名登入的 uid 與程式版本 */
    uid: () => (auth.currentUser && auth.currentUser.uid) || '',
    appVersion: APP_VERSION,
    /* 用改名卡改名後：登入畫面下次帶出新名字，本機成績也跟著改 */
    onRename: n => {
      try { const m = JSON.parse(localStorage.getItem(LS.me) || '{}'); m.name = n; localStorage.setItem(LS.me, JSON.stringify(m)); } catch (e) {}
      const l = readLocalHist(ME.docId); if (l) writeLocalHist(ME.docId, { ...l, name: n });
      S.LOOKUP_CLOUD_NAME = n; paintWho();
    },
    getHist: () => S.MY_HIST,
    bestLevel: myBestLevel,
    unlockLevel: BALANCE.unlockLevel.epic,
    /* 舊設定存過 'off'（當時的「一般」）；新規則沒設定＝開，只有 'closed'、'epic' 才限制 */
    nwMode: () => (CFG.nwMode === 'closed' || CFG.nwMode === 'epic') ? CFG.nwMode : 'all',
    nwCodeHash: () => CFG.nwCodeHash || '',
    punctDone: () => !!(S.MY_HIST && S.MY_HIST.punctDone),
    classNames: () => CFG.classes.slice(),
    setTitle: setNwTitle,
    q: { questionUnits, judge, canon, splitZhuyin, IS_PUNCT,
         pool: name => (BANK[name] && BANK[name].length) ? BANK[name] : (DEFAULT_BANK[name] || []) }
  });
  if (location.hostname === 'localhost') window.__NWG = S.NWG;   // 瀏覽器測試用（讀 nameLocked()、now()）
}
