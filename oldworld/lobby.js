/* 營地：回營地、新世界之門、結算鍵（提早結束這一場）。 */
import { PX } from '../pixel.js';
import { endBattle } from './endbattle.js';
import { buildBattleRack } from './loadout.js';
import { PT } from './punct.js';
import { ME, S } from './state.js';
import { paintTalentDot, maybeShowTalentIntro } from './talents.js';
import { BALANCE } from './tuning.js';
import { tutorialSkip } from './tutorial.js';
import { show, $, setTxt, toast } from './ui.js';

export function gotoLobby() {
  S.BF = BALANCE;                             // 離開戰鬥就把天賦加成收回去
  PT.active = false;
  show('app-header', false);                 // 營地也是滿版，不需要標題列
  show('screen-lobby', true); show('screen-game', false);
  show('screen-result', false); show('screen-boss', false);
  show('screen-punct', false);
  show('btn-verlog', true);
  show('btn-escape', false);
  const ls = $('lobby-sub');
  if (ls) ls.textContent = S.ONLINE ? '' : '離線・成績只留在這台電腦';
  paintTalentDot();                          // 有點數沒花就在天賦按鈕上點紅點
  buildBattleRack();                         // 選擇戰場那三顆按鈕
  maybeShowTalentIntro();                    // 第一次進營地：介紹天賦
  paintNwButton();
}

let doorTimer = 0, doorState = '', NW_GIFT_TOASTED = '';
function paintNwDoor(state, sub) {
  $('nw-door').dataset.state = state;
  setTxt('nw-door-sub', sub);
  if (doorState === state && doorTimer) return;
  doorState = state; clearInterval(doorTimer);
  const g = $('nw-door-cv').getContext('2d');
  g.imageSmoothingEnabled = false;
  const draw = t => { g.clearRect(0, 0, 40, 56); g.drawImage(PX.door(state, t, 1), 0, 0); };
  draw(0);
  if (state === 'open') { let t = 0; doorTimer = setInterval(() => { if (!$('screen-lobby').classList.contains('hidden')) draw(t += .125); }, 120); }
}

export async function paintNwButton() {
  if (!S.NWG) return;
  await S.NWG.refresh();
  const g = S.NWG.gate();
  /* 老師關閉或還沒到等級的人不顯示入口，免得點了才被擋 */
  show('nw-door-sec', !!g.ok);
  if (!g.ok) return;
  const pending = g.early && S.NWG.giftPending();
  paintNwDoor('open', pending ? '🎁 有禮物等你領！穿過去看看。' : '獵人村開張了！來打魔物、打造裝備。');
  if (pending && NW_GIFT_TOASTED !== ME.docId) { NW_GIFT_TOASTED = ME.docId; toast('🎁 新世界有一份禮物等你領取！到「新世界之門」穿過去看看', 5000); }
  $('nw-door').dataset.gift = pending ? '1' : '0';
}

/* 「結算」鍵：提早結束這一場，但**成績照算照存**。
   原本這顆叫「逃脫」，按下去是直接把 G 丟掉回營地，一毛都不留——
   下課鐘響學生順手一按，那節課打的全部消失。現在改成走跟時間到
   完全一樣的 endBattle() 流程，所以經驗、等級、成長點數、歷史紀錄
   都會寫進去。正式比賽仍然不開放（全班同步，中途跳出去回不來）。 */
export function escapeBattle() {
  if (!S.G) { gotoLobby(); return; }
  if (S.G.tutorial) { tutorialSkip(); return; }
  if (ME.practice) {
    if (S.G.over) return;                 // 已經在跑結算了，連按不要跑第二次
    show('btn-escape', false);          // 立刻收起來，避免結算動畫期間又被按
    toast('提早結算，這一場的成績照算', 2200);
    endBattle(true);                    // 跟時間到同一條路，只是動畫跳過
    return;
  }
  toast('比賽是全班同步的，中途離開就回不去了——要結束請找老師', 3200);
}
