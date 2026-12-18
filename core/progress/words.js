import { GEAR_MAX_P, GEAR_SLOTS } from '../../data/gear.js';
import { MONSTERS } from '../../data/monsters.js';
import { WORD_ROWS } from '../../data/words.js';
import { stageOpen } from '../util/flags.js'; import { WORD_FN_EXTRA } from './words-extra.js';
/**
 * @typedef {import('../save/types.js').NwSave} NwSave
 */

const wword = (id, w, wk, n, how) => ({ id, w, g: '武器', how, test: x => n === 0 ? (x.starter === wk || !!(x.used && x.used[wk])) : ((x.wwin && x.wwin[wk]) || 0) >= n });
/* 資料欄位在 data/words.js；條件判斷留在這裡。有 wk 的是武器稱號，由 wword() 產生 */
const WORD_FN = {
  novice: { test: () => true },
  rookie: { test: n => n.quest.done.includes('1-3') },
  skilled: { test: n => n.hr >= 5 },
  senior: { test: n => n.hr >= 10 },
  ace: { test: n => n.hr >= 20 },
  legend: { test: n => n.hr >= 30 },
  brave: { test: n => n.stat.wins >= 10 },
  hundred: { test: n => n.stat.wins >= 50 },
  grass: { test: n => (n.zone.grass || 0) >= 5 },
  wise: { test: n => Object.keys(MONSTERS).filter(k => !MONSTERS[k].wip).every(k => (n.dex[k] || 0) > 0) },
  afterimage: { test: n => n.stat.dodgeOk >= 30 },
  mountain: { test: n => n.stat.defOk >= 30 },
  tester: { test: n => ['coo', 'frog', 'shroom'].every(k => (n.dex[k] || 0) > 0) },
  critic: { test: n => Object.values(n.fb || {}).filter(v => v === 1).length >= 3 },
  bughunter: { test: n => (n.bugs || 0) >= 1 },
  bugmaster: { test: n => (n.bugs || 0) >= 5 },
  bug1: { test: n => (n.bugScore || 0) >= 1 },
  bug3: { test: n => (n.bugScore || 0) >= 3 },
  bug5: { test: n => (n.bugScore || 0) >= 5 },
  bug10: { test: n => (n.bugScore || 0) >= 10 },
  bugking: { test: n => !!(n.awards && n.awards.bugking) },
  hunter: { test: n => !!n.starterPack },
  grad: { test: n => !!(n.tut && n.tut.dodge && n.tut.defend && n.tut.attack) },
  exact: { test: n => (n.perfect || 0) > 0 },
  smith1: { test: n => ((n.forge && n.forge.made) || 0) >= 1 },
  smith5: { test: n => ((n.forge && n.forge.made) || 0) >= 5 },
  shiny: { test: n => (n.gear || []).some(g => g.p >= GEAR_MAX_P) },
  mist: { test: n => n.quest.done.includes('2-8') },
  elite1: { test: n => ((n.elite && n.elite.won) || 0) >= 1 },
  elite3: { test: n => ((n.elite && n.elite.won) || 0) >= 3 },
  collector: { test: n => !!(n.side && n.side.done.sc3) },
  dex4: { test: n => !!(n.side && n.side.done.sh1) },
  ghost: { test: n => !!(n.side && n.side.done.sx1) },
  thrift: { test: n => !!(n.side && n.side.done.se2) },
  fullset: { test: n => GEAR_SLOTS.every(([s]) => n.eq && n.eq[s]) }, ...WORD_FN_EXTRA
};
export const WORDS = WORD_ROWS.map(r => r.wk ? wword(r.id, r.w, r.wk, r.n, r.how) : Object.assign({}, r, WORD_FN[r.id]));
/**
 * @param {any} x
 * @returns {boolean}
 */
export const wordOpen = x => !x.wip || stageOpen(x.wip);
/**
 * @param {string} id
 * @returns {any}
 */
export const wordById = id => WORDS.find(x => x.id === id);

/**
 * @param {NwSave} nw
 * @returns {string[]}
 */
export function checkWords(nw) {
  const got = [];
  for (const x of WORDS) if (!nw.words.includes(x.id) && wordOpen(x) && x.test(nw)) { nw.words.push(x.id); got.push(x.w); }
  return got;
}

/**
 * @param {NwSave} nw
 * @param {string[]} ids
 * @returns {void}
 */
export function setTitleParts(nw, ids) {
  const seen = [];
  for (const id of ids) if (nw.words.includes(id) && !seen.includes(id) && seen.length < 3) seen.push(id);
  nw.titleParts = seen;
  nw.title = seen.map(id => wordById(id).w).join('');
}
