/* 一場戰鬥的狀態、經驗與升級橫幅。 */
import { fireConfetti } from '../svc/lazy.js';
import { checkUnlock } from './battledraw.js';
import { LOADOUT } from './loadout.js';
import { S } from './state.js';
import { BALANCE } from './tuning.js';
import { setTxt, $, show } from './ui.js';

/* 本場戰鬥
   opts.tier：這一場走哪一條難度曲線（'A'~'D'，見 BALANCE.tier）
   opts.tutorial：true 表示這是新手教學的暖身戰鬥，不計入排行也不寫 damage */

export function freshGame(opts = {}) {
  return {
    weapon: LOADOUT.weapon, quality: LOADOUT.quality,
    damage: 0, combo: 0, maxCombo: 0, perfect: 0, attacks: 0,
    qCount: 0, specialTried: 0, specialHit: 0, gauge: 0, sharpLeft: 0, sharpUsed: 0,
    correctChars: 0, typedChars: 0, wrongChars: 0, words: 0,
    byWeapon: { staff: 0, bow: 0, dagger: 0 },
    lv: 1, exp: 0, maxLv: 1, kills: 0,
    tier: BALANCE.tier[opts.tier] ? opts.tier : BALANCE.tierDefault,
    mon: null,
    q: null, units: [], lastQ: {}, startedAt: 0, timer: null, over: false,
    unlockShown: {},                // 這一場已經跳過解鎖橫幅的品質
    perfectStreak: 0, echoLeft: 0,  // 天賦【殘影】【餘韻】用的狀態
    growthGained: null,
    tutorial: !!opts.tutorial
  };
}

/* ══════════════════════════════════════════════════════════════
   局內等級與經驗條
   每場從 LV1 重來，經驗來源與升級需求見 BALANCE.exp（docs/BALANCE.md §5）。
   ══════════════════════════════════════════════════════════════ */
const expNeed = lv => {
  const e = BALANCE.exp;
  return e.needBase + e.needStep * (lv - 1) + e.needQuad * (lv - 1) * (lv - 1);
};

export function gainExp(n) {
  if (!S.G || !(n > 0)) return;
  S.G.exp += n;
  let leveled = false;
  while (S.G.exp >= expNeed(S.G.lv)) {
    S.G.exp -= expNeed(S.G.lv);
    S.G.lv++;
    S.G.maxLv = Math.max(S.G.maxLv, S.G.lv);
    leveled = true;
  }
  paintExpBar();
  if (leveled) {
    checkUnlock();                  // 可能剛好把下一階品質打開
    if (!S.G.tutorial) showLevelUp(S.G.lv);
  }
}

export function paintExpBar() {
  if (!S.G) return;
  setTxt('lv-badge', 'LV ' + S.G.lv);
  const need = expNeed(S.G.lv);
  const pct = Math.max(0, Math.min(100, S.G.exp / need * 100));
  const fill = $('lvbar-fill');
  if (fill) fill.style.width = pct + '%';
  setTxt('lvbar-text', `${Math.floor(S.G.exp)} / ${need}`);
}

/* 升級橫幅跟解鎖橫幅共用同一個位置，解鎖優先、升級排隊晚 1.8 秒再跳，
   避免兩個金色／紫色橫幅疊在一起看不清楚 */

function showLevelUp(lv) {
  const el = $('levelup-banner');
  if (!el) return;
  const delay = Math.max(0, S._bannerBusyUntil - Date.now());
  clearTimeout(showLevelUp._t);
  showLevelUp._t = setTimeout(() => {
    setTxt('levelup-title', `LV ${lv}！`);
    setTxt('levelup-sub', `攻擊力 +${Math.round(BALANCE.atkPerLv * 100)}%`);
    show('levelup-banner', true);
    el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
    fireConfetti({ particleCount: 30, spread: 55, origin: { y: .25 },
                 colors: ['#f5c451', '#ffe29a', '#ffffff'] });
    clearTimeout(showLevelUp._hide);
    showLevelUp._hide = setTimeout(() => show('levelup-banner', false), 2000);
  }, delay);
}

/* 連續擊倒兩隻以上時跳一下「連鎖擊倒 ×N」 */
export function showChainKill(n) {
  const el = $('chainkill-banner');
  if (!el || n < 2) return;
  el.textContent = `連鎖擊倒 ×${n}`;
  show('chainkill-banner', true);
  el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
  clearTimeout(showChainKill._t);
  showChainKill._t = setTimeout(() => show('chainkill-banner', false), 1800);
}
