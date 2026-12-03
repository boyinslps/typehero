import { GEAR_SLOTS } from '../../data/gear.js';
import { MONSTERS } from '../../data/monsters.js';
import { REGIONS } from '../../data/regions.js';
import { SIDE_QUEST_ROWS, SIDE_WEEKLY_ROWS } from '../../data/side.js';
import { VILLAGE } from '../../data/village.js';
import { gearDef } from '../gear/items.js';
import { attacksFor } from '../combat/monsters.js';
import { buildingOpen } from './unlocks.js';

/* ── 支線任務（docs/SPEC-QUESTS-ELITE.md §2）：文字給方向不給步驟；一次性的、隨時可做、不擋主線。
   test＝看存檔就知道（收集、討伐、經濟、探索）；on.<事件>(e, nw) 回 true＝進度 +1、回 { bit: n }＝記一個位元（need 算幾個位元）、其他＝沒到。
   事件由 newworld.js 的 sideEvent 送進來：run（只在有效場、有在打字才送）、buy、up、craft、tp、dex、elite。
   stage＝要哪一段開放才列出；zone＝要先去過那個區域（沒去過顯示灰字，不是鎖住）。獎勵字元合計 230（上限 300，§2.7 字元通膨） ── */
const popc = n => { let c = 0; for (n = n | 0; n; n &= n - 1) c++; return c; };
const mk4 = () => Object.keys(MONSTERS).filter(k => !MONSTERS[k].wip);
const rareBps = () => Object.values(MONSTERS).flatMap(m => (m.rare || []).map(r => r[0]));
const winRun = (e, min = 3) => !!e.win && e.star >= min;
/* 資料欄位在 data/side.js；on／test／prog 這些要讀事件或存檔的函式留在這裡，以 id 對上 */
const SIDE_FN = {
  sc1: { test: nw => (nw.mats.coo_down || 0) >= 6, prog: nw => Math.min(6, nw.mats.coo_down || 0) },
  sc2: { test: nw => (nw.mats.wolf_fang || 0) >= 4, prog: nw => Math.min(4, nw.mats.wolf_fang || 0) },
  sc3: { test: nw => nw.bp.filter(b => rareBps().includes(b)).length >= 3, prog: nw => Math.min(3, nw.bp.filter(b => rareBps().includes(b)).length) },
  sh1: { test: nw => mk4().every(k => (nw.dex[k] || 0) > 0), prog: nw => mk4().filter(k => (nw.dex[k] || 0) > 0).length },
  sh2: { test: nw => (nw.dex.wolf || 0) >= 10, prog: nw => Math.min(10, nw.dex.wolf || 0) },
  sh3: { on: { run: e => e.win && e.rk === 'forest' && REGIONS.forest.mons.includes(e.mk) ? { bit: REGIONS.forest.mons.indexOf(e.mk) } : false } },
  sx1: { on: { run: e => winRun(e) && attacksFor(e.mk, e.star).length > 0 && e.hits === 0 } },
  sx2: { on: { run: e => !!e.win && e.prevBest > 0 && e.secs < e.prevBest } },
  sx3: { on: { run: e => winRun(e) && e.accuracy >= 1 } },
  sx4: { on: { run: e => winRun(e) && (e.flow === 'guard' ? { bit: 0 } : e.flow === 'vine' ? { bit: 1 } : false) } },
  se1: { on: { buy: e => e.c === 'gray' } },
  se2: { on: { buy: e => e.c === 'green' } },
  se3: {
    test: nw => new Set((nw.gear || []).filter(g => !g.s).map(g => (gearDef(g.k) || {}).slot).filter(Boolean)).size >= 3,
    prog: nw => Math.min(3, new Set((nw.gear || []).filter(g => !g.s).map(g => (gearDef(g.k) || {}).slot).filter(Boolean)).size)
  },
  se4: { test: nw => (nw.gear || []).some(g => g.p >= 3), prog: nw => Math.min(3, Math.max(0, ...(nw.gear || []).map(g => g.p | 0))) },
  sv1: { test: nw => VILLAGE.buildings.filter(b => buildingOpen(nw, b)).every(b => nw.intro && nw.intro[b.id]) },
  sv2: { on: { tp: () => true } },
  sv3: { on: { dex: () => true } }
};
export const SIDE_QUESTS = SIDE_QUEST_ROWS.map(r => Object.assign({}, r, SIDE_FN[r.id]));
/* 每週任務：池子裡每週抽 3 張（全校同一組，沒做完下週就換、不累積、沒有斷掉的懲罰）。獎勵統一在 nw-side.js：每張灰材料 ×2＋經驗 +20，三張都做完再 +1 綠材料，不給字元。
   t(ctx)＝畫面文字；need(nw, phi)＝要幾次（慢手的 w1 少一場，畫面直接寫數字）；stage／elite＝池子裡有沒有這張要看哪一段、菁英開了沒 */
const WEAPON_BIT = ['staff', 'bow', 'dagger', 'crossbow'];
const WEEKLY_FN = {
  w1: { t: c => `打贏 ${c.need} 場`, need: (nw, phi) => phi > 1.6 ? 2 : 3, on: { run: e => !!e.win } },
  w2: { t: () => '打贏 1 場 ★3 以上，正確率 95% 以上', on: { run: e => winRun(e) && e.accuracy >= .95 } },
  w3: { t: () => '用 2 種不同的武器各打贏 1 場', on: { run: e => e.win ? { bit: Math.max(0, WEAPON_BIT.indexOf(e.weapon)) + (WEAPON_BIT.includes(e.weapon) ? 0 : 4) } : false } },
  w4: { t: c => `打倒 2 隻「${c.mon}」（本週魔物）`, on: { run: (e, nw, c) => !!e.win && e.mk === c.monKey } },
  w5: { t: () => '在商店買 1 次東西', on: { buy: () => true } },
  w6: { t: () => '到鐵匠鋪強化 1 次', on: { up: () => true } },
  w7: { t: () => '守護流或藤蔓流打贏 1 場', on: { run: e => !!e.win && (e.flow === 'guard' || e.flow === 'vine') } },
  w8: { t: () => '打倒 1 隻 👑 菁英魔物', on: { elite: e => !!e.win } }
};
export const SIDE_WEEKLY = SIDE_WEEKLY_ROWS.map(r => Object.assign({}, r, WEEKLY_FN[r.id]));
export { popc };
