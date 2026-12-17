import { MONSTERS } from '../../data/monsters.js'; import { REGIONS } from '../../data/regions.js';
import { v2On } from '../util/flags.js';
import { regionLv } from '../combat/monsters.js';
import { newStarLocked, zoneOpen } from '../progress/zones.js';
/**
 * @typedef {import('../save/types.js').NwSave} NwSave
 */

/**
 * @param {NwSave} nw
 * @param {number} [today]
 * @param {boolean} [on]
 * @returns {any[]}
 */
export function boardQuests(nw, today, on = v2On()) {
  const out = [];
  Object.entries(REGIONS).forEach(([rk, r]) => {
    if (r.wip) return;
    if (!zoneOpen(nw, rk)) { out.push({ id: 'lock:' + rk, locked: true, rk }); return; }
    r.mons.forEach(mk => { if (MONSTERS[mk] && MONSTERS[mk].wip) return;   // wip 魔物（batch-1 C 暫代）還沒開放，不上委託板
      const top = Math.min(5, (nw.zone[rk] || 0) + 1);
      for (let star = 1; star <= top; star++) out.push({ id: `${rk}:${mk}:${star}`, rk, mk, star, lv: regionLv(rk, star), done: (nw.zone[rk] || 0) >= star && (nw.dex[mk] || 0) > 0, wait: newStarLocked(nw, rk, star, today, on) });
    });
  });
  return out.sort((a, b) => (a.locked ? 1 : 0) - (b.locked ? 1 : 0) || (a.star || 9) - (b.star || 9) || (a.rk > b.rk ? 1 : -1));
}
