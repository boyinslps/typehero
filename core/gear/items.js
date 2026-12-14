import { GEAR_COLORS, GEAR_DEFS, GEAR_TB, POWER_BASE, defColors } from '../../data/gear.js';
import { GIFT_WEAPONS } from '../../data/weapons.js';
import { LOOT_GEAR } from '../../data/gear-loot.js'; import { lootOn, weaponAtk, armorValue } from './formula.js';
/**
 * @typedef {import('../save/types.js').NwSave} NwSave
 * @typedef {import('../save/types.js').GearItem} GearItem
 * @typedef {import('../save/types.js').GearDef} GearDef
 */
/* defColors 的算法放在 data/gear.js（data/mats.js 也要用，而 data/ 不能 import core/），這裡原名再出口 */
export { defColors };
/* ══ 裝備（第 2 段 2b，docs/SPEC-STAGE2.md §3）══
   一格一個數字（GDD §2.1）。全部是純函式，戰鬥（nw-battle.js）、人物卡（nw-card.js）、鐵匠鋪（nw-forge.js）、
   教師頁、tools/nw-sim 共用；存檔欄位：gearV、gear（每件 { id, k, c, p, t }）、eq（五格各指向一件的 id）、forge、bpDry。
   數值怎麼來的、為什麼比 GDD §14.12 小：docs/SPEC-STAGE2.md §3.2 與 docs/BALANCE-GEAR-2B.md（tools/nw-sim/gear.mjs 的結果）。
   武器＋屬性合起來最高 ×1.37（GEAR_CAP；藍 +5 的 130 × 屬性 1.05＝1.365）；防具只對「會攻擊的魔物」有用（attackingMons）。
   2026-11-24 起的數值是 docs/SPEC-BALANCE-V2.md §9（下一色 +0 ＝ 上一色 +5）。 */
/**
 * @param {string} c
 * @returns {number}
 */
export const colorRank = c => GEAR_COLORS.indexOf(c);
const r2 = x => Math.round(x * 100) / 100;
/* 一件的數字：武器＝攻擊力、頭盔＝生命、盔甲＝受傷少（比例）、護手＝舉盾多幾秒、護腳＝紅線早幾秒 */
/**
 * @param {string} slot
 * @param {string} c
 * @param {number} p
 * @param {number|null} [fixed]
 * @returns {number}
 */
export function slotValue(slot, c, p, fixed) {
  const t = GEAR_TB[slot], i = Math.max(0, colorRank(c));
  const base = (fixed != null) ? fixed : t.base[i];
  return r2(base + t.per * p);
}
/**
 * @param {string} c
 * @param {number} p
 * @returns {number}
 */
export const gearPowerOf = (c, p) => (POWER_BASE[c] || 10) + 2 * p;
/* 只掉落的裝備（LOOT_GEAR）也是一件裝備，但不在 GEAR_DEFS：打造、圖紙、圖鑑來源都走 GEAR_DEFS，不會看到它們。
   老師送的武器（GIFT_WEAPONS，例：測試者之刃）也是一件裝備：綠色，攻擊力＝100 × dmgMul（測試者之刃 112），可以強化 */
/**
 * @param {any} k
 * @returns {GearDef|null}
 */
export function gearDef(k) {
  if (typeof k !== 'string') return null;
  if (Object.prototype.hasOwnProperty.call(GEAR_DEFS, k)) return GEAR_DEFS[k];
  if (Object.prototype.hasOwnProperty.call(LOOT_GEAR, k)) return LOOT_GEAR[k];
  const w = Object.prototype.hasOwnProperty.call(GIFT_WEAPONS, k) ? GIFT_WEAPONS[k] : null;
  return w ? { name: w.name, slot: 'weapon', wk: k, bp: null, fixed: { c: 'green', atk: Math.round(100 * (w.dmgMul || 1)) }, ver: {}, gift: true } : null;
}
/**
 * @returns {string[]}
 */
export const gearKeys = () => Object.keys(GEAR_DEFS);
/**
 * @param {GearDef|null} d
 * @returns {string}
 */
export const defTopColor = d => { const l = defColors(d); return l[l.length - 1] || 'gray'; };
/* ── 一件裝備、一個存檔 ── */
/**
 * @param {NwSave|null|undefined} nw
 * @param {string|null|undefined} id
 * @returns {GearItem|null}
 */
export const gearItem = (nw, id) => (nw && Array.isArray(nw.gear) && id) ? (nw.gear.find(g => g.id === id) || null) : null;
/**
 * @param {NwSave|null|undefined} nw
 * @param {string} slot
 * @returns {GearItem|null}
 */
export const equippedItem = (nw, slot) => (nw && nw.eq) ? gearItem(nw, nw.eq[slot]) : null;
/**
 * @param {GearItem} it
 * @returns {string}
 */
export const itemName = it => { const d = gearDef(it.k); return (d ? d.name : '？？？') + (it.p ? ` +${it.p}` : ''); };
/**
 * @param {GearItem} it
 * @returns {number}
 */
export const itemPower = it => gearPowerOf(it.c, it.p);
export function itemValue(it) {
  const d = gearDef(it.k); if (!d) return 0;
  return lootOn() && LOOT_GEAR[it.k] && !d.fixed ? (d.slot === 'weapon' ? weaponAtk(it) : armorValue(/** @type {any} */ (d.slot), it)) : slotValue(d.slot, it.c, it.p, d.fixed ? d.fixed.atk : null);   // 新公式只管新掉落的 29 件，舊裝備照舊表（旗標 __NW_LOOT__）
}
/* 學生看到的那句數字說明 */
/**
 * @param {string} slot
 * @param {number} v
 * @returns {string}
 */
export function valueText(slot, v) {
  if (slot === 'weapon') return `攻擊力 ${v}`;
  if (slot === 'helm') return `生命 +${v}`;
  if (slot === 'armor') return `受傷少 ${Math.round(v * 100)}%`;
  if (slot === 'gloves') return `舉盾多 ${v} 秒`;
  return `紅線早 ${v} 秒出現`;
}
export const itemText = it => { const d = gearDef(it.k); return d ? valueText(d.slot, itemValue(it)) : ''; };
