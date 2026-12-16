/* 強化石（萬用的強化材料，老師 2026-12-16）：每個顏色一種，存在 nw.mats 裡（ID 固定 ust_顏色）。
   拿法：商店買（灰、綠）、分解綠色以上的裝備多掉一顆「低一階」的。用法與上限的規則在 core/gear/ust.js。
   數字來自 tools/nw-sim/loot-ust.mjs（石頭只佔強化材料 2～5%，字元才是瓶頸；灰 40×2 時慢的同學會到 9%，所以灰定 60、一天 1 顆）。 */
export const UST_COLORS = ['gray', 'green', 'blue'];   // 材料只有現在拿得到的顏色（紫以上的裝備還拿不到，core-gear-loot 的檢查）；分解紫以上都給藍
export const UST_ID = Object.fromEntries(UST_COLORS.map(c => [c, 'ust_' + c]));
export const UST_NAME = { gray: '灰強化石', green: '綠強化石', blue: '藍強化石' };
/* 那隻魔物的裝備：一次最多用石頭補幾成（無條件捨去）。+5 那一級（稀有一點的材料）不能補，還是要去打那隻魔物 */
export const UST_CAP = 0.5;
/* 商店：每個顏色自己算一天幾顆，不跟同色的魔物材料合計 */
export const UST_SHOP = { gray: { price: 60, day: 1 }, green: { price: 250, day: 1 } };
