import { ATTACKS_OPEN } from '../../config/flags.js';
import { ATTACKS_V2, MONSTERS } from '../../data/monsters.js';
import { ELEM_DOWN, ELEM_UP, GEAR_CAP, GEAR_SLOTS } from '../../data/gear.js'; import { GEAR_CAP_LOOT, GEAR_CAP_LOOT_DEFAULT } from '../../data/loot-balance.js';
import { v2On } from '../util/flags.js';
import { equippedItem, gearDef, itemPower, itemValue } from './items.js'; import { lootOn } from './formula.js';
/**
 * @typedef {import('../save/types.js').NwSave} NwSave
 * @typedef {import('../save/types.js').GearStats} GearStats
 */

/* 現在會攻擊玩家的魔物（從 ATTACKS_OPEN 算：之後開放更多攻擊，說明文字自動更新） */
/**
 * @param {string} k
 * @returns {string}
 */
export const monShortName = k => (MONSTERS[k] ? MONSTERS[k].name.replace(/（.*?）/g, '') : k);
/**
 * @returns {string[]}
 */
export const attackingMons = () => { const T = v2On() ? ATTACKS_V2 : ATTACKS_OPEN; return Object.keys(T).filter(k => MONSTERS[k] && !MONSTERS[k].wip && T[k].length); };
/* 防具／武器的一句話說明；防具一律多一行「對會攻擊的魔物才有用」 */
/**
 * @param {string} slot
 * @returns {string}
 */
export function slotNote(slot) {
  if (slot === 'weapon') return '打對的字，傷害會變多。';
  const who = attackingMons().map(monShortName).join('、') || '還沒有';
  return `對會攻擊你的魔物才有用。現在會攻擊的：${who}。`;
}

/* 五格加總。戰鬥用：atk（傷害 × atk/100）、elem、hp（生命上限加多少）、cut（招式傷害少幾成）、shield（舉盾多幾秒）、warn（紅線早幾秒）；pw＝戰力 */
/**
 * @param {NwSave} nw
 * @returns {GearStats}
 */
export function gearStats(nw) {
  const s = { atk: 100, elem: null, hp: 0, cut: 0, shield: 0, warn: 0, pw: 0 };
  for (const [slot] of GEAR_SLOTS) {
    const it = equippedItem(nw, slot), d = it && gearDef(it.k);
    if (!d || d.slot !== slot) continue;
    const v = itemValue(it);
    s.pw += itemPower(it);
    if (slot === 'weapon') { s.atk = v; s.elem = d.elem || null; }
    else if (slot === 'helm') s.hp = v;
    else if (slot === 'armor') s.cut = v;
    else if (slot === 'gloves') s.shield = v;
    else s.warn = v;
  }
  return s;
}
/* 打到某隻魔物時武器的總倍率（攻擊力 × 屬性） */
/**
 * @param {string|null|undefined} elem
 * @param {string} mk
 * @returns {number}
 */
export function elemMulOf(elem, mk) {
  const m = MONSTERS[mk];
  if (!elem || !m || lootOn()) return 1;   // 屬性克制砍掉（SPEC-GEAR-LOOP §2.7，旗標 __NW_LOOT__ 預設關）
  return m.fear === elem ? ELEM_UP : m.resist === elem ? ELEM_DOWN : 1;
}
/**
 * @param {GearStats} gs
 * @param {string} mk
 * @returns {number}
 */
export const gearMul = (gs, mk, rk = '') => Math.min(lootOn() ? (GEAR_CAP_LOOT[rk] || GEAR_CAP_LOOT_DEFAULT) : GEAR_CAP, gs.atk / 100 * elemMulOf(gs.elem, mk));   // 旗標開：每區各自的上限（data/loot-balance.js）
