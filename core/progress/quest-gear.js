/* 主線送的裝備（SPEC-GEAR-LOOP §3.3）：只有旗標 __NW_LOOT__ 開了才發（見 applyQuestReward），關著時照舊送圖紙。
   獎勵寫法（data/quests.js 的 reward.gear）：{ k, c }＝指定的一件；{ starter: 'self', c }＝自己的初心武器升成這個顏色；{ starter: 'others', c }＝另外三種初心武器。
   已經有同一件同顏色的就換成字元（BP_DUP_COINS），不重複送。 */
import { STARTERS } from '../../data/weapons.js';
import { BP_DUP_COINS } from '../../data/rewards.js';
import { addLoot } from '../gear/loot.js';
import { LV_BY_COLOR } from '../../data/gear-loot.js';

/**
 * @param {any} nw
 * @param {{ k?: string, starter?: 'self'|'others', c: string }[]} list
 * @returns {string[]}  實際送出的裝備鍵
 */
export function giveQuestGear(nw, list) {
  const want = [];
  for (const e of list || []) {
    if (e.k) want.push([e.k, e.c]);
    else if (e.starter === 'self' && nw.starter) want.push(['w_' + nw.starter, e.c]);
    else if (e.starter === 'others') Object.keys(STARTERS).filter(s => s !== nw.starter).forEach(s => want.push(['w_' + s, e.c]));
  }
  const given = [];
  for (const [k, c] of want) {
    if ((nw.gear || []).some(g => g.k === k && g.c === c)) { nw.coins += BP_DUP_COINS; continue; }
    const it = addLoot(nw, { k, c, lv: LV_BY_COLOR[c] || 1, r: 50 });
    if (it === 'full') nw.coins += BP_DUP_COINS; else given.push(k);
  }
  return given;
}
