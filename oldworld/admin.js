/* 舊控制台：分頁切換、老師登入（admin app）、開戰／結束／回營地、序號、存設定、結算預覽。 */
import { stageOpen } from '../nw-data.js';
import { sha256Hex, cleanCode } from '../nw-access.js';
import { buildProofreader } from './adminproof.js';
import { loadScores } from './adminscores.js';
import { buildViz } from './adminviz.js';
import { runBossSequence } from './boss.js';
import { adminAuth, adminDb, collection, doc, getDoc, getDocs, query, where, orderBy, limit, writeBatch, setPersistence, browserLocalPersistence, browserSessionPersistence, signInWithEmailAndPassword, signOut, setDoc, db, getCountFromServer, deleteField } from './fb.js';
import { freshGame } from './game.js';
import { CFG, ME, S } from './state.js';
import { BALANCE } from './tuning.js';
import { show, $, toast, withTimeout, escHtml, seatDocId } from './ui.js';

export function switchTab(name) {
  ['battle', 'proof', 'scores', 'viz'].forEach(t => show('tab-' + t, t === name));
  [...document.querySelectorAll('.tc-tab')].forEach(b => {
    const on = b.dataset.tab === name;
    b.style.background = on ? 'var(--gold)' : 'var(--panel2)';
    b.style.color = on ? '#1b1830' : 'var(--dim)';
  });
  if (name === 'proof')  buildProofreader();
  if (name === 'scores') loadScores();
  if (name === 'viz')    buildViz();
}

export function updateTeacherBanner() {
  const el = $('tc-state-banner');
  if (!el) return;
  const map = {
    lobby:   ['營地待命中（學生看得到等待畫面）', 'rgba(139,135,168,.15)', 'var(--dim)'],
    running: ['比賽進行中', 'rgba(74,222,128,.15)', '#4ade80'],
    ended:   ['比賽已結束，學生正在看結算', 'rgba(245,196,81,.15)', 'var(--gold)']
  };
  const [txt, bg, col] = map[S.ROUND.state] || map.lobby;
  el.style.background = bg; el.style.color = col;
  el.innerHTML = S.OFFLINE_REASON
    ? `${txt}<div class="text-xs font-normal mt-2" style="color:#ff8a9c">${S.OFFLINE_REASON}</div>`
    : txt;
}

/* ── 老師登入（admin app）──────────────────────────────
   老師的寫入都走 adminDb。沒登入時 ensureAdmin() 跳登入小視窗，登入成功才回傳 adminDb；
   取消就丟 admin-cancel，呼叫的地方用 adminErr() 轉成學生看不到、老師看得懂的提示。 */
let adminLoginWait = null, adminOkUid = '';
async function adminSignedIn() {
  try { if (adminAuth.authStateReady) await adminAuth.authStateReady(); } catch (e) { /* 讀不到就當沒登入 */ }
  const u = adminAuth.currentUser;
  return !!(u && !u.isAnonymous);
}
export function ensureAdmin() {
  if (adminLoginWait) return adminLoginWait.p;
  const w = {};
  w.p = (async () => {
    if (await adminSignedIn()) return adminDb;
    $('al-err').textContent = ''; $('al-pw').value = '';
    show('admin-login-modal', true);
    $('al-email').focus();
    return new Promise((resolve, reject) => { w.resolve = resolve; w.reject = reject; });
  })();
  adminLoginWait = w;
  w.p.then(() => { adminLoginWait = null; rankBgUpdate(); }, () => { adminLoginWait = null; });
  return w.p;
}

/* 2a 榮譽碑：老師用 admin 身分登入後，在背景更新一次榜單（docs/SPEC-STAGE2.md §2.7）。
   沒開放就第一行回頭，什麼都不載入、不讀；距離上次更新不到 30 分鐘不跑；失敗只記 console，不彈窗、不擋開戰。
   計算與讀寫在 teacher/rank-io.js，跟教師頁 🏆 分頁同一份。 */
let rankBgAt = 0;
async function rankBgUpdate() {
  if (!stageOpen('2a')) return;
  if (Date.now() - rankBgAt < 30 * 60 * 1000) return;
  rankBgAt = Date.now();
  try {
    const io = await import('../teacher/rank-io.js');
    const env = { db: adminDb, fs: { collection, doc, getDoc, getDocs, query, where, orderBy, limit, writeBatch } };
    await io.updateIfStale(env);
  } catch (e) { console.warn('榮譽碑背景更新失敗', e); }
}

export function closeAdminLogin(err) {
  show('admin-login-modal', false);
  const w = adminLoginWait;
  if (w && w.reject && err) w.reject(err);
  else if (w && w.resolve) w.resolve(adminDb);
}
export async function doAdminLogin() {
  const email = $('al-email').value.trim(), pw = $('al-pw').value, err = $('al-err'), btn = $('al-ok');
  if (!email || !pw) { err.textContent = '請輸入 email 和密碼'; return; }
  btn.disabled = true; err.textContent = '登入中…';
  try {
    /* 沒勾「記住這台電腦」就關分頁登出，避免教室電腦被下一位同學接手 */
    await setPersistence(adminAuth, $('al-remember').checked ? browserLocalPersistence : browserSessionPersistence);
    const cred = await signInWithEmailAndPassword(adminAuth, email, pw);
    const mine = await getDoc(doc(adminDb, 'mg_admins', cred.user.uid));
    if (!mine.exists()) {
      await signOut(adminAuth);
      err.textContent = '這個帳號還不是老師帳號（要先在 Firebase 建 mg_admins）'; return;
    }
    adminOkUid = cred.user.uid;
    $('al-pw').value = '';
    closeAdminLogin(null);
  } catch (e) {
    const c = (e && e.code) || '';
    err.textContent = /invalid-credential|wrong-password|user-not-found|invalid-email/.test(c) ? 'email 或密碼不對'
      : /too-many/.test(c) ? '試太多次了，等一下再試'
      : /network/.test(c) ? '連不上網路'
      : '登入失敗（' + (c || (e && e.message) || '不明原因') + '）';
  } finally { btn.disabled = false; }
}
export function adminErr(e, what) {
  if (e && e.message === 'admin-cancel') { toast('要先用老師帳號登入，才能' + what); return; }
  console.error(e);
  toast(e && e.code === 'permission-denied' ? '這個帳號沒有老師權限，' + what + '失敗' : what + '失敗，請檢查網路');
}

/* ── 比賽控制 ───────────────────────────────────────── */
export async function startRound() {
  const dur = parseInt($('tc-duration').value) || 180;
  try {
    const adb = await ensureAdmin();
    await setDoc(doc(adb, 'mg_round', 'current'), {
      state: 'running', startAtMs: Date.now(), duration: dur,
      roundId: 'R' + Date.now()
    });
    toast('比賽開始！全班同步倒數 ' + dur + ' 秒');
  } catch (e) { adminErr(e, '開始比賽'); }
}
export async function stopRound() {
  try { const adb = await ensureAdmin();
        await setDoc(doc(adb, 'mg_round', 'current'), { state: 'ended', startAtMs: S.ROUND.startAtMs,
                                  duration: S.ROUND.duration, roundId: S.ROUND.roundId });
        toast('已結束比賽'); }
  catch (e) { adminErr(e, '結束比賽'); }
}
export async function resetRound() {
  try { const adb = await ensureAdmin();
        await setDoc(doc(adb, 'mg_round', 'current'), { state: 'lobby', startAtMs: 0,
                                  duration: CFG.duration, roundId: '' });
        toast('已回到營地'); }
  catch (e) { adminErr(e, '回到營地'); }
}

const TG_LABEL = { 'weapon:testblade': '測試者之刃', 'coins:50': '字元 ×50', 'coins:200': '字元 ×200', 'potion:3': '回復藥 ×3' };
export async function tgLoad() {
  const box = $('tg-list'); if (!box) return;
  box.textContent = '載入中…';
  try {
    const sn = await withTimeout(getDoc(doc(db, 'mg_config', 'gift_codes')), 5000, '讀取逾時');
    const codes = sn.exists() ? (sn.data().codes || {}) : {};
    const rows = Object.entries(codes).sort((a, b) => (b[1].t || 0) - (a[1].t || 0));
    /* 次數改成數 mg_gift_used（一人一份）。舊版 increment 出來的 used 不會再增加，加上去才不會少算 */
    await Promise.all(rows.map(async ([h, c]) => {
      try { c.usedN = (c.used || 0) + (await withTimeout(getCountFromServer(query(collection(db, 'mg_gift_used'), where('h', '==', h))), 5000, '讀取逾時')).data().count; }
      catch (e) { c.usedN = c.used || 0; }
    }));
    box.innerHTML = rows.length ? rows.map(([h, c]) => `<div class="flex items-center gap-2 text-sm py-1"><span class="flex-1">${escHtml(c.label || '')}　<span style="color:var(--dim)">已領 ${c.usedN || 0}${c.max ? ' / ' + c.max : ''}</span></span><button data-del="${h}" class="btn btn-ghost text-xs px-2 py-1">刪除</button></div>`).join('')
      : '<div class="text-sm" style="color:var(--dim)">還沒有序號</div>';
  } catch (e) { box.textContent = '讀取失敗'; }
}
export async function tgAdd() {
  const code = $('tg-code').value.trim();
  if (!code) { toast('先輸入序號'); return; }
  const rv = $('tg-reward').value, [type, v] = rv.split(':');
  const reward = type === 'weapon' ? { type, key: v } : { type, n: +v };
  const max = Math.max(0, parseInt($('tg-max').value) || 0), note = $('tg-note').value.trim();
  const h = await sha256Hex('gift:' + cleanCode(code));
  try {
    const adb = await ensureAdmin();
    await withTimeout(setDoc(doc(adb, 'mg_config', 'gift_codes'), { codes: { [h]: { reward, max, label: TG_LABEL[rv] + (note ? '・' + note : ''), t: Date.now() } } }, { merge: true }), 6000, '儲存逾時');
    $('tg-code').value = ''; $('tg-note').value = ''; toast('序號已新增'); tgLoad();
  } catch (e) { adminErr(e, '新增序號'); }
}
export async function tgDel(h) {
  if (!confirm('確定要刪除這組序號嗎？')) return;
  try { const adb = await ensureAdmin();
        await withTimeout(setDoc(doc(adb, 'mg_config', 'gift_codes'), { codes: { [h]: deleteField() } }, { merge: true }), 6000, '儲存逾時'); tgLoad(); }
  catch (e) { adminErr(e, '刪除序號'); }
}
export async function saveConfig() {
  const cfg = {
    duration:   parseInt($('tc-duration').value) || 600,
    difficulty: parseFloat($('tc-difficulty').value) || 1,
    mode:       $('tc-mode').value,
    rankLimit:  parseInt($('tc-ranklimit').value) || 10,
    grades:     $('tc-grades').value.split(',').map(s => s.trim()).filter(Boolean),
    classes:    $('tc-classes').value.split(',').map(s => s.trim()).filter(Boolean),
    nwMode:     $('tc-nwmode').value,
    ...($('tc-nwcode').value.trim() ? { nwCodeHash: await sha256Hex($('tc-nwcode').value.trim()) } : {}),
    balanceVer: BALANCE.ver          // 存進去之後 applyConfig() 就不會再判定成舊版設定
  };
  try {
    const adb = await ensureAdmin();
    await setDoc(doc(adb, 'mg_config', 'settings'), cfg, { merge: true });
    toast('設定已同步給全班');
    CFG.legacyConfig = false;
    show('tc-legacy-notice', false);
  } catch (e) { adminErr(e, '儲存設定'); }
}

/* ── 測試用：不用真的打完一場也能看到結算畫面 ── */
export async function previewResult() {
  show('teacher-modal', false);
  show('app-header', false);
  show('btn-verlog', false);
  show('btn-escape', false);
  show('screen-login', false);
  show('screen-lobby', false);
  show('screen-game', false);
  if (!ME.name) {
    ME.className = '測試班'; ME.seat = '1'; ME.name = '測試';
    ME.docId = seatDocId('測試班', '1');
  }
  // 沒有實際戰績就捏一筆，方便檢查版面
  if (!S.G || !S.G.over) {
    S.G = freshGame({ tier: BALANCE.tierDefault });
    S.G.damage = 1240; S.G.words = 96; S.G.attacks = 22;
    S.G.maxCombo = 9; S.G.perfect = 14; S.G.kills = 4; S.G.lv = 9; S.G.maxLv = 9;
    S.G.typedChars = 104; S.G.correctChars = 98;
    S.G.finalWpm = 19; S.G.finalAcc = 94;
    S.G.isRecord = true; S.G.prevBest = 980; S.G.prevBestLevel = 7; S.G.oldBalance = false;
    S.G.uploadErr = null;
    S.G.over = true;
  }
  ME.practice = true;                      // 測試不寫進排行
  await runBossSequence(true);             // true = 跳過動畫，直接看結算
}
