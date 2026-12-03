import { VILLAGE } from '../../data/village.js';
import { lvGateOn, stageOpen } from '../util/flags.js';
import { expTotal } from './hr.js';
/**
 * @typedef {import('../save/types.js').NwSave} NwSave
 */

/* nw.unl[id]：1＝解開了還沒慶祝、2＝慶祝過。一旦解開永不收回，所以等級被改回去、存檔被蓋都不會鎖回去 */
/**
 * @param {NwSave} nw
 * @param {string} id
 * @param {number|undefined} lv
 * @returns {boolean}
 */
export const lvOk = (nw, id, lv) => !lvGateOn() || !lv || (nw.hr || 1) >= lv || !!(nw.unl && nw.unl[id]);
/**
 * @param {NwSave} nw
 * @param {any} b
 * @returns {boolean}
 */
export const buildingOpen = (nw, b) => !!b.act && (!b.wip || stageOpen(b.wip)) && lvOk(nw, b.id, b.lv);
/* 🔒（等級不夠）跟「施工中」（段沒開）是兩回事：前者正常顏色加鎖頭，後者灰色斜紋 */
export const buildingLocked = (nw, b) => !!b.act && (!b.wip || stageOpen(b.wip)) && !lvOk(nw, b.id, b.lv);
/**
 * @returns {any[]}
 */
export const lvBuildings = () => VILLAGE.buildings.filter(b => b.lv);
/* 等級夠了、段有開、還沒記下來的建築記成「解開了還沒慶祝」，回傳這次新解開的清單。純函式只動 nw.unl */
/**
 * @param {NwSave} nw
 * @returns {string[]}
 */
export function syncUnlocks(nw) {
  const got = [];
  if (!lvGateOn()) return got;
  if (!nw.unl || typeof nw.unl !== 'object') nw.unl = {};
  for (const b of lvBuildings()) {
    if (!b.act || (b.wip && !stageOpen(b.wip)) || nw.unl[b.id] || (nw.hr || 1) < b.lv) continue;
    nw.unl[b.id] = 1; got.push(b.id);
  }
  return got;
}
/* 老師的信 `unl`：不用等級，直接解開。id＝建築 id 或 '*'（段有開的全部）；只動「段有開、有 act」的，施工中的不會因此打開 */
/**
 * @param {NwSave} nw
 * @param {string} id
 * @returns {string[]}
 */
export function grantUnlock(nw, id) {
  const got = [];
  if (!nw.unl || typeof nw.unl !== 'object') nw.unl = {};
  for (const b of lvBuildings()) {
    if (!b.act || (b.wip && !stageOpen(b.wip)) || (id !== '*' && id !== b.id) || nw.unl[b.id]) continue;
    nw.unl[b.id] = 1; got.push(b.id);
  }
  return got;
}
/* 還沒解開、最近的一棟（村莊等級條下面的「下一個」） */
/**
 * @param {NwSave} nw
 * @returns {{ b: any, need: number }|null}
 */
export function nextLock(nw) {
  const l = lvBuildings().filter(b => buildingLocked(nw, b)).sort((a, b) => a.lv - b.lv)[0];
  return l ? { b: l, need: Math.max(0, expTotal(l.lv) - expTotal(nw.hr || 1, nw.hrExp || 0)) } : null;
}
/* 教師頁學生卡：這個學生現在打得開的建築名稱（跟學生端同一個判斷） */
export const unlockedNames = nw => lvBuildings().filter(b => b.act && (!b.wip || stageOpen(b.wip)) && lvOk(nw, b.id, b.lv)).map(b => b.name);

/**
 * @param {any} b
 * @returns {number[]}
 */
export const doorTile = b => [b.x + 1, b.y + 3];
