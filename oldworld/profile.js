/* 武器順序、四階品質與解鎖、新世界稱號小標，以及「最高等級」這類從歷史算出來的小工具。 */
import { PX } from '../pixel.js';
import { ME, S } from './state.js';
import { BALANCE } from './tuning.js';
import { escHtml, $ } from './ui.js';
import { titleFxWrap } from '../art/title-fx.js';
import { titleFxOfText } from '../core/progress/title-fx.js';
export const WEAPON_ORDER = ['staff','bow','dagger'];

/* ── 品質 ─────────────────────────────────────────────── */
/* 四階武器品質。倍率照原本三階往上接：精良 2.0／史詩 2.9／傳奇 4.2 沒動，
   只在最下面補一階「普通」給還在找鍵盤的孩子，題目是最常用的簡單兩字詞，
   而且只有這一階會出現注音鍵盤輔助（該按的鍵會亮）。
   chars：這一階題庫平均字數，血量公式的長題補正要用（見 BALANCE.hp.lenPow）。
   expW：經驗值權重＝mult/1.5。血量公式把品質倍率抵銷掉了（見 docs/BALANCE.md §3），
         所以「打同樣字數、品質越高升級越快」是選高品質唯一的硬獎勵。 */
export const QUALITIES = {
  normal: { key:'normal', name:'普通', mult:1.5, chars:2.0, expW:1.000, cls:'q-normal', color:'#8fd14f',
            beginner:true,
            desc:'最常用的簡單詞，畫面下方會出現注音鍵盤，該按哪幾個鍵會亮起來。' },
  fine:   { key:'fine',   name:'精良', mult:2.0, chars:2.0, expW:1.333, cls:'q-fine',   color:'#c9c6db',
            desc:'兩個字的一般詞語，字認得就打得出來。沒有鍵盤輔助了，靠自己找鍵。' },
  epic:   { key:'epic',   name:'史詩', mult:2.9, chars:3.5, expW:1.933, cls:'q-epic',   color:'#5fb8ff',
            desc:'題目變長、出現形近字與成語。單題傷害是精良的 1.45 倍。' },
  legend: { key:'legend', name:'傳奇', mult:4.2, chars:8.0, expW:2.800, cls:'q-legend', color:'#ffb340',
            desc:'最長最難的整句。打對一題抵好幾題精良。' }
};
export const QUALITY_ORDER = ['normal','fine','epic','legend'];

/* ══════════════════════════════════════════════════════════════
   難度鎖
   高一階的品質要先「歷史最高到達等級」達標才選得到（門檻見 BALANCE.unlockLevel）。
   舊版看的是「單場擊倒幾隻」，但新版人人都能擊倒 4 隻以上，那個門檻已經失效，
   改看等級——它同時反映速度與正確率，是最公平的門票。
   ══════════════════════════════════════════════════════════════ */

/* 目前這位學生的歷史紀錄（登入時撈、每場打完更新），難度鎖看的就是它 */

export const NW_TITLE_BY_ID = {};
export const NW_TITLEN_BY_ID = {};
export function nwTitleChip(t, n) {
  return t ? ` <span style="display:inline-block;font-size:12px;font-weight:900;padding:1px 7px 1px 4px;border:2px solid var(--gold);color:var(--gold);border-radius:4px;vertical-align:middle">${PX.badge(Math.min(3, Math.max(1, n || 1)), 1)} ${titleFxWrap(titleFxOfText(t, n), escHtml(t), t)}</span>` : '';
}
export function paintWho() {
  if (!ME.name) return;
  $('lobby-who').innerHTML = `<div class="font-black text-2xl">${escHtml(ME.className)}　${escHtml(String(ME.seat))}號　${escHtml(ME.name)}${nwTitleChip(NW_TITLE_BY_ID[ME.docId], NW_TITLEN_BY_ID[ME.docId])}</div>`;
}
export function setNwTitle(t, n) { if (!ME.docId) return; NW_TITLE_BY_ID[ME.docId] = t; NW_TITLEN_BY_ID[ME.docId] = n; paintWho(); }
/* 舊紀錄沒有 bestLevel 這個欄位時，用 bestKills 粗略換算（×2），
   不然老學生會在改版那天突然什麼都解鎖不了 */
export const myBestLevel = () =>
  (S.MY_HIST && S.MY_HIST.bestLevel) || ((S.MY_HIST && S.MY_HIST.bestKills) || 0) * 2;
export const qualityUnlocked = (key, level = myBestLevel()) =>
  level >= (BALANCE.unlockLevel[key] || 0);

/* 鎖著的時候要跟學生說怎麼開 */
export function qualityLockHint(key) {
  const need = BALANCE.unlockLevel[key] || 0;
  const now  = myBestLevel();
  return `到達 LV ${need} 才會解鎖（你目前最高 LV ${now}）`;
}

/* 最高可以選到哪一階 */
export function topUnlockedQuality() {
  let top = QUALITY_ORDER[0];
  for (const k of QUALITY_ORDER) if (qualityUnlocked(k)) top = k;
  return top;
}
