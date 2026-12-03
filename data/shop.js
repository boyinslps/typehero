/* 道具定義與商店的價格、每日上限。normalizeShop 在 nw-data.js。 */
/* 名字固定，要換用「改名卡」（SPEC §8）。道具定義放這裡，背包、信箱共用 */
export const ITEM_DEFS = {
  potion: { name: '回復藥', desc: '現在還不能用，先幫你存著。', icon: '🧪' },
  renameCard: { name: '改名卡', desc: '可以改一次名字。', pixel: 'renameCard' },
  weaponVoucher: { name: '武器兌換券', desc: '在背包點「兌換」，從 4 種新手武器選 1 把，換進背包。', pixel: 'weaponVoucher' }
};

/* 商店（docs/SPEC-SHOP-BOARD2.md A1）：價格與上限是模擬定的，要調先重跑 bal2b-term.mjs --exchange。
   day＝每天（twDay）最多買幾個（灰、綠是「同顏色合計」）；blue: false＝不賣（藍是最緊的資源）。階段 '3s' 沒開放前商店關著 */
export const SHOP = { gray: { price: 40, day: 3 }, green: { price: 200, day: 1 }, blue: false, renameCard: { price: 300, day: 1 } };
