/* 掉裝備旗標（__NW_LOOT__）開了才用的平衡數字（BALANCE-GEAR-LOOP §6.1、§6.2，N=200 模擬的建議值，老師還沒同意）。
   獨立一檔：data/std-secs.js 是行數只准降不准升的舊檔。 */
/* 新裝備下森林 ★5 血量 ×1.10 後的標準秒數；其他格照 STD_SECS */
export const STD_SECS_LOOT = {
  'forest:shroom': [218, 234, 242, 260, 316], 'forest:coo': [178, 205, 214, 238, 282], 'forest:wolf': [231, 250, 271, 275, 343]
};
/** 森林 ★5 的魔物血量倍率 */
export const FOREST5_HP_LOOT = 1.10;
