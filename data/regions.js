/* 區域表：名稱、等級範圍、出現的魔物、世界地圖座標。regionLv 在 nw-data.js。 */
import { S3B, REGIONS_3B } from './stage-3b.js'; export const REGIONS = {
  grass: { name: '新芽草原', icon: '🌱', lv: [1, 12], mons: ['coo', 'frog', 'shroom'], plain: true, note: '沒有特別的麻煩，最適合新手。' },
  forest: { name: '迷霧森林', icon: '🌲', lv: [10, 22], mons: ['shroom', 'coo', 'wolf'], needs: 'grass', note: '木屬性的招式變強，大霧一直飄。' },
  coast: { name: '珊瑚海岸', icon: '🌊', wip: 3 },
  volcano: { name: '熔岩火山', icon: '🌋', wip: 3 },
  snow: { name: '冰封雪原', icon: '❄', wip: 6 },
  sky: { name: '天空遺跡', icon: '☁', wip: 6 },
  abyss: { name: '深淵裂谷', icon: '🌑', wip: 6 }
}; if (S3B) Object.assign(REGIONS, REGIONS_3B);   // 第 3b 段開了才換成有魔物的區域（data/stage-3b.js），沒開＝施工中

export const MAP_POS = {
  grass: [14, 74], forest: [38, 52], coast: [14, 36], volcano: [64, 70], snow: [38, 20], sky: [66, 12], abyss: [88, 44]
};

/* 區域進度（NW.zone[區域]＝打贏的最高星級）老師能補到幾星 */
export const ZONE_STAR_MAX = 5;
