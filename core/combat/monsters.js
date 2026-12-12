import { REGIONS } from '../../data/regions.js';
import { ATTACKS_OPEN } from '../../config/flags.js';
import { ATTACK_DMG, ATTACK_FROM, ATTACKS_V2, MONSTERS } from '../../data/monsters.js';
import { STD_SECS } from '../../data/std-secs.js'; import { STD_SECS_LOOT, FOREST5_HP_LOOT } from '../../data/loot-balance.js'; import { lootOn } from '../gear/formula.js';
import { BAL, FLOWS, HP_PLAYERS, HP_TIER, LANE_W, TIERS } from '../../data/balance.js';
import { GEAR_SLOTS } from '../../data/gear.js';
import { NW_V2, v2On } from '../util/flags.js';
import { equippedItem, gearDef } from '../gear/items.js';
/**
 * @typedef {import('../save/types.js').NwSave} NwSave
 */

/**
 * @param {string} rk
 * @param {number} star
 * @returns {number}
 */
export const regionLv = (rk, star) => {
  const r = REGIONS[rk];
  return Math.round(r.lv[0] + (r.lv[1] - r.lv[0]) * (star - 1) / 4);
};

/* 草原的魔物沒有特殊能力、招式也不帶狀態（老師 2026-12-03）：能力與狀態寫在魔物身上、森林也共用同一隻，
   所以不能直接從 MONSTERS 刪，改成「在哪個區域遇到」才決定生不生效。戰鬥、模擬器都問這幾個函式，不要直接讀 spKey／status。
   菁英魔物（👑）例外：在草原也有能力與狀態（老師 2026-12-03，名字「毒霧跳跳菇」才對得上），一般草原魔物仍然沒有 */
/**
 * @param {string} rk
 * @returns {boolean}
 */
export const plainRegion = rk => !!(REGIONS[rk] && REGIONS[rk].plain);
/**
 * @param {string} mk
 * @param {string} rk
 * @param {boolean} [elite]
 * @returns {string}
 */
export const spKeyOf = (mk, rk, elite) => (plainRegion(rk) && !elite ? '' : (MONSTERS[mk] && MONSTERS[mk].spKey) || '');
/**
 * @param {any} atk
 * @param {string} rk
 * @param {boolean} [elite]
 * @returns {any}
 */
export const statusOf = (atk, rk, elite) => (plainRegion(rk) && !elite ? undefined : atk && atk.status);
/* 魔物的特殊能力說明：有指定區域就照那裡；沒指定（圖鑑）而且牠在草原也在別處出現，就分開寫 */
/**
 * @param {string} mk
 * @param {string} [rk]
 * @param {boolean} [elite]
 * @returns {string}
 */
export const monSp = (mk, rk, elite) => {
  const m = MONSTERS[mk]; if (!m) return '';
  if (rk) return plainRegion(rk) && !elite ? '沒有特別的能力，專心打字就好。' : m.sp;
  const rs = Object.keys(REGIONS).filter(k => (REGIONS[k].mons || []).includes(mk));
  const hasPlain = rs.some(plainRegion), other = rs.find(k => !plainRegion(k));
  return hasPlain && other ? `${REGIONS.grass.name}：沒有特別的能力。${REGIONS[other].name}：${m.sp}` : m.sp;
};
/**
 * @returns {boolean}
 */
export const attacksOn = () => Object.values(ATTACKS_OPEN).some(a => a.length > 0);
/**
 * @param {number} star
 * @returns {number}
 */
export const MAX_CHARS = star => (star <= 2 ? 4 : star <= 4 ? 6 : 8);

/**
 * @param {number} n
 * @returns {number}
 */
export const hpPlayersMul = n => HP_PLAYERS[Math.max(1, Math.min(4, Math.round(n) || 1))];
/**
 * @param {string} mk
 * @param {number} lv
 * @param {string} tier
 * @param {number} [players]
 * @returns {number}
 */
export const monMaxHp = (mk, lv, tier, players = 1) => Math.round((BAL.hpBase + BAL.hpPerLv * lv) * MONSTERS[mk].hpMul * (HP_TIER[tier] || HP_TIER.B) * hpPlayersMul(players));
/**
 * @param {number} lv
 * @param {number} mul
 * @returns {number}
 */
export const monDmg = (lv, mul) => Math.max(4, Math.round((BAL.atkBase + BAL.atkPerLv * lv) * mul));
/**
 * @param {number} lv
 * @param {string} tier
 * @param {boolean} [angryRage]
 * @returns {number}
 */
export const atkInterval = (lv, tier, angryRage) => {
  let t = 30 - 15 * (lv - 1) / 54;
  t *= (TIERS[tier] || TIERS.B).slow;
  return angryRage ? t / 2 : t;
};
/**
 * @param {number} lv
 * @param {string} tier
 * @returns {number}
 */
export const castTime = (lv, tier) => {
  const T = TIERS[tier] || TIERS.B;
  return Math.max(T.castMin, T.cast - Math.floor(lv / 15)) * BAL.castMul;
};

/* 這個存檔現在用哪個流派：由「目前穿著」的裝備決定（老師 2026-12-03：打法不是選的，要穿對應的裝備才有效果）。
   依欄位順序（武器、頭盔、盔甲…）取第一個帶 flow 的裝備；V2 沒開、或沒穿到＝空字串（一般打法）。
   存檔裡舊的 nw.flow 還留著但不再讀（不能刪鍵：merge 存檔刪了雲端也不會消），所以這裡完全不看它 */
/**
 * @param {NwSave} nw
 * @param {boolean} [on]
 * @returns {string}
 */
export const flowOf = (nw, on = v2On()) => {
  if (!on || !nw) return '';
  for (const [slot] of GEAR_SLOTS) {
    const it = equippedItem(nw, slot), d = it && gearDef(it.k);
    if (d && FLOWS[d.flow]) return d.flow;
  }
  return '';
};
/**
 * @param {string} mk
 * @param {number} star
 * @param {boolean} [on]
 * @returns {string[]}
 */
export const attacksFor = (mk, star, on = v2On()) => {
  if (!on) return ATTACKS_OPEN[mk] || [];
  return star < (ATTACK_FROM[mk] || 1) ? [] : (ATTACKS_V2[mk] || []);
};
/**
 * @param {string} mk
 * @param {boolean} [on]
 * @returns {number}
 */
export const attackMul = (mk, on = v2On()) => (on && ATTACK_DMG[mk]) || 1;
/* 血量、預警、出招節奏：V2 不看層級（一律 B／3.0 秒） */
/**
 * @param {string} tier
 * @param {boolean} [on]
 * @returns {string}
 */
export const nwTier = (tier, on = v2On()) => (on ? 'B' : tier);
/**
 * @param {string} tier
 * @param {boolean} [on]
 * @returns {number}
 */
export const nwLaneW = (tier, on = v2On()) => (on ? NW_V2.laneW : (LANE_W[tier] || LANE_W.B));
/* V2：照 sim 的 v2H＝monMaxHp(B) × k ÷ HP_TIER.B（先取整再縮放，模擬器與遊戲才逐點相同）；咕咕鳥★1＝157 */
/**
 * @param {string} mk
 * @param {number} lv
 * @param {string} tier
 * @param {number} [players]
 * @param {boolean} [on]
 * @returns {number}
 */
export const nwMaxHp = (mk, lv, tier, players = 1, on = v2On()) => on ? Math.round(monMaxHp(mk, lv, 'B', players) * NW_V2.k / HP_TIER.B * (lootOn() && lv === regionLv('forest', 5) ? FOREST5_HP_LOOT : 1)) : monMaxHp(mk, lv, tier, players);   // 森林 ★5 ×1.10：旗標 __NW_LOOT__ 才有
/**
 * @param {string} rk
 * @param {string} mk
 * @param {number} star
 * @returns {number}
 */
export const stdSecs = (rk, mk, star) => { const r = (lootOn() && STD_SECS_LOOT[rk + ':' + mk]) || STD_SECS[rk + ':' + mk]; return (r && r[Math.min(5, Math.max(1, star)) - 1]) || 0; };
