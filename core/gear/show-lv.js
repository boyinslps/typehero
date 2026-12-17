/* 裝備上顯示的 Lv：跟「掉它的魔物」的等級一樣（草原 ★1～5 → 魔物 Lv 1、4、7、9、12；森林 ★1～5 → Lv 10、13、16、19、22）。
   裝備自己存的 lv 是 1～10（戰力公式 (97+3·lv) 用它），改了會動到平衡，所以只在「畫出來」這一步換算，存檔與戰力不變。 */
import { regionLv } from '../combat/monsters.js';

/** @param {{ lv?: number }} it @returns {number} */
export const gearShowLv = it => {
  const n = Math.max(1, Math.round((it && it.lv) || 1));
  if (n <= 5) return regionLv('grass', n);
  if (n <= 10) return regionLv('forest', n - 5);
  return regionLv('forest', 5) + (n - 10) * 3;   // 還沒開放的區域：先照每級加 3 往後排
};
/** @param {{ lv?: number }} it */
export const lvTag = it => 'Lv' + gearShowLv(it);
