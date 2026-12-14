/* 新的武器攻擊力公式（SPEC-GEAR-LOOP §2.4）：基礎(等級) × 品質倍率 × 骰到的數，再加強化。
   只有旗標 __NW_LOOT__ 開了才用（lootOn，預設關）；關著時 itemValue 照舊用 GEAR_TB，所有人的數字一個都不變。
   防具用「線性換算」（老師 2026-12-14 決定，tools/nw-sim/loot-data.mjs 的 armorVal('lin')）：值 ＝ 灰 +0 現值 ＋ 斜率 ×（武器等效倍數 u − 1）；盔甲受傷少上限 35%。
   只有「新掉落的 29 件」（LOOT_GEAR）走新公式；舊的 GEAR_DEFS 裝備（含已上線 7 件、初心武器、老師送的）一律照舊表，所以舊學生的數字旗標開了也不變（itemValue 以鍵分，不看 lv／r：舊裝備的 lv／r 是步驟 B 補的預設值，分不出來）。
   lootOn 放在這個沒有 import 其他 core 檔的新檔：core/gear/items.js 要讀它，而 loot.js 會 import forge.js → items.js，放 loot.js 會變循環。 */
import { flag } from '../../config/flags.js';

/* 掉裝備與新公式開不開：預設開（老師 2026-12-14 決定上線）。出事要收回：改回 false 重新發版，學生的裝備不會消失。測試在 localhost 用 window.__NW_LOOT__ = false／true 強制 */
export const lootOn = () => flag('__NW_LOOT__', true);

/* 品質倍率與「骰到的數」範圍。橙色倍率老師 2026-12-12 決定 ×1.32（規格表上的 1.27 作廢）；金色固定 1.05、不骰 */
export const QUALITY_MUL = { gray: 1.00, green: 1.06, blue: 1.12, purple: 1.19, orange: 1.32, gold: 1.35 };
export const ROLL_RANGE = { gray: [0.96, 1.00], green: [0.97, 1.02], blue: [0.98, 1.04], purple: [0.99, 1.06], orange: [1.00, 1.08], gold: [1.05, 1.05] };
export const ENH_PER = 0.02;   // 強化每 +1 加這件 +0 數字的 2%（+5＝+10%）；+6～+10 每級 1% 等 SPEC-ENHANCE-10 做的時候再加

/** 防具：灰 +0 的現值、每升 1 個 u 多多少、受傷少上限（頭盔生命、護手舉盾秒、護腳紅線秒沒有上限） */
export const ARMOR_BASE = { helm: 10, armor: 0.05, gloves: 0.2, boots: 0.10 };
export const ARMOR_SLOPE = { helm: 150, armor: 0.5, gloves: 2.0, boots: 1.0 };
export const ARMOR_CUT_CAP = 0.35;

/**
 * 一件的「武器等效倍數」u（武器攻擊力＝100u）：基礎(等級)／100 × 品質倍率 × 骰到的數 × 強化。
 * @param {{ c: string, p?: number, lv?: number, r?: number }} it
 * @returns {number}
 */
export function uOf(it) {
  const lv = Math.max(1, it.lv || 1), mul = QUALITY_MUL[it.c] ?? 1, [lo, hi] = ROLL_RANGE[it.c] || [1, 1];
  const r = (typeof it.r === 'number' ? Math.max(0, Math.min(100, it.r)) : 50) / 100;
  return (97 + 3 * lv) / 100 * mul * (lo + (hi - lo) * r) * (1 + ENH_PER * Math.max(0, it.p || 0));
}

/**
 * 防具的數字（+0 加強化）。進位照 slotValue 的存法：頭盔整數、盔甲小數 2 位（顯示成 %）、護手與護腳小數 2 位。
 * @param {'helm'|'armor'|'gloves'|'boots'} slot
 * @param {{ c: string, p?: number, lv?: number, r?: number }} it
 * @returns {number}
 */
export function armorValue(slot, it) {
  const v = ARMOR_BASE[slot] + ARMOR_SLOPE[slot] * (uOf(it) - 1);
  if (slot === 'helm') return Math.round(v);
  return Math.round((slot === 'armor' ? Math.min(ARMOR_CUT_CAP, v) : v) * 100) / 100;
}

/**
 * 武器攻擊力（+0 加強化）。
 * @param {{ c: string, p?: number, lv?: number, r?: number }} it
 * @returns {number}
 */
export function weaponAtk(it) {
  const lv = Math.max(1, it.lv || 1), mul = QUALITY_MUL[it.c] ?? 1, [lo, hi] = ROLL_RANGE[it.c] || [1, 1];
  const r = (typeof it.r === 'number' ? Math.max(0, Math.min(100, it.r)) : 50) / 100;
  const plus0 = (97 + 3 * lv) * mul * (lo + (hi - lo) * r);
  return Math.round(plus0 * (1 + ENH_PER * Math.max(0, it.p || 0)));
}
