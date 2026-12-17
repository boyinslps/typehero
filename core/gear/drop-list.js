/* 一隻魔物會掉什麼：材料（含數量）與裝備，每一項帶「品質範圍」（最低色～最高色）。
   為什麼從 LOOT_TABLE／魔物 drops 現算：圖鑑與委託板的掉落圖案要「畫最高品質、旁邊寫範圍」，
   掉落表一改（例如某件多了橙色），畫面不用跟著改。純資料整理，不碰畫面。 */
import { MONSTERS } from '../../data/monsters.js';
import { GEAR_COLORS } from '../../data/gear.js';
import { COLOR_NAME } from '../../data/mats.js';
import { LOOT_TABLE } from './loot-table.js';
import { gearDef } from './items.js';

const SLOT_ORDER = ['helm', 'armor', 'gloves', 'boots', 'weapon'];
/* 套裝在哪一區掉：字尾 _f 森林、其他草原；主題武器（沒有套裝）哪一區都掉 */
const regionOfSet = set => (set ? (set.endsWith('_f') ? 'forest' : 'grass') : null);

/**
 * 品質範圍的白話：同一色只寫一個字（「灰」），不同色寫「灰～藍」。
 * @param {string} lo
 * @param {string} hi
 */
export const rangeText = (lo, hi) => (lo === hi ? (COLOR_NAME[lo] || '') : `${COLOR_NAME[lo] || ''}～${COLOR_NAME[hi] || ''}`);

/**
 * @param {string} mk  魔物鍵
 * @param {string} [rk]  只要這一區掉的（沒給＝全部區域）
 * @returns {{ mats: { id: string, name: string, min: number, max: number, lo: string, hi: string }[],
 *   gear: { k: string, name: string, slot: string, kind: 'gear'|'weapon', region: string|null, lo: string, hi: string }[] }}
 */
export function dropList(mk, rk) {
  const m = MONSTERS[mk];
  const mats = ((m && m.drops) || []).map(([id, name, color, min, max]) => ({ id, name, min, max, lo: color, hi: color }));
  const gear = Object.entries(LOOT_TABLE)
    .filter(([, d]) => d.mk === mk && (!rk || !d.set || regionOfSet(d.set) === rk))
    .map(([k, d]) => { const def = gearDef(k); return { k, name: def ? def.name : k, slot: d.slot, kind: /** @type {'gear'|'weapon'} */ (d.slot === 'weapon' ? 'weapon' : 'gear'), region: regionOfSet(d.set), lo: GEAR_COLORS[d.lo], hi: GEAR_COLORS[d.hi] }; })
    .sort((a, b) => SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot));
  return { mats, gear };
}
