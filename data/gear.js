/* 裝備資料表：格子、顏色、每格數字、戰力、每一種裝備的配方（GEAR_DEFS）。公式（slotValue、gearStats…）與 gearDef 在 nw-data.js。
   2026-11-24 起的數值是 docs/SPEC-BALANCE-V2.md §9（下一色 +0 ＝ 上一色 +5）。 */
import { GEAR_EXTRA } from './gear-extra.js'; export const GEAR_SLOTS = [['weapon', '武器'], ['helm', '頭盔'], ['armor', '盔甲'], ['gloves', '護手'], ['boots', '護腳']];
export const GEAR_MAX = 60; export const GEAR_MAX_P = 5;   // GEAR_MAX＝裝備最多幾件（存檔大小保險）
export const GEAR_COLORS = ['gray', 'green', 'blue', 'purple', 'orange', 'gold'];   // 存檔認得的顏色。現在拿得到的只有灰綠藍（OBTAIN_COLORS，data/gear-loot.js）；紫橙金的數字是佔位，步驟 D 照新公式重算
/* 每一格的數字：[灰, 綠, 藍]、每 +1 加多少（SPEC-BALANCE-V2 §9.1）。
   色階規則「下一色 +0 ＝ 上一色 +5」：強化到頂再換顏色不吃虧、換了還能繼續長。護腳不動（模擬看不出效果，等遙測） */
export const GEAR_TB = {
  weapon: { base: [100, 110, 120, 130, 140, 150], per: 2 },
  helm: { base: [10, 25, 40, 55, 70, 85], per: 3 },
  armor: { base: [.05, .10, .15, .20, .25, .30], per: .01 },
  gloves: { base: [.2, .4, .6, .8, 1, 1.2], per: .04 },
  boots: { base: [.10, .20, .30, .40, .50, .60], per: .03 }
};

/* 綠 +0（22）要嚴格高於灰 +5（20），鐵匠鋪的「穿上」金色按鈕才有誘因去做綠的 */
export const POWER_BASE = { gray: 10, green: 22, blue: 34, purple: 46, orange: 58, gold: 70 };

const ANY = (c, n, coins) => ({ any: [c, n], coins });
const MATS = (list, coins) => ({ mats: list, coins });
/* 每一種裝備一列。ver＝各顏色版本的配方：any＝任意某顏色的材料 n 個；mats＝指定材料；coins＝字元。
   bp＝圖紙 id（null＝不用圖紙）。look＝穿上去角色外觀。要加新裝備：加一列、圖紙放進某隻魔物的 rare（UI-ART-SPEC §7） */
export const GEAR_DEFS = {
  w_staff: { name: '學徒木杖', slot: 'weapon', wk: 'staff', bp: 'bp_staff', ver: { gray: ANY('gray', 4, 40), green: ANY('green', 3, 120) } },
  w_bow: { name: '獵人短弓', slot: 'weapon', wk: 'bow', bp: 'bp_bow', ver: { gray: ANY('gray', 4, 40), green: ANY('green', 3, 120) } },
  w_dagger: { name: '鐵製小刀', slot: 'weapon', wk: 'dagger', bp: 'bp_dagger', ver: { gray: ANY('gray', 4, 40), green: ANY('green', 3, 120) } },
  w_crossbow: { name: '木弩', slot: 'weapon', wk: 'crossbow', bp: 'bp_crossbow', ver: { gray: ANY('gray', 4, 40), green: ANY('green', 3, 120) } },
  flame_dagger: { name: '炎牙刀', slot: 'weapon', wk: 'flame_dagger', bp: 'bp_flame_dagger', elem: 'fire', ver: { blue: MATS([['wolf_fang', 3], ['wolf_fur', 3]], 250) } },
  cloth_hat: { name: '布帽', slot: 'helm', bp: 'bp_cloth_hat', ver: { gray: ANY('gray', 3, 30) }, look: { helm: 'cloth', color: '#a08a6a' } },
  cloth_vest: { name: '布衣', slot: 'armor', bp: 'bp_cloth_vest', ver: { gray: ANY('gray', 4, 30) }, look: { color: '#a08a6a' } },
  cloth_gloves: { name: '布手套', slot: 'gloves', bp: 'bp_cloth_gloves', ver: { gray: ANY('gray', 3, 30) }, look: { color: '#a08a6a' } },
  cloth_shoes: { name: '布鞋', slot: 'boots', bp: 'bp_cloth_shoes', ver: { gray: ANY('gray', 3, 30) }, look: { color: '#a08a6a' } },
  coo_hat: { name: '咕咕帽', slot: 'helm', bp: 'bp_coo_hat', ver: { green: MATS([['coo_down', 3], ['coo_feather', 3]], 120) }, look: { helm: 'coo', color: '#6aa84f' } },
  coo_gloves: { name: '羽毛護手', slot: 'gloves', bp: 'bp_coo_gloves', ver: { green: MATS([['coo_down', 2], ['coo_feather', 4]], 120) }, look: { color: '#6aa84f' } },
  frog_boots: { name: '泡泡靴', slot: 'boots', bp: 'bp_frog_boots', ver: { green: MATS([['frog_skin', 3], ['frog_slime', 3]], 120) }, look: { color: '#3e9a96' } },
  frog_vest: { name: '蛙皮背心', slot: 'armor', bp: 'bp_frog_vest', ver: { green: MATS([['frog_skin', 3], ['frog_slime', 4]], 120) }, look: { color: '#3e9a96' } },
  shroom_cap: { name: '蘑菇帽', slot: 'helm', bp: 'bp_shroom_cap', ver: { green: MATS([['shroom_spore', 3], ['shroom_cap', 3]], 120) }, look: { helm: 'shroom', color: '#c0392b' } },
  wolf_mail: { name: '炎狼皮甲', slot: 'armor', bp: 'bp_wolf_mail', ver: { blue: MATS([['wolf_fang', 3], ['wolf_fur', 4]], 250) }, look: { color: '#b8502a' } },
  ...GEAR_EXTRA
};

/* 這件能做成哪幾種顏色。算法放在 data/ 而不在 core/gear：data/mats.js 蓋材料表要用它，而 data/ 不能 import core/ */
export const defColors = d => (d && d.fixed) ? [d.fixed.c] : GEAR_COLORS.filter(c => d && d.ver && d.ver[c]);

/* 屬性只有 ×1.05／×0.95：×1.1 的話藍 +0（120）就頂到舊上限 1.32，+1～+5 打怕火的魔物完全沒效果（SPEC-BALANCE-V2 §9.1 第 2 項）。
   GEAR_CAP 只是保險：現在最高 130 × 1.05＝1.365，碰不到；以後新武器加屬性不會不小心超過 */
export const ELEM_UP = 1.05;
export const ELEM_DOWN = 0.95;
export const GEAR_CAP = 1.37;

export const UP_COINS = [20, 35, 55, 80, 110];
export const UP_MATS = [1, 1, 2, 2, 3];
export const COLOR_MUL = { gray: 1, green: 2, blue: 3, purple: 4, orange: 5, gold: 6 };
/* 第一次進鐵匠鋪，鐵匠送的布裝圖紙 */
export const CLOTH_BPS = ['bp_cloth_hat', 'bp_cloth_vest', 'bp_cloth_gloves', 'bp_cloth_shoes'];
