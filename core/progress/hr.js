import { HR_MAX } from '../../data/balance.js';
/**
 * @typedef {import('../save/types.js').NwSave} NwSave
 */

/**
 * @param {number} hr
 * @returns {number}
 */
export const hrNeed = hr => 20 + 15 * (hr - 1);
/**
 * @param {NwSave} nw
 * @param {number} exp
 * @returns {number}
 */
export function addHrExp(nw, exp) {
  let ups = 0;
  nw.hrExp += exp;
  while (nw.hr < HR_MAX && nw.hrExp >= hrNeed(nw.hr)) {
    nw.hrExp -= hrNeed(nw.hr); nw.hr++; nw.stars++; ups++;
  }
  if (nw.hr >= HR_MAX) nw.hrExp = 0;
  return ups;
}
/**
 * @param {number} hr
 * @param {number} [exp]
 * @returns {number}
 */
export const expTotal = (hr, exp = 0) => { let t = exp; for (let l = 1; l < hr; l++) t += hrNeed(l); return t; };
