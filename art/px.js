// PX 單例：把各種類的點陣圖組成同一個對外介面。成員與行為跟拆檔前的 pixel.js 完全一樣。
import { blit } from './core.js';
import { badgeSvg } from './icons.js';
import { hero } from './hero.js';
import { grid } from './grid.js';
import { bgGrassW, bgForestW, zoneGridW } from './bg.js'; import { bgCoastW, bgVolcanoW } from './bg-3b.js';
import { chibiGrid, doorGrid, buildingGrid, grayOut, villageDraw } from './village.js';
import { woodGrid, paperGrid, pinGrid, inkGrid, eliteGrid, bigMapGrid } from './world.js';

export const PX = {
  canvas: (kind, key, scale, angry) => blit(grid(kind, key), scale, !!angry),
  hero: (look, scale) => blit(hero(look), scale, false),
  badge: (tier, px) => badgeSvg(tier, px),
  bg: (kind, w) => blit(({ forest: bgForestW, coast: bgCoastW, volcano: bgVolcanoW }[kind] || bgGrassW)(w || 160), 1, false),
  zone: (kind, w) => blit(kind === 'defend' ? zoneGridW(w || 160, '#3a7ad8', '#9fd8ff') : zoneGridW(w || 160, '#d83a3a', '#ff8a6a'), 1, false),
  chibi: (look, dir, frame, scale) => blit(chibiGrid(look, dir, frame), scale || 1, false),
  door: (state, phase, scale) => blit(doorGrid(state, phase || 0), scale || 1, false),
  building: (kind, scale, gray) => { const c = blit(buildingGrid(kind), scale || 1, false); return gray ? grayOut(c) : c; },
  village: (V, openIds, lockIds) => villageDraw(V, openIds, lockIds),
  wood: () => blit(woodGrid(), 1, false),
  paper: tint => blit(paperGrid(tint), 1, false),
  pin: c => blit(pinGrid(c), 1, false),
  ink: (kind, key, scale) => blit(inkGrid(grid(kind, key)), scale || 1, false),
  elite: (key, scale, phase, ink, angry) => blit(eliteGrid(key, phase, ink), scale || 1, !!angry),
  bigMap: L => blit(bigMapGrid(L), 1, false),
  width: (kind, key) => grid(kind, key).w
};
