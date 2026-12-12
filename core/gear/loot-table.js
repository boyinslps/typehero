/* 掉落裝備表：每件裝備由哪隻魔物掉、屬於哪個套裝、品質區間（低、高顏色的索引）。純資料整理，不 import 任何 core 檔。
   新掉落的 29 件（data/gear-loot.js 的 LOOT_DEFS）＋已上線的 7 件（鍵不能改，品質區間照 docs/research/GEAR-KEY-MAP.md）。 */
import { GEAR_COLORS } from '../../data/gear.js';
import { LOOT_DEFS } from '../../data/gear-loot.js';

const idx = c => GEAR_COLORS.indexOf(c);
/* 已上線 7 件的掉落資料：套裝所在區域由 set 的字尾決定（_g 草原、_f 森林）。品質區間：草原頭盔護手 灰～藍、盔甲護腳 灰～紫；炎牙套盔甲 綠～橙；炎牙刀 藍～橙 */
const LIVE = {
  coo_hat: ['coo', 'coo_g', 'helm', 'gray', 'blue'], coo_gloves: ['coo', 'coo_g', 'gloves', 'gray', 'blue'],
  shroom_cap: ['shroom', 'shroom_g', 'helm', 'gray', 'blue'], frog_vest: ['frog', 'frog_g', 'armor', 'gray', 'purple'],
  frog_boots: ['frog', 'frog_g', 'boots', 'gray', 'purple'], wolf_mail: ['wolf', 'wolf_f', 'armor', 'green', 'orange'],
  flame_dagger: ['wolf', null, 'weapon', 'blue', 'orange']
};
/** @type {Record<string, { mk: string, set: string|null, slot: string, lo: number, hi: number }>} */
export const LOOT_TABLE = Object.assign(
  Object.fromEntries(Object.entries(LIVE).map(([k, [mk, set, slot, lo, hi]]) => [k, { mk, set, slot, lo: idx(lo), hi: idx(hi) }])),
  Object.fromEntries(Object.entries(LOOT_DEFS).map(([k, d]) => [k, { mk: d.mk, set: d.set, slot: d.slot, lo: idx(d.q[0]), hi: idx(d.q[1]) }]))
);
