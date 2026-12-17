/* 舊世界啟動點：綁定畫面事件，然後 boot()。 */
import { doAdminLogin, closeAdminLogin, switchTab, startRound, stopRound, resetRound, previewResult, saveConfig, tgAdd, tgDel } from '../oldworld/admin.js';
import { registerCache } from '../svc/cache.js';
import { doLogin, scheduleHistoryLookup, gotoLogin, onLoginEvent } from '../oldworld/auth.js';
import { onInput, submitAttack, skipQuestion } from '../oldworld/battle.js';
import { fitMonsterArt } from '../oldworld/battledraw.js';
import { selectWeapon, fitViewmodel } from '../oldworld/battleui.js';
import { tryAuth, boot } from '../oldworld/boot.js';
import { escapeBattle, gotoLobby } from '../oldworld/lobby.js';
import { initNw, initNwBridge } from './nw-bridge.js';
import { quitPunctDrill, skipPunct, PT, closePtLesson, submitPunct } from '../oldworld/punct.js';
import { openRankBoard, RANKVIEW, loadRankRows, renderRankBoard } from '../oldworld/ranking.js';
import { saveResultImage } from '../oldworld/result.js';
import { installLogin } from '../screens/login.js';
import { S } from '../oldworld/state.js';
import { openTalentPanel, openTalentIntro, talentIntroStep, closeTalentIntro, resetTalents } from '../oldworld/talents.js';
import { tutorialNext, tutorialSkip } from '../oldworld/tutorial.js';
import { $, toast, show } from '../oldworld/ui.js';
import { openVerlog } from '../oldworld/verlog.js';

/* ── 事件綁定 ───────────────────────────────────────── */

export function wireEvents() {
  /* 登入畫面要先畫出來：後面的 fillClassSelects 會往裡面的下拉選單填班級 */
  installLogin({ $, doLogin, scheduleLookup: scheduleHistoryLookup, onLoginEvent, nameTyped: () => { S.NAME_AUTOFILLED = false; } });
  initNwBridge();
  $('nw-door').addEventListener('click', () => {
    const g = S.NWG.gate();
    if (g.ok) S.NWG.enter(); else toast(g.why, 3200);
  });

  /* 新手教學 */
  $('tut-next').addEventListener('click', tutorialNext);
  $('tutorial-skip').addEventListener('click', tutorialSkip);

  /* 新世界預告＋提名投票 */
  initNw();

  /* 版本紀錄 */
  $('btn-verlog').addEventListener('click', openVerlog);
  $('btn-verlog').addEventListener('pointerenter', () => import('../data/versions.js').catch(() => {}), { once: true });   // 移上去先偷抓，點開不用等
  $('verlog-close').addEventListener('click', () => show('verlog-modal', false));

  /* 武器詳細 */
  $('wm-close').addEventListener('click', () => show('weapon-modal', false));
  $('wm-pick').addEventListener('click', () => {
    if (S._wmKey) selectWeapon(S._wmKey);
    show('weapon-modal', false);
  });

  /* 標點符號練習 */
  $('pt-quit').addEventListener('click', quitPunctDrill);
  $('pt-skip').addEventListener('click', () => { skipPunct(); $('pt-input').focus(); });
  $('ptl-replay').addEventListener('click', () => { if (PT.replay) PT.replay(); });
  $('ptl-done').addEventListener('click', () => {
    if ($('ptl-done').dataset.ready !== '1') {
      toast('先看完動畫喔！看完才能按「學會了」', 2400);
      const d = $('ptl-demo'); d.classList.remove('ptl-nudge'); void d.offsetWidth; d.classList.add('ptl-nudge');
      return;
    }
    closePtLesson(true, true);
  });
  $('pt-input').addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); submitPunct(); }
  });
  /* 這個練習就是要親手打出標點：貼上、拖放都擋掉（beforeinput 連右鍵選單的貼上也攔得到） */
  const ptNoPaste = e => { e.preventDefault(); toast('要自己打喔，不可以用貼上的！'); };
  ['paste', 'drop'].forEach(t => $('pt-input').addEventListener(t, ptNoPaste));
  $('pt-input').addEventListener('beforeinput', e => { if (e.inputType === 'insertFromPaste' || e.inputType === 'insertFromDrop' || e.inputType === 'insertFromYank') ptNoPaste(e); });
  ['copy', 'cut', 'dragstart'].forEach(t => $('ptm-text').addEventListener(t, e => e.preventDefault()));

  /* 天賦 */
  $('btn-talent').addEventListener('click', openTalentPanel);
  $('tal-close').addEventListener('click', () => show('talent-modal', false));
  $('tal-help').addEventListener('click', openTalentIntro);
  $('ti-next').addEventListener('click', () => talentIntroStep(1));
  $('ti-prev').addEventListener('click', () => talentIntroStep(-1));
  $('ti-skip').addEventListener('click', () => closeTalentIntro(false));
  $('tal-reset').addEventListener('click', resetTalents);

  /* 排行榜 */
  $('btn-rank').addEventListener('click', openRankBoard);
  $('rank-close').addEventListener('click', () => show('rank-modal', false));
  $('rank-refresh').addEventListener('click', () => { RANKVIEW.rows = null; loadRankRows(); });
  const rankSeg = (wrapId, key) => [...$(wrapId).children].forEach(b =>
    b.addEventListener('click', () => {
      RANKVIEW[key] = b.dataset.s || b.dataset.m;
      [...$(wrapId).children].forEach(x => x.setAttribute('aria-pressed', x === b));
      renderRankBoard();
    }));
  rankSeg('rank-scope', 'scope');
  rankSeg('rank-metric', 'metric');
  $('rank-old').addEventListener('change', e => { RANKVIEW.includeOld = e.target.checked; renderRankBoard(); });

  /* 結算：提早結束這一場，成績照存 */
  $('btn-escape').addEventListener('click', escapeBattle);

  /* 班級座號改了重撈紀錄、Enter 登入：都在 screens/login.js */
  addEventListener('resize', fitViewmodel);
  addEventListener('resize', fitMonsterArt);

  const inp = $('type-input');
  inp.addEventListener('input', onInput);
  inp.addEventListener('paste', e => { e.preventDefault(); toast('要自己打喔，不可以用貼上的！'); });
  /* 組字中的 Enter 是「確定選字」、Esc 是「取消組字」，都是輸入法要用的，
     這裡不能搶走，不然學生會變成打到一半就送出攻擊。 */
  inp.addEventListener('compositionstart', () => {
    S.IME_COMPOSING = true;
    S.IME_COMMITTED = inp.value;              // 記下組字前已經確定的那一段
  });
  inp.addEventListener('compositionend', () => {
    S.IME_COMPOSING = false;
    onInput();                              // 選完字才重新判定一次
  });
  inp.addEventListener('keydown', e => {
    if (e.isComposing || e.keyCode === 229) return;      // 組字中，交給輸入法
    if (e.key === 'Enter')  { e.preventDefault(); submitAttack(); }
    if (e.key === 'Escape') { e.preventDefault(); skipQuestion(); }
  });
  $('btn-attack').addEventListener('click', submitAttack);

  $('btn-save-img').addEventListener('click', saveResultImage);
  $('boss-skip').addEventListener('click', () => { S.SKIP_ANIM = true; });
  $('btn-back-lobby').addEventListener('click', () => { S.G = null; gotoLobby(); });

  /* 教師 */
  const openAuth = () => { show('auth-modal', true); $('auth-pw').focus(); };
  $('btn-teacher').addEventListener('click', openAuth);
  $('btn-teacher-game').addEventListener('click', openAuth);
  $('btn-teacher-lobby').addEventListener('click', openAuth);
  $('btn-relogin').addEventListener('click', gotoLogin);
  $('auth-cancel').addEventListener('click', () => show('auth-modal', false));
  $('auth-pw').addEventListener('keydown', e => { if (e.key === 'Enter') tryAuth(); });
  $('auth-ok').addEventListener('click', tryAuth);
  $('al-ok').addEventListener('click', doAdminLogin);
  $('al-cancel').addEventListener('click', () => closeAdminLogin(new Error('admin-cancel')));
  ['al-email', 'al-pw'].forEach(id => $(id).addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) doAdminLogin(); }));
  $('tc-close').addEventListener('click', () => show('teacher-modal', false));

  [...document.querySelectorAll('.tc-tab')].forEach(b =>
    b.addEventListener('click', () => switchTab(b.dataset.tab)));

  $('tc-difficulty').addEventListener('input', e =>
    $('tc-diff-val').textContent = (+e.target.value).toFixed(1) + '×');
  $('tc-start').addEventListener('click', startRound);
  $('tc-stop').addEventListener('click', stopRound);
  $('tc-reset-round').addEventListener('click', resetRound);
  $('tc-preview-result').addEventListener('click', previewResult);
  $('tc-save-cfg').addEventListener('click', saveConfig);
  $('tg-add').addEventListener('click', tgAdd);
  $('tg-list').addEventListener('click', e => { const d = e.target.closest('[data-del]'); if (d) tgDel(d.dataset.del); });
  /* 教師三個分頁（校對／成績／數據圖，共約 35KB）學生用不到，按下去才載該模組 */
  const onProof = fn => () => import('../oldworld/adminproof.js').then(m => m[fn]()).catch(() => toast('這個分頁現在打不開，等一下再試一次！', 3200));
  const onScores = fn => () => import('../oldworld/adminscores.js').then(m => m[fn]()).catch(() => toast('這個分頁現在打不開，等一下再試一次！', 3200));
  const onViz = fn => () => import('../oldworld/adminviz.js').then(m => m[fn]()).catch(() => toast('這個分頁現在打不開，等一下再試一次！', 3200));
  $('proof-only-poly').addEventListener('click', onProof('togglePolyFilter'));
  $('proof-export').addEventListener('click', onProof('exportProofSheet'));
  $('sc-refresh').addEventListener('click', onScores('loadScores'));
  $('sc-export').addEventListener('click', onScores('exportScoresExcel'));
  $('sc-clear').addEventListener('click', onScores('clearScores'));
  /* 成績管理的篩選列：任何一個動了就重畫，不用按套用 */
  ['sc-filter', 'sc-tier', 'sc-sort'].forEach(id =>
    $(id).addEventListener('change', onScores('renderScores')));
  $('sc-search').addEventListener('input', onScores('renderScores'));

  /* 班級數據圖：篩選列上的每個控制項都重畫同一份資料 */
  $('viz-class').addEventListener('change', onViz('renderViz'));
  $('viz-refresh').addEventListener('click', () => { S.scoreCache = []; onViz('buildViz')(); });
  const segPick = (wrapId, key) => [...$(wrapId).children].forEach(b =>
    b.addEventListener('click', () => {
      [...$(wrapId).children].forEach(x => x.setAttribute('aria-pressed', x === b));
      import('../oldworld/adminviz.js').then(m => { m.VIZ[key] = b.dataset.m || b.dataset.s; m.renderViz(); }).catch(() => toast('這個分頁現在打不開，等一下再試一次！', 3200));
    }));
  segPick('viz-metric', 'metric');
  segPick('viz-scope', 'scope');
  $('viz-table-toggle').addEventListener('click', e => {
    const on = e.currentTarget.getAttribute('aria-pressed') !== 'true';
    e.currentTarget.setAttribute('aria-pressed', on);
    e.currentTarget.style.background = on ? 'var(--panel3)' : 'transparent';
    show('viz-tables', on);
  });
}

registerCache();   // 旗標 CACHE_ON 預設關，關著時什麼都不做（svc/cache.js）
boot();
