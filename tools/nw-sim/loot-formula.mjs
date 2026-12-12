/* 平衡公式庫：設計新區域、魔物、武器時「算」而不是「打」。
   TTK 的結構照 sim.mjs 的真實機制推出來（題長、錯字率、連擊、發怒、武器特技），不是黑箱擬合；
   只留一個殘差常數 T0（開場、被打斷、閃避動作）。公式給設計用，最後仍要用模擬器驗收（變異、逃跑、倒下沒完全算進去）。
   用法：node tools/nw-sim/loot-formula.mjs validate | table | hp <區域> <魔物> <星> <Tstd> [g] */
import { readFileSync } from 'node:fs';
import { BAL, MAX_CHARS, CHANT_MAX, regionLv, MONSTERS } from '../../nw-data.js';
import { STD_SECS } from '../../data/std-secs.js';
import { baseW, QTAB, QMUL } from './loot-data.mjs';

const BANKS = (() => {
  const d = new URL('../../assets/banks/', import.meta.url);
  const rd = n => JSON.parse(readFileSync(new URL(n + '.json', d), 'utf8'))['題目'].map(q => [...q.t].length);
  return [rd('common_normal'), rd('common_fine'), rd('common_epic'), rd('common_legend')];
})();
const CHANT = JSON.parse(readFileSync(new URL('../../assets/banks/special_staff.json', import.meta.url), 'utf8'))['題目'].map(q => [...q.t].length).filter(n => n <= CHANT_MAX);
if (!CHANT.length) CHANT.push(6); // sim.mjs 詞庫被濾光時退回 6 字
const mean = a => a.reduce((s, x) => s + x, 0) / a.length;

export const P = { QSD: 0.3, qOverhead: 0.5, T0: 11, dual: 0.85, avgOfBest: 0.75 };

/* F1：裝備強度 g 的設計值。baseW×品質倍率×(隨機＋強化)；E_PROG 是「學生實際進度打了折」的平均，由 loot 模擬校出 */
export const E_PROG = 1.09;
export const qbar = star => QTAB[star].reduce((s, p, i) => s + p * QMUL[i], 0);
export const gRef = (lv, star, prog = E_PROG) => baseW(lv) / 100 * qbar(star) * prog;

/* 題長：發怒前用該區域等級的詞庫，發怒後升一階；詞庫被 MAX_CHARS(star) 過濾 */
export const tierOf = lv => lv < 10 ? 0 : lv < 20 ? 1 : 2;
export const Lbar = (lv, star, angry) => {
  const mc = MAX_CHARS(star);
  for (let t = Math.min(3, tierOf(lv) + (angry ? 1 : 0)); t >= 0; t--) { const f = BANKS[t].filter(n => n <= mc); if (f.length) return mean(f); }
  return 2;
};

/* 連擊倍率期望：每題「全對」機率 pp，連續全對 s 題後的倍率 1+.02·min(20,s)；錯題後 combo=0（那題倍率 1） */
export const comboAvg = (pp, L = 1) => {
  let e = 0, pr = 1 - pp; // s=0
  e += pr * 1;
  for (let s = 1; s < 20; s++) { pr = (1 - pp) * Math.pow(pp, s); e += pr * (1 + .02 * s); }
  e += Math.pow(pp, 20) * 1.4;
  return e;
};

export const errRate = acc => Math.min(.15, Math.max(.01, 1 - (Math.min(100, Math.max(80, acc)) / 100 - .02)));

/* F3：一題的「傷害／耗時」分布。武器特技照 nw-battle submit()：
   staff 每 5 題詠唱（題長 CHANT、全對 ×3）；dagger 每 5 題連擊（3 詞連出、×clamp(1.2+cpm/120, 1.2, 3.2)）、平常 ×.95；
   bow ×(.85+.3·對字率)，8 發一輪、其中 3 發 ×2；crossbow 每發 ×.5，累積 12 字齊射（n·7·(1+.04n)）。
   回傳 [{p, d, t}]：機率、傷害（g=1、含發怒倍率前）、耗時。d 用「全對題的連擊倍率期望」近似（連擊變異另列誤差） */
export function qClasses({ weapon = 'staff', cpm, acc = 97, lv, star, angry }) {
  const e = errRate(acc), mc = MAX_CHARS(star);
  let t = Math.min(3, tierOf(lv) + (angry ? 1 : 0)), f = [];
  for (; t >= 0; t--) { f = BANKS[t].filter(n => n <= mc); if (f.length) break; }
  if (!f.length) f = [2];
  const sd = Math.exp(P.QSD * P.QSD / 2), tq = L => L * 60 / cpm * sd + P.qOverhead;
  const Lm = mean(f), C = comboAvg(Math.pow(1 - e, Lm));
  const pc = BAL.perChar * (1 - e) * C;                       // 每個字的傷害（連擊後）
  const out = [];
  const normal = (w, share, Ls) => Ls.forEach(L => out.push({ p: share / Ls.length, d: pc * L * w, t: tq(L) }));
  if (weapon === 'staff') {
    normal(1, 4 / 5, f);
    CHANT.forEach(L => { const pf = Math.pow(1 - e, L); out.push({ p: .2 / CHANT.length, d: BAL.perChar * (1 - e) * C * L * (pf * BAL.chantMul + (1 - pf)), t: tq(L) }); });
  } else if (weapon === 'dagger') {
    normal(.95, 4 / 5, f);
    const Lf = Math.min(3 * Lm, Math.max(6, mc + 2)), fm = Math.min(3.2, Math.max(1.2, 1.2 + cpm / 120));
    out.push({ p: .2, d: pc * Lf * .95 * fm, t: tq(Lf) });
  } else if (weapon === 'bow') {
    const w = .85 + .3 * (1 - e);
    normal(w, 5 / 8, f); normal(w * BAL.sharpMul, 3 / 8, f);
  } else if (weapon === 'crossbow') {
    const nq = 12 / (Lm * (1 - e)), pv = 1 / nq, vol = 12 * BAL.arrowDmg * (1 + BAL.arrowBonusPer * 12);   // 一輪平均 nq 題齊射一次
    f.forEach(L => { out.push({ p: (1 - pv) / f.length, d: pc * L * BAL.arrowMul, t: tq(L) }); out.push({ p: pv / f.length, d: pc * L * BAL.arrowMul + vol, t: tq(L) }); });
  }
  return out;
}
/* ── 乘區（擴充點）──────────────────────────────────────────────
   約定：同一區內的加成相加，區與區之間相乘（常見 ARPG 慣例；乘區越多，每個來源的邊際效益越小，不會一個加成就爆掉）。
     裝備區 g        ＝ baseW × 品質 × 隨機 × 強化（F1，已含在 g 裡）
     爆擊區 crit     ＝ {p 機率, m 倍率}，期望 1+p(m−1)；每次出手各骰一次，所以會增加「一擊大小的變異」（最後一擊多打項）
     增傷區 up       ＝ 一個倍率或倍率陣列（技能、料理、buff 等，陣列內先相加再當一區：up:[.1,.2] → ×1.3）
     易傷區 vuln     ＝ 怪物身上的倍率（弱點、破甲），獨立一區
     持續傷害 dot    ＝ {dps} 每秒固定扣血，不吃連擊，與打字傷害「並行」（加在速率上，不是乘）
   新機制先決定它屬於哪一區，再加參數；不要直接去乘 g，否則 F2（g_ref）、F5（反解血量）都會失準。 */
export const ZONES0 = { crit: null, up: 1, vuln: 1, dot: 0 };
const upMul = u => Array.isArray(u) ? 1 + u.reduce((a, b) => a + b, 0) : (u ?? 1);
export const zoneMul = z => { z = { ...ZONES0, ...z }; return (z.crit ? 1 + z.crit.p * (z.crit.m - 1) : 1) * upMul(z.up) * (z.vuln ?? 1); };
export const applyZones = (cl, z) => {
  z = { ...ZONES0, ...z }; const k = upMul(z.up) * (z.vuln ?? 1);
  if (!z.crit) return cl.map(c => ({ ...c, d: c.d * k }));
  return cl.flatMap(c => [{ p: c.p * (1 - z.crit.p), d: c.d * k, t: c.t }, { p: c.p * z.crit.p, d: c.d * k * z.crit.m, t: c.t }]);
};
const mom = (cl, g, dot = 0) => { let ed = 0, ed2 = 0, et = 0; for (const c of cl) { ed += c.p * c.d * g; ed2 += c.p * (c.d * g) ** 2; et += c.p * c.t; } return { ed, ed2, et, rate: ed / et + dot }; };

/* F4：打贏時間（秒，沒倒下、沒逃跑）。HP 分兩段：前半血一般，後半血發怒（承傷×1.2、題目升階）。
   最後一擊會「多打」：用更新理論，期望題數＝HP/E[D]＋E[D²]/(2E[D]²)（大一擊的詠唱、齊射、爆擊在小血量時差很多）。
   zones 見上面「乘區」；dot 與打字並行，速率相加，最後一擊多打項按「打字佔總速率的比例」縮小 */
export function ttk({ wpm, hp, g, weapon = 'staff', acc = 97, lv, star, T0 = P.T0, zones = null }) {
  const cpm = Math.max(1, wpm * P.avgOfBest * P.dual), z = { ...ZONES0, ...zones };
  const m1 = mom(applyZones(qClasses({ weapon, cpm, acc, lv, star, angry: false }), z), g, z.dot);
  const m2 = mom(applyZones(qClasses({ weapon, cpm, acc, lv, star, angry: true }), z), g * BAL.angryTaken, z.dot * BAL.angryTaken);
  const share2 = (m2.rate - z.dot * BAL.angryTaken) / m2.rate;
  return T0 + (hp / 2) / m1.rate + (hp / 2) / m2.rate + share2 * m2.ed2 / (2 * m2.ed ** 2) * m2.et;
}

/* 兩條總帳（您說的：最後都是 DPS vs 血量、攻擊 vs 防禦）：
   攻方  有效 DPS ＝ 血量 ÷ (TTK − T0)；平衡條件 TTK(DPS, 血量) ＝ 目標秒。任何新機制（爆擊、增傷、持續傷害、新武器）只要能換算成
         「每秒多少傷害」就能進來，這就是上面乘區的用意。
   守方  承受 DPS ＝ 招式傷害 ÷ 出招間隔 × 打中率 × (1 − 減傷)；撐得住幾秒 ＝ 玩家血量 ÷ 承受 DPS；平衡條件 撐住秒數 ≥ TTK × 安全係數（倒下 ≈ TTK ÷ 撐住秒數）。
   新防禦機制（閃避率、護盾、回血）同理：換算成減傷比例或每秒回血，放進 hurtRate。 */
export const effDps = (o) => o.hp / (ttk(o) - (o.T0 ?? P.T0));
export const surviveSecs = ({ lv, cut = 0, hpBonus = 0, regen = 0 }) => (BAL.playerHp + hpBonus) / Math.max(1e-9, hurtRate(lv, cut) - regen);

/* F5：反推血量——想要「g_ref 裝備、wpm 標準手速」打 Tstd 秒，血量要多少 */
export function hpFor({ Tstd, wpm = 11, g = 1, weapon = 'staff', lv, star, T0 = P.T0, zones = null }) {
  let lo = 1, hi = 20000;   // ttk 對 hp 單調遞增（最後一擊的多打項是小量），二分法反解，比線性反推準
  for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (ttk({ wpm, hp: mid, g, weapon, lv, star, T0, zones }) < Tstd) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}
/* 魔物血量（sim 用）：round((hpBase+hpPerLv·lv)·hpMul·0.4·A.hpMul)；0.4＝HP_PLAYERS 單人 */
export const monHp = (lv, hpMul, k = 1) => Math.round((BAL.hpBase + BAL.hpPerLv * lv) * hpMul * 0.4 * k);

/* F6：勝率／逃跑。打贏時間約呈對數常態（σ 由模擬量出，見 validate），超過 cap 秒魔物逃走 */
export const SIGMA = 0.20;   // 【起點】validate 在「沒倒下的勝場」量到 0.16；含倒下重來、慢手的尾巴沒量，先取 0.20
const erf = x => { const t = 1 / (1 + .3275911 * Math.abs(x)), y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; };
export const Phi = z => .5 * (1 + erf(z / Math.SQRT2));
export const pEscape = (T, cap = 600, sigma = SIGMA) => 1 - Phi(Math.log(cap / T) / sigma);

/* F7：受傷速率（血/秒）＝ 招式傷害 ÷ 出招間隔 × 打中率 c。c 由模擬量出（沒盔甲、一般反應）；
   倒下次數 ≈ 受傷 ÷ 玩家血量（每次倒下回滿）。盔甲 cut 直接乘 (1−cut) */
export const HIT_C = 0.45;
export const hurtRate = (lv, cut = 0, c = HIT_C) => monDmgAvg(lv) / atkIntervalOf(lv) * c * (1 - cut);
const atkIntervalOf = lv => 30 - 15 * (lv - 1) / 54;
const monDmgAvg = lv => Math.max(4, Math.round((BAL.atkBase + BAL.atkPerLv * lv)));
export const expectedDowns = (T, lv, cut = 0) => hurtRate(lv, cut) * T / BAL.playerHp;

/* F8：掉落。每場掉率 p0＋連敗保底 pity；穩態每場掉落數＝1/(期望連續沒掉的場數＋…) 用更新過程算 */
export const dropPerWin = (p0 = .35, pity = .10) => { let surv = 1, E = 0; for (let k = 0; k < 20; k++) { E += surv; surv *= 1 - Math.min(1, p0 + pity * k); } return 1 / E; };

/* F5b：標準時間的設計曲線。STD_SECS 30 格對 regionLv 做線性回歸（validate 會印殘差）；
   TTK 公式比 STD_SECS 表低一點（表含倒下重來、閃避動作，越高星越明顯），所以預測表值時乘 stdCorr */
export const STD_FIT = { a: 0, b: 0 };
(() => { const xs = [], ys = []; for (const [key, arr] of Object.entries(STD_SECS)) { const rk = key.split(':')[0]; arr.forEach((t, i) => { xs.push(regionLv(rk, i + 1)); ys.push(t); }); }
  const n = xs.length, mx = mean(xs), my = mean(ys); STD_FIT.b = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / xs.reduce((a, x) => a + (x - mx) ** 2, 0); STD_FIT.a = my - STD_FIT.b * mx; })();
export const stdTarget = lv => STD_FIT.a + STD_FIT.b * lv;
export const stdCorr = star => 1 + 0.03 * (star - 1);

/* F5c：「穿著預期裝備」的設計時間。STD_SECS 是沒裝備；實際打的是 g_ref 的人，時間約 (T−T0)/g。
   現行 10 個節點（草原／森林×★1–5，魔物 hpMul=1）用 gRef 算出實際時間，對魔物 Lv 做線性回歸，
   新區域沿同一條線外推＝「手感一致」。gearLv＝裝備區域基準＋星（草原 0、森林 5…），monLv＝魔物等級（regionLv）。 */
export const GEAR_BASE = { grass: 0, forest: 5 };
export const GEAR_FIT = { a: 0, b: 0, c: 0 };
(() => { const X = [], ys = []; for (const rk of ['grass', 'forest']) for (let st = 1; st <= 5; st++) { const ml = regionLv(rk, st); X.push([1, ml, st === 5 ? 1 : 0]); ys.push(ttk({ wpm: 11, hp: monHp(ml, 1), g: gRef(GEAR_BASE[rk] + st, st), weapon: 'staff', lv: ml, star: st })); }
  // 三參數最小平方（正規方程式）。★5 另給一項：STD_SECS 與實際節點在 ★4→★5 都有一個跳升，直線會把 ★5 壓低
  const n = 3, M = Array.from({ length: n }, () => Array(n + 1).fill(0));
  X.forEach((x, i) => { for (let r = 0; r < n; r++) { for (let c = 0; c < n; c++) M[r][c] += x[r] * x[c]; M[r][n] += x[r] * ys[i]; } });
  for (let i = 0; i < n; i++) { let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r; [M[i], M[p]] = [M[p], M[i]]; for (let r = 0; r < n; r++) if (r !== i) { const f = M[r][i] / M[i][i]; for (let c = i; c <= n; c++) M[r][c] -= f * M[i][c]; } }
  [GEAR_FIT.a, GEAR_FIT.b, GEAR_FIT.c] = M.map((row, i) => row[n] / row[i]);
  GEAR_FIT.pts = X.map((x, i) => [x[1], ys[i], x[2]]); })();
/* 起點是「現行血量」（hpMul=1，不含 loot-hp.json 建議的森林★5 ×1.10）；想從建議值起算，把森林★5 那一點換掉重擬合 */
/* 老師 2026-12-12 決定：後期戰鬥時間固定，★5＝192 秒（穿預期裝備、11 字/分、法杖），之後再依學生數據微調。
   「固定」指各區域之間不再變長；區域內 ★1→★5 的坡度沿用森林現況（比例縮放到 ★5＝192），否則 ★1 會被拉到 192 秒、血量變兩倍。
   GEAR_FIT 的線性擬合只留作對照（選項 A，慢手逃跑率後期會爆，已排除） */
export const GEAR_TIME = 192;
const FOREST_T = [1, 2, 3, 4, 5].map(st => { const ml = regionLv('forest', st); return ttk({ wpm: 11, hp: monHp(ml, 1), g: gRef(5 + st, st), weapon: 'staff', lv: ml, star: st }); });
export const TSTAR = FOREST_T.map(t => t * GEAR_TIME / FOREST_T[4]);
export const gearTimeFit = (ml, star) => TSTAR[star - 1];
export const gearTimeTrend = (ml, star) => GEAR_FIT.a + GEAR_FIT.b * ml + (star === 5 ? GEAR_FIT.c : 0);

async function table() {
  console.log(`現行 10 節點穿預期裝備的打贏秒（11 字/分、法杖）：${GEAR_FIT.pts.map(([l, t]) => `Lv${l}:${t.toFixed(0)}`).join(' ')}`);
  console.log(`回歸 T_gear ≈ ${GEAR_FIT.a.toFixed(1)} + ${GEAR_FIT.b.toFixed(2)}·魔物Lv + ${GEAR_FIT.c.toFixed(1)}·[★5]（僅供對照；已決定 ★5 固定 ${GEAR_TIME} 秒，各星目標秒＝${TSTAR.map(t => t.toFixed(0)).join('／')}）`);
  console.log('區域(裝備基準／魔物Lv範圍) 星 | 魔物Lv | g_ref | 手感一致的目標秒 | 該給的血量(單人) | 相對 (440+20Lv)·0.4 的 hpMul');
  const R = [['草原 0／1-12', 0, 1, 12], ['森林 5／10-22', 5, 10, 22], ['(假設)第3區 10／20-32', 10, 20, 32], ['(假設)第4區 15／30-42', 15, 30, 42]];
  for (const [name, gb, l0, l1] of R) for (const star of [1, 3, 5]) { const ml = Math.round(l0 + (l1 - l0) * (star - 1) / 4), g = gRef(gb + star, star), T = gearTimeFit(ml, star); const h = hpFor({ Tstd: T, g, lv: ml, star }); console.log(`${name} ★${star} | ${ml} | ${g.toFixed(2)} | ${T.toFixed(0)} | ${Math.round(h)} | ${(h / monHp(ml, 1)).toFixed(2)}`); }
}

/* ───────────── 驗證 ───────────── */
const q50 = a => { a = a.slice().sort((x, y) => x - y); return a[a.length >> 1]; };
const pct = x => (x * 100).toFixed(1) + '%';
async function validate(N = 25) {
  const { simulate, DEFAULT_ASSUME } = await import('./sim.mjs');
  const { v2Rules } = await import('./rules-v2.mjs');
  const A0 = { ...DEFAULT_ASSUME, attendDodge: .11, attendDef: .73, cpmFloor: 1, sigmaB: 0 };
  const rules = v2Rules({ flow: 'none', over: { cap: 5000, gCap: Infinity } });
  const run = (w, wpm, rk, mk, st, g, seed, armor = 0) => simulate({ wpm, acc: 97, weapon: w }, mk, rk, st, .6, seed, { ...A0, rules }, { gear: { atk: 100 * g, elem: null, hp: 0, cut: armor, shield: 0, warn: 0 } });
  // ① 留出格：不同種子、沒擬合過的手速與 g
  const nodes = [['grass', 'coo', 1], ['grass', 'shroom', 3], ['forest', 'coo', 1], ['forest', 'wolf', 5], ['grass', 'frog', 4]];
  const errs = [], sig = [], hl = [];
  for (const w of ['staff', 'bow', 'dagger', 'crossbow']) for (const wpm of [9, 14, 22]) for (const [rk, mk, st] of nodes) for (const g of [1.2, 1.7]) {
    const lv = regionLv(rk, st), hp = monHp(lv, MONSTERS[mk].hpMul), t = [], ln = [];
    for (let k = 0; k < N; k++) { const r = run(w, wpm, rk, mk, st, g, 50000 + k); if (r.result === 'win') { hl.push([r.hpLost / r.secs, lv]); if (r.downs === 0) { t.push(r.secs); ln.push(Math.log(r.secs)); } } }
    if (t.length < 12) continue;
    errs.push(ttk({ wpm, hp, g, weapon: w, lv, star: st }) / q50(t) - 1);
    const m = ln.reduce((a, b) => a + b) / ln.length; sig.push(Math.sqrt(ln.reduce((a, b) => a + (b - m) ** 2, 0) / ln.length));
  }
  const ae = errs.map(Math.abs).sort((a, b) => a - b);
  console.log(`F4 TTK 留出格 n=${errs.length}：偏差中位 ${pct(ae[ae.length >> 1])}、P90 ${pct(ae[Math.floor(ae.length * .9)])}、最大 ${pct(ae.at(-1))}、平均偏差 ${pct(errs.reduce((a, b) => a + b) / errs.length)}`);
  console.log(`F6 同一格內 ln(秒) 標準差 中位 ${q50(sig).toFixed(2)}（SIGMA=${SIGMA}）`);
  const rate = hl.map(x => x[0] / (monDmgAvg(x[1]) / atkIntervalOf(x[1]))).sort((a, b) => a - b);
  console.log(`F7 打中率 c（實際受傷速率 ÷ 招式傷害/間隔）中位 ${rate[rate.length >> 1].toFixed(2)}（HIT_C=${HIT_C}）`);
  // ①b 乘區自洽：用「抽題」的簡單蒙地卡羅（跟公式同一組題目分布）檢查爆擊／增傷／易傷／持續傷害的數學。
  //     這只驗證公式沒有算錯乘區，不是驗證遊戲手感；遊戲裡實作後要再讓 sim.mjs 支援這些機制、對一次。
  {
    const mcTtk = (o, z, n = 4000) => { const cpm = Math.max(1, o.wpm * P.avgOfBest * P.dual), zz = { ...ZONES0, ...z }; let seed = 7; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
      const mk = ang => { const cl = applyZones(qClasses({ weapon: o.weapon, cpm, lv: o.lv, star: o.star, angry: ang }), zz); const cum = []; let a = 0; cl.forEach(c => { a += c.p; cum.push(a); }); return () => { const u = rnd() * a; return cl[cum.findIndex(x => u <= x)]; }; };
      const d1 = mk(false), d2 = mk(true); let tot = 0;
      for (let i = 0; i < n; i++) { let hp = o.hp, t = 0; while (hp > 0) { const ang = hp <= o.hp / 2, c = (ang ? d2 : d1)(), k = ang ? BAL.angryTaken : 1, dur = c.t, dmg = c.d * o.g * k, dotk = zz.dot * k; if (dotk > 0 && dotk * dur >= hp) { t += hp / dotk; hp = 0; break; }   // 持續傷害在題目中途就把怪打倒（連續扣血）
        hp -= dmg + dotk * dur; t += dur; } tot += t; }
      return tot / n; };
    const o = { wpm: 14, hp: 400, g: 1.4, weapon: 'staff', lv: 16, star: 3 };
    const cases = { '無乘區': null, '爆擊 20%×2': { crit: { p: .2, m: 2 } }, '增傷 +10%+20%': { up: [.1, .2] }, '易傷 ×1.2': { vuln: 1.2 }, '爆擊＋增傷＋易傷': { crit: { p: .25, m: 1.8 }, up: [.15], vuln: 1.1 }, '持續傷害 3/秒': { dot: 3 } };
    for (const [k, z] of Object.entries(cases)) { const a = ttk({ ...o, T0: 0, zones: z }), b = mcTtk(o, z); console.log(`F4 乘區自洽 ${k.padEnd(12)} 公式 ${a.toFixed(0)}s／抽題 ${b.toFixed(0)}s（${pct(a / b - 1)}）`); }
  }
  // ② 對照 STD_SECS：11 字/分、g=1、中位學生。四種武器各算一次，取中位
  const rowsS = [];
  for (const [key, arr] of Object.entries(STD_SECS)) { const [rk, mk] = key.split(':'); arr.forEach((tab, i) => { const st = i + 1, lv = regionLv(rk, st), hp = monHp(lv, MONSTERS[mk].hpMul); const ps = ['staff', 'bow', 'dagger', 'crossbow'].map(w => ttk({ wpm: 11, hp, g: 1, weapon: w, lv, star: st })); rowsS.push({ key, st, tab, pred: q50(ps) * stdCorr(st) }); }); }
  const es = rowsS.map(r => r.pred / r.tab - 1), aes = es.map(Math.abs).sort((a, b) => a - b);
  console.log(`STD_SECS 對照 n=${rowsS.length}：偏差中位 ${pct(aes[aes.length >> 1])}、最大 ${pct(aes.at(-1))}、平均偏差 ${pct(es.reduce((a, b) => a + b) / es.length)}`);
  const raw = rowsS.map(r => r.pred / stdCorr(r.st) / r.tab - 1), araw = raw.map(Math.abs).sort((a, b) => a - b);
  console.log(`  （stdCorr 是用這 30 格調的＝樣本內；沒補之前：偏差中位 ${pct(araw[araw.length >> 1])}、平均偏差 ${pct(raw.reduce((a, b) => a + b) / raw.length)}）`);
  console.log(`STD_SECS 線性回歸 T≈${STD_FIT.a.toFixed(1)}+${STD_FIT.b.toFixed(2)}·魔物Lv`);
  console.log(rowsS.map(r => `${r.key}★${r.st} 表${r.tab} 算${r.pred.toFixed(0)}(${pct(r.pred / r.tab - 1)})`).join('\n'));
}
if (process.argv[1] && process.argv[1].endsWith('loot-formula.mjs')) {
  const [cmd, ...a] = process.argv.slice(2);
  if (cmd === 'validate') await validate(+process.env.N || 25);
  else if (cmd === 'hp') { const [gearLv, monLv, st, Tg] = a.map(Number); const g = gRef(gearLv, st), T = Tg || gearTimeFit(monLv, st); const h = hpFor({ Tstd: T, g, lv: monLv, star: st }); console.log({ g_ref: +g.toFixed(2), 目標秒: Math.round(T), 血量: Math.round(h), 相對預設公式hpMul: +(h / monHp(monLv, 1)).toFixed(2) }); }
  else if (cmd === 'table') await table();
  else console.log('用法：validate | table | hp <裝備區域Lv(base+星)> <魔物Lv> <星> [目標秒]');
}
