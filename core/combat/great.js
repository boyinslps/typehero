/* 大劍的力量條（純函式，GDD §10.3）。已接進戰鬥（screens/battle-great.js；還沒有任何管道拿得到）：screens/battle.js 在「全對送出」後記下開始時間，
   輸入框空著按 Enter 時用 greatStop 算倍率；沒按就等 timeout 用 ×1。參數在 data/weapon-great.js。 */
import { GREAT } from '../../data/weapon-great.js';

/* 力量條的位置 0～1：左右來回（三角波），t＝出現後過了幾秒 */
/** @param {number} t @param {number} [period] @returns {number} */
export const greatPos = (t, period = GREAT.period) => { const x = ((Math.max(0, t) / period) % 1) * 2; return x <= 1 ? x : 2 - x; };
/* 位置落在哪一格 → [倍率, 顏色]；剛好壓線算右邊那格 */
/** @param {number} pos @param {Array<[number, number, string]>} [zones] @returns {[number, string]} */
export function greatZone(pos, zones = /** @type {Array<[number, number, string]>} */ (GREAT.zones)) {
  let acc = 0;
  for (const [w, mul, color] of zones) { acc += w; if (pos < acc) return [mul, color]; }
  const last = zones[zones.length - 1]; return [last[1], last[2]];
}
/* 按 Enter 停下：過了 timeout 就當沒按（×1） */
/** @param {number} t 出現後過了幾秒 @returns {number} */
export const greatStop = t => (t >= GREAT.timeout ? 1 : greatZone(greatPos(t))[0]);
/* 亂按（時間平均分布）的期望倍率，給模擬器用：就是各格「寬度×倍率」加起來 */
/** @param {Array<[number, number, string]>} [zones] @returns {number} */
export const greatAvg = (zones = /** @type {Array<[number, number, string]>} */ (GREAT.zones)) => zones.reduce((a, [w, m]) => a + w * m, 0);
/* 能不能換線：大劍不能閃避 */
/** @param {string} weaponBase @returns {boolean} */
export const canDodge = weaponBase => !(weaponBase === 'great' && GREAT.noDodge);
