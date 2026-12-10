/* 存檔與雲端同步：讀寫 nw 存檔（本機 localStorage＋mg_scores 雲端文件，兩邊擇新）、伺服器時間差、抓蟲榜同步、名字對齊。
   原本是 newworld.js 閉包最前面那段；X.nw 載入時整個換掉，所以任何畫面都要經 X.nw 取，不能留區域參照。
   存檔讀寫（本機／雲端擇新、刪鍵 diff）在 svc/save.js；這裡只負責載入後的善後與時鐘、抓蟲榜。 */
import { normalizeNw } from '../core/save/normalize.js';
import { saveDelKeysOn } from '../core/util/flags.js';
import { createSave } from '../svc/save.js';
import { gearPower } from '../core/gear/forge.js'; import { gradeOf } from '../core/ranking/rank-run.js'; import { levelStats } from '../core/ranking/rank-lv.js';
import * as P from '../svc/paths.js';
import { checkWords } from '../core/progress/words.js';
import { createEvents } from '../svc/events-io.js';

/** @param {import('./ctx.js').NwContext} X */
export function installStore(X) {
  const { C, toast, ME } = X;
  let clockSkew = 0;
  let evChecking = false;
  let boardAt = 0;
  /* 刪鍵 diff 的旗標每次存檔才讀（測試會在頁面載入後才改 window.__NW_DELKEYS__） */
  const save = createSave({ fb: C.fb, db: C.db, me: () => ME, online: C.online, withTimeout: C.withTimeout,
    storage: localStorage, normalize: normalizeNw, delKeys: saveDelKeysOn, extra: (nw, m) => Object.assign({ nwGrade: gradeOf(m.className) || '', nwPw: gearPower(nw) }, levelStats(nw)) });

  async function loadNw() {
    X.nw = await save.load();
    X.mailList = []; X.mailAt = 0; X.mailCount = 0;
    /* 時差、抓蟲榜、換名判斷各讀一份文件，一起等；網路慢時最多等 5 秒，不卡進村 */
    await Promise.all([syncClock(), syncBoard(true)]);
    await checkName();
    checkWords(X.nw);
    X.flushRuns();   // 上次沒寫進去的場次紀錄（離線、逾時）進村時補寫
    if (C.setTitle) C.setTitle(X.nw.title || '', (X.nw.titleParts || []).length);
  }

  /* ── 伺服器時間（mg_clock）：學生改電腦時間也領不到還沒到期的東西 ──
     寫一次 serverTimestamp 再讀回來，用來回時間的中點算時差；讀不到就當 0（用本機時間）。
     不放在 mg_rooms：loadRooms() 每次打開委託板都會讀整個集合。 */
  const now = () => Date.now() + clockSkew;
  C.now = now;
  /* 活動（nw-events.js）。grant：領獎，信裡有這版不認得的東西就整份不領（回 null），跟信箱同一套規矩 */
  const EV = createEvents(C, {
    now, me: () => ME, nw: () => X.nw, save: () => saveNw(), saveNow: () => saveNwNow(), myName: () => ME.name,
    grant: items => (Array.isArray(items) && items.every(X.itemKnown)) ? items.map(X.applyReward).filter(Boolean) : null
  });
  /* 進村、開佈告欄時：清舊紀錄、提示被取消的活動、檢查全班獎 */
  async function eventsCheck() {
    if (evChecking || !X.nw) return;
    evChecking = true;
    try {
      const gone = EV.sweep();
      if (gone.length) toast(gone.map(t => `「${t}」這個活動取消了`).join('；'), 4200);
      const gifts = await EV.claimClassWar();
      for (const g of gifts) await X.showGift(g);
      if (gifts.length && X.view === 'hub') X.viewHub();
    } finally { evChecking = false; }
  }
  async function syncClock() {
    if (!C.online()) return;
    const path = P.clockDoc(ME.docId);
    try {
      const t0 = Date.now();
      await C.withTimeout(C.fb.set(C.db, path, { t: C.fb.serverTs() }), 5000, 'nw-clock-w');
      const s = await C.withTimeout(C.fb.get(C.db, path), 5000, 'nw-clock-r');
      const t1 = Date.now(), ts = s.exists() ? s.data().t : null;
      clockSkew = (ts && ts.toMillis) ? ts.toMillis() - Math.round((t0 + t1) / 2) : 0;
    } catch (e) { clockSkew = 0; console.warn('讀伺服器時間失敗，改用本機時間', e); }
  }

  /* ── 抓蟲榜（mg_bugboard/{我}）：老師確認回報時寫的，學生只讀 ──
     學生端不再讀 mg_nw_flags（裡面有學生真名，正式規則只有老師能讀）。
     件數取 max(本機, 雲端)：舊玩家以前領過的件數不會變少，BUG_REWARD_MAX 不會算錯。 */
  const wordNotes = [];
  async function syncBoard(force) {
    if (!C.online() || (!force && Date.now() - boardAt < 20000)) return false;
    try {
      const s = await C.withTimeout(C.fb.get(C.db, P.bugboard(ME.docId)), 5000, 'nw-board');
      X.board = s.exists() ? s.data() : {}; boardAt = Date.now();
    } catch (e) { console.warn('讀抓蟲榜失敗', e); return false; }
    return applyBoard();
  }
  function applyBoard() {
    const n = Math.max(0, +X.board.n || 0), sc = Math.max(0, +X.board.score || 0);
    let ch = false;
    if (n > X.nw.bugs) { X.nw.bugs = n; ch = true; }
    if (sc !== X.nw.bugScore) { X.nw.bugScore = sc; ch = true; }
    if (ch) {
      /* 抓蟲徽章（bug1～bug10）這時候解鎖；通知等 refreshBoard() 一起跳，不在同步中途蓋畫面 */
      const ws = checkWords(X.nw); saveNw();
      if (ws.length) wordNotes.push(...ws);
    }
    X.noticeRefresh();
    return ch;
  }

  /* ── 名字（v3.18 起不再有冒名鎖、不用等老師審）──
     進新世界就用學生現有的名字（ME.name＝第一次登入填的、或老師改過的雲端名字），登入時亂打別的字不影響。
     想換只能用「改名卡」。這裡只把存檔的 name0 對齊現在的名字（老師改名時雲端 name 變了，name0 要跟上）。 */
  async function checkName() {
    const cur = ME.name || ME.typed || '';
    if (cur && X.nw.name0 !== cur) { X.nw.name0 = cur; saveNw(); }
    X.nameBase = X.nw.name0 || cur;
  }
  /* 領信、領獎這種「領了就不能反悔」的事用 saveNwNow：不等 800ms 的延遲，關掉分頁前先寫進雲端，另一個分頁才領不到第二次 */
  const saveNw = () => save.save();
  const saveNwNow = () => save.saveNow();

  Object.assign(X, { save, loadNw, now, EV, eventsCheck, wordNotes, syncBoard, saveNw, saveNwNow });
}
