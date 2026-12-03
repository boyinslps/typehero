/* 新手教學：用一條線性腳本帶學生實際打過三把武器，量手速決定難度層級。 */
import { nextQuestion } from './battle.js';
import { drawMonster, updateStats } from './battledraw.js';
import { paintZhuyinPad, paintSpecialState, paintGauge, renderViewmodel } from './battleui.js';
import { db, serverTimestamp } from './fb.js';
import { fb } from '../svc/fb.js';
import * as P from '../svc/paths.js';
import { freshGame, paintExpBar } from './game.js';
import { writeLocalHist } from './hist.js';
import { LOADOUT } from './loadout.js';
import { gotoLobby } from './lobby.js';
import { tierFromWpm } from './monsters.js';
import { ME, S } from './state.js';
import { BALANCE } from './tuning.js';
import { show, $, setTxt, withTimeout, toast } from './ui.js';

/* 重玩新手教學：教學本身不寫成績，所以隨時可以重來。
   唯一要小心的是別把 tutorialDone / 層級洗掉——那是第一次量的結果，
   重玩只是複習，不重新判定層級。 */
export function replayTutorial() {
  if (!confirm('要重新走一次新手教學嗎？\n（只是複習，不會改動你的難度層級與成績）')) return;
  TUT.replay = true;
  startTutorial();
}

/* ══════════════════════════════════════════════════════════════
   新手教學：史上第一次登入（!MY_HIST || (!MY_HIST.tutorialDone && !MY_HIST.plays)）
   才會出現。兩個目的：
     (1) 用真實打字速度校準動態難度，取代 seedNew 的盲猜（docs/BALANCE.md §7.0）；
     (2) 一段一段帶學生「實際打過」三把武器的特殊攻擊，不是唸說明書了事——
         每把武器先給幾題暖身，說明卡告訴他們特殊攻擊是什麼、會發生什麼，
         按下去才真的觸發那個特殊攻擊讓他們打一次。

   TUTORIAL_SCRIPT 是一條線性腳本，caption（說明卡，要按按鈕才過）跟
   battle（實際對戰一段，count 題後自動接下一步）交錯。整段教學共用同一個
   G（同一隻正在打的怪物、同一條經驗條），只是每段開頭換武器、換要打幾題，
   量測到的手速自然涵蓋三把武器、涵蓋一般攻擊跟特殊攻擊。
   ══════════════════════════════════════════════════════════════ */
const TUTORIAL_SCRIPT = [
  { type: 'caption', title: '歡迎來到打字勇者！',
    body: '你要對抗一隻一隻的怪物，靠打對題目來造成傷害。花一分鐘認識一下戰場、試打三把武器吧。',
    cta: '開始' },
  { type: 'caption', title: '看注音打字',
    body: '題目下面會顯示你要打的字，右側標著注音。打完按 Enter 或按「攻擊」送出，答錯也沒關係，送出就會進下一題。',
    cta: '繼續' },
  { type: 'caption', title: '血條與等級',
    body: '畫面上方是怪物的血條，上面那條細的是你的等級條——打對字、打倒怪物都會累積經驗值，等級越高攻擊力越強。',
    cta: '繼續' },

  { type: 'caption', title: '法杖',
    body: '法杖：一般攻擊傷害三把武器裡最高，每個正確標點還有額外加成。先試打兩題。',
    cta: '試試看' },
  { type: 'battle', weapon: 'staff', count: 2 },
  { type: 'caption', title: '詠唱',
    body: '法杖的絕招是「詠唱」——接下來這句標點特別多，全部打對傷害會變成三倍！',
    cta: '開始詠唱' },
  { type: 'battle', weapon: 'staff', count: 1, forceSpecial: true },

  { type: 'caption', title: '弓箭',
    body: '弓箭：傷害跟著正確率走，最穩定。打對會累積畫面下方那條爆擊條，先試打兩題。',
    cta: '試試看' },
  { type: 'battle', weapon: 'bow', count: 2 },
  { type: 'caption', title: '神射手模式',
    body: '爆擊條集滿了！接下來會進入「神射手模式」：連續幾題傷害雙倍，但打字的時候看不到自己打對打錯，要更專心、憑感覺打完再送出。',
    cta: '開始' },
  { type: 'battle', weapon: 'bow', count: 4, forceGauge: true },

  { type: 'caption', title: '匕首',
    body: '匕首：一般攻擊傷害固定，不看速度。先試打兩題。',
    cta: '試試看' },
  { type: 'battle', weapon: 'dagger', count: 2 },
  { type: 'caption', title: '連環斬',
    body: '匕首的絕招是「連環斬」——接下來要一次連打好幾個詞，打越快傷害越高！',
    cta: '開始連環斬' },
  { type: 'battle', weapon: 'dagger', count: 1, forceSpecial: true },

  { type: 'caption', title: '準備出發！', body: '教學結束了，營地在等你。', cta: '進入營地' }
];

let TUT = { idx: -1 };

export function startTutorial() {
  TUT.idx = -1;
  S.G = null;
  show('screen-login', false); show('screen-lobby', false); show('screen-game', false);
  show('screen-punct', false);
  show('app-header', false);
  show('btn-verlog', false);
  show('btn-escape', false);
  advanceTutorial();
}

/* 腳本往前走一步：按過說明卡（tutorialNext）或打完一段對戰
   （submitAttack 尾端）都呼叫這個，是整個教學流程唯一的推進點。 */
export function advanceTutorial() {
  TUT.idx++;
  const step = TUTORIAL_SCRIPT[TUT.idx];
  if (!step) { endTutorialFlow(); return; }
  if (step.type === 'caption') {
    if (S.G) { S.G.over = true; $('type-input').disabled = true; }   // 看說明卡時先暫停輸入
    showTutorialCaption(step);
  } else {
    runTutorialBattleSegment(step);
  }
}

function showTutorialCaption(step) {
  show('tutorial-intro', true);
  show('btn-escape', false);           // 看說明卡的時候不需要結算鍵，跳過教學鍵已經在卡片上了
  setTxt('tut-step', `${TUT.idx + 1} / ${TUTORIAL_SCRIPT.length}`);
  setTxt('tut-title', step.title);
  setTxt('tut-body', step.body);
  setTxt('tut-next', step.cta || '繼續');
}

/* 說明卡按鈕：收起卡片，繼續跑腳本 */
export function tutorialNext() {
  show('tutorial-intro', false);
  advanceTutorial();
}

/* 給老師示範用：任何時候都能跳過，層級給預設的中階 */
export function tutorialSkip() {
  show('tutorial-intro', false);
  if (S.G) { clearInterval(S.G.timer); S.G = null; }
  /* 從訓練場點進來的「重玩」中途跳出：只是複習，不該動到層級，
     更不該把第一次量出來的結果洗掉。 */
  if (TUT.replay) { TUT.replay = false; S.BF = BALANCE; gotoLobby(); return; }
  const tier = BALANCE.tierDefault;
  S.MY_HIST = Object.assign({}, S.MY_HIST, { tier, tutorialDone: true });
  writeLocalHist(ME.docId, S.MY_HIST);
  fb.set(db, P.scoreDoc(ME.docId), {
    className: ME.className, seat: ME.seat, name: ME.name,
    tier, tierSetBy: 'skip', tutorialDone: true, lastPlayedAt: serverTimestamp()
  }, { merge: true }).catch(e => console.error('教學跳過寫入失敗', e));
  gotoLobby();
}

/* 開一段實際對戰。第一次呼叫要把整個戰鬥畫面架起來；之後同一場教學
   延續同一個 G（同一隻怪、同一條經驗條），只換武器跟這一段要打幾題。
   step.forceSpecial：這一段（通常只有 1 題）強制出特殊攻擊題型（詠唱／連環斬）。
   step.forceGauge：弓箭專用，直接發神射手模式（不看這幾題打得準不準），
                    對應的說明卡已經把「爆擊條集滿了」講成既定事實，
                    所以這裡要保證一定會觸發，不能讓手感不好的學生錯過。 */
function runTutorialBattleSegment(step) {
  if (!S.G) {
    S.G = freshGame({ tier: BALANCE.tierDefault, tutorial: true });
    S.BF = BALANCE;                     // 教學是量測手速用的，不吃天賦
    S.G.startedAt = Date.now();
    show('screen-lobby', false); show('screen-login', false);
    show('screen-result', false); show('screen-boss', false);
    show('app-header', false);
    show('btn-verlog', false);
    show('btn-escape', true);
    show('screen-game', true);
    show('unlock-banner', false); show('levelup-banner', false); show('chainkill-banner', false);
    paintExpBar();
    paintZhuyinPad();
  }
  S.G.over = false;
  $('type-input').disabled = false;
  S.G.weapon  = LOADOUT.weapon  = step.weapon;
  S.G.quality = LOADOUT.quality = 'normal';
  S.G.tutSegRemaining = step.count;
  S.G.tutForceSpecial = !!step.forceSpecial;
  if (step.forceGauge) { S.G.gauge = 0; S.G.sharpLeft = S.BF.sharpShots; }   // 直接給神射手模式，不看這幾題打得準不準

  drawMonster();
  paintSpecialState(false);
  paintGauge();
  renderViewmodel();
  updateStats();
  setTxt('hdr-timer', `${TUT.idx + 1} / ${TUTORIAL_SCRIPT.length}`);
  nextQuestion();
  setTimeout(() => $('type-input').focus(), 150);
}

/* 教學腳本跑完：把量到的手速換算成「難度層級」，寫進歷史（本機＋雲端），
   不計分、不進排行。這是整個 v3 難度系統唯一的量測點（docs/BALANCE.md §7.3）。 */
async function endTutorialFlow() {
  if (!S.G) { gotoLobby(); return; }         // 保險：理論上不會發生
  S.G.over = true;
  $('type-input').disabled = true;
  const elapsedSec = Math.max(1, (Date.now() - S.G.startedAt) / 1000);
  const measuredWpm = Math.round(S.G.words / elapsedSec * 60);

  /* 重玩（訓練場點進來的）只是複習：更新歷史最高手速就好，
     **不重新判定層級**——層級是第一次量的結果，重玩一次就換一個層級的話，
     學生會發現「故意打慢一點怪就變軟」，整個難度系統就破了。 */
  const replay = !!TUT.replay;
  TUT.replay = false;
  const tier = replay ? (S.MY_HIST && S.MY_HIST.tier) : tierFromWpm(measuredWpm);

  S.MY_HIST = Object.assign({}, S.MY_HIST, {
    tutorialDone: true,
    bestWpm: Math.max((S.MY_HIST && S.MY_HIST.bestWpm) || 0, measuredWpm)
  });
  if (tier) S.MY_HIST.tier = tier;
  writeLocalHist(ME.docId, S.MY_HIST);
  try {
    const payload = {
      className: ME.className, seat: ME.seat, name: ME.name,
      tutorialDone: true, bestWpm: S.MY_HIST.bestWpm, lastPlayedAt: serverTimestamp()
    };
    if (!replay) Object.assign(payload, { tier, tierSetBy: 'tutorial' });
    await withTimeout(fb.set(db, P.scoreDoc(ME.docId), payload, { merge: true }),
                      6000, '上傳逾時');
  } catch (e) { console.error('教學結果上傳失敗', e); }

  clearInterval(S.G.timer);
  S.G = null;
  toast(replay ? '複習完成，回營地吧！' : '準備好了，營地在等你！', 2600);
  gotoLobby();
}
