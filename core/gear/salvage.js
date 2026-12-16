/* 拆解（SPEC-GEAR-LOOP §5）：把不要的裝備換成「那隻魔物的材料」加字元，騰出背包位子。純函式。
   數字是 BALANCE-GEAR-LOOP §8-6 的起點（1＋品質個材料、15＋15×品質字元，品質＝灰 0…橙 4、金 5），「退多少」老師還沒決定，要調只改這兩個常數。
   材料：掉牠的魔物（掉落裝備表的 mk）的第 1 種（灰色、最常見）材料；沒有魔物的裝備（初心武器、布套、老師送的）只退字元。
   正在穿的不能拆（呼叫端也要擋，這裡再擋一次）。還沒有畫面（鐵匠鋪的拆解分頁等老師決定與旗標 __NW_LOOT__ 開了才做）。 */
import { GEAR_COLORS } from '../../data/gear.js';
import { MONSTERS } from '../../data/monsters.js';
import { LOOT_TABLE } from './loot.js'; import { ustSalvage } from './ust.js';
/** @typedef {import('../save/types.js').NwSave} NwSave */

export const SALVAGE_MATS_BASE = 1, SALVAGE_COINS_BASE = 15, SALVAGE_COINS_PER = 15;

/**
 * 拆這一件能拿到什麼。
 * @param {{ k: string, c: string }} it
 * @returns {{ mats: Record<string, number>, coins: number }}
 */
export function salvageGain(it) {
  const q = Math.max(0, GEAR_COLORS.indexOf(it.c)), d = LOOT_TABLE[it.k], m = d && MONSTERS[d.mk], first = m && m.drops && m.drops[0];
  return { mats: Object.assign(first ? { [first[0]]: SALVAGE_MATS_BASE + q } : {}, ustSalvage(it.c)), coins: SALVAGE_COINS_BASE + SALVAGE_COINS_PER * q };   // 綠色以上多一顆低一階的強化石
}
/**
 * 拆掉幾件：加材料與字元、從背包拿掉。穿著的、不存在的 id 略過。
 * @param {NwSave} nw
 * @param {string[]} ids
 * @returns {{ done: string[], skipped: string[], mats: Record<string, number>, coins: number }}
 */
export function doSalvage(nw, ids) {
  const worn = new Set(Object.values(nw.eq || {}).filter(Boolean)), out = { done: [], skipped: [], mats: {}, coins: 0 };
  for (const id of new Set(ids)) {
    const i = nw.gear.findIndex(g => g.id === id);
    if (i < 0 || worn.has(id) || nw.gear[i].s) { out.skipped.push(id); continue; }   // s＝初心武器，換不回來
    const g = nw.gear.splice(i, 1)[0], r = salvageGain(g);
    for (const [k, n] of Object.entries(r.mats)) { nw.mats[k] = (nw.mats[k] || 0) + n; out.mats[k] = (out.mats[k] || 0) + n; }
    nw.coins += r.coins; out.coins += r.coins; out.done.push(id);
  }
  return out;
}
