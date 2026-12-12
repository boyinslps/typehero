/* 世界地圖（大地圖）的點位：區域、魔物定位與名字。 */
import { S3B, SPOTS_3B } from './stage-3b.js'; export const BIGMAP = {
  w: 240, h: 180, village: [34, 150], pond: [72, 142],
  sites: { grass: [60, 128], forest: [108, 96], coast: [28, 84], snow: [108, 36], volcano: [172, 130], abyss: [214, 88], sky: [190, 30] },
  areas: { grass: '新芽草原', forest: '迷霧森林', coast: '珊瑚海岸', snow: '冰封雪原', volcano: '熔岩火山', abyss: '深淵裂谷', sky: '天空遺跡' },
  spots: {
    'grass:coo': [46, 116, '草丘'], 'grass:frog': [72, 142, '小池塘'], 'grass:shroom': [84, 118, '林邊'],
    'forest:shroom': [112, 84, '蘑菇林'], 'forest:coo': [90, 96, '林間空地'], 'forest:wolf': [124, 106, '森林深處']
  }
}; if (S3B) Object.assign(BIGMAP.spots, SPOTS_3B);   // 第 3b 段開了才攤進去
