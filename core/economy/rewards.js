import { BUG_COINS, LESSON_COINS, LESSON_COINS_FLOW } from '../../data/rewards.js';
import { NW_V2 } from '../util/flags.js';
/**
 * @typedef {import('../save/types.js').NwSave} NwSave
 * @typedef {import('../save/types.js').DayLedger} DayLedger
 */

/* 字元照嚴重度給：小 1×、中 2×、大 3×（老師 2026-11-23 決定）。前 BUG_REWARD_MAX 個被確認的回報才有 */
/**
 * @param {any} sev
 * @returns {number}
 */
export const bugCoins = sev => BUG_COINS * Math.min(3, Math.max(1, Math.floor(+sev) || 1));
/**
 * @param {string} id
 * @returns {number}
 */
export const lessonCoins = id => (id === 'flow' ? LESSON_COINS_FLOW : LESSON_COINS);
/* 輸／逃走／撤退的獎勵比例＝0.3u ＋ 0.7·f·min(1, 2u)（v2.3 §1.2）。u＝有在打字的秒數 ÷ max(這場秒數, uFloor 300)：
   分母不能太小，5 分鐘就倒下或下課撤退的人只要一直在打，u 就接近 1；也不能用固定 600，否則這些人會被罰。
   f＝打掉的血比例（流派打掉的只算一半，所以呼叫端傳的是已經折過的 f）；贏＝1。打 4 題就站著不動的人 live 只有幾十秒，u 很小，保底和進度都打折 */
/**
 * @param {boolean} win
 * @param {number} live
 * @param {number} secs
 * @param {number} f
 * @returns {number}
 */
export function rewardRatio(win, live, secs, f) {
  if (win) return 1;
  const u = Math.max(0, Math.min(1, (+live || 0) / Math.max(+secs || 0, NW_V2.uFloor))), ff = Math.max(0, Math.min(1, +f || 0));
  return NW_V2.failBase * u + (1 - NW_V2.failBase) * ff * Math.min(1, 2 * u);
}
/* 一天的帳（nw.day＝{ d: twDay, n: 今天第幾場有效的, work: 今天已拿幾個勤勞, st: 今天開了幾個新星級, ws: 勤勞累積的秒數（不滿 10 分鐘的零頭） }）。
   第 5 場起材料減半、沒有 ⚡、也不再累積勤勞（§2.4：回家一直刷擋這條）；勤勞只算「有在打字的秒數」，所以掛機 10 分鐘＝0。
   純函式：回新的 day 與這場的結果，不改傳進來的物件 */
/**
 * @param {any} prev
 * @param {number} d
 * @param {any} o
 * @returns {{ day: DayLedger, full: boolean, fast: boolean, work: number }}
 */
export function dayStep(prev, d, o) {
  const p = prev && typeof prev === 'object' ? prev : {}, same = p.d === d;
  const day = { d, n: same ? (+p.n || 0) : 0, work: same ? (+p.work || 0) : 0, st: same ? (+p.st || 0) : 0, ws: Math.max(0, Math.min(NW_V2.workEvery - 1, +p.ws || 0)) };
  day.n++;
  if (o.newStar) day.st++;   // 今天開了一個新星級（贏了比自己最高紀錄更高的一星）
  const full = day.n <= NW_V2.dayFull;
  let fast = false, work = 0;
  if (full) {
    fast = !!o.fastWin;
    day.ws += Math.max(0, +o.live || 0);
    const k = Math.floor(day.ws / NW_V2.workEvery);
    day.ws -= k * NW_V2.workEvery;
    work = Math.max(0, Math.min(k, NW_V2.workMax - day.work)); day.work += work;
    if (day.work >= NW_V2.workMax) day.ws = 0;
  }
  return { day, full, fast, work };
}
/**
 * @param {number} lv
 * @param {boolean} win
 * @returns {number}
 */
export const huntExp = (lv, win) => Math.round((20 + 3 * lv) * (win ? 1 : 0.5));
export const huntCoins = (lv, win) => Math.round((20 + 6 * lv) * (win ? 1 : 0.5));
/* 給改名卡（新手禮包、發獎共用）：改名卡存在 nw.items.renameCard（整數張數）。
   回傳新的 items 物件，呼叫端自己放回 nw.items 再存檔（不刪鍵、不會有 undefined，merge 寫入安全） */
/**
 * @param {NwSave|null|undefined} nw
 * @param {number} [n]
 * @returns {Record<string, number>}
 */
export function giveRenameCard(nw, n = 1) {
  const k = Math.max(0, Math.min(99, Math.floor(+n) || 0));
  return Object.assign({}, nw && nw.items, { renameCard: Math.min(99, ((nw && nw.items && nw.items.renameCard) | 0) + k) });
}
