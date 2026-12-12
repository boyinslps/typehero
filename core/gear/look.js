import { DEFAULT_LOOK, LOOK } from '../../data/look.js';
import { COLOR_HEX } from '../../data/mats.js';
import { LOOT_WEAPONS } from '../../data/gear-loot.js';
import { equippedItem, gearDef } from './items.js';
/** @typedef {import('../save/types.js').NwSave} NwSave */

/**
 * @param {any} look
 * @param {string|null|undefined} weapon
 * @param {any} [gear]
 * @returns {any}
 */
export function heroLook(look, weapon, gear) {
  const l = Object.assign({}, DEFAULT_LOOK, look || {});
  /* 炎牙刀畫成雙刀、刀身多一道橘紅（wfx）；其他武器種類照原樣 */
  /* 掉落武器（coo_bow…）換成它的種類才畫得出手上的武器；測試者之刃有自己的畫法，所以只換 LOOT_WEAPONS 的鍵 */
  const w = weapon === 'flame_dagger' ? 'dagger' : (weapon && Object.prototype.hasOwnProperty.call(LOOT_WEAPONS, weapon)) ? LOOT_WEAPONS[weapon].base : (weapon || 'staff');
  return Object.assign({
    style: LOOK.styles[l.style] ? LOOK.styles[l.style][0] : 'short',
    hair: LOOK.hairColors[l.hair] || LOOK.hairColors[0],
    skin: LOOK.skins[l.skin] || LOOK.skins[1],
    armor: '#8d8d8d', trim: '#b8b8b8', helm: 'none', weapon: w
  }, weapon === 'flame_dagger' ? { wfx: 'fire' } : {}, gear || {});
}

/* 外觀：給 heroLook(look, weapon, gear) 的 gear 參數。沒穿的格子不寫，用 heroLook 的預設（灰盔甲、沒頭盔）。
   花邊：+0～+2 比主色深一點、+3～+4 稀有度色、+5 金色（SPEC §3.9） */
const hx = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
/**
 * @param {string} c
 * @param {number} f
 * @returns {string}
 */
export function shadeHex(c, f) {
  const v = hx(c).map(n => f < 0 ? n * (1 + f) : n + (255 - n) * f);
  return '#' + v.map(n => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')).join('');
}
const trimOf = (it, main) => it.p >= 5 ? '#e8b64c' : it.p >= 3 ? (COLOR_HEX[it.c] || '#e8b64c') : shadeHex(main, -.35);
/**
 * @param {NwSave} nw
 * @returns {any}
 */
export function gearLook(nw) {
  const L = {};
  const w = equippedItem(nw, 'weapon'), wd = w && gearDef(w.k);
  if (wd && wd.elem) L.wfx = wd.elem;
  const helm = equippedItem(nw, 'helm'), hd = helm && gearDef(helm.k);
  if (hd && hd.look) { L.helm = hd.look.helm || 'none'; L.helmC = hd.look.color; L.helmTrim = trimOf(helm, hd.look.color); }
  const armor = equippedItem(nw, 'armor'), ad = armor && gearDef(armor.k);
  if (ad && ad.look) { L.armor = ad.look.color; L.trim = trimOf(armor, ad.look.color); }
  const gl = equippedItem(nw, 'gloves'), gd = gl && gearDef(gl.k);
  if (gd && gd.look) L.hands = gd.look.color;
  const bt = equippedItem(nw, 'boots'), bd = bt && gearDef(bt.k);
  if (bd && bd.look) L.boots = bd.look.color;
  return L;
}
