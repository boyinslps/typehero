/* 材料與圖紙的名稱表（由魔物、初心武器、裝備導出，不手寫）與顏色。 */
import { MONSTERS } from './monsters.js';
import { STARTERS } from './weapons.js';
import { GEAR_DEFS, defColors } from './gear.js'; import { UST_COLORS, UST_ID, UST_NAME } from './ust.js';

export const COLOR_NAME = { gray: '灰', green: '綠', blue: '藍', purple: '紫', orange: '橙', gold: '金' };
export const COLOR_HEX = { gray: '#9aa3ad', green: '#6aa84f', blue: '#3f9be0', purple: '#a06ad8', orange: '#e8701a', gold: '#ffe14d' };

/* 材料與圖紙的名稱表：{ id: [名稱, 顏色] }。背包、信箱領取、教師頁「給東西」的清單都從這裡來，
   魔物的 drops／rare、初心武器圖紙一加，各處就自動多一項，不用另外登記。 */
export const MAT_INFO = (() => {
  const m = {};
  Object.values(MONSTERS).forEach(mo => {
    (mo.drops || []).forEach(([id, name, color]) => { m[id] = [name, color]; });
    (mo.rare || []).forEach(([id, name, color]) => { m[id] = [name.replace('📜 ', ''), color]; });
  });
  Object.entries(STARTERS).forEach(([k, st]) => { m['bp_' + k] = [st.name + '圖紙', 'gray']; });
  /* 怪物不掉、鐵匠送的圖紙（布裝）：名稱跟顏色照那件最低的版本 */
  Object.values(GEAR_DEFS).forEach(d => { if (d.bp && !m[d.bp]) m[d.bp] = [d.name + '圖紙', defColors(d)[0] || 'gray']; }); UST_COLORS.forEach(c => { m[UST_ID[c]] = [UST_NAME[c], c]; });   // 強化石（data/ust.js）
  return m;
})();
