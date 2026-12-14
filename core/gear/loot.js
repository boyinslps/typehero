/* 掉裝備（SPEC-GEAR-LOOP §3.2）：骰品質 → 骰裝備 → 骰數值。純函式，亂數（rnd，回 0～1）由呼叫端傳進來，tools/nw-sim 與單元測試共用。
   這一版只有「怎麼骰」，還沒有任何畫面或結算呼叫它（旗標 LOOT_ON 預設關，見 config/flags.js）：數字都是規格的「起點」，
   魔物血量、GEAR_CAP、掉落機率要用模擬器調過、老師同意才開（HANDOFF-GEAR-LOOP §3）。
   裝備表＝新掉落的 29 件（data/gear-loot.js 的 LOOT_DEFS）＋已上線的 7 件（鍵不能改，品質區間照 docs/research/GEAR-KEY-MAP.md）。 */
import { GEAR_COLORS, GEAR_MAX } from '../../data/gear.js';
import { lootOn } from './formula.js';
import { newGearId } from './forge.js';
import { gearFields } from './fields.js';
import { LOOT_TABLE } from './loot-table.js';

/** 每個星級的顏色機率（規格 §2.2；金色不從魔物掉）。elite＝菁英那一列 */
export const COLOR_ODDS = {
  1: { gray: 70, green: 25, blue: 5 },
  2: { gray: 55, green: 30, blue: 12, purple: 3 },
  3: { gray: 40, green: 35, blue: 18, purple: 6, orange: 1 },
  4: { gray: 25, green: 38, blue: 25, purple: 10, orange: 2 },
  5: { gray: 15, green: 35, blue: 30, purple: 15, orange: 5 },
  elite: { green: 30, blue: 40, purple: 22, orange: 8 }
};
export const DROP_BASE = 0.22;      // 打贏一場掉裝備的起點機率。老師 2026-12-14 要「平均約 35%」：起點 0.22＋保底每場 0.10，算出長期平均 ≈ 35.2%（起點 0.35 時是 44.6%）
export const DROP_PITY = 0.10;      // 每沒掉一場多加的機率（每隻魔物各自算）。跟 tools/nw-sim 的 p0＋pity×連續沒掉場數 同一個算法；平均每場掉落率＝1 ÷ Σₙ Πⱼ<ₙ（1−min(1, 起點＋0.10·j)）
export const PREFER_NEW = 0.7;      // 還沒有的優先
export { LOOT_TABLE };   // 表搬到 loot-table.js（forge.js 的強化材料也要查，而 loot.js import forge.js，放這裡會循環）
const idx = c => GEAR_COLORS.indexOf(c);
/** 套裝在哪一區掉（沒有套裝＝主題武器，哪一區都掉） */
const setRegion = set => (set ? (set.endsWith('_f') ? 'forest' : 'grass') : null);

/** 裝備等級（SPEC §2.4）：草原 1～5、森林 6～10；區域起點之後的區域另表，這裡先照每區 5 級往後排 */
const REGION_BASE = { grass: 0, forest: 5, coast: 10, volcano: 10, snow: 15, sky: 15, abyss: 15 };
export const gearLv = (rk, star) => (REGION_BASE[rk] ?? 0) + Math.max(1, Math.min(5, star | 0));

/**
 * 骰品質。
 * @param {number|'elite'} star
 * @param {() => number} rnd
 * @returns {string}
 */
export function rollColor(star, rnd) {
  const t = COLOR_ODDS[star] || COLOR_ODDS[1], total = Object.values(t).reduce((a, b) => a + b, 0);
  let x = rnd() * total;
  for (const [c, w] of Object.entries(t)) { if ((x -= w) < 0) return c; }
  return Object.keys(t)[0];
}
/**
 * 這隻魔物在這一區會掉的裝備（套裝照區域，主題武器哪一區都掉）。
 * @param {string} mk
 * @param {string} rk
 * @returns {string[]}
 */
export const lootPool = (mk, rk) => Object.keys(LOOT_TABLE).filter(k => { const d = LOOT_TABLE[k]; return d.mk === mk && (!d.set || setRegion(d.set) === rk); });

/**
 * 骰裝備：挑品質區間包含這個顏色的；沒有就往下降一級再找，降到底還沒有就往上找最近的（BALANCE-GEAR-LOOP §8-4，不然會掉空）。
 * 還沒有的優先 PREFER_NEW。
 * @param {string[]} pool
 * @param {string} color
 * @param {Set<string>|string[]} owned  已經有的裝備鍵
 * @param {() => number} rnd
 * @returns {{ k: string, c: string } | null}
 */
export function pickLoot(pool, color, owned, rnd) {
  if (!pool.length) return null;
  const have = owned instanceof Set ? owned : new Set(owned), start = Math.max(0, idx(color));
  const order = []; for (let i = start; i >= 0; i--) order.push(i); for (let i = start + 1; i < GEAR_COLORS.length; i++) order.push(i);
  for (const ci of order) {
    const fit = pool.filter(k => LOOT_TABLE[k].lo <= ci && ci <= LOOT_TABLE[k].hi);
    if (!fit.length) continue;
    const fresh = fit.filter(k => !have.has(k));
    const from = fresh.length && (fresh.length === fit.length || rnd() < PREFER_NEW) ? fresh : fit;
    return { k: from[Math.floor(rnd() * from.length) % from.length], c: GEAR_COLORS[ci] };
  }
  return null;
}
/** 骰數值：0～100 的整數（存 `r`），範圍照品質換算成倍率是公式的事（步驟 D 的數值那版） */
export const rollR = rnd => Math.floor(rnd() * 101);

/**
 * 打贏一場：掉不掉、掉什麼。不改存檔；保底計數由呼叫端用回傳的 dry 寫回 nw.bpDry['g:'+mk]。
 * @param {{ bpDry?: Record<string, number>, gear?: { k: string }[] }} nw
 * @param {{ rk: string, mk: string, star: number, elite?: boolean }} run  打贏的那一場
 * @param {() => number} rnd
 * @returns {{ drop: { k: string, c: string, lv: number, r: number } | null, dry: number }}
 */
export function rollLoot(nw, run, rnd) {
  const dry = (nw.bpDry && nw.bpDry['g:' + run.mk]) || 0;
  const p = Math.min(1, DROP_BASE + DROP_PITY * dry);
  if (!run.elite && rnd() >= p) return { drop: null, dry: dry + 1 };
  const picked = pickLoot(lootPool(run.mk, run.rk), rollColor(run.elite ? 'elite' : run.star, rnd), new Set((nw.gear || []).map(g => g.k)), rnd);
  if (!picked) return { drop: null, dry: dry + 1 };
  return { drop: { k: picked.k, c: picked.c, lv: gearLv(run.rk, run.star), r: rollR(rnd) }, dry: 0 };
}

export { lootOn };   // 旗標在 formula.js（items.js 也要讀，放這裡會循環引用）

/**
 * 把掉到的裝備放進背包。背包滿了回 'full'（規格說要放郵筒，郵筒那段還沒做：滿了這件先不發，結算畫面提醒去拆解／整理）。
 * @param {any} nw
 * @param {{ k: string, c: string, lv: number, r: number }} drop
 * @param {number} [now]
 * @returns {any | 'full'}
 */
export function addLoot(nw, drop, now = Date.now()) {
  if ((nw.gear || []).length >= GEAR_MAX) return 'full';
  const it = gearFields({ id: newGearId(nw, now), k: drop.k, c: drop.c, p: 0, t: now, lv: drop.lv, r: drop.r });
  nw.gear.push(it);
  return it;
}

/**
 * 打贏一場之後的掉裝備整套：骰、寫保底、放進背包。輸、逃走不呼叫（不掉也不累進保底）；菁英 res.elite 一定掉。
 * @param {any} nw
 * @param {any} res  結算的結果（rk／mk／star／elite）
 * @param {() => number} [rnd]
 * @returns {{ k: string, c: string, lv: number, r: number, full: boolean, n: number } | null}
 */
export function lootAfterWin(nw, res, rnd = Math.random) {
  const lo = rollLoot(nw, res, rnd); nw.bpDry = nw.bpDry || {}; nw.bpDry['g:' + res.mk] = lo.dry;
  if (!lo.drop) return null;
  const full = addLoot(nw, lo.drop) === 'full';
  return { ...lo.drop, full, n: (nw.gear || []).length };   // n：現在背包幾件，結算畫面用它提醒快滿了
}
