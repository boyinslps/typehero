import { EXTRA_WEAPONS, GIFT_WEAPONS, STARTERS } from '../../data/weapons.js';
import { LOOT_WEAPONS } from '../../data/gear-loot.js';
import { equippedItem, gearDef } from './items.js';
/** @typedef {import('../save/types.js').NwSave} NwSave */

const hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
/**
 * @param {string} k
 * @returns {any}
 */
export const weaponInfo = k => STARTERS[k] || (hasOwn(GIFT_WEAPONS, k) && GIFT_WEAPONS[k]) || (hasOwn(EXTRA_WEAPONS, k) && EXTRA_WEAPONS[k]) || (hasOwn(LOOT_WEAPONS, k) && LOOT_WEAPONS[k]) || null;
/**
 * @param {string} k
 * @returns {string}
 */
export const weaponBase = k => (hasOwn(GIFT_WEAPONS, k) && GIFT_WEAPONS[k].base) || (hasOwn(EXTRA_WEAPONS, k) && EXTRA_WEAPONS[k].base) || (hasOwn(LOOT_WEAPONS, k) && LOOT_WEAPONS[k].base) || k;
/* 現在拿的武器種類（'staff'、'testblade'、'flame_dagger'…）。2b 起看 eq.weapon 那件裝備；
   還沒轉成裝備格式的存檔（教師頁讀到的舊資料）退回舊的 equip／starter 規則 */
/**
 * @param {NwSave} nw
 * @returns {string}
 */
export const curWeapon = nw => {
  const it = nw && nw.gearV === 1 ? equippedItem(nw, 'weapon') : null, d = it && gearDef(it.k);
  if (d && d.wk) return d.wk;
  return (nw.equip && (nw.gw || []).includes(nw.equip)) ? nw.equip : nw.starter;
};
