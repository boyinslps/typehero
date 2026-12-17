/* 舊世界與新世界的接合處：新世界預告／提名投票、以及交給 newworld.js 的合約物件（C）。 */
import { initNewWorld } from '../newworld.js';
import { ensureAdmin } from '../oldworld/admin.js';
import { db, auth } from '../oldworld/fb.js'; import { adminPwOk } from '../oldworld/admin-pw.js';
import { readLocalHist, writeLocalHist } from '../oldworld/hist.js'; import { gotoLobby } from '../oldworld/lobby.js';
import { paintWho, myBestLevel, setNwTitle } from '../oldworld/profile.js';
import { questionUnits, judge, canon, splitZhuyin, IS_PUNCT } from '../oldworld/questions.js';
import { ME, CFG, BANK, DEFAULT_BANK, S } from '../oldworld/state.js';
import { BALANCE } from '../oldworld/tuning.js';
import { $, normSeat, show, toast, escHtml, setTxt, withTimeout } from '../oldworld/ui.js';
import { LS } from '../svc/paths.js';
import { fb } from '../svc/fb.js';
import { APP_VERSION } from '../config/version.js';

function nwWho() {
  const cls = ME.className || ($('in-grade').value + $('in-class').value), seat = ME.seat || normSeat($('in-seat').value), name = (ME.name || $('in-name').value || '').trim();
  return (cls && seat && name) ? { cls, seat, name } : null;
}
export function initNw() {
  /* 新世界預告＋提名投票（screens/preview.js，31KB）第一次點才載，滑鼠移上去／focus 先偷抓；initNwPreview 自己也會綁 btn-nw，載好由它接手 */
  const btn = $('btn-nw'); if (!btn) return;
  let started = false;
  const load = () => import('../screens/preview.js');
  btn.addEventListener('pointerenter', () => load().catch(() => {}), { once: true }); btn.addEventListener('focus', () => load().catch(() => {}), { once: true });
  btn.addEventListener('click', async () => {
    if (started) return; started = true;
    try { (await load()).initNwPreview({ $, show, toast, escHtml, setTxt, db, fb, withTimeout, adminDb: ensureAdmin, online: () => S.ONLINE, who: nwWho, adminPw: '', adminPwOk }).open(); }
    catch (e) { started = false; toast('預告現在打不開，等一下再試一次！', 3200); }
  });
}
/* 把舊世界的功能與狀態交給新世界的「合約物件」（C）。獨立成一個函式，是因為原本藏在 wireEvents 開頭，
   拆檔後 main.js 的事件綁定不該知道合約長什麼樣子。 */
export function initNwBridge() {
  S.NWG = initNewWorld({
    $, show, toast, escHtml, ME, db, fb, withTimeout, gotoLobby,
    adminDb: ensureAdmin,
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
