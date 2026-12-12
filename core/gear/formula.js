/* 新的武器攻擊力公式（SPEC-GEAR-LOOP §2.4）：基礎(等級) × 品質倍率 × 骰到的數，再加強化。
   只有旗標 __NW_LOOT__ 開了才用（lootOn，預設關）；關著時 itemValue 照舊用 GEAR_TB，所有人的數字一個都不變。
   只定了武器：防具的公式規格寫「照同一個算式、數字用 gear.mjs 定」，要老師選線性換算或規格字面（BALANCE-GEAR-LOOP §8-1）才能做，所以防具仍用舊表。
   lootOn 放在這個沒有 import 其他 core 檔的新檔：core/gear/items.js 要讀它，而 loot.js 會 import forge.js → items.js，放 loot.js 會變循環。 */
import { flag } from '../../config/flags.js';

/* 掉裝備與新公式開不開：預設關（老師點頭、模擬調過數字才開）。測試在 localhost 用 window.__NW_LOOT__ = true 強制 */
export const lootOn = () => flag('__NW_LOOT__', false);

/* 品質倍率與「骰到的數」範圍。橙色倍率老師 2026-12-12 決定 ×1.32（規格表上的 1.27 作廢）；金色固定 1.05、不骰 */
export const QUALITY_MUL = { gray: 1.00, green: 1.06, blue: 1.12, purple: 1.19, orange: 1.32, gold: 1.35 };
export const ROLL_RANGE = { gray: [0.96, 1.00], green: [0.97, 1.02], blue: [0.98, 1.04], purple: [0.99, 1.06], orange: [1.00, 1.08], gold: [1.05, 1.05] };
export const ENH_PER = 0.02;   // 強化每 +1 加這件 +0 數字的 2%（+5＝+10%）；+6～+10 每級 1% 等 SPEC-ENHANCE-10 做的時候再加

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
