/* 世界地圖（大地圖）的點位：區域、魔物定位與名字。 */
export const BIGMAP = {
  w: 240, h: 180, village: [34, 150], pond: [72, 142],
  sites: { grass: [60, 128], forest: [108, 96], coast: [28, 84], snow: [108, 36], volcano: [172, 130], abyss: [214, 88], sky: [190, 30] },
  areas: { grass: '新芽草原', forest: '迷霧森林', coast: '珊瑚海岸', snow: '冰封雪原', volcano: '熔岩火山', abyss: '深淵裂谷', sky: '天空遺跡' },
  spots: {
    'grass:coo': [46, 116, '草丘'], 'grass:frog': [72, 142, '小池塘'], 'grass:shroom': [84, 118, '林邊'],
    'forest:shroom': [112, 84, '蘑菇林'], 'forest:coo': [90, 96, '林間空地'], 'forest:wolf': [124, 106, '森林深處'], 'grass:cat': [58, 132, '草叢（暫代）'], 'forest:qilin': [100, 110, '光之空地（暫代）'], 'coast:crab': [24, 92, '礁岩（暫代）'], 'coast:octo': [36, 76, '海灣（暫代）'], 'volcano:lava': [172, 138, '熔岩池（暫代）'], 'snow:crane': [108, 28, '雪原（暫代）'], 'sky:dragon': [190, 22, '遺跡上空（暫代）'], 'abyss:ink': [214, 96, '裂谷深處（暫代）']
  }
};
