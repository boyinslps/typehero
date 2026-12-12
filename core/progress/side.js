/* 支線與每週任務的純函式（docs/SPEC-QUESTS-ELITE.md §2、§3）。不碰畫面、不存檔：呼叫的人（newworld.js）自己 saveNw、跳通知。
   獎勵發放（applyQuestReward）主線、支線、每週、老師補發共用，才不會四個地方各寫一份、數字不一樣。 */
import { MONSTERS } from '../../data/monsters.js';
import { REGIONS } from '../../data/regions.js';
import { BP_DUP_COINS } from '../../data/rewards.js'; import { giveQuestGear } from './quest-gear.js'; import { lootOn } from '../gear/formula.js';
import { eliteOn, sideOn, stageOpen } from '../util/flags.js';
import { hash32 } from '../util/hash.js';
import { twWeek } from '../util/time.js';
import { isMatId } from '../gear/materials.js';
import { phiHat } from '../board/rot.js';
import { addHrExp } from './hr.js';
import { popc, SIDE_QUESTS, SIDE_WEEKLY } from './side-data.js';
import { wordById } from './words.js';
import { zoneOpen } from './zones.js';
/**
 * @typedef {import('../save/types.js').NwSave} NwSave
 */

const MON_KEYS = () => Object.keys(MONSTERS).filter(k => !MONSTERS[k].wip);
const greenOf = mk => { const d = (MONSTERS[mk].drops || []).find(x => x[2] === 'green'); return d ? d[0] : null; };
const grayOf = mk => { const d = ((MONSTERS[mk] || {}).drops || []).find(x => x[2] === 'gray'); return d ? d[0] : null; };

/* 自選綠材料的預設：打倒過的魔物裡庫存最少的那種（關掉視窗沒選就給這個，獎勵不會消失） */
/**
 * @param {NwSave} nw
 * @returns {string|null}
 */
export function leastGreen(nw) {
  const l = MON_KEYS().filter(k => (nw.dex[k] || 0) > 0).map(greenOf).filter(Boolean);
  if (!l.length) return null;
  return l.reduce((a, b) => ((nw.mats[b] || 0) < (nw.mats[a] || 0) ? b : a));
}
/**
 * @param {NwSave} nw
 * @returns {{ id: string, mk: string }[]}
 */
export const greenChoices = nw => MON_KEYS().filter(k => (nw.dex[k] || 0) > 0).map(k => ({ id: greenOf(k), mk: k })).filter(x => x.id);

/* 發獎勵。回 { green: [材料 id…] }：pickGreen 先自動給庫存最少的，畫面讓孩子改選時再用 moveGreen 換掉 */
/**
 * @param {NwSave} nw
 * @param {any} r
 * @returns {{ green: string[] }}
 */
export function applyQuestReward(nw, r) {
  const out = { green: [] };
  r = r || {};
  if (r.items) for (const k in r.items) nw.items[k] = (nw.items[k] || 0) + r.items[k];
  if (r.hrExp) addHrExp(nw, r.hrExp);
  if (r.coins) nw.coins += r.coins;
  if (r.mats) for (const k in r.mats) if (isMatId(k)) nw.mats[k] = (nw.mats[k] || 0) + r.mats[k];
  if (r.gear && lootOn()) giveQuestGear(nw, r.gear); if (r.bp && !(r.gear && lootOn())) r.bp.forEach(b => { if (!nw.bp.includes(b)) nw.bp.push(b); else if (r.dupCoins) nw.coins += BP_DUP_COINS; });
  if (r.word && wordById(r.word) && !nw.words.includes(r.word)) nw.words.push(r.word);
  for (let i = 0; i < (r.pickGreen || 0); i++) { const g = leastGreen(nw); if (g) { nw.mats[g] = (nw.mats[g] || 0) + 1; out.green.push(g); } }
  return out;
}
/**
 * @param {NwSave} nw
 * @param {string} from
 * @param {string} to
 * @returns {boolean}
 */
export function moveGreen(nw, from, to) {
  if (from === to || !(nw.mats[from] > 0) || !isMatId(to)) return false;
  nw.mats[from]--; nw.mats[to] = (nw.mats[to] || 0) + 1; return true;
}

/* ── 每週 ── */
const poolOk = d => (!d.stage || stageOpen(d.stage)) && (!d.elite || eliteOn());
/**
 * @param {number} wk
 * @returns {string[]}
 */
export function weekIds(wk) {
  return SIDE_WEEKLY.filter(poolOk).map(d => ({ id: d.id, h: hash32(`w${wk}:${d.id}`) })).sort((a, b) => a.h - b.h || (a.id < b.id ? -1 : 1)).slice(0, 3).map(x => x.id);
}
/* 本週魔物：換週時從「這個人打得到的區域」挑一隻、記成數字（wp.m）。中途區域開了也不換，同一週不會突然改題目 */
function pickWeekMon(nw, wk) {
  const ks = []; Object.keys(REGIONS).forEach(rk => { if (zoneOpen(nw, rk)) REGIONS[rk].mons.forEach(mk => { if (!ks.includes(mk) && !MONSTERS[mk].wip) ks.push(mk); }); });
  const all = MON_KEYS(), l = ks.length ? ks : all;
  return all.indexOf(l[hash32('m' + wk) % l.length]);
}
/* 換週：重抽 3 張、wp 每個舊鍵歸 0（不刪鍵：存檔是 merge 寫入，本機刪掉的鍵雲端刪不掉）。回有沒有改 */
/**
 * @param {NwSave} nw
 * @param {number} nowMs
 * @returns {boolean}
 */
export function sideRoll(nw, nowMs) {
  const s = nw.side, wk = twWeek(nowMs);
  if (s.wk === wk && s.wq) return false;   // 同一週就算開放的段變了也不重抽，不要讓進度對不上
  const ids = weekIds(wk).join(',');
  Object.keys(s.wp).forEach(k => { s.wp[k] = 0; });
  s.wk = wk; s.wq = ids; s.wd = 0; s.wb = 0; s.wp.m = pickWeekMon(nw, wk);
  return true;
}
/**
 * @param {NwSave} nw
 * @returns {any[]}
 */
export const weeklyList = nw => {
  const ids = (nw.side.wq || '').split(',').filter(Boolean);
  const mon = MON_KEYS()[nw.side.wp.m || 0] || MON_KEYS()[0], phi = phiHat(nw);
  return ids.map((id, i) => {
    const d = SIDE_WEEKLY.find(x => x.id === id); if (!d) return null;
    const need = typeof d.need === 'function' ? d.need(nw, phi) : d.need, p = nw.side.wp[id] || 0, n = d.bits ? popc(p) : p;
    const ctx = { need, mon: MONSTERS[mon].name.replace(/（.*?）/g, ''), monKey: mon };
    return { id, i, d, need, n: Math.min(need, n), done: !!(nw.side.wd & (1 << i)), t: d.t(ctx), ctx };
  }).filter(Boolean);
};

/* ── 一次性支線 ── */
/**
 * @param {any} q
 * @returns {boolean}
 */
export const sideVisible = q => stageOpen(q.stage) && !(q.id === 'sc3' && lootOn());   // sc3「學會 3 張圖紙」：旗標 __NW_LOOT__ 開了圖紙不再掉，先隱藏
/**
 * @param {NwSave} nw
 * @param {any} q
 * @returns {boolean}
 */
export const sideNeedsZone = (nw, q) => !!q.zone && !(nw.zone[q.zone] > 0);
/**
 * @param {NwSave} nw
 * @param {any} q
 * @returns {number}
 */
export const sideProg = (nw, q) => q.prog ? q.prog(nw) : Math.min(q.need, q.bits ? popc(nw.side.p[q.id] || 0) : (nw.side.p[q.id] || 0));

/* 每週的獎勵：那場（或本週）魔物的灰材料 ×2＋經驗 +20，不給字元。魔物沒有灰材料（狼）就用本週魔物、再沒有就用咕咕鳥的 */
function weeklyReward(nw, mk) {
  const gray = grayOf(mk) || grayOf(MON_KEYS()[nw.side.wp.m || 0]) || grayOf('coo');
  return { mats: gray ? { [gray]: 2 } : {}, hrExp: 20 };
}
/**
 * @param {NwSave} nw
 * @returns {string}
 */
export const weeklyRewardText = nw => '灰色材料 ×2、獵人經驗 +20';

/* 事件進來：更新進度、完成就發獎。回這次完成的清單 [{ t, rewardText, green }]；呼叫的人負責存檔與通知 */
/**
 * @param {NwSave} nw
 * @param {string} type
 * @param {any} e
 * @param {number} nowMs
 * @returns {any[]}
 */
export function sideEvent(nw, type, e, nowMs) {
  const got = [];
  if (!sideOn()) return got;
  sideRoll(nw, nowMs);
  const s = nw.side;
  const finish = (q, rw, text, rewardText) => { const r = applyQuestReward(nw, rw); got.push({ id: q && q.id, t: text, rewardText, green: r.green }); };
  const bump = (cur, h) => {
    if (!h) return cur;
    if (h === true) return cur + 1;
    if (typeof h === 'object' && h.bit != null) return cur | (1 << h.bit);
    return cur;
  };
  if (type) {
    for (const q of SIDE_QUESTS) {
      if (s.done[q.id] || !sideVisible(q) || !q.on || !q.on[type]) continue;
      s.p[q.id] = bump(s.p[q.id] || 0, q.on[type](e || {}, nw));
      const n = q.bits ? popc(s.p[q.id]) : s.p[q.id];
      if (n >= q.need) { s.done[q.id] = 1; finish(q, q.reward, q.t, q.rewardText); }
    }
    weeklyList(nw).forEach(w => {
      if (w.done || !w.d.on || !w.d.on[type]) return;
      s.wp[w.id] = bump(s.wp[w.id] || 0, w.d.on[type](e || {}, nw, w.ctx));
      const n = w.d.bits ? popc(s.wp[w.id]) : s.wp[w.id];
      if (n >= w.need) { s.wd |= 1 << w.i; finish(null, weeklyReward(nw, (e || {}).mk), `本週任務：${w.t}`, weeklyRewardText(nw)); }
    });
  }
  for (const q of SIDE_QUESTS) {
    if (s.done[q.id] || !sideVisible(q) || !q.test) continue;
    if (q.test(nw)) { s.done[q.id] = 1; finish(q, q.reward, q.t, q.rewardText); }
  }
  const wn = weeklyList(nw).length; if (wn && popc(s.wd) >= wn && !s.wb) { s.wb = 1; finish(null, { pickGreen: 1 }, `本週的 ${wn} 張任務都完成了`, '綠色材料 ×1'); }   // 看「列出來的都做完」不寫死 3：v3.18.2 刪掉 w7，抽到 w7 的那週只剩 2 張
  return got;
}
/**
 * @param {NwSave} nw
 * @param {number} nowMs
 * @returns {any[]}
 */
export const checkSide = (nw, nowMs) => sideEvent(nw, '', null, nowMs);
