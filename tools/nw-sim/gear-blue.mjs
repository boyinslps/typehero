/* 藍色補齊（data/gear-blue.js）的模擬：舊的最強配裝 vs 新的全藍配裝，慢／中／快／極快的學生各打幾場。
   用法：node tools/nw-sim/gear-blue.mjs [--n 400]
   為什麼另寫一支：gear.mjs 的裝備表是寫死的 5 組；這支直接讀 GEAR_DEFS／slotValue，新裝備的數字不用抄第二份。
   驗收：(1) 數字沒有超過 GEAR_CAP；(2) 全藍比舊最強有感（快的人贏得更快），但手速中等、沒有藍裝的人不被拉開太多——
   慢／中的人沒有藍裝，這支只看「有藍裝時」的差，沒有藍裝的人的結果跟 gear.mjs 一樣沒變。 */
import { MONSTERS, ELEM_UP, ELEM_DOWN, GEAR_CAP, slotValue, GEAR_DEFS } from '../../nw-data.js';
import { simulate, DEFAULT_ASSUME } from './sim.mjs';
import { realPersonas } from './personas.mjs';

const args = process.argv.slice(2), ni = args.indexOf('--n'), N = ni < 0 ? 400 : +args[ni + 1];
const real = realPersonas();
const PERS = Object.fromEntries(real.list);
const slotOf = { weapon: 'weapon', helm: 'helm', armor: 'armor', gloves: 'gloves', boots: 'boots' };
const v = (slot, c, p) => slotValue(slot, c, p);
/* 一組裝備 → 戰鬥用的 { atk, elem, hp, cut, shield, warn } */
const set = (w, h, a, g, b) => ({ atk: v('weapon', w[0], w[1]), elem: w[2] || null, hp: v('helm', h[0], h[1]), cut: v('armor', a[0], a[1]), shield: v('gloves', g[0], g[1]), warn: v('boots', b[0], b[1]) });
const SETS = {
  無裝備: { atk: 100, elem: null, hp: 0, cut: 0, shield: 0, warn: 0 },
  綠全身5: set(['green', 5], ['green', 5], ['green', 5], ['green', 5], ['green', 5]),
  /* 舊的最強：炎牙刀＋炎狼皮甲（藍），其餘綠 +5 */
  舊最強藍5: set(['blue', 5, 'fire'], ['green', 5], ['blue', 5], ['green', 5], ['green', 5]),
  /* 新的炎牙套：全藍 +5，武器照魔物換成怕的屬性（沒有對應屬性就用炎牙刀） */
  新全藍5_火: set(['blue', 5, 'fire'], ['blue', 5], ['blue', 5], ['blue', 5], ['blue', 5]),
  新全藍5_水: set(['blue', 5, 'water'], ['blue', 5], ['blue', 5], ['blue', 5], ['blue', 5]),
  新全藍5_木: set(['blue', 5, 'wood'], ['blue', 5], ['blue', 5], ['blue', 5], ['blue', 5])
};
const FIGHTS = [['grass', 'coo', 5, '咕咕鳥★5（怕火）', '新全藍5_火'], ['grass', 'frog', 5, '泡泡蛙★5（怕木）', '新全藍5_木'], ['grass', 'shroom', 5, '跳跳菇★5（怕火）', '新全藍5_火'], ['forest', 'wolf', 5, '炎牙狼★5（怕水）', '新全藍5_水']];
const ATT = { /* 跟遊戲現在一樣：四種魔物都會出招 */ };
const run = (pn, gk, [rk, mk, star]) => {
  const p = PERS[pn], pi = Object.keys(PERS).indexOf(pn); let win = 0, secs = 0, downs = 0;
  for (let k = 0; k < N; k++) {
    const r = simulate(p, mk, rk, star, 0.5, pi * 100003 + k * 7 + 11, { ...DEFAULT_ASSUME }, { gear: SETS[gk], attacks: undefined });
    if (r.result === 'win') { win++; secs += r.secs; } downs += r.downs;
  }
  return { win: win / N, secs: win ? secs / win : NaN, downs: downs / N };
};
const pct = x => Math.round(x * 100) + '%', f1 = x => Number.isFinite(x) ? x.toFixed(0) : '--';
console.log(`每格 ${N} 場；學生：${real.list.map(([n, p]) => `${n}＝${p.wpm} 字/分`).join('、')}（${real.src}）`);
let capOk = true;
for (const [k, g] of Object.entries(SETS)) {
  /* 屬性 ×1.05（怕）：武器 130 × 1.05 ＝ 136.5 ＜ GEAR_CAP×100，不會被封頂 */
  if (g.atk / 100 * ELEM_UP > GEAR_CAP) capOk = false;
}
console.log(`封頂檢查：最高武器 ${Math.max(...Object.values(SETS).map(s => s.atk))} × ${ELEM_UP} ＜ ${GEAR_CAP * 100}：${capOk ? '過' : '不過'}`);
const newKeys = Object.keys(GEAR_DEFS).length;
console.log(`GEAR_DEFS 共 ${newKeys} 種\n`);
for (const [rk, mk, star, label, newKey] of FIGHTS.map(f => f)) {
  console.log(`── ${label} ──`);
  for (const pn of Object.keys(PERS)) {
    const cols = ['無裝備', '綠全身5', '舊最強藍5', newKey].map(gk => { const r = run(pn, gk, [rk, mk, star]); return `${gk.replace(/新全藍5_./, '新全藍5(對屬性)')} 贏${pct(r.win)} ${f1(r.secs)}s 倒${r.downs.toFixed(2)}`; });
    console.log(`  ${pn.padEnd(8)} ${cols.join('｜')}`);
  }
}
