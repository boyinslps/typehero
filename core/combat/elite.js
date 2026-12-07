/* 菁英魔物的純函式（docs/SPEC-QUESTS-ELITE.md §4）：實力估計、刷出、階梯、獎勵。不碰畫面、不存檔，呼叫的人自己 saveNw。
   實力只看「不會變差」的紀錄：速度 φ̂＝fastMk 的中位數（phiHat）、防具＝擁有過的最好一件（不是穿著的），所以故意打爛、脫裝備都壓不低。 */
import { REGIONS } from '../../data/regions.js';
import { MONSTERS } from '../../data/monsters.js';
import { ELITE } from '../../data/side.js';
import { GEAR_SLOTS } from '../../data/gear.js';
import { eliteOn } from '../util/flags.js';
import { hash32 } from '../util/hash.js';
import { twDay, twWeek } from '../util/time.js';
import { gearDef, itemPower } from '../gear/items.js';
import { huntCoins, huntExp } from '../economy/rewards.js';
import { zoneOpen } from '../progress/zones.js';
import { phiHat, Eof } from '../board/rot.js';
import { regionLv, stdSecs } from './monsters.js';
/**
 * @typedef {import('../save/types.js').NwSave} NwSave
 */

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* 防具 D：頭盔、盔甲、護手、護腳各取擁有的最高戰力，加總 */
/**
 * @param {NwSave} nw
 * @returns {number}
 */
export function eliteArmor(nw) {
  let D = 0;
  for (const [slot] of GEAR_SLOTS) {
    if (slot === 'weapon') continue;
    const l = (nw.gear || []).filter(g => (gearDef(g.k) || {}).slot === slot).map(itemPower);
    if (l.length) D += Math.max(...l);
  }
  return D;
}
/**
 * @param {NwSave} nw
 * @returns {{ phi: number, D: number }}
 */
export const eliteStrength = nw => ({ phi: phiHat(nw), D: eliteArmor(nw) });
/**
 * @param {NwSave} nw
 * @returns {boolean}
 */
export const eliteUnlocked = nw => ((nw.zone && nw.zone.grass) || 0) >= 3;   // 1-4：打贏草原 ★3

/* 底：打贏過的委託（zone≥星、圖鑑有）裡，預估秒數 ≤ tmax 的最高一星；同星用日期挑一隻。都超過就挑預估秒數最小的 */
/**
 * @param {NwSave} nw
 * @param {number} day
 * @returns {any}
 */
export function eliteBase(nw, day) {
  const phi = phiHat(nw), list = [];
  for (const rk of Object.keys(REGIONS)) {
    if (REGIONS[rk].wip || !zoneOpen(nw, rk)) continue;
    for (const mk of REGIONS[rk].mons) for (let star = 1; star <= 5; star++) {
      if (((nw.zone || {})[rk] || 0) < star || !((nw.dex || {})[mk] > 0)) continue;
      const std = stdSecs(rk, mk, star); if (!(std > 0)) continue;
      list.push({ rk, mk, star, T: std * phi, E: Eof(rk, star) });
    }
  }
  if (!list.length) return null;
  const ok = list.filter(c => c.T <= ELITE.tmax);
  if (!ok.length) return list.sort((a, b) => a.T - b.T)[0];
  const top = Math.max(...ok.map(c => c.E)), tops = ok.filter(c => c.E === top).sort((a, b) => (a.rk + a.mk < b.rk + b.mk ? -1 : 1));
  return tops[hash32('e' + day) % tops.length];
}
/**
 * @param {number} T
 * @returns {number}
 */
export const eliteHm = T => clamp(ELITE.tt / Math.max(1, T), 1, ELITE.hmMax);
/**
 * @param {number} s
 * @returns {number}
 */
export const eliteAm = s => 1 + ELITE.step * s;

/* 換日／換週歸零（用 0，不刪鍵）。s、sm、won 永遠保留 */
/**
 * @param {NwSave} nw
 * @param {number} nowMs
 * @returns {boolean}
 */
export function eliteDay(nw, nowMs) {
  const e = nw.elite, d = twDay(nowMs), wk = twWeek(nowMs);
  if (e.wk !== wk) { e.wk = wk; e.wn = 0; }
  if (e.d !== d) { e.d = d; e.on = 0; e.n = 0; e.ent = 0; e.b = ''; e.hm = 1; e.am = 1; return true; }
  return false;
}
/* 刷出，回有沒有改存檔。why：'enter' 今天第一次開板擲 60%｜'run' 今天第 1 場有效場結束，沒出現就一定出現（不會整天看不到）｜
   'again' 之後打贏一般魔物照 pAgain 再來一隻。板上同時只有 1 隻；一週獎勵拿滿就不再出現 */
/**
 * @param {NwSave} nw
 * @param {number} nowMs
 * @param {() => number} rnd
 * @param {string} why
 * @returns {boolean}
 */
export function eliteRoll(nw, nowMs, rnd, why) {
  if (!eliteOn()) return false;
  let ch = eliteDay(nw, nowMs);
  const e = nw.elite;
  if (!eliteUnlocked(nw) || e.on === 1 || e.wn >= ELITE.perWeek) return ch;
  if (why === 'enter') { if (e.ent) return ch; e.ent = 1; ch = true; if (!(rnd() < ELITE.pAppear)) return ch; } else if (why === 'again' && !(rnd() < ELITE.pAgain)) return ch;
  const b = eliteBase(nw, e.d);
  if (!b) return ch;
  if (!e.s) { const s0 = ELITE.s0 + Math.floor(eliteArmor(nw) / 40); e.s = Math.min(ELITE.smax, s0); e.sm = Math.max(1, s0 - 2); }
  e.b = `${b.rk}:${b.mk}:${b.star}`; e.hm = Math.round(eliteHm(b.T) * 100) / 100; e.am = eliteAm(e.s); e.on = 1; e.ent = 1; e.n = 0;
  return true;
}
/* 現在板上的菁英（給畫面）：null＝沒有（打贏、試完的那隻直接離開，不留灰卡） */
/**
 * @param {NwSave} nw
 * @returns {any}
 */
export function eliteCard(nw) {
  const e = nw.elite; if (!eliteOn() || !e.b) return null;
  const [rk, mk, star] = e.b.split(':');
  if (e.on !== 1 || e.n >= ELITE.tries) return null;   // 舊存檔的 on＝2（今天打完了）也當成沒有
  return { rk, mk, star: +star, lv: regionLv(rk, +star), hm: e.hm, am: e.am, s: e.s, n: e.n, left: Math.max(0, ELITE.tries - e.n), state: 'on', id: `elite:${e.b}` };
}
/* 打完一場（valid 才算）：贏 s+up、這隻離開、記一次獎勵；輸／逃走且 u≥uMin：s−dn（不低於 sm）；撤退、u 不夠＝不動、不算次數。回 'win'｜'lose'｜'none' */
/**
 * @param {NwSave} nw
 * @param {any} o
 * @returns {string}
 */
export function eliteAfter(nw, o) {
  const e = nw.elite;
  if (!o.valid) return 'none';
  if (o.win) { e.s = Math.min(ELITE.smax, e.s + ELITE.up); e.on = 0; e.n++; e.wn++; e.won++; return 'win'; }
  if (o.result === 'retreat' || !(o.u >= ELITE.uMin)) return 'none';
  e.s = Math.max(e.sm, e.s - ELITE.dn); e.n++;
  if (e.n >= ELITE.tries) e.on = 0;
  return 'lose';
}
/* 獎勵（贏）：經驗 ×2、字元 ×1、材料 ×1.5 進位＋那隻的綠材料 1 個；圖紙那隻還沒學會的一定給 1 張（學完就再 +1 綠材料）。輸／逃走照 ratio、不加碼（呼叫的人處理） */
/**
 * @param {NwSave} nw
 * @param {string} mk
 * @param {number} lv
 * @param {any[]} drops
 * @param {any} [rare]
 * @returns {any}
 */
export function eliteWinReward(nw, mk, lv, drops, rare) {
  const exp = Math.round(huntExp(lv, true) * ELITE.expMul), coins = Math.round(huntCoins(lv, true));
  const mats = drops.map(d => ({ id: d.id, name: d.name, color: d.color, n: Math.ceil(d.n * ELITE.matMul) }));
  const g = (MONSTERS[mk].drops || []).find(x => x[2] === 'green');
  let bonus = g ? { id: g[0], name: g[1], color: g[2], n: 1 } : null;
  const left = (MONSTERS[mk].rare || []).filter(([id]) => !nw.bp.includes(id));
  let bp = null;
  if (left.length) { const r = left[hash32(`${nw.hunts}:${mk}`) % left.length]; bp = { id: r[0], name: r[1].replace('📜 ', ''), color: r[2] }; }
  else if (g) bonus = { ...bonus, n: bonus.n + 1 };
  return { exp, coins, mats, bonus, bp };
}
/**
 * @param {string} mk
 * @returns {string}
 */
export const eliteName = mk => ELITE.names[mk] || `菁英${((MONSTERS[mk] || {}).name || '魔物').replace(/（.*?）/g, '')}`;
