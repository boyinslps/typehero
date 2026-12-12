/* 第 3b 段的新內容：珊瑚海岸、熔岩火山與 4 隻新魔物（GDD §6.1、§9.1）。先做好、不開放。
   為什麼獨立成一個檔：data/monsters.js、regions.js、std-secs.js、bigmap.js、side.js 都是行數只准降不准升的舊檔；
   而且這些列只在「第 3b 段開了」時才攤進去（S3B），正式站沒開 3b，MONSTERS／REGIONS 等表跟以前一個字都不差，
   所以掉落材料、商店、背包圖鑑、教師頁、黃金輸出都不會多出東西。
   開放方式跟別段一樣：老師同意後在 config/flags.js 的 OPEN_STAGES 加 '3b'；測試在 localhost 用 window.__NW_STAGES__（要在載入前設）。
   題型：成語（nw_idiom.json，墨鱗龍 ask:idiom）、標點短句（nw_punct.json，熔岩龜）、英文（nw_english.json，機械蟹與海盜章魚 ask:english，screens/battle-english.js）都已做；四隻新魔物的特殊能力都接到戰鬥了（screens/battle.js：噴墨、閉殼、護盾、一次兩題）。第 4 章主線（海岸與火山 5 個任務）在 data/quests-3b.js，已接好。 */
import { OPEN_STAGES, override } from '../config/flags.js';

/* 載入那一刻決定（跟 OPEN_STAGES 一樣是常數；測試的 __NW_STAGES__ 由 addInitScript 在載入前設好） */
export const S3B = (override('__NW_STAGES__') || OPEN_STAGES).map(String).includes('3b');

/* 新魔物都不掉圖紙（rare 空的）：掉裝備改版後圖紙要退場，不再加新的（docs/SPEC-GEAR-LOOP.md） */
export const MONSTERS_3B = {
  ink: {
    name: '墨鱗龍', elem: 'water', ask: 'idiom', fear: 'wood', resist: 'fire', lean: '一半一半',
    sp: '會噴墨，題目會被墨蓋住一半。', spKey: 'ink', hpMul: 1.1,
    attacks: [
      { name: '水柱', type: 'defend', mul: 0.9, status: 'ice' },
      { name: '甩尾', type: 'dodge', mul: 1 }
    ],
    drops: [['ink_scale', '墨色鱗片', 'green', 2, 3], ['ink_pearl', '黑珍珠', 'blue', 1, 2]], rare: []
  },
  octo: {
    name: '海盜章魚', elem: 'water', ask: 'english', fear: 'wood', resist: 'fire', lean: '很偏防禦',
    sp: '八隻腳一起來，一次出兩題短的，兩題都打完才算一下。', spKey: 'octo', hpMul: 1.05,
    attacks: [
      { name: '八爪亂打', type: 'defend', mul: 1 },
      { name: '墨汁砲', type: 'defend', mul: 0.9, status: 'poison' }
    ],
    drops: [['octo_sucker', '章魚吸盤', 'green', 2, 3], ['octo_hat', '破海盜帽', 'blue', 1, 2]], rare: []
  },
  lava: {
    name: '熔岩龜', elem: 'fire', ask: 'punct', fear: 'water', resist: 'wood', lean: '很偏防禦',
    sp: '殼閉起來的時候，題目要全部打對才打得進去。', spKey: 'shell', hpMul: 1.1,
    attacks: [
      { name: '岩漿噴發', type: 'defend', mul: 1, status: 'burn' },
      { name: '地震', type: 'defend', mul: 0.9 }
    ],
    drops: [['lava_rock', '熔岩石', 'green', 2, 3], ['lava_shell', '燒紅的龜殼', 'blue', 1, 2]], rare: []
  },
  crab: {
    name: '機械蟹', elem: 'fire', ask: 'english', fear: 'water', resist: 'wood', lean: '一半一半',
    sp: '每 30 秒長出一層盾，連續 3 題全對才打得破。', spKey: 'shield', hpMul: 1.1,
    attacks: [
      { name: '雷射掃射', type: 'defend', mul: 0.9, status: 'burn' },
      { name: '大鉗夾', type: 'dodge', mul: 1.1 }
    ],
    drops: [['crab_bolt', '螺絲釘', 'green', 2, 3], ['crab_gear', '發條齒輪', 'blue', 1, 2]], rare: []
  }
};

/* 偏防禦的兩隻（章魚、熔岩龜）只有重壓；其他照炎牙狼的路線，星級越高招式越多（pickPattern 依星級篩） */
export const ATTACKS_3B = {
  ink: ['single', 'pair', 'sweep', 'slam'], octo: ['slam'], lava: ['slam'], crab: ['single', 'pair', 'sweep', 'fake', 'slam']
};
/* 招式倍率：照炎牙狼的 ×0.5（Lv16～34 的原始攻擊更高，不打折慢手會一直倒下）。tools/nw-sim/stage-3b.mjs（N=200）：
   海岸 ★1 比森林 ★5 好打、海岸 ★5 跟森林 ★5 差不多（慢手穿綠 +5 約 55～60%）；火山更難（★5 慢手穿綠 +5 約 40～46%、中速沒裝備 57～77%），要穿藍色以上 */
export const ATTACK_DMG_3B = { ink: 0.5, octo: 0.45, lava: 0.45, crab: 0.5 };

/* 區域：開了 3b 才整列換掉（沒開時 REGIONS.coast／volcano 仍是只有名字的施工中） */
export const REGIONS_3B = {
  coast: { name: '珊瑚海岸', icon: '🌊', lv: [16, 28], mons: ['frog', 'ink', 'octo'], needs: 'forest', note: '海浪一直拍上岸，這裡的魔物大多是水屬性。' },
  volcano: { name: '熔岩火山', icon: '🌋', lv: [22, 34], mons: ['wolf', 'lava', 'crab'], needs: 'forest', note: '地上冒著岩漿，這裡的魔物大多是火屬性。' }
};

/* 標準秒數（★1～★5）：跟 STD_SECS 同一個定義（11 字/分、沒裝備、中位、四種武器平均），node tools/nw-sim/stage-3b.mjs 算的 */
export const STD_SECS_3B = {
  'coast:frog': [241, 260, 300, 290, 319], 'coast:ink': [253, 277, 320, 312, 349], 'coast:octo': [251, 268, 313, 307, 331],
  'volcano:wolf': [307, 323, 347, 343, 356], 'volcano:lava': [302, 310, 326, 336, 352], 'volcano:crab': [304, 307, 338, 343, 367]
};
/* 最快討伐的合理下限（秒）：照 FASTEST_FLOOR 的做法（最快手速穿最強裝備 ★1 最快秒數 ×0.8），stage-3b.mjs 算的 */
export const FASTEST_FLOOR_3B = { ink: 17, octo: 15, lava: 20, crab: 20 };

export const SPOTS_3B = {
  'coast:frog': [22, 98, '淺灘'], 'coast:ink': [14, 76, '珊瑚礁'], 'coast:octo': [40, 72, '沉船'],
  'volcano:wolf': [158, 142, '焦黑樹林'], 'volcano:lava': [178, 118, '岩漿池'], 'volcano:crab': [196, 138, '廢棄礦坑']
};
export const ELITE_NAMES_3B = { ink: '深海墨鱗龍', octo: '船長海盜章魚', lava: '火山王熔岩龜', crab: '鋼鐵機械蟹' };
