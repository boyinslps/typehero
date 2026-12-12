import { GEAR_MAX_P, GEAR_SLOTS } from '../../data/gear.js'; import { lootOn } from '../gear/formula.js';
import { MONSTERS } from '../../data/monsters.js';
import { MAIN_QUEST_ROWS, TESTER_MISSION_ROWS } from '../../data/quests.js'; import { S3B } from '../../data/stage-3b.js'; import { ROWS_3B, FN_3B } from '../../data/quests-3b.js';
import { REGIONS } from '../../data/regions.js';
import { VILLAGE } from '../../data/village.js';
import { eliteOn, stageOpen } from '../util/flags.js';
import { twDay } from '../util/time.js';
import { equippedItem } from '../gear/items.js';
import { attacksOn, regionLv } from '../combat/monsters.js';
import { huntExp } from '../economy/rewards.js';
import { expTotal, hrNeed } from './hr.js';
import { buildingOpen } from './unlocks.js';
import { newStarLocked, starOpen, zoneOpen } from './zones.js';
/**
 * @typedef {import('../save/types.js').NwSave} NwSave
 */
/* unlockTarget 的 now 預設值＝原本直接呼叫的 Date.now()，輸出不變；測試可傳固定時間 */

/* 資料欄位在 data/quests.js；這裡只留要讀存檔的判斷函式，以 id 對上 */
const TESTER_FN = {
  m_dodge: { test: n => (n.dex.coo || 0) > 0 },
  m_defend: { test: n => (n.dex.frog || 0) > 0 },
  m_attack: { test: n => (n.dex.shroom || 0) > 0 },
  m_school: { test: n => !!(n.tut && n.tut.dodge && n.tut.defend && n.tut.attack) },
  m_fb: { test: n => Object.values(n.fb || {}).filter(v => v === 1).length >= 3 },
  m_bug1: { test: n => (n.bugs || 0) >= 1 },
  m_bug5: { test: n => (n.bugs || 0) >= 5 }
};
export const TESTER_MISSIONS = TESTER_MISSION_ROWS.map(r => Object.assign({}, r, TESTER_FN[r.id]));
/**
 * @param {NwSave} nw
 * @returns {any[]}
 */
export function checkMissions(nw) {
  const got = [];
  for (const m of TESTER_MISSIONS) if (!nw.tm[m.id] && m.test(nw)) { nw.tm[m.id] = 1; nw.coins += m.coins; got.push(m); }
  return got;
}
/* ── 解鎖任務（docs/SPEC-UNLOCK-ROUTE.md B）：等級不夠時任務自己變成「打倒 N 隻」。
   完成條件永遠是「等級到了（或老師解開）」；畫面上的「打倒 N 隻」只是告訴孩子要做什麼，打什麼都算經驗，所以一定解得開 ── */
const bldOf = id => VILLAGE.buildings.find(b => b.id === id);
/**
 * @param {NwSave} nw
 * @param {any} q
 * @returns {string}
 */
export const qText = (nw, q) => (q.tOf ? q.tOf(nw) : q.t);
/* 補經驗目標：①借下一個主線任務的目標（現在打得到才借），往主線前進＝補經驗；②否則最新開放區域裡自己打贏過的最高星（不指定魔物）。
   數量只會變少：缺口只減不增、換到更高星每場經驗變多；一次最多叫他打 3 隻 */
/**
 * @param {NwSave} nw
 * @param {any} q
 * @param {number} [now]
 * @returns {any}
 */
export function unlockTarget(nw, q, now = Date.now()) {
  const L = q.lv, D = expTotal(L) - expTotal(nw.hr || 1, nw.hrExp || 0), d = twDay(now);
  const done = (nw.quest && nw.quest.done) || [];
  /** @type {any} */
  let t = null;
  const nx = MAIN_QUESTS.slice(MAIN_QUESTS.indexOf(q) + 1).find(m => !done.includes(m.id) && m.target && !(m.hold && m.hold(nw)));
  if (nx) {
    const star = nx.target.star || 1, rks = nx.target.rk ? [nx.target.rk] : Object.keys(REGIONS).filter(r => !REGIONS[r].wip && REGIONS[r].mons.includes(nx.target.mk));
    const rk = rks.find(r => zoneOpen(nw, r) && starOpen(nw, r, star) && !newStarLocked(nw, r, star, d));
    if (rk) t = { rk, mk: nx.target.mk, star, path: false };
  }
  if (!t) {
    const rk = Object.keys(REGIONS).filter(r => zoneOpen(nw, r)).pop() || 'grass';
    t = { rk, mk: undefined, star: Math.max(1, (nw.zone && nw.zone[rk]) || 0), path: true };
  }
  const e = huntExp(regionLv(t.rk, t.star), true);
  t.n = Math.max(1, Math.min(3, Math.ceil(Math.max(0, D) / e)));
  t.X = t.mk ? MONSTERS[t.mk].name.replace(/（.*?）/g, '') :   // 名字可能帶括號備註，念起來很長
    `${REGIONS[t.rk].name} ★${t.star} 的魔物`;
  return t;
}
function unlockQuest(id, bid, lv, stage, ch) {
  const q = {
    id, ch, unlock: bid, lv, hold: nw => !stageOpen(stage),
    /* 建築名稱用 getter 現查：VILLAGE 在這個檔案比 MAIN_QUESTS 晚宣告，建立任務時還讀不到 */
    get t() { return `讓${bldOf(bid).name}開張`; },
    get hint() { return `${bldOf(bid).name}要獵人等級 ${lv}。到委託板找有 📌 的單子；打更高星的經驗更多，打幾隻就會少幾隻。`; },
    get rewardText() { return `${bldOf(bid).name}開張`; }, reward: {},
    tOf: nw => { const g = unlockTarget(nw, q); return `再打倒 ${g.n} 隻${g.X}，${bldOf(bid).name}就開張！`; },
    targetOf: nw => unlockTarget(nw, q),
    prog: nw => { const need = hrNeed(lv - 1); return `經驗 ${Math.max(0, Math.min(need, expTotal(nw.hr || 1, nw.hrExp || 0) - expTotal(lv - 1)))}／${need}`; },
    test: nw => buildingOpen(nw, bldOf(bid))
  };
  return q;
}
const greenSlots = nw => GEAR_SLOTS.filter(([k]) => { const it = equippedItem(nw, k); return !!it && (it.c === 'green' || it.c === 'blue'); }).length;
/* 資料欄位（文字、獎勵、目標）在 data/quests.js；這裡只留要讀存檔的判斷（test／hold／prog），以 id 對上。unlock 那幾列由 unlockQuest 產生 */
const MAIN_FN = {
  '1-0': { test: nw => !!nw.starter },
  '1-0a': { test: nw => !!(nw.tut && nw.tut.dodge && nw.tut.defend && nw.tut.attack) },
  '1-1': { test: nw => (nw.dex.frog || 0) > 0 },
  '1-5': { hold: nw => lootOn() || !buildingOpen(nw, bldOf('forge')), test: nw => ((nw.forge && nw.forge.made) || 0) >= 1 },
  '1-2': { test: nw => (nw.dex.coo || 0) > 0 },
  '1-3': { hold: () => !attacksOn(), test: nw => nw.stat.dodgeOk >= 5 && nw.stat.defOk >= 5, prog: nw => `閃避 ${Math.min(5, nw.stat.dodgeOk)}/5　防禦 ${Math.min(5, nw.stat.defOk)}/5` },
  '1-4': { test: nw => (nw.zone.grass || 0) >= 3 },
  '1-6': { hold: nw => !buildingOpen(nw, bldOf('forge')), test: nw => ((nw.forge && nw.forge.ups) || 0) >= 1 },
  '1-7': { test: nw => (nw.zone.grass || 0) >= 5 },
  '2-1': { test: nw => (nw.zone.forest || 0) >= 1 },
  '2-2': { test: nw => [2, 3, 4, 5].some(k => (nw.fastMk || {})['wolf:' + k] > 0) },
  '2-3': { hold: nw => lootOn() || !buildingOpen(nw, bldOf('forge')), test: nw => (nw.gear || []).some(g => g.c === 'blue' && !g.s) },
  '2-5': { hold: nw => !buildingOpen(nw, bldOf('shop')), test: nw => ((nw.shop && nw.shop.n) || 0) >= 1 },
  '2-6': { hold: () => !eliteOn(), test: nw => ((nw.elite && nw.elite.won) || 0) >= 1 },
  '2-8': { test: nw => (nw.zone.forest || 0) >= 5 },
  '3-1': {
    hold: nw => !buildingOpen(nw, bldOf('forge')),
    test: nw => (nw.gear || []).some(g => g.p >= GEAR_MAX_P),
    prog: nw => `最高 +${Math.min(GEAR_MAX_P, Math.max(0, ...(nw.gear || []).map(g => g.p | 0)))}／+${GEAR_MAX_P}`
  },
  '3-2': { test: nw => (nw.fastMk || {})['wolf:5'] > 0 },
  '3-3': { test: nw => greenSlots(nw) >= 3, prog: nw => `${Math.min(3, greenSlots(nw))}／3 格` },
  '3-5': {
    test: nw => ['staff', 'bow', 'dagger', 'crossbow'].every(k => ((nw.wwin || {})[k] || 0) >= 1),
    prog: nw => `${['staff', 'bow', 'dagger', 'crossbow'].filter(k => ((nw.wwin || {})[k] || 0) >= 1).length}／4 種`
  },
  '3-4': { hold: () => !eliteOn(), test: nw => ((nw.elite && nw.elite.won) || 0) >= 3, prog: nw => `菁英 ${Math.min(3, (nw.elite && nw.elite.won) || 0)}／3` }
};
export const MAIN_QUESTS = (S3B ? [...MAIN_QUEST_ROWS, ...ROWS_3B] : MAIN_QUEST_ROWS).map(r => r.unlock ? unlockQuest(r.id, r.unlock, r.lv, r.stage, r.ch) : Object.assign({}, r, MAIN_FN[r.id] || FN_3B[r.id]));   // 第 4 章：第 3b 段開了才有

/**
 * @param {NwSave} nw
 * @returns {any}
 */
export const currentQuest = nw => MAIN_QUESTS.find(q => !nw.quest.done.includes(q.id) && !(q.hold && q.hold(nw))) || null;

export function goalOf(nw) {
  const q = currentQuest(nw);
  if (!q || (!q.target && !q.targetOf && !q.building)) return null;
  const has = !!(q.target || q.targetOf), t = (q.targetOf ? q.targetOf(nw) : q.target) || {};
  return { text: qText(nw, q), building: q.building || 'board', match: x => has && (!t.rk || t.rk === x.rk) && (!t.mk || t.mk === x.mk) && (!t.star || t.star === x.star) };
}
