/* 菁英魔物的階梯模擬（docs/SPEC-QUESTS-ELITE.md §4.3、§4.5）。逐場、用 sim.mjs 的三線戰鬥，V2 規則包（afkWin=70、attendDodge .11／attendDef .73、cpmFloor 1）。
   做的事：每個人先用 nw-elite.js 同一套規則挑「底」（打得贏的最高一星，預估秒數 T̂＝stdSecs×φ̂ ≤ tmax）、算血量倍率 hm＝clamp(tt/T̂, 1, hmmax)，
   再從 s0＝2＋floor(D/40) 開始打 fights 場，贏 +up、輸或逃走（而且有在打字 u≥0.6）−dn（不低於 sm＝max(1, s0−2)、不高於 smax）；攻擊倍率 am＝1＋step·s。
   用法：
     node tools/nw-sim/elite.mjs [--n 80] [--fights 14] [--tt 300] [--tmax 450] [--hmmax 3] [--step 0.5] [--s0 2] [--smax 6] [--up 1] [--dn 2] [--smin auto|1] [--stable 8]
     node tools/nw-sim/elite.mjs --real [--fights 14] [--file <匯出檔>]    # 用 data-public 的匿名名單逐人跑（284 人）
   驗收（規格 §6.2）：無裝／灰裝每組勝率 55～75%、綠全身 ≤ 88%、每場 P90 ≤ 540 秒。 */
process.env.NW_V2_SET = process.env.NW_V2_SET || 'afkWin=70';
import { readFileSync } from 'node:fs';
const { simulate, DEFAULT_ASSUME } = await import('./sim.mjs');
const { v2Rules } = await import('./rules-v2.mjs');
const { PRESETS, NOGEAR, applyGearV2 } = await import('./curves.mjs');
const { toProfiles } = await import('./load-real.mjs');
const { stdSecs, POWER_BASE } = await import('../../nw-data.js');
applyGearV2();

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args[i + 1]; };
const N = +opt('--n', 80), FIGHTS = +opt('--fights', 14), TT = +opt('--tt', 300), TMAX = +opt('--tmax', 450), HMMAX = +opt('--hmmax', 3), STEP = +opt('--step', 0.5);
const S0 = +opt('--s0', 2), SMAX = +opt('--smax', 6), UP = +opt('--up', 1), DN = +opt('--dn', 2), SMIN = opt('--smin', 'auto'), REAL = args.includes('--real'), STABLE = +opt('--stable', 8);
const FILE = opt('--file', null) || new URL('../../data-public/typehero-speed-20261120.json', import.meta.url);
const GEARS = [['無', NOGEAR, 0], ['灰全身', PRESETS['灰全身+0'], 4 * POWER_BASE.gray], ['綠全身+3', PRESETS['綠全身+3'], 4 * (POWER_BASE.green + 6)], ['綠全身+5', PRESETS['綠全身+5'], 4 * (POWER_BASE.green + 10)]];
const A0 = { ...DEFAULT_ASSUME, attendDodge: 0.11, attendDef: 0.73, cpmFloor: 1, sigmaB: 0.2 };
const W = ['staff', 'bow', 'dagger', 'crossbow'];
const FLOWS = ['none', 'guard', 'vine'];
const BEST2TYP = 1.15;   // fastMk 是「自己最快的贏」，比平常（中位）快約 15%（BOARD.best2typ）；模擬只打 4 場，用中位 ÷ 1.15 當最快的近似，不然 min 會偏樂觀
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const med = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : NaN; };
const q = (a, p) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : NaN; };
let seedN = 1;

function fight(p, base, gear, flow, hm, am, wi) {
  const [rk, mk, star] = base;
  const R = v2Rules({ flow }); R.atkMul = { ...R.atkMul, [mk]: (R.atkMul[mk] || 1) * am };
  const r = simulate({ ...p, weapon: W[wi % 4] }, mk, rk, star, 0.5, seedN++ * 7919 + 13, { ...A0, hpMul: hm, rules: R }, { gear, elite: true });   // 菁英在草原也有能力與狀態（nw-data.js spKeyOf）
  const live = r.act != null ? r.act : r.secs;
  return { win: r.result === 'win', secs: r.secs, u: Math.min(1, live / Math.max(r.secs, 300)), result: r.result };
}
/* 底與 φ̂（遊戲裡是 fastMk 的中位數，只看「打贏過」的格子；模擬裡用幾個參考格子、每格打 4 場、贏的中位 ÷ 1.15 來近似）。
   ①流派：在森林炎牙狼 ★3 試三種打法 9 場，挑贏最多的（一樣多＝一般）；②φ̂＝參考格子「最快的贏 ÷ 標準秒數」的中位數；
   ③底＝森林 ★5→★1（狼、咕咕鳥、跳跳菇）裡「打 8 場全贏（--stable）」而且 T̂＝stdSecs×φ̂ ≤ tmax 的第一格；都超過就挑 T̂ 最小的（規格 §4.3 第 1 點） */
const REF = [['grass', 'coo', 3], ['grass', 'frog', 3], ['grass', 'shroom', 3], ['forest', 'wolf', 3], ['forest', 'coo', 3]];
function chooseBase(p, gear) {
  let flow = 'none', best = -1;
  for (const f of FLOWS) { const n = Array.from({ length: 9 }, (_, i) => fight(p, ['forest', 'wolf', 3], gear, f, 1, 1, i)).filter(r => r.win).length; if (n > best) { best = n; flow = f; } }
  const rs = [];
  for (const b of REF) { const w = Array.from({ length: 4 }, (_, i) => fight(p, b, gear, flow, 1, 1, i)).filter(r => r.win).map(r => r.secs); if (w.length) rs.push(med(w) / BEST2TYP / stdSecs(b[0], b[1], b[2])); }
  const phi = rs.length ? Math.max(0.2, Math.min(6, med(rs))) : 1.3;
  let low = null;
  for (let star = 5; star >= 1; star--) for (const mk of ['wolf', 'coo', 'shroom']) {
    const b = ['forest', mk, star];
    if (Array.from({ length: 8 }, (_, i) => fight(p, b, gear, flow, 1, 1, i)).filter(r => r.win).length < STABLE) continue;   // 「打贏過」：8 場全贏＝打得很穩才會往上一星（--stable 可調；6 場以上的話慢手會被假設打過還勝率五成的星，比真實進度快）（寬鬆的話慢手會被假設打過還勝率三成的星，真實進度比這慢）
    const c = { base: b, flow, phi, T: stdSecs('forest', mk, star) * phi };
    if (c.T <= TMAX) return c;
    if (!low || c.T < low.T) low = c;
  }
  return low;
}

function runPerson(p, gear, D) {
  const c = chooseBase(p, gear);
  if (!c) return null;
  const hm = clamp(TT / c.T, 1, HMMAX), s0 = S0 + Math.floor(D / 40), sm = SMIN === 'auto' ? Math.max(1, s0 - 2) : +SMIN;
  let s = s0, wins = 0; const secs = [], ss = [];
  for (let i = 0; i < FIGHTS; i++) {
    const r = fight(p, c.base, gear, c.flow, hm, 1 + STEP * s, i);
    secs.push(r.secs); ss.push(s);
    if (r.win) { wins++; s = Math.min(SMAX, s + UP); } else if (r.u >= 0.6) s = Math.max(sm, s - DN);
  }
  return { wins, n: FIGHTS, secs, ss, hm, base: c.base.join(':'), flow: c.flow };
}

const persons = REAL
  ? toProfiles(JSON.parse(readFileSync(FILE, 'utf8'))).map(p => [`#`, p])
  : [['P10 4.5', 4.5], ['P25 7', 7], ['P50 11', 11], ['P90 25.7', 25.7]].map(([n, w]) => [n, { wpm: w, acc: 97, tier: 'B' }]);
const pct = x => Math.round(x * 100) + '%';
const lines = [`| 裝備 | 人 | 底 | hm | 勝率 | 階中位（攻擊） | 每場中位／P90 秒 |`, '|---|---|---|---|---|---|---|'];
const bad = [];
for (const [gn, gear, D] of GEARS) {
  const groups = REAL ? [['全體 ' + persons.length + ' 人', persons.map(x => x[1])]] : persons.map(([n, p]) => [n, Array.from({ length: N }, (_, i) => ({ ...p, wpm: Math.max(1.5, p.wpm * Math.exp(((((i * 0.6180339) % 1) - 0.5) * 2) * 0.25)) }))]);
  for (const [name, ps] of groups) {
    let W_ = 0, T = 0; const secs = [], ss = [], hms = [], bases = {};
    ps.forEach(p => { const r = runPerson(p, gear, D); if (!r) return; W_ += r.wins; T += r.n; secs.push(...r.secs); ss.push(...r.ss); hms.push(r.hm); bases[r.base] = (bases[r.base] || 0) + 1; });
    const top = Object.entries(bases).sort((a, b) => b[1] - a[1])[0];
    const rate = W_ / T, sMed = med(ss), p90 = q(secs, .9);
    lines.push(`| ${gn} | ${name} | ${top ? top[0] : '-'} | ${med(hms).toFixed(2)} | **${pct(rate)}** | ${sMed}（×${(1 + STEP * sMed).toFixed(1)}） | ${Math.round(med(secs))}／${Math.round(p90)} |`);
    if (gn !== '綠全身+3' && gn !== '綠全身+5' && (rate < .55 || rate > .75)) bad.push(`${gn} ${name} 勝率 ${pct(rate)} 超出 55～75%`);
    if ((gn === '綠全身+3' || gn === '綠全身+5') && rate > .88) bad.push(`${gn} ${name} 勝率 ${pct(rate)} > 88%`);
    if (p90 > 540) bad.push(`${gn} ${name} P90 ${Math.round(p90)} 秒 > 540`);
  }
}
console.log(`參數：tt ${TT}、tmax ${TMAX}、hmmax ${HMMAX}、step ${STEP}、s0 ${S0}＋floor(D/40)、smax ${SMAX}、up ${UP}、dn ${DN}、smin ${SMIN}、${REAL ? '真實名單逐人' : `每格 ${N} 人`}×${FIGHTS} 場\n`);
console.log(lines.join('\n'));
console.log(bad.length ? '\n驗收：未過\n- ' + bad.join('\n- ') : '\n驗收：過（無裝／灰裝 55～75%、綠全身 ≤ 88%、P90 ≤ 540 秒）');
