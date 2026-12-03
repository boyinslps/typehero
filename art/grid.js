// 依「種類＋名字」取點陣並快取；放獨立一檔是因為 world.js 的菁英／剪影也要取魔物點陣，避免 world ↔ px 循環匯入
import { W } from './weapons.js';
import { hunter } from './hero.js';
import { portal, RG, battle } from './regions.js';
import { M } from './monsters.js';
import { IT, GR } from './icons.js';

const GRIDS = { weapon: W, region: RG, monster: M, item: IT, gear: GR };
const cache = {};
function grid(kind, key) {
  const id = kind + ':' + key;
  return cache[id] || (cache[id] = kind === 'portal' ? portal() : kind === 'hunter' ? hunter() : kind === 'battle' ? battle() : (GRIDS[kind][key] || (kind === 'gear' ? GR.unknown : null))());
}

export { GRIDS, cache, grid };
