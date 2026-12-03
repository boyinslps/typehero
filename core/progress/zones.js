import { REGIONS } from '../../data/regions.js';
import { NW_V2, v2On } from '../util/flags.js';
/**
 * @typedef {import('../save/types.js').NwSave} NwSave
 */

/**
 * @param {NwSave} nw
 * @param {string} rk
 * @returns {boolean}
 */
export function zoneOpen(nw, rk) {
  const r = REGIONS[rk];
  if (!r || r.wip) return false;
  if (!r.needs) return true;
  return (nw.zone[r.needs] || 0) >= 5;
}
/**
 * @param {NwSave} nw
 * @param {string} rk
 * @param {number} star
 * @returns {boolean}
 */
export const starOpen = (nw, rk, star) => star <= 1 || (nw.zone[rk] || 0) >= star - 1;

/* V2：一天最多開 1 個新星級（§2.6）。「新星級」＝比這個區域最高紀錄更高的那一星；已經打贏過的星級隨時可以重打。
   d＝今天（twDay）。今天已經開過了，新的那一星就寫「明天再來」 */
/**
 * @param {NwSave} nw
 * @param {string} rk
 * @param {number} star
 * @param {number|null|undefined} d
 * @param {boolean} [on]
 * @returns {boolean}
 */
export const newStarLocked = (nw, rk, star, d, on = v2On()) => !!on && d != null && star > (nw.zone[rk] || 0) && !!nw.day && nw.day.d === d && (nw.day.st || 0) >= NW_V2.starsPerDay;
