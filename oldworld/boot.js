/* 啟動：匿名登入、讀老師設定與比賽狀態、離線處理。 */
import { updateTeacherBanner, ensureAdmin, tgLoad, switchTab } from './admin.js';
import { loadAssets, loadBanks } from './assets.js';
import { paintLoginNw, scheduleHistoryLookup } from './auth.js';
import { buildQualityRack, paintLoadout, startBattle } from './battleui.js';
import { endBattle } from './endbattle.js';
import { signInAnonymously, auth, db, onAuthStateChanged } from './fb.js'; import { adminPwOk } from './admin-pw.js';
import { fb } from '../svc/fb.js';
import * as P from '../svc/paths.js';
import { hydrateIcons } from './icons.js';
import { loadSavedLoadout, buildWeaponRack } from './loadout.js';
import { gotoLobby } from './lobby.js';
import { wireEvents } from '../app/main.js';
import { CFG, ME, S } from './state.js';
import { BALANCE } from './tuning.js';
import { $, toast, show, setTxt } from './ui.js';
import { paintVerlogButton } from './verlog.js';

/* ══════════════ 啟動 ══════════════ */


/* 連線壞掉時要說人話，而且遊戲仍然可以離線練習 —
   教室網路不穩不該讓整個登入畫面變成一片空白。 */

function setOffline(reason) {
  S.ONLINE = false;
  S.OFFLINE_REASON = reason;                 // 完整原因留給教師控制台
  $('hdr-sub').innerHTML =
    '<span style="color:#ff8a9c">離線・成績只留在這台電腦</span>';
}

export async function boot() {
  await loadAssets();          // 有 assets/ 就用外部美術，沒有就用內建
  await loadBanks();           // 題目來自 assets/banks/*.json
  // 先讓畫面能用，再談連線
  loadSavedLoadout();
  buildWeaponRack();
  buildQualityRack();
  paintLoadout();
  wireEvents();
  fillClassSelects();
  applyConfig({});
  hydrateIcons();
  paintVerlogButton();

  try { await signInAnonymously(auth); }
  catch (e) { console.error(e); setOffline('無法登入 Firebase，請檢查網路'); return; }

  onAuthStateChanged(auth, user => {
    if (!user) return;
    fb.onSnap(db, P.settingsDoc(),
      snap => { S.ONLINE = true; applyConfig(snap.exists() ? snap.data() : {}); },
      err => { console.error(err); setOffline(fbReason(err)); });
    fb.onSnap(db, P.roundDoc(),
      snap => { applyRound(snap.exists() ? snap.data() : {}); },
      err => { console.error(err); setOffline(fbReason(err)); });
  });
}

export function fbReason(err) {
  if (err && err.code === 'permission-denied')
    return 'Firestore 權限不足 — 老師需要先在 Firebase 主控台加上 mg_* 集合的安全規則';
  if (err && err.code === 'unavailable') return '連不上 Firestore，請檢查網路';
  return '連線發生問題：' + ((err && err.code) || '未知錯誤');
}

/* 雲端設定如果是改版前存的（沒有 balanceVer，或版本比現在舊），
   舊的難度係數（常常被調到 0.3 才勉強能玩）在新平衡下會讓怪物血量剩不到三成，
   所以直接忽略它、改用 1.0，並記一個旗標讓教師控制台跳個一次性提示。
   老師按一次「儲存設定」，新的 balanceVer 就會寫回去，之後不會再重設。 */
function applyConfig(d) {
  const legacy = !d.balanceVer || d.balanceVer < BALANCE.ver;
  CFG.duration   = d.duration   ?? CFG.duration;
  CFG.difficulty = legacy ? 1.0 : (d.difficulty ?? CFG.difficulty);
  CFG.mode       = d.mode       ?? CFG.mode;
  CFG.nwMode     = d.nwMode     ?? 'off';
  CFG.nwCodeHash = d.nwCodeHash ?? '';
  CFG.rankLimit  = d.rankLimit  ?? CFG.rankLimit;
  if (Array.isArray(d.grades)  && d.grades.length)  CFG.grades  = d.grades;
  if (Array.isArray(d.classes) && d.classes.length) CFG.classes = d.classes;
  CFG.legacyConfig = legacy;
  CFG.legacyDifficulty = d.difficulty;
  fillClassSelects();
  paintLoginNw();
  if (S.ONLINE) {                                  // 離線訊息不要被蓋掉
    $('hdr-sub').textContent =
      `${CFG.mode === 'hanzi' ? '中文模式' : '注音模式'}・每場 ${CFG.duration} 秒・難度 ${CFG.difficulty.toFixed(1)}×`;
  }
}

function applyRound(d) {
  const prev = S.ROUND.state;
  S.ROUND.state     = d.state     || 'lobby';
  S.ROUND.startAtMs = d.startAtMs || 0;
  S.ROUND.duration  = d.duration  || CFG.duration;
  S.ROUND.roundId   = d.roundId   || '';
  updateTeacherBanner();

  if (!ME.name) return;                                  // 還沒登入，不管
  if (S.ROUND.state === 'running' && prev !== 'running' && !ME.practice) { startBattle(false); return; }
  if (S.ROUND.state !== 'running' && prev === 'running' && S.G && !S.G.over && !ME.practice) { endBattle(); return; }
  // 老師按「回到營地」：不管學生正停在哪個畫面，一律收回等待室
  if (S.ROUND.state === 'lobby' && prev !== 'lobby' && !ME.practice) {
    if (S.G && S.G.timer) clearInterval(S.G.timer);
    S.G = null; gotoLobby();
  }
  if (S.ROUND.state === 'lobby' && !S.G) gotoLobby();
}

/* ══════════════ 登入 ══════════════ */
function fillClassSelects() {
  const g = $('in-grade'), c = $('in-class');
  const gv = g.value, cv = c.value;
  g.innerHTML = CFG.grades.map(x => `<option>${x}</option>`).join('');
  c.innerHTML = CFG.classes.map(x => `<option>${x}</option>`).join('');
  if (gv) g.value = gv;
  if (cv) c.value = cv;
  const saved = JSON.parse(localStorage.getItem(P.LS.me) || '{}');
  if (saved.grade && CFG.grades.includes(saved.grade)) g.value = saved.grade;
  if (saved.cls   && CFG.classes.includes(saved.cls))  c.value = saved.cls;
  if (saved.seat && !$('in-seat').value) $('in-seat').value = saved.seat;
  if (saved.name && !$('in-name').value) { $('in-name').value = saved.name; S.NAME_AUTOFILLED = true; }
  scheduleHistoryLookup();
}

export async function tryAuth() {
  if (!(await adminPwOk($('auth-pw').value))) { toast('密碼錯誤'); return; }
  $('auth-pw').value = '';
  show('auth-modal', false);
  /* 先登入再開控制台；取消的話控制台照開，只是按下會寫入的按鈕時會再問一次 */
  try { await ensureAdmin(); } catch (e) { /* 取消或失敗：下面每個寫入動作會再問 */ }
  show('teacher-modal', true);
  $('tc-duration').value   = CFG.duration;
  $('tc-difficulty').value = CFG.difficulty;
  $('tc-diff-val').textContent = CFG.difficulty.toFixed(1) + '×';
  $('tc-mode').value       = CFG.mode;
  $('tc-ranklimit').value  = CFG.rankLimit;
  $('tc-grades').value     = CFG.grades.join(',');
  $('tc-classes').value    = CFG.classes.join(',');
  $('tc-nwmode').value     = (CFG.nwMode === 'closed' || CFG.nwMode === 'epic') ? CFG.nwMode : 'all';
  $('tc-nwcode').value     = '';
  tgLoad();
  updateTeacherBanner();
  const showLegacy = !!CFG.legacyConfig && CFG.legacyDifficulty != null;
  show('tc-legacy-notice', showLegacy);
  if (showLegacy) setTxt('tc-legacy-old', CFG.legacyDifficulty.toFixed(1));
  switchTab('battle');
}
