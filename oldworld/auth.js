/* 登入畫面：查歷史、登入、回登入頁。 */
import { paintLoadout, startBattle } from './battleui.js';
import { db } from './fb.js';
import { fb } from '../svc/fb.js';
import * as P from '../svc/paths.js';
import { histFromDoc, mergeHist, readLocalHist, writeLocalHist } from './hist.js';
import { gotoLobby } from './lobby.js';
import { NW_TITLE_BY_ID, NW_TITLEN_BY_ID, QUALITY_ORDER, qualityUnlocked, QUALITIES, paintWho } from './profile.js';
import { rankOf, nextRankOf } from './rank.js';
import { CFG, ME, S } from './state.js';
import { BALANCE } from './tuning.js';
import { startTutorial } from './tutorial.js';
import { normSeat, $, show, seatDocId, withTimeout, setTxt, fmt, toast } from './ui.js';

/* ══════════════════════════════════════════════════════════════
   登入畫面的歷史成績
   座號一填好就用「班級_座號」去撈自己的紀錄：帶出姓名、階級徽章、
   歷史最高傷害。撈不到（第一次來）就整塊不出現。
   ══════════════════════════════════════════════════════════════ */
let LOOKUP_T = null;             // debounce
let LOOKUP_SEQ = 0;              // 連打座號時，只認最後一次的結果
let LOOKUP_ID = '';              // 上一次撈的是哪一筆


export function scheduleHistoryLookup() {
  clearTimeout(LOOKUP_T);
  LOOKUP_T = setTimeout(lookupHistory, 350);
}

async function lookupHistory() {
  const seat = normSeat($('in-seat').value);
  const className = $('in-grade').value + $('in-class').value;
  if (!seat) { show('login-history', false); LOOKUP_ID = ''; S.LOOKUP_CLOUD_NAME = null; return; }

  const id = seatDocId(className, seat);
  const seq = ++LOOKUP_SEQ;

  let cloud = null, cloudName = null;
  if (S.ONLINE) {
    try {
      const snap = await withTimeout(fb.get(db, P.scoreDoc(id)), 5000, '讀取逾時');
      if (snap.exists()) { cloud = histFromDoc(snap.data()); cloudName = cloud.name || ''; NW_TITLE_BY_ID[id] = snap.data().nwTitle || ''; NW_TITLEN_BY_ID[id] = snap.data().nwTitleN || 0; }
    } catch (e) { console.warn('讀取歷史成績失敗', e); }
  }
  if (seq !== LOOKUP_SEQ) return;                 // 期間又改了座號，這次結果作廢

  LOOKUP_ID = id; S.LOOKUP_CLOUD_NAME = cloudName;
  const hist = mergeHist(cloud, readLocalHist(id));
  paintLoginHistory(hist);
  S.MY_HIST = hist;                      // 難度鎖看的就是這筆的 bestKills
  paintLoadout();

  /* 姓名自動帶出。學生自己打過字就不要蓋掉他打的。 */
  const nameEl = $('in-name');
  if (hist && hist.name && (!nameEl.value.trim() || S.NAME_AUTOFILLED)) {
    nameEl.value = hist.name;
    S.NAME_AUTOFILLED = true;
  }
}

function paintLoginHistory(h) {
  if (!h || (!h.bestDamage && !h.plays)) { show('login-history', false); return; }
  const score = h.bestScore || 0;
  const r = rankOf(score), nx = nextRankOf(score);
  const lv = h.bestLevel || (h.bestKills || 0) * 2;   // 舊紀錄沒有等級，粗略換算
  $('lh-badge').innerHTML = r.svg || '';
  setTxt('lh-title', r.title);
  setTxt('lh-best',  fmt(h.bestDamage));
  /* v3.3：速度與正確率顯示「戰績分最高的那一場」的數字（同一場），
     不再是兩場不同比賽各取最高——那樣會出現「85 字、100%」這種從沒發生過的組合。 */
  const newScore = (h.scoreVer || 0) >= BALANCE.rank.scoreVer && h.bestScoreWpm;
  setTxt('lh-wpm',   newScore ? h.bestScoreWpm : (h.bestWpm || 0));
  setTxt('lh-bestgame', newScore
    ? `最佳一場：每分鐘 ${h.bestScoreWpm} 字・正確率 ${h.bestScoreAcc}%・戰績分 ${(Math.round(h.bestScore * 10) / 10).toFixed(1)}`
    : '戰績分改版了：再打一場（正確率 85% 以上），就會換成新的紀錄');
  setTxt('lh-kills', lv);
  setTxt('lh-plays', h.plays || 0);
  setTxt('lh-next', nx
    ? `再加油一點就升上「${nx.title}」`
    : '已經是最高階級了');
  const open = QUALITY_ORDER.filter(k => qualityUnlocked(k, lv));
  setTxt('lh-unlock', '已解鎖難度：' + open.map(k => QUALITIES[k].name).join('、'));
  setTxt('lh-last', h.lastPlayedMs
    ? '上次挑戰：' + new Date(h.lastPlayedMs).toLocaleString('zh-TW',
        { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '');
  show('login-history', true);
}

let LOGIN_BUSY = false;
/* 登入頁的「直接進新世界」：老師關閉（closed）時不顯示；有通關密語的人照樣看得到。
   「只開 LV8 以上」要登入後才知道等級，所以按鈕照常顯示、登入後交給 NWG.gate() 擋並說明原因 */
export function paintLoginNw() {
  let hasCode = false; try { hasCode = !!localStorage.getItem(P.LS.nwCode); } catch (e) { /* 沒權限就當沒有 */ }
  show('btn-nw-enter', CFG.nwMode !== 'closed' || hasCode);
}
let NW_AFTER_LOGIN = false;
export async function doLogin(toNw) {
  if (LOGIN_BUSY) return;
  NW_AFTER_LOGIN = toNw === true;
  const grade = $('in-grade').value, cls = $('in-class').value;
  const seat = normSeat($('in-seat').value);
  const name = $('in-name').value.trim();
  const fail = m => { $('login-err').textContent = m; show('login-err', true); };
  if (!seat) { fail('請輸入座號（1～60）'); $('in-seat').focus(); return; }
  if (!name) { fail('請輸入姓名'); $('in-name').focus(); return; }
  if (name.length > 10) { fail('姓名太長了'); return; }

  /* 名字是第一次登入時填的、之後固定，所以要先知道雲端那筆有沒有名字。
     座號剛打完、查詢還沒回來就按進入的話，等它一下（最多 5 秒），不然會把別人填的名字當成第一次。 */
  const docId = seatDocId(grade + cls, seat);
  if (S.ONLINE && LOOKUP_ID !== docId) {
    LOGIN_BUSY = true;
    try { await lookupHistory(); } catch (e) { console.warn(e); } finally { LOGIN_BUSY = false; }
  }
  const localH = readLocalHist(docId);
  const cloudName = (S.ONLINE && LOOKUP_ID === docId && S.LOOKUP_CLOUD_NAME) || '';
  const base = cloudName || (localH && localH.name) || name;   // 雲端 > 本機 > 這次填的（第一次）

  ME.className = grade + cls;
  ME.seat = seat;
  ME.name = base;               // 畫面、榜單、所有成績存檔都用基準名字
  ME.typed = name;              // 這次打的字，只給新世界的冒名鎖比對
  ME.docId = docId;
  localStorage.setItem(P.LS.me, JSON.stringify({ grade, cls, seat, name: base }));

  /* 難度鎖要用這位學生的紀錄，登入當下先用本機那份保底
     （雲端那份 lookupHistory 撈回來時會再蓋上去，取大的那個）*/
  S.MY_HIST = mergeHist(LOOKUP_ID === ME.docId ? S.MY_HIST : null,
                      readLocalHist(ME.docId));
  paintLoadout();

  /* 名字固定：只有「雲端那筆存在、但還沒有名字」才補寫，已經有的絕不覆蓋
     （不然名字會變成最後一次登入打的）。第一次登入、雲端還沒有成績那筆時，
     第一場成績存檔會帶 name: ME.name 一起寫進去。 */
  const local = readLocalHist(ME.docId);
  if (local && local.name !== base) writeLocalHist(ME.docId, { ...local, name: base });
  if (S.ONLINE && LOOKUP_ID === ME.docId && S.LOOKUP_CLOUD_NAME === '') {
    fb.set(db, P.scoreDoc(ME.docId),
           { className: ME.className, seat: ME.seat, name: ME.name }, { merge: true })
      .catch(e => console.warn('姓名同步失敗', e));
    S.LOOKUP_CLOUD_NAME = base;
  }
  const flat = x => String(x).replace(/[\s\u3000]/g, '').toLowerCase();
  if (flat(name) !== flat(base)) toast(`你的名字固定是「${base}」`, 4200);

  show('login-err', false);
  show('screen-login', false);
  paintWho();
  /* 史上第一次登入（從沒完成教學、也沒打過任何一場）才會跳新手教學；
     老師已經開戰中就不打斷，直接進戰場（這位學生那堂課就先跳過教學）。 */
  if (S.ROUND.state === 'running') startBattle(false);
  else if (!S.MY_HIST || (!S.MY_HIST.tutorialDone && !S.MY_HIST.plays)) startTutorial();
  else {
    gotoLobby();
    /* 跟點「新世界之門」同一套判斷（NWG.gate）：不能進就留在主畫面，gate 會用白話說明原因 */
    if (NW_AFTER_LOGIN && S.NWG) S.NWG.refresh().then(() => {
      const g = S.NWG.gate();
      if (g.ok) S.NWG.enter(); else toast(g.why, 3600);
    });
  }
  NW_AFTER_LOGIN = false;
}

/* 回登入畫面：同一台電腦換下一個同學用。
   ME 一定要清掉，不然老師按開始比賽時，這台會用上一個人的身分開打。 */
export function gotoLogin() {
  if (S.G && S.G.timer) clearInterval(S.G.timer);
  S.G = null;
  ME.className = ''; ME.seat = ''; ME.name = ''; ME.typed = ''; ME.docId = ''; ME.practice = false;
  S.MY_HIST = null;
  LOOKUP_ID = ''; S.LOOKUP_CLOUD_NAME = null;
  show('screen-lobby', false); show('screen-game', false);
  show('screen-result', false); show('screen-boss', false);
  show('screen-punct', false);
  show('app-header', true);
  show('screen-login', true);
  show('login-err', false);
  paintLoginNw();
  show('btn-verlog', true);           // 版本紀錄按鈕：登入、營地才看得到
  show('btn-escape', false);
  paintLoadout();
  scheduleHistoryLookup();            // 把畫面上那組班級座號的紀錄重撈一次
}
