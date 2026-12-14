/* 結算畫面「掉了一件裝備」那一格（掉裝備旗標開了才有 sum.loot）。獨立一檔：result.js 是行數只准降不准升的舊大檔。 */
import { COLOR_HEX, COLOR_NAME } from '../data/mats.js';
import { gearDef } from '../core/gear/items.js';
import { GEAR_MAX } from '../data/gear.js'; import { nearFull } from '../data/loot-balance.js';

/**
 * @param {any} sum
 * @param {(inner: string, extra?: string) => string} slot  result.js 的格子外框
 * @returns {string}
 */
export function lootSlot(sum, slot) {
  const l = sum.loot, d = l && gearDef(l.k); if (!d) return '';
  const col = COLOR_HEX[l.c];
  const note = l.full ? `背包滿了（${GEAR_MAX} 件），這件沒有發。去鐵匠鋪「分解」整理一下` : l.n >= nearFull(GEAR_MAX) ? `背包快滿了（${l.n}／${GEAR_MAX} 件），去鐵匠鋪「分解」整理一下` : '';
  return slot(`<span style="font-size:1.3em;color:${col}">🛡</span><span style="color:${col}">${d.name}（${COLOR_NAME[l.c]}）Lv ${l.lv}</span><b class="px-cursor" style="margin-left:auto;color:#ffd98a">${l.full ? '背包滿了' : '新！'}</b>`, `outline:3px solid ${col}`) + (note ? slot(`<span style="color:#ffd98a">🎒 ${note}</span>`) : '');
}
