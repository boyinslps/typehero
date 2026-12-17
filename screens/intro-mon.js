/* 第一次打某隻魔物前跳的「特性說明」頁（introOnce 的 INTROS 會併入）。文字直接用 MONSTERS 的 sp（圖鑑也是同一句），新魔物不用另外寫。 */
import { MONSTERS } from '../data/monsters.js';

const MON_ICON = { coo: '🐦', frog: '🐸', shroom: '🍄', wolf: '🐺' };
const LEAN = { '偏閃避': '躲的招式比較多', '偏防禦': '要擋的招式比較多', '一半一半': '躲和擋的招式差不多一樣多', '很偏閃避': '幾乎都要用躲的' };

/** @returns {Record<string, { icon: string, title: string, text: string }[]>} key 是 'mon_<魔物>'，看過記在 nw.intro */
export function monIntros() {
  const o = /** @type {Record<string, any>} */ ({});
  Object.entries(MONSTERS).forEach(([mk, m]) => {
    o['mon_' + mk] = [{ icon: MON_ICON[mk] || '👾', title: `${m.name} 登場！`, text: `${m.sp}<br><br>牠${LEAN[m.lean] || '會躲也會擋'}。魔物出招的時候，左右 Ctrl 換線躲開，Alt 舉盾擋住。` }];
  });
  return o;
}
