/* 刷寶掉裝備的「學期代理人」（docs/research/BALANCE-GEAR-LOOP.md）。
   跟 bal2b-term.mjs 的 V2 流程一樣（每節 15 分鐘預算、每場外加 3 分鐘、一天最多開 2 個新星級、V2 獎勵），差在裝備：
   沒有打造、沒有屬性克制；每場贏了照 SPEC-GEAR-LOOP §3.2「骰品質 → 骰裝備 → 骰數值」掉裝備（不限一天前 4 場）；
   強化用「那隻魔物的材料」、+5／+10 是節點；到鐵匠鋪拆解（每個學生自己決定）；穿最好的；會切區域回去打。
   學生行為（挑目標、什麼時候拆）都是假設，參數集中在 opts，報告裡每個都標「起點」。
   不動 bal2b-term.mjs（README 承諾舊指令輸出逐字不變）；這裡需要的部分用複製的。 */
import { readFileSync } from 'node:fs';
import { MONSTERS, REGIONS, defaultNw, huntCoins, regionLv, zoneOpen, starOpen, stdSecs as gameStd } from '../../nw-data.js';
import { simulate, DEFAULT_ASSUME, rng } from './sim.mjs';
import { v2Rules, NW_V2 } from './rules-v2.mjs';
import * as D from './loot-data.mjs';
import { Q, QTAB, UP, COLOR_MUL, lvOf, uOf, armorVal, DROP, RARE, DISM, MATC, DROPS, WEAPON_KINDS } from './loot-data.mjs';

const ok = v => typeof v === 'number' && Number.isFinite(v);
export const GROUPS = [['極慢（≤4）', 0, 4], ['慢（5～8）', 5, 8], ['中（9～17）', 9, 17], ['快（≥18）', 18, 999]];
export const groupOf = w => GROUPS.findIndex(([, lo, hi]) => w >= lo && w <= hi);
export function loadStudents(file) {
  const raw = JSON.parse(readFileSync(file || new URL('../../data-public/typehero-speed-20261120.json', import.meta.url), 'utf8'));
  const tierFromWpm = w => (w >= 28 ? 'D' : w >= 14 ? 'C' : w >= 6 ? 'B' : 'A');
  return raw.rows.filter(r => (ok(r.bestWpm) ? r.bestWpm : ok(r.lastWpm) ? r.lastWpm : 0) > 0).map(r => {
    const wpm = ok(r.bestWpm) ? r.bestWpm : r.lastWpm;
    return { wpm, acc: ok(r.bestAcc) ? r.bestAcc : ok(r.lastAcc) ? r.lastAcc : 97, tier: ['A', 'B', 'C', 'D'].includes(r.tier) ? r.tier : 'B', weapon: WEAPON_KINDS.includes(r.lastWeapon) ? r.lastWeapon : 'staff' };
  });
}

export const DEFAULTS = {
  sessions: 14, budget: 15, over: 3, pad: 60, maxPer: 12, starsPerDay: 2, reps: 3, flow: 'pick', floor: 1, sigmaB: 0.2,
  rangeMode: 'ex', armor: 'lin', caps: { ...D.CAPS }, gCap: Infinity,
  elite: false, dayDropCap: Infinity,                 // dayDropCap：一天最多幾場有機會掉裝備（Infinity＝規格第 4 版的「不限」；4＝舊的「前 4 場」，只用來對照）
  goalP: 0.5, collectW: 0.04, matW: 0.03,              // 挑目標：一半照「想要什麼」、一半照老樣子的魔物偏好（起點）
  hpMul: () => 1, stdFn: gameStd, anyWeapon: false,
  drop: { ...D.DROP }, qtab: QTAB, dism: { ...DISM }, stone: D.STONE_PER_SESSION, seedBase: 100000, students: null, keepStats: true,
  ust: null   // 萬用強化石（老師 2026-12-16）：null＝沒有。{ cap: 0.5, dism: 1, shop: [[價, 每節上限], …灰綠…], keep: 字元保留 } 見 loot-ust.mjs
};

const PREF = { shroom: 0.46, coo: 0.21, frog: 0.17, wolf: 0.14 };
const UP_ORDER = ['weapon', 'armor', 'helm', 'boots', 'gloves'];
const SLOTS = ['weapon', 'helm', 'armor', 'gloves', 'boots'];
const regOfLv = lv => (lv > 5 ? 'forest' : 'grass');

/* ── 一個學生的狀態 ── */
function newState(st, opts, seed) {
  const nw = defaultNw(); nw.tut = { dodge: 1, defend: 1, attack: 1 };
  const S = { st, nw, items: [], eq: {}, coins: 0, mats: {}, dry: {}, rareDry: {}, stones: 0, ust: [0, 0, 0, 0, 0], ustUsed: 0, ustBought: 0, ustCoins: 0, seq: 0, hiToday: 0, eliteWon: 0, got: new Set(), best: {}, ev: {}, log: null, kind: st.weapon };
  const L = { session: 0, wins: 0, hunts: 0, downs: 0, esc: 0, lost: 0, coinsIn: 0, coinsOut: 0, matsOut: 0, drops: 0, dropQ: [0, 0, 0, 0, 0], dropsByKind: {}, rolls: 0, ups: 0, upTry: 0, upFail: 0, upDrop: 0, dismN: 0, grassAfterForest: 0, fightsAfterForest: 0, fights: [], prog: [], overflow: 0, fast: 0, work: 0, rareGot: 0, eliteTry: 0, eliteWin: 0, gifts: {}, dropSess: [], upSess: [], dropList: [] };
  S.log = L;
  give(S, { key: 'starter:' + st.weapon, slot: 'weapon', wk: st.weapon, q: 0, lv: 1, r: 100, p: 0, src: 'start' }, 0);
  for (const sl of D.ARMOR_SLOTS) give(S, { key: 'cloth:' + sl, slot: sl, q: 0, lv: 1, r: 100, p: 0, src: 'start' }, 0);
  autoEquip(S, opts);
  return S;
}
function give(S, it, session) {
  it.id = ++S.seq; S.items.push(it);
  S.got.add(it.key); if (!(it.key in S.best) || it.q > S.best[it.key]) S.best[it.key] = it.q;
  if (it.src !== 'start') {
    for (let q = 1; q <= it.q; q++) if (S.ev['q' + q] === undefined) S.ev['q' + q] = session;
    if (it.q >= 1 && it.src === 'drop' && S.ev.dropGreen === undefined) S.ev.dropGreen = session;
    if (it.q >= 1 && S.ev.anyGreen === undefined) S.ev.anyGreen = session;
  }
  return it;
}
const itU = it => uOf(it.lv, it.q, it.r, it.p);
const owned = (S, key) => S.items.some(x => x.key === key);

/* ── 戰鬥用的數字：武器＝100u；防具用 armorVal（lin／mul）再套上限 ── */
function gearOf(S, opts) {
  const g = { atk: 100, elem: null, hp: 0, cut: 0, shield: 0, warn: 0 };
  for (const sl of SLOTS) {
    const it = S.eq[sl]; if (!it) continue;
    const u = itU(it);
    if (sl === 'weapon') g.atk = 100 * u;
    else { const v = armorVal(sl, u, opts.armor); if (sl === 'helm') g.hp = Math.min(v, opts.caps.hp); else if (sl === 'armor') g.cut = Math.min(v, opts.caps.cut); else if (sl === 'gloves') g.shield = Math.min(v, opts.caps.shield); else g.warn = Math.min(v, opts.caps.warn); }
  }
  return g;
}
function autoEquip(S, opts) {
  let changed = false;
  for (const sl of SLOTS) {
    let best = null;
    for (const it of S.items) {
      if (it.slot !== sl) continue;
      if (sl === 'weapon' && !opts.anyWeapon && it.wk !== S.kind) continue;
      if (!best || itU(it) > itU(best) + 1e-9) best = it;
    }
    if (best && S.eq[sl] !== best && (!S.eq[sl] || itU(best) > itU(S.eq[sl]) + 1e-9)) { S.eq[sl] = best; changed = true; }
  }
  return changed;
}

/* ── 掉裝備：骰品質 → 骰裝備 → 骰數值（SPEC §3.2） ── */
const poolCache = new Map();
function poolFor(ITEMS, mk, rk, rangeMode) { const k = mk + rk + rangeMode; if (!poolCache.has(k)) poolCache.set(k, D.poolOf(ITEMS, mk, rk)); return poolCache.get(k); }
export function qualityFallback(pool, q) {
  const has = x => pool.filter(it => it.range[0] <= x && x <= it.range[1]);
  for (let x = q; x >= 0; x--) { const c = has(x); if (c.length) return { q: x, cand: c }; }
  for (let x = q + 1; x <= 4; x++) { const c = has(x); if (c.length) return { q: x, cand: c }; }
  return { q, cand: [] };
}
function rollQ(tab, rnd) { let x = rnd(), a = 0; for (let q = 0; q < 5; q++) { a += tab[q]; if (x < a) return q; } return 4; }
function dropGear(S, ITEMS, opts, mk, rk, star, rnd, session, elite) {
  const L = S.log, pool = poolFor(ITEMS, mk, rk, opts.rangeMode);
  if (!elite) {
    const p = Math.min(1, opts.drop.p0 + opts.drop.pity * (S.dry[mk] || 0));
    L.rolls++;
    if (rnd() >= p) { S.dry[mk] = (S.dry[mk] || 0) + 1; return null; }
    S.dry[mk] = 0;
  }
  let q0 = rollQ(elite ? opts.qtab.elite : opts.qtab[star], rnd);
  if (opts.firstGreen && S.ev.dropGreen === undefined && q0 < 1) q0 = 1;   // 試算：這學期第一次掉裝備至少綠（極慢組的救濟，規格沒有）
  const { q, cand } = qualityFallback(pool, q0);
  if (!cand.length) return null;
  const fresh = cand.filter(it => !owned(S, it.key));
  const from = fresh.length && rnd() < opts.drop.newFirst ? fresh : cand;
  const def = from[Math.floor(rnd() * from.length)];
  const it = give(S, { key: def.key, slot: def.slot, wk: def.wk, q, lv: lvOf(rk, star), r: Math.floor(rnd() * 101), p: 0, src: 'drop', mk, rk, q0 }, session);
  L.drops++; L.dropQ[q]++; L.dropSess.push(session);
  if (opts.keepStats) L.dropList.push({ s: session, rk, mk, star, key: def.key, q0, q, lv: it.lv, r: it.r, slot: def.slot, elite: !!elite });
  if (def.slot === 'weapon') { L.dropsByKind[def.wk] = (L.dropsByKind[def.wk] || 0) + 1; if (def.wk === S.kind && S.ev.ownKind === undefined) S.ev.ownKind = session; }
  return it;
}

/* ── 材料：這件裝備第 p→p+1 級要哪一種（SPEC §4）。沒有魔物的（初心武器、布套）＝任意魔物同色（SPEC 說「任意同色」；+5 用綠、+10 用任一種稀有＝起點） ── */
function matKey(S, it, node) {
  const reg = regOfLv(it.lv);
  const color = node === 'R' ? 'rare' : MATC[node][reg];
  if (it.mk) return [`${it.mk}:${color}`];
  return Object.keys(MONSTERS).map(m => `${m}:${color}`);
}
const have = (S, keys) => keys.reduce((a, k) => a + (S.mats[k] || 0), 0);
function takeMats(S, keys, n) {
  const ks = keys.slice().sort((a, b) => (S.mats[b] || 0) - (S.mats[a] || 0));
  for (const k of ks) { const u = Math.min(n, S.mats[k] || 0); S.mats[k] = (S.mats[k] || 0) - u; n -= u; if (!n) break; }
}
/* 萬用強化石能補幾個：同色以上的石頭；那隻魔物的裝備最多補 cap 比例（無條件捨去）、稀有節點（S／R）不能補；沒有魔物的裝備整份都能用石頭 */
const ustHave = (S, q) => S.ust.slice(q).reduce((a, n) => a + n, 0);
const ustMax = (S, it, row, opts) => !opts.ust ? 0 : it.mk ? (row.node === 'N' ? Math.floor(row.mats * opts.ust.cap) : 0) : row.mats;
function upCheck(S, it, opts) {
  if (it.p >= 10) return null;
  const row = UP[it.p], coins = row.coins * COLOR_MUL[it.q], keys = matKey(S, it, row.node);
  const own = have(S, keys), stone = Math.min(ustHave(S, it.q), ustMax(S, it, row, opts), Math.max(0, row.mats - own));
  if (S.coins < coins || own + stone < row.mats) return null;
  if (row.hi && S.hiToday >= D.HI_PER_DAY) return null;
  return { row, coins, keys, stone };
}
function takeUst(S, q, n) { for (let c = q; c < 5 && n > 0; c++) { const u = Math.min(n, S.ust[c]); S.ust[c] -= u; n -= u; S.ustUsed += u; } }
function enhance(S, it, rnd, session, opts = {}) {
  const ck = upCheck(S, it, opts); if (!ck) return false;
  const { row, coins, keys, stone } = ck, L = S.log;
  S.coins -= coins; takeMats(S, keys, row.mats - stone); if (stone) takeUst(S, it.q, stone); L.coinsOut += coins; L.matsOut += row.mats;
  if (row.hi) S.hiToday++;
  L.upTry++;
  it.spent = (it.spent || 0) + coins; it.spentMat = (it.spentMat || 0) + row.mats;
  if (rnd() < row.r) {
    it.p++; L.ups++;
    if (S.ev.up1 === undefined) S.ev.up1 = session;
    if (it.p >= 5 && S.ev.up5 === undefined) S.ev.up5 = session;
    if (it.p >= 8 && S.ev.up8 === undefined) S.ev.up8 = session;
    if (it.p >= 10 && S.ev.up10 === undefined) S.ev.up10 = session;
  } else {
    L.upFail++;
    if (row.drop && rnd() < row.drop) { if (S.stones > 0) S.stones--; else { it.p--; L.upDrop++; } }
  }
  return true;
}

/* ── 拆解：每個 key 留最好的一件、穿著的不拆，其餘全拆（SPEC §5：不自動，學生自己勾） ── */
function dismantle(S, opts, session) {
  const L = S.log, eqIds = new Set(Object.values(S.eq).filter(Boolean).map(x => x.id));
  const bestOf = {};
  for (const it of S.items) if (!bestOf[it.key] || itU(it) > itU(bestOf[it.key]) + 1e-9) bestOf[it.key] = it;
  const keep = [], out = [];
  for (const it of S.items) (eqIds.has(it.id) || bestOf[it.key] === it ? keep : out).push(it);
  const dm = opts.dism;
  for (const it of out) {
    const base = dm.matBase + dm.matPerQ * it.q, back = Math.round(base + dm.refundMat * (it.spentMat || 0)), coins = Math.round(dm.coinBase + dm.coinPerQ * it.q + dm.refundCoin * (it.spent || 0));
    const reg = regOfLv(it.lv);
    if (it.mk) {
      const k = `${it.mk}:${MATC.N[reg]}`; S.mats[k] = (S.mats[k] || 0) + back;
      if (it.q >= dm.sFromQ) { const s = `${it.mk}:${MATC.S[reg]}`; S.mats[s] = (S.mats[s] || 0) + 1; }
    } else { const k = `coo:${MATC.N[reg]}`; S.mats[k] = (S.mats[k] || 0) + back; }
    S.coins += coins; L.coinsIn += coins; L.dismN++;
    if (opts.ust && opts.ust.dism && it.q >= 1) S.ust[it.q - 1] += opts.ust.dism;   // 分解高一階的，多掉一顆低一階的石頭
    if (S.ev.dism === undefined) S.ev.dism = session;
  }
  S.items = keep;
  return out.length;
}

/* ── 花錢（鐵匠鋪）：穿最好的 → 能強化的就強化（優先序跟舊代理人一樣） ── */
function smith(S, opts, rnd, session) {
  for (let guard = 0; guard < 60; guard++) {
    autoEquip(S, opts);
    let acted = false;
    for (const sl of UP_ORDER) { const it = S.eq[sl]; if (it && enhance(S, it, rnd, session, opts)) { acted = true; break; } }
    if (!acted) break;
  }
}

/* ── 主線送的裝備（SPEC §3.3；用區域進度近似任務條件，起點） ── */
function gifts(S, opts, ITEMS, session) {
  const nw = S.nw, G = S.log.gifts;
  if (!G.starters && (nw.zone.grass || 0) >= D.MAIN_GIFT.starters[1]) { G.starters = session; for (const wk of WEAPON_KINDS) if (wk !== S.kind) give(S, { key: 'starter:' + wk, slot: 'weapon', wk, q: 0, lv: 1, r: 100, p: 0, src: 'gift' }, session); }
  if (!G.green && (nw.zone.grass || 0) >= D.MAIN_GIFT.green[1]) { G.green = session; give(S, { key: 'starter:' + S.kind, slot: 'weapon', wk: S.kind, q: 1, lv: 1, r: 50, p: 0, src: 'gift' }, session); }
}
function giftWolf(S, star, session) {
  const G = S.log.gifts;
  if (!G.wolfArmor && star >= 2) { G.wolfArmor = session; give(S, { key: 'wolf_f:armor', slot: 'armor', q: 2, lv: lvOf('forest', 2), r: 50, p: 0, src: 'gift', mk: 'wolf', rk: 'forest' }, session); }
  if (!G.flameDagger && star >= 5) { G.flameDagger = session; give(S, { key: 'w:wolf:dagger', slot: 'weapon', wk: 'dagger', q: 2, lv: lvOf('forest', 5), r: 50, p: 0, src: 'gift', mk: 'wolf' }, session); }
}

/* ── 挑目標：一半照「這一場最想拿什麼」、一半照老樣子的魔物偏好（起點 goalP）。
   「想要什麼」＝這個目標掉一件的期望進步（比現在穿的 u 高多少）＋沒有的那幾件的收集加成＋缺這隻魔物的強化材料。 */
function curU(S, sl, opts) { const it = S.eq[sl]; return it ? itU(it) : 0; }
const distCache = new Map();
function dropDist(ITEMS, opts, mk, rk, star) {
  const k = [mk, rk, star, opts.rangeMode, opts.qtab === QTAB ? 0 : 1].join('|');
  if (distCache.has(k)) return distCache.get(k);
  const pool = poolFor(ITEMS, mk, rk, opts.rangeMode), out = [];
  for (let q0 = 0; q0 < 5; q0++) {
    const pq = opts.qtab[star][q0]; if (!pq) continue;
    const { q, cand } = qualityFallback(pool, q0);
    for (const def of cand) out.push({ def, q, pr: pq / cand.length });
  }
  distCache.set(k, out); return out;
}
function wantScore(S, ITEMS, opts, mk, rk, star) {
  const dist = dropDist(ITEMS, opts, mk, rk, star), lv = lvOf(rk, star);
  const cur = {}; for (const sl of SLOTS) cur[sl] = curU(S, sl, opts);
  let imp = 0, fresh = 0;
  for (const { def, q, pr } of dist) {
    const usable = def.slot !== 'weapon' || opts.anyWeapon || def.wk === S.kind;
    if (usable) imp += pr * Math.max(0, uOf(lv, q, 50, 0) - cur[def.slot]);
    if (!owned(S, def.key)) fresh += pr;
  }
  let need = 0;
  for (const sl of SLOTS) { const it = S.eq[sl]; if (it && it.mk === mk && it.p < 10) { const row = UP[it.p]; if (have(S, matKey(S, it, row.node)) < row.mats) need++; } }
  return imp + opts.collectW * fresh + opts.matW * need;
}
function highStar(S, rk, lossStreak) {
  let star = 1; for (let s = 5; s >= 1; s--) if (starOpen(S.nw, rk, s)) { star = s; break; }
  return lossStreak >= 2 ? Math.max(1, star - 1) : star;
}
function pickTarget(S, ITEMS, opts, r, lossStreak) {
  const open = Object.keys(REGIONS).filter(rk => !REGIONS[rk].wip && zoneOpen(S.nw, rk));
  const top = open[open.length - 1];
  if (r() < opts.goalP) {
    let best = null;
    for (const rk of open) for (const mk of REGIONS[rk].mons) {
      const star = highStar(S, rk, lossStreak), sc = wantScore(S, ITEMS, opts, mk, rk, star) + r() * 1e-6;
      if (!best || sc > best.sc) best = { rk, mk, star, sc };
    }
    if (best) return best;
  }
  const mons = REGIONS[top].mons, pool = mons.map(mk => [mk, PREF[mk]]), tot = pool.reduce((a, [, w]) => a + w, 0);
  let x = r() * tot, mk = pool[0][0]; for (const [m, w] of pool) { x -= w; if (x <= 0) { mk = m; break; } }
  return { rk: top, mk, star: highStar(S, top, lossStreak) };
}

const q = (a, p) => { if (!a.length) return NaN; const s = a.slice().sort((x, y) => x - y), i = (s.length - 1) * p, l = Math.floor(i), h = Math.ceil(i); return s[l] + (s[h] - s[l]) * (i - l); };
export const quantile = q;
const mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);

/* ── 一個學生的一學期 ── */
export function runStudent(st, seed, opts, ITEMS) {
  const r = rng(seed), S = newState(st, opts, seed), L = S.log, nw = S.nw;
  let lossStreak = 0; const recent = []; let flowNow = opts.flow === 'pick' ? 'none' : opts.flow; const fscore = {};
  const ASSUME = { ...DEFAULT_ASSUME, attendDodge: 0.11, attendDef: 0.73, cpmFloor: opts.floor, sigmaB: opts.sigmaB };
  const snap = s => ({ s, pw: 100 * itU(S.eq.weapon), atk: gearOf(S, opts).atk, g: gearOf(S, opts), top: (nw.zone.forest || 0) ? 5 + nw.zone.forest : (nw.zone.grass || 0), coins: S.coins, items: S.items.length });
  for (let s = 1; s <= opts.sessions; s++) {
    L.session = s; S.hiToday = 0; S.stones += opts.stone;
    let left = opts.budget * 60, played = 0; const day = { n: 0, workT: 0, work: 0, stars: 0, drops: 0 };
    if (opts.ust && opts.ust.shop) opts.ust.shop.forEach(([price, n], c) => { for (let k = 0; k < n && S.coins - price >= (opts.ust.keep || 0); k++) { S.coins -= price; S.ust[c]++; S.ustBought++; S.ustCoins += price; L.coinsOut += price; } });   // 商店：每節開場買（留 keep 字元給強化）
    dismantle(S, opts, s); smith(S, opts, r, s);
    if (opts.elite && (nw.zone.forest || 0) >= 1 && S.eliteWon < D.ELITE_MAX) {
      for (let k = 0; k < 2 && (k === 0 || left >= 330 + opts.over * 60 + opts.pad); k++) {
        left -= D.ELITE_SECS + opts.over * 60; played++; recent.push(D.ELITE_SECS); L.eliteTry++;
        if (r() < D.ELITE_P(st.wpm)) {
          S.eliteWon++; L.eliteWin++;
          const mk = REGIONS.forest.mons[Math.floor(r() * 3)];
          dropGear(S, ITEMS, opts, mk, 'forest', highStar(S, 'forest', 0), r, s, true); break;
        }
      }
    }
    for (let h = 0; ; h++) {
      const est = recent.length ? mean(recent.slice(-3)) : 0;
      if (played >= opts.maxPer || (played > 0 && left < est + opts.pad)) break;
      smith(S, opts, r, s);
      const t = pickTarget(S, ITEMS, opts, r, lossStreak);
      const lv = regionLv(t.rk, t.star), gs = gearOf(S, opts);
      if (opts.flow === 'pick' && lossStreak >= 2) {
        const untried = ['guard', 'vine'].find(f => fscore[f] === undefined);
        flowNow = untried || ['none', 'guard', 'vine'].reduce((b, f) => ((fscore[f] ?? -1) > (fscore[b] ?? -1) ? f : b), flowNow);
      }
      const exp = Math.min(1, 0.2 + 0.05 * s);
      const rules = v2Rules({ flow: flowNow, over: { gCap: opts.gCap } });
      const res = simulate(st, t.mk, t.rk, t.star, exp, seed * 1009 + s * 31 + h, { ...ASSUME, hpMul: opts.hpMul(t.rk, t.mk, t.star), rules }, { gear: gs, weapon: S.eq.weapon.wk || S.kind });
      const win = res.result === 'win';
      played++; left -= res.secs + opts.over * 60; recent.push(res.secs);
      L.hunts++; L.downs += res.downs;
      const forestOpen = zoneOpen(nw, 'forest');
      if (forestOpen) { L.fightsAfterForest++; if (t.rk === 'grass') L.grassAfterForest++; }
      if (opts.keepStats) L.fights.push({ s, rk: t.rk, mk: t.mk, star: t.star, win, secs: res.secs, res: res.result, downs: res.downs, atk: gs.atk, hp: gs.hp, cut: gs.cut, shield: gs.shield, warn: gs.warn, g: Math.min(opts.gCap, gs.atk / 100) });
      if (win) { L.wins++; lossStreak = 0; nw.dex[t.mk] = (nw.dex[t.mk] || 0) + 1; if (t.star > (nw.zone[t.rk] || 0) && day.stars < opts.starsPerDay) { nw.zone[t.rk] = t.star; day.stars++; } } else lossStreak++;
      day.n++;
      const full = day.n <= NW_V2.dayFull, u23 = Math.min(1, res.a * res.secs / Math.max(res.secs, 300));
      const fr = win ? 1 : res.valid ? NW_V2.failBase * u23 + (1 - NW_V2.failBase) * res.f * Math.min(1, 2 * u23) : 0;
      if (!win) { if (res.result === 'escape') L.esc++; else L.lost++; }
      if (!res.valid) { fscore[flowNow] = fscore[flowNow] === undefined ? 0 : 0.6 * fscore[flowNow]; continue; }
      fscore[flowNow] = fscore[flowNow] === undefined ? fr : 0.6 * fscore[flowNow] + 0.4 * fr;
      const c = Math.round(huntCoins(lv, true) * fr); S.coins += c; L.coinsIn += c;
      const reg = t.rk;
      for (const [col, lo, hi] of DROPS[reg](t.star)) {
        const n = Math.max(1, Math.round((lo + Math.floor(r() * (hi - lo + 1))) * fr * (full ? 1 : NW_V2.dayHalf)));
        const k = `${t.mk}:${col}`; S.mats[k] = (S.mats[k] || 0) + n;
      }
      const nk = `${t.mk}:${MATC.N[reg]}`, plus = n => { S.mats[nk] = (S.mats[nk] || 0) + n; };
      if (win && full && res.secs < opts.stdFn(t.rk, t.mk, t.star)) { plus(NW_V2.bonusMat); L.fast++; }
      if (full) { day.workT += res.secs * res.a; while (day.workT >= NW_V2.workEvery && day.work < NW_V2.workMax) { day.workT -= NW_V2.workEvery; day.work++; plus(1); L.work++; } if (day.work >= NW_V2.workMax) day.workT = 0; }
      if (win) {
        if (t.star >= RARE.star) {
          const k = `${t.mk}:rare`, p = RARE.p0 + RARE.step * (S.rareDry[t.mk] || 0);
          if (r() < p) { S.mats[k] = (S.mats[k] || 0) + 1; S.rareDry[t.mk] = 0; L.rareGot++; } else S.rareDry[t.mk] = (S.rareDry[t.mk] || 0) + 1;
        }
        if (day.n <= opts.dayDropCap) dropGear(S, ITEMS, opts, t.mk, t.rk, t.star, r, s, false);
        gifts(S, opts, ITEMS, s); if (t.mk === 'wolf') giftWolf(S, t.star, s);
        autoEquip(S, opts);
      }
    }
    dismantle(S, opts, s); smith(S, opts, r, s); gifts(S, opts, ITEMS, s);
    markEvents(S, ITEMS, s);
    L.prog[s] = snap(s);
  }
  smith(S, opts, r, opts.sessions);
  const eq = S.eq;
  return { st, S, log: L, eq, g: gearOf(S, opts), final: snap(opts.sessions) };
}
/* 這一節結束後的「做到了沒」（驗收的獎勵條件）：穿上掉的、湊 2 件／4 件同套、三格綠以上… */
function markEvents(S, ITEMS, s) {
  const ev = S.ev;
  if (ev.wearDrop === undefined && Object.values(S.eq).some(it => it && it.src === 'drop')) ev.wearDrop = s;
  if (ev.green3 === undefined && Object.values(S.eq).filter(it => it && it.q >= 1).length >= 3) ev.green3 = s;
  for (const sid of D.SETS.map(x => x.id)) {
    const n = D.ARMOR_SLOTS.filter(sl => S.got.has(`${sid}:${sl}`)).length;
    if (n >= 2 && ev['set2:' + sid] === undefined) ev['set2:' + sid] = s;
    if (n >= 4 && ev['set4:' + sid] === undefined) ev['set4:' + sid] = s;
    if (n >= 2 && ev.anySet2 === undefined) ev.anySet2 = s;
    if (n >= 4 && ev.anySet4 === undefined) ev.anySet4 = s;
  }
  const done = ITEMS.every(it => S.best[it.key] !== undefined && S.best[it.key] >= it.range[1]);
  const ownedAll = ITEMS.every(it => S.best[it.key] !== undefined);
  if (done && ev.complete === undefined) ev.complete = s;
  if (ownedAll && ev.ownedAll === undefined) ev.ownedAll = s;
  S.log.prog; // 佔位：prog 由呼叫端寫
}

export function runAll(over = {}) {
  const opts = { ...DEFAULTS, ...over }; opts.caps = { ...DEFAULTS.caps, ...(over.caps || {}) };
  const ITEMS = D.buildItems(opts.rangeMode), students = opts.students || loadStudents();
  const runs = [];
  students.forEach((st, i) => { for (let k = 0; k < opts.reps; k++) runs.push(runStudent(st, opts.seedBase + i * 17 + k * 7919, opts, ITEMS)); });
  return { opts, ITEMS, students, runs };
}
export { Q };
