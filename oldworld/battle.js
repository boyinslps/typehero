/* 戰鬥迴圈：倒數、出題、輸入、送出攻擊。 */
import { updateWpm, flashComboBreak, updateStats, drawMonster, hitMonster } from './battledraw.js';
import { paintSpecialState, paintGauge, paintZhuyinPad } from './battleui.js';
import { computeDamage, standardWords } from './combat.js';
import { endBattle } from './endbattle.js';
import { showSpecialBanner, playSlash, popDamage } from './fx.js';
import { gainExp } from './game.js';
import { hasAffix } from './monsters.js';
import { QUALITIES } from './profile.js';
import { renderQuestion, paintProgress, committedInput, judge, canon } from './questions.js';
import { ME, CFG, BANK, DEFAULT_BANK, S } from './state.js';
import { BALANCE, WEAPONS } from './tuning.js';
import { advanceTutorial } from './tutorial.js';
import { $, toast } from './ui.js';

export function remainingSec() {
  if (ME.practice) return Math.max(0, CFG.duration - (Date.now() - S.G.startedAt) / 1000);
  if (!S.ROUND.startAtMs) return S.ROUND.duration;
  const left = (S.ROUND.startAtMs + S.ROUND.duration * 1000 - Date.now()) / 1000;
  return Math.max(0, Math.min(S.ROUND.duration, left));     // 夾住，防止電腦時間不準
}

export function tick() {
  if (!S.G || S.G.over) return;
  const s = remainingSec();
  const m = Math.floor(s / 60), ss = Math.floor(s % 60);
  $('hdr-timer').textContent = `${m}:${String(ss).padStart(2, '0')}`;
  $('hdr-timer').style.color = s <= 30 ? '#ff6b81' : 'var(--gold)';
  updateWpm();
  tickAffixTimer();
  if (s <= 0) endBattle();
}

/* 深淵的「狂暴」詞條：這一隻有時限，數完還沒倒就自己跑掉。
   跑掉不給經驗、不算擊倒，但也不罰——就是白忙一場，換下一隻。 */
function tickAffixTimer() {
  const m = S.G && S.G.mon;
  const el = $('mon-timer');
  if (!m || !hasAffix(m, 'timed') || m.dead || !m.deadline) { if (el) el.textContent = ''; return; }
  const left = Math.max(0, (m.deadline - Date.now()) / 1000);
  if (el) {
    el.textContent = `⏱ ${left.toFixed(1)}s`;
    el.style.color = left <= 5 ? '#ff6b81' : BALANCE.affix.list.timed.color;
  }
  if (left <= 0) {
    m.dead = true;                       // 擋住這一幀之後的重複觸發
    showSpecialBanner('牠跑掉了…', false);
    S.G.combo = 0; flashComboBreak(); updateStats();
    S.G.mon = null;
    drawMonster();                       // 換下一隻，等級與經驗都不動
  }
}

function commonPool() {
  const key = `common_${S.G.quality}`;
  const p = (BANK[key] && BANK[key].length) ? BANK[key] : DEFAULT_BANK[key];
  return (p && p.length) ? p : [{ t: '題庫是空的', z: '- - - - -' }];
}
function drawFrom(pool, key) {
  let q, guard = 0;
  do { q = pool[Math.floor(Math.random() * pool.length)]; guard++; }
  while (pool.length > 1 && q.t === S.G.lastQ[key] && guard < 12);
  S.G.lastQ[key] = q.t;
  return q;
}

/* 法杖「詠唱」：題目來自它自己的題庫，而且依品質分三階。

   標點是一階一階教的，不是一次全上：
     精良　只出逗號，句子最短（11～14 字）
     史詩　才加句號、問號、驚嘆號、頓號（13～17 字）
     傳奇　才出上下引號與分號冒號，句子最長（14～31 字）
   普通階根本不會走到這裡（pickQuestion 的 beginner 分支擋掉了），
   所以還在找鍵位的孩子一個標點都不用打。

   題庫抽不到那一階（老師自己改題庫、整階刪光了）就退回全池，
   寧可出到難一點的句子，也不要卡在沒有題目可出。 */
const CHANT_TIER_OF_QUALITY = { normal: 'fine', fine: 'fine', epic: 'epic', legend: 'legend' };
function pickStaffChant() {
  const p = (BANK.special_staff && BANK.special_staff.length)
          ? BANK.special_staff : DEFAULT_BANK.special_staff;
  const tier = CHANT_TIER_OF_QUALITY[S.G.quality] || 'fine';
  const sub = p.filter(q => (q.tier || chantTierOf(q.t)) === tier);
  const q = drawFrom(sub.length ? sub : p, 'special_staff_' + tier);
  return { t: q.t, z: q.z, special: true };
}
/* 題目沒有標階（老師自己加的題目常常會忘）就依標點種類與長度判斷，
   規則跟 assets/banks/special_staff.json 裡寫的那一段一致。 */
export const CHANT_TIER_BY_NAME = { 精良: 'fine', 史詩: 'epic', 傳奇: 'legend',
                             fine: 'fine', epic: 'epic', legend: 'legend' };
const CHANT_QUOTE = /[「」『』（）《》]/;
const CHANT_HARD  = /[；：…—]/;
export function chantTierOf(t) {
  if (CHANT_QUOTE.test(t) || CHANT_HARD.test(t) || [...t].length >= 21) return 'legend';
  const punct = [...t].filter(c => /[，。、？！]/.test(c));
  if (punct.every(c => c === '，') && punct.length <= 2 && [...t].length <= 16) return 'fine';
  return 'epic';
}

/* 匕首「連環斬」：把一般題庫的幾個詞組串起來 */
function pickDaggerFlurry() {
  const p = commonPool();
  const picked = [];
  let chars = 0;
  for (let i = 0; i < 3 && picked.length < p.length; i++) {
    let q, guard = 0;
    do { q = p[Math.floor(Math.random() * p.length)]; guard++; }
    while (picked.some(x => x.t === q.t) && guard < 12);
    const len = [...q.t].length;
    // 已經有一個了、再串下去會太長，就到此為止
    if (picked.length && chars + len > S.BF.flurry.maxChars) break;
    picked.push(q); chars += len;
  }
  return {
    t: picked.map(q => q.t).join(''),
    z: picked.map(q => q.z).join(' '),
    special: true
  };
}

function pickQuestion() {
  S.G.qCount = (S.G.qCount || 0) + 1;
  const w = S.G.weapon;

  /* 新手教學：一律用最簡單的普通題庫；如果這一段是「示範特殊攻擊」，
     直接強制出詠唱／連環斬，不用等 qCount 湊到倍數——學生才不用打一堆
     陪襯題目。弓箭的特殊攻擊不是靠題目類型觸發（是爆擊條），所以弓箭
     沒有這個分支，交給 runTutorialBattleSegment() 事先把爆擊條催滿。 */
  if (S.G.tutorial) {
    if (S.G.tutForceSpecial) {
      if (w === 'staff')  return pickStaffChant();
      if (w === 'dagger') return pickDaggerFlurry();
    }
    const q = drawFrom(commonPool(), 'common_normal');
    return { t: q.t, z: q.z, special: false };
  }

  // 「普通」是給還在找鍵盤的孩子，長題一律不出，照常抽普通題就好
  const beginner = !!(QUALITIES[S.G.quality] && QUALITIES[S.G.quality].beginner);

  // 法杖：每 5 題來一次「詠唱」
  if (w === 'staff' && !beginner && S.G.qCount % S.BF.specialEvery === 0) return pickStaffChant();

  // 匕首：每 5 題來一次「連環斬」
  if (w === 'dagger' && S.G.qCount % S.BF.specialEvery === 0) return pickDaggerFlurry();

  // 其餘一律用共用題庫（弓箭的爆發靠爆擊條，不換題目）
  const q = drawFrom(commonPool(), `common_${S.G.quality}`);
  return { t: q.t, z: q.z, special: false };
}

export function nextQuestion() {
  if (!S.G || S.G.over) return;
  S.G.q = pickQuestion();
  S.G.units = renderQuestion(S.G.q, CFG.mode);
  S.G.qShownAt = Date.now();          // 匕首要用「這一題打多快」來算傷害
  paintSpecialState(S.G.q.special);
  paintGauge();
  $('type-input').value = '';
  S.IME_COMPOSING = false; S.IME_COMMITTED = '';
  paintZhuyinPad();
  $('type-input').focus();
}

export function onInput() {
  if (!S.G || S.G.over || !S.G.units.length) return;
  paintZhuyinPad();                    // 鍵盤輔助照樣走，它只說「下一個按哪裡」
  // 神射手模式看不到自己打錯，送出才知道結果
  if (S.G.weapon === 'bow' && S.G.sharpLeft > 0) return;
  paintProgress(S.G.units, committedInput());
}

export function submitAttack() {
  if (!S.G || S.G.over || !S.G.units.length) return;
  const val = $('type-input').value;
  if (!val.trim()) { toast('先打字再送出攻擊'); return; }

  const res = judge(S.G.units, val);
  const secs = Math.max(0.6, (Date.now() - (S.G.qShownAt || Date.now())) / 1000);
  const cps  = S.G.units.length / secs;               // 這一題的每秒字數
  const sharp = S.G.weapon === 'bow' && S.G.sharpLeft > 0;
  const effCombo = res.perfect ? S.G.combo + 1 : 0;    // 這一下算進去的連擊數（含這下）
  /* 天賦要看的那幾個狀態：
     highAcc   這一場到目前為止的正確率（【心無旁騖】的條件）
     echoLeft  詠唱成功後還剩幾題吃 +50%（【餘韻】）
     afterimage 上三題是不是連續全對（【殘影】，這一題才翻倍） */
  const accSoFar = S.G.typedChars ? S.G.correctChars / S.G.typedChars : 1;
  /* 新手教學時 BF 就是 BALANCE 本人，沒有 tal（不吃天賦），
     直接讀 BF.tal.xxx 會丟錯，整個攻擊送不出去。 */
  const T = S.BF.tal || {};
  const afterimage = !!(T.afterimage && S.G.perfectStreak >= 3);
  let { dmg, bonus, kind, note, banner } =
    computeDamage(S.G.weapon, S.G.quality, res, effCombo, {
      special: !!S.G.q.special, sharp, cps, lv: S.G.lv,
      highAcc: accSoFar >= 0.95, echoLeft: S.G.echoLeft || 0, afterimage
    });
  if (afterimage) { note = note ? note + '　殘影 ×2' : '殘影 ×2'; S.G.perfectStreak = 0; }

  /* 深淵詞條：只在 LV26 以後的深淵怪身上生效（BALANCE.affix）。
     這裡只動「這一下打進去多少」，不動 wpm／正確率的統計，
     所以詞條不會污染戰績分與班級排行。 */
  if (S.G.mon && S.G.mon.affixes && S.G.mon.affixes.length) {
    S.G.mon.hitsTaken = (S.G.mon.hitsTaken || 0) + 1;
    if (hasAffix(S.G.mon, 'flawless') && !res.perfect) {
      dmg = 0; bonus = 0; kind = 'blocked';
      note = '結界擋下來了'; banner = '要全對才打得進去！';
    } else if (hasAffix(S.G.mon, 'armored') && S.G.mon.hitsTaken <= BALANCE.affix.list.armored.hits) {
      dmg = Math.round(dmg * BALANCE.affix.list.armored.cut);
      bonus = Math.round(bonus * BALANCE.affix.list.armored.cut);
      note = '重甲擋掉一半';
    }
  }

  S.G.attacks++;
  S.G.typedChars  += res.total;
  S.G.correctChars += res.correct;
  S.G.wrongChars  += res.wrong;
  S.G.damage += dmg;

  /* 天賦狀態更新（要在傷害算完之後，這一題才不會吃到自己造成的狀態） */
  S.G.perfectStreak = res.perfect ? (S.G.perfectStreak || 0) + 1 : 0;
  if (S.G.echoLeft > 0) S.G.echoLeft--;                       // 【餘韻】倒數
  if (T.echo && S.G.q.special && S.G.weapon === 'staff' && res.perfect) {
    S.G.echoLeft = T.echo;                            // 詠唱成功，接下來幾題加成
  }
  S.G.byWeapon[S.G.weapon] += dmg;

  // 正確的部分才算進字數（WPM 用）
  let okText = '';
  const typed = [...val];
  S.G.units.forEach((u, i) => { if (typed[i] !== undefined && canon(typed[i]) === canon(u.want)) okText += u.want; });
  S.G.words += standardWords(okText);

  // 經驗值：每個正確字（乘品質權重）、整題全對、每幾連擊一次里程碑
  let exp = res.correct * BALANCE.exp.perChar * QUALITIES[S.G.quality].expW;
  if (res.perfect) exp += BALANCE.exp.perfectBonus;
  if (res.perfect && effCombo % S.BF.combo.expBonusEvery === 0) exp += S.BF.combo.expBonus;
  gainExp(Math.round(exp));

  const brokeCombo = !res.perfect && S.G.combo >= S.BF.combo.from;
  if (res.perfect) { S.G.combo = effCombo; S.G.perfect++; S.G.maxCombo = Math.max(S.G.maxCombo, S.G.combo); }
  else S.G.combo = 0;

  // 弓箭：打對累積爆擊條，集滿進入神射手模式
  if (S.G.weapon === 'bow') {
    if (sharp) { S.G.sharpLeft--; S.G.sharpUsed++; }
    else {
      S.G.gauge += res.accuracy * S.BF.gaugePerHit;
      if (S.G.gauge >= 100) { S.G.gauge = 0; S.G.sharpLeft = S.BF.sharpShots; showSpecialBanner(WEAPONS.bow.special.hit, true); }
    }
    paintGauge();
  }

  playSlash(S.G.weapon, !!S.G.q.special || sharp);
  if (banner) showSpecialBanner(banner, res.perfect || kind === 'combo');
  popDamage(dmg, kind, note, bonus);
  if (S.G.q.special) { S.G.specialTried++; if (res.perfect) S.G.specialHit++; }
  hitMonster(dmg);
  updateStats();
  if (brokeCombo) flashComboBreak();

  if (S.G.tutorial) {
    S.G.tutSegRemaining--;
    if (S.G.tutSegRemaining <= 0) {
      // 這一段打完了：立刻鎖住輸入框、擋掉重複送出（Enter 連按），
      // 跟 endBattle() 的作法一樣，晚一點才真的推進腳本（可能是下一張說明卡，
      // 也可能直接是教學結束），視覺上留一點停頓再跳，不會太突兀。
      S.G.over = true;
      $('type-input').disabled = true;
      S.G.tutForceSpecial = false;
      setTimeout(advanceTutorial, 500);
    } else {
      setTimeout(nextQuestion, 130);
    }
  } else {
    setTimeout(nextQuestion, 130);
  }
}

export function skipQuestion() {
  if (!S.G || S.G.over) return;
  if (S.G.combo >= S.BF.combo.from) flashComboBreak();
  S.G.combo = 0;
  updateStats();
  if (S.G.tutorial) {
    // 教學不給跳過（本來就很短，跳過反而量不到速度），當作沒按
    return;
  }
  nextQuestion();
}
