/* 強化要用的材料（SPEC-GEAR-LOOP §4）：「那隻魔物的材料」——+1～+4 用普通材料（第 1 種）、+5 節點用稀有一點的（第 2 種）。
   只有旗標 __NW_LOOT__ 開了才用；關著回 null＝照舊「同色以上任意材料」。沒有魔物的裝備（初心武器、布套、老師送的）也回 null。
   回傳形狀跟 materials.js 的 pickAny 一樣（ok／use／need／have／short／cand），另外多 label（畫面上的名字）；cand 空＝沒有「換成別種」可選。 */
import { MONSTERS } from '../../data/monsters.js';
import { MAT_INFO } from '../../data/mats.js';
import { LOOT_TABLE } from './loot-table.js';
import { lootOn } from './formula.js';

/**
 * @param {any} nw
 * @param {{ k: string, p: number }} it
 * @param {number} n  要幾個
 * @returns {{ ok: boolean, use: Record<string, number>, need: number, have: number, short: number, cand: any[], label: string } | null}
 */
export function upMaterial(nw, it, n) {
  const d = lootOn() ? LOOT_TABLE[it.k] : null, m = d && MONSTERS[d.mk], drop = m && m.drops && (m.drops[it.p === 4 ? 1 : 0] || m.drops[0]);
  if (!drop) return null;
  const id = drop[0], have = (nw.mats && nw.mats[id]) || 0;
  return { ok: have >= n, use: have > 0 ? { [id]: Math.min(have, n) } : {}, need: n, have, short: Math.max(0, n - have), cand: [], label: (MAT_INFO[id] || [id])[0] };
}
