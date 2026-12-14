// 「裝備手冊」的插圖：每頁一張像素小場景，用 PX 的點陣工具現畫，不放圖檔。
// 為什麼獨立一檔：這些是「示意圖」（魔物掉裝備、顏色階梯、紅升綠降…），不是遊戲裡的裝備圖，
//   混進 gear-sets.js 會讓 gear-lint 與預覽工具把它們當裝備檢查。裝備本身的圖直接取 grid('gear'|'weapon'|'monster')，
//   所以以後新裝備畫好，手冊的「誰掉什麼」頁自動出現它。
// 顏色：沿用 docs/UI-ART-SPEC.md 的調色盤（視窗底深藍紫、金色重點、稀有度灰綠藍紫橙）；每張圖寬 128 格，用同一個縮放，頁與頁看起來一致。
import { mk, put, rect, line, disc, tri, poly, spark, blit, mix, lt, dk } from './core.js';
import { grid } from './grid.js';
import { DROPS_BY_MON } from '../data/gear-manual.js';

const W = 128, BG = '#241d4c', GOLD = '#e8b64c', GOLD2 = '#ffd98a', INK = '#0a0714', PAPER = '#f0eee8';
const QC = { gray: '#9aa3ad', green: '#6aa84f', blue: '#3f9be0', purple: '#a06ad8', orange: '#e0802a', gold: '#e8b64c' };
const RED = '#ff6b5e', GRN = '#6fcf6f';

const scene = h => { const s = mk(W, h); rect(s, 0, 0, W, h, BG); rect(s, 0, 0, W, 1, INK); rect(s, 0, h - 1, W, 1, INK); rect(s, 0, 0, 1, h, INK); rect(s, W - 1, 0, 1, h, INK); return s; };
const stamp = (s, g, x, y) => { for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) { const v = g.d[j * g.w + i]; if (v) put(s, x + i, y + j, v); } };
const gear = k => grid('gear', k), weapon = k => grid('weapon', k), monster = k => grid('monster', k);
const arrowR = (s, x, y, len, c = GOLD) => { rect(s, x, y, len - 3, 2, c); tri90(s, x + len - 3, y - 2, c); };
const tri90 = (s, x, y, c) => { for (let i = 0; i < 3; i++) rect(s, x + i, y + i, 1, 6 - 2 * i, c); };
const star = (s, x, y, c) => { rect(s, x + 2, y, 1, 5, c); rect(s, x, y + 2, 5, 1, c); put(s, x + 1, y + 1, c); put(s, x + 3, y + 1, c); put(s, x + 1, y + 3, c); put(s, x + 3, y + 3, c); };
/* 品質的框＋光：越高越亮（跟遊戲裡 art/gear-glow.js 同一個意思；這裡用往外一圈圈變淡的方框畫，像素風不用模糊） */
const RINGS = { gray: 0, green: 1, blue: 2, purple: 3, orange: 4 };
function qFrame(s, x, y, size, c) {
  for (let r = RINGS[c] || 0; r >= 1; r--) { const col = mix(BG, QC[c], .55 / r); rect(s, x - 1 - r, y - 1 - r, size + 2 + 2 * r, 1, col); rect(s, x - 1 - r, y + size + r, size + 2 + 2 * r, 1, col); rect(s, x - 1 - r, y - r, 1, size + 2 * r, col); rect(s, x + size + r, y - r, 1, size + 2 * r, col); }
  rect(s, x - 1, y - 1, size + 2, size + 2, QC[c]); rect(s, x, y, size, size, '#14102a');
}
const heart = (s, x, y, c) => { [[1, 0], [2, 0], [4, 0], [5, 0], [0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [5, 2], [6, 2], [1, 3], [2, 3], [3, 3], [4, 3], [5, 3], [2, 4], [3, 4], [4, 4], [3, 5]].forEach(([i, j]) => put(s, x + i, y + j, c)); };
const shield = (s, x, y, c) => { rect(s, x, y, 7, 5, c); rect(s, x + 1, y + 5, 5, 1, c); rect(s, x + 2, y + 6, 3, 1, c); put(s, x + 3, y + 7, c); rect(s, x + 3, y + 1, 1, 5, lt(c, .5)); };
const bolt = (s, x, y, c) => { [[3, 0], [2, 1], [1, 2], [2, 2], [3, 2], [2, 3], [1, 4], [0, 5]].forEach(([i, j]) => put(s, x + i, y + j, c)); rect(s, x + 2, y + 1, 2, 1, c); };

/* 魔物打倒 → 裝備；主線任務 → 裝備 */
function drop() {
  const s = scene(64);
  rect(s, 1, 50, W - 2, 13, '#3f7d35'); rect(s, 1, 50, W - 2, 2, '#5fae45');
  stamp(s, monster('wolf'), 6, 16);
  arrowR(s, 50, 31, 12); star(s, 56, 14, GOLD2);
  qFrame(s, 66, 24, 16, 'blue'); stamp(s, gear('wolf_f_hat'), 66, 24); spark(s, 86, 22, GOLD2, GOLD);
  rect(s, 92, 8, 1, 40, mix(BG, PAPER, .35));
  /* 主線任務的卷軸 */
  rect(s, 98, 24, 12, 17, PAPER); rect(s, 96, 22, 16, 3, '#c9a66b'); rect(s, 96, 40, 16, 3, '#c9a66b'); rect(s, 100, 28, 8, 1, '#8a86b0'); rect(s, 100, 31, 8, 1, '#8a86b0'); star(s, 102, 33, GOLD);
  arrowR(s, 114, 31, 10); stamp(s, gear('coo_g_vest'), 108, 4);
  return s;
}

/* 一隻魔物會掉哪些：左邊魔物，右邊草原、森林兩排防具，下面一排武器 */
function mon(mkey) {
  const list = DROPS_BY_MON[mkey] || [], arm = r => list.filter(x => x.region === r && x.slot !== 'weapon'), wps = list.filter(x => x.slot === 'weapon');
  const rows = [['grass', '#5fae45'], ['forest', '#2f6f46']].filter(([r]) => arm(r).length);
  const wy = Math.max(44, 8 + rows.length * 21), s = scene(wps.length ? wy + 35 : Math.max(48, 8 + rows.length * 21));
  stamp(s, monster(mkey), 4, 6);
  rows.forEach(([r, col], n) => {
    const y = 6 + n * 21; rect(s, 46, y, 3, 17, col); rect(s, 46, y, 3, 1, lt(col, .4));
    arm(r).slice(0, 4).forEach((x, i) => { qFrame(s, 54 + i * 18, y, 16, 'gray'); stamp(s, gear(x.k), 54 + i * 18, y); });
  });
  wps.slice(0, 4).forEach((x, i) => { const y = wy + 3; qFrame(s, 4 + i * 31, y, 28, 'gray'); stamp(s, weapon(x.k), 4 + i * 31, y); });
  return s;
}

/* 星星越多，好顏色的比例越大（只是示意的比例，不是真正的數字） */
function stars() {
  const s = scene(60), SEG = [[70, 25, 5, 0, 0], [55, 30, 12, 3, 0], [40, 35, 18, 6, 1], [25, 38, 25, 10, 2], [15, 35, 30, 15, 5]], C = ['gray', 'green', 'blue', 'purple', 'orange'];
  SEG.forEach((seg, n) => {
    const x = 10 + n * 23; let y = 44;
    seg.forEach((v, i) => { const hh = Math.round(v / 100 * 36); if (hh > 0) { rect(s, x, y - hh, 16, hh, QC[C[i]]); rect(s, x, y - hh, 16, 1, lt(QC[C[i]], .35)); y -= hh; } });
    rect(s, x - 1, y - 1, 18, 1, INK); rect(s, x - 1, y - 1, 1, 46 - y, INK); rect(s, x + 16, y - 1, 1, 46 - y, INK);
    for (let k = 0; k <= n; k++) { const sx = x + 8 - (n + 1) * 2 + k * 4 + 1; rect(s, sx, 49, 1, 3, GOLD2); rect(s, sx - 1, 50, 3, 1, GOLD2); }
  });
  return s;
}

/* 顏色階梯：灰→橙，越高越亮 */
function colors() {
  const s = scene(76), C = ['gray', 'green', 'blue', 'purple', 'orange'];
  C.forEach((c, n) => {
    const x = 9 + n * 23, top = 56 - n * 8;
    rect(s, x - 2, top + 20, 22, 74 - top - 20, '#3a3070'); rect(s, x - 2, top + 20, 22, 2, '#6a5ab0');
    qFrame(s, x, top, 18, c); stamp(s, gear('coo_g_hat'), x + 1, top + 1);
    if (c === 'orange') { spark(s, x + 22, top - 4, GOLD2, GOLD); spark(s, x - 4, top - 2, GOLD2, GOLD); }
  });
  return s;
}

/* 兩個地方：新芽草原、迷霧森林；後面的等級比較高（用金色小格子表示） */
function region() {
  const s = scene(64);
  rect(s, 8, 8, 48, 48, '#4a9a3a'); rect(s, 8, 8, 48, 2, INK); rect(s, 8, 54, 48, 2, INK);
  for (const [x, y] of [[14, 40], [26, 44], [40, 38], [46, 46], [20, 30], [34, 32]]) { rect(s, x, y, 1, 3, '#68b84c'); rect(s, x + 2, y + 1, 1, 2, '#68b84c'); put(s, x + 1, y - 1, '#f0eee8'); }
  stamp(s, gear('coo_g_vest'), 24, 12);
  rect(s, 72, 8, 48, 48, '#1e4a34'); rect(s, 72, 8, 48, 2, INK); rect(s, 72, 54, 48, 2, INK);
  for (const [x, y] of [[80, 42], [96, 46], [110, 40], [86, 30], [106, 28]]) { tri(s, x, y - 14, y, 6, '#2f6f46'); rect(s, x, y + 1, 1, 3, '#6a4a2a'); put(s, x - 1, y - 8, '#4f9a62'); }
  stamp(s, gear('coo_f_vest'), 88, 12);
  arrowR(s, 57, 30, 14);
  for (let i = 0; i < 2; i++) rect(s, 12 + i * 5, 49, 3, 3, GOLD2);
  for (let i = 0; i < 4; i++) rect(s, 76 + i * 5, 49, 3, 3, GOLD2);
  return s;
}

/* 紅升綠降 */
function compare() {
  const s = scene(60);
  const row = (y, k, len, col, up) => {
    qFrame(s, 6, y, 16, 'gray'); stamp(s, gear('coo_g_hat'), 6, y); rect(s, 26, y + 6, 22, 4, '#6a6a80'); rect(s, 26, y + 6, 22, 1, '#8a8aa0');
    arrowR(s, 54, y + 6, 12, PAPER);
    qFrame(s, 72, y, 16, 'blue'); stamp(s, gear(k), 72, y); rect(s, 92, y + 6, len, 4, col); rect(s, 92, y + 6, len, 1, lt(col, .4));
    if (up) { tri(s, 118, y + 2, y + 8, 4, RED); } else { poly(s, [[114, y + 3], [122, y + 3], [118, y + 11]], GRN); }
  };
  row(8, 'coo_f_hat', 24, RED, true); row(34, 'coo_g_hat', 12, GRN, false);
  return s;
}

/* 五個部位，下面各一個小記號：武器＝閃電、頭盔＝愛心、盔甲＝盾、護手＝時鐘、護腳＝紅線 */
function slots() {
  const s = scene(60);
  qFrame(s, 6, 8, 28, 'gray'); stamp(s, weapon('coo_bow'), 6, 8); bolt(s, 17, 42, GOLD2);
  [['coo_g_hat', 42], ['coo_g_vest', 62], ['coo_g_gloves', 82], ['coo_g_boots', 102]].forEach(([k, x]) => { qFrame(s, x, 14, 16, 'gray'); stamp(s, gear(k), x, 14); });
  heart(s, 46, 40, RED); shield(s, 66, 38, '#3f9be0');
  disc(s, 90, 42, 4, PAPER); disc(s, 90, 42, 3, '#14102a'); line(s, 90, 42, 90, 39, PAPER); line(s, 90, 42, 92, 42, PAPER);
  rect(s, 109, 38, 2, 7, RED); rect(s, 109, 47, 2, 2, RED);
  return s;
}

/* 鐵匠鋪：鐵砧、武器、火花；左邊一排小方格是強化的格數（最後一格要稀有材料，用紫色） */
function forge() {
  const s = scene(72);
  poly(s, [[40, 52], [100, 52], [96, 58], [86, 58], [86, 66], [100, 66], [100, 70], [40, 70], [40, 66], [54, 66], [54, 58], [44, 58]], '#4a4a60');
  rect(s, 40, 52, 60, 3, '#8a8aa0');
  qFrame(s, 56, 22, 28, 'blue'); stamp(s, weapon('wolf_bow'), 56, 22);
  rect(s, 104, 20, 4, 24, '#8a5a2b'); rect(s, 98, 14, 16, 9, '#6a6a80'); rect(s, 98, 14, 16, 2, '#9a9ab0');
  spark(s, 92, 18, GOLD2, GOLD); spark(s, 50, 20, GOLD2, GOLD); spark(s, 88, 46, GOLD2, GOLD);
  for (let i = 0; i < 5; i++) { const c = i === 4 ? QC.purple : GOLD; rect(s, 6 + i * 7, 10, 5, 5, c); rect(s, 6 + i * 7, 10, 5, 1, lt(c, .4)); }
  rect(s, 6, 22, 7, 7, QC.gray); rect(s, 16, 22, 7, 7, QC.gray); rect(s, 6, 34, 7, 7, QC.green);
  arrowR(s, 26, 24, 10); arrowR(s, 16, 35, 10);
  return s;
}

/* 分解：裝備 → 材料＋字元 */
function salvage() {
  const s = scene(56);
  qFrame(s, 10, 20, 16, 'purple'); stamp(s, gear('coo_g_vest'), 10, 20);
  arrowR(s, 36, 27, 16);
  [[62, 30, QC.gray], [72, 30, QC.gray], [82, 30, QC.gray], [67, 20, QC.green], [77, 20, QC.green]].forEach(([x, y, c]) => { rect(s, x, y, 8, 8, dk(c, .3)); rect(s, x + 1, y + 1, 6, 6, c); rect(s, x + 1, y + 1, 6, 1, lt(c, .4)); });
  disc(s, 106, 30, 8, '#b8861c'); disc(s, 105, 29, 7, GOLD); rect(s, 104, 24, 2, 11, '#b8861c');
  return s;
}

/* 背包滿了：格子都有東西，新掉的裝備放不進去 */
function full() {
  const s = scene(64);
  rect(s, 52, 14, 52, 44, '#6a4a2a'); rect(s, 52, 14, 52, 3, '#8a6a3a'); rect(s, 56, 8, 44, 8, '#8a6a3a'); rect(s, 54, 20, 48, 36, '#4a3220');
  const C = ['gray', 'green', 'blue', 'gray', 'purple', 'green', 'gray', 'blue', 'green', 'gray', 'blue', 'gray'];
  C.forEach((c, i) => { const x = 58 + (i % 4) * 11, y = 24 + Math.floor(i / 4) * 11; rect(s, x, y, 9, 9, dk(QC[c], .35)); rect(s, x + 1, y + 1, 7, 7, QC[c]); rect(s, x + 1, y + 1, 7, 1, lt(QC[c], .4)); });
  qFrame(s, 14, 18, 16, 'blue'); stamp(s, gear('coo_f_vest'), 14, 18);
  arrowR(s, 34, 25, 14, GOLD);
  for (let i = 0; i < 8; i++) { put(s, 38 + i, 40 + i, RED); put(s, 38 + i, 41 + i, RED); put(s, 45 - i, 40 + i, RED); put(s, 45 - i, 41 + i, RED); }
  return s;
}

/* 小技巧：路標指向魔物，掉裝備的小星星 */
function tips() {
  const s = scene(64);
  rect(s, 1, 52, W - 2, 11, '#3f7d35'); rect(s, 1, 52, W - 2, 2, '#5fae45');
  rect(s, 22, 20, 4, 34, '#8a5a2b'); rect(s, 10, 14, 30, 11, '#c9a66b'); rect(s, 10, 14, 30, 2, '#e0c48a'); rect(s, 10, 23, 30, 2, '#a88550');
  poly(s, [[40, 14], [49, 19], [40, 25]], '#c9a66b'); for (let i = 0; i < 5; i++) rect(s, 14 + i * 5, 18, 3, 3, i < 3 ? GOLD : '#a88550');
  stamp(s, monster('coo'), 62, 18); star(s, 100, 14, GOLD2); star(s, 108, 24, GOLD); spark(s, 96, 30, GOLD2, GOLD);
  return s;
}

const SCENES = { drop, stars, colors, region, compare, slots, forge, salvage, full, tips };
/** 手冊頁的插圖鍵：'mon:咕咕…'（魔物會掉什麼）或 SCENES 的名字 */
export const hasManualArt = key => key.startsWith('mon:') ? !!DROPS_BY_MON[key.slice(4)] : !!SCENES[key];
const cache = {};
/**
 * 畫一張插圖（回 canvas）。
 * @param {string} key
 * @param {number} [scale]  每格放大幾倍
 * @returns {HTMLCanvasElement}
 */
export function manualCanvas(key, scale = 4) {
  const g = cache[key] || (cache[key] = key.startsWith('mon:') ? mon(key.slice(4)) : SCENES[key]());
  return blit(g, scale, false);
}
/** 給預覽工具與測試用：回傳點陣（不需要 document） */
export const manualGrid = key => cache[key] || (cache[key] = key.startsWith('mon:') ? mon(key.slice(4)) : SCENES[key]());
