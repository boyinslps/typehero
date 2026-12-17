/* 材料的小圖：有專屬圖（art/mats.js）就畫圖，外框用品質色；沒有的（老師送的新材料還沒畫）退回顏色小方塊。
   為什麼獨立一檔：背包材料頁、材料詳細、分解結果都要同一個長相，forge.js／salvage.js 是只減不增的舊大檔。
   回傳 HTML 字串；呼叫端的容器要跑 mountSprites 才會換成圖。 */
import { MT } from '../art/mats.js';
import { COLOR_HEX } from '../data/mats.js';

/** @param {string} id 材料 id  @param {string} c 品質色  @param {number} [scale] */
export const matIco = (id, c, scale = 2) => MT[id]
  ? `<span class="px-img" data-sprite="mat:${id}:${scale}" style="display:inline-flex;vertical-align:middle;padding:1px;border:2px solid ${COLOR_HEX[c] || '#888'};background:#14102a"></span>`
  : `<span class="fg-sq" style="background:${COLOR_HEX[c] || '#888'}"></span>`;
