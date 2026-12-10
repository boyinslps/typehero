// 道具與裝備圖示，以及排行榜獎牌（PX.badge）
import { mk, put, rect, line, outline, OL, lt, sdisc, dk } from './core.js';

const BADGE_ROWS = [
  '..rr...RR..',
  '..rrr.RRR..',
  '...rrRRR...',
  '....rRR....',
  '...ooooo...',
  '.oohhmmmoo.',
  '.ohhmmmmmo.',
  'ohmmmwmmmso',
  'ohmmwwwmmso',
  'ommmmwmmmso',
  '.ommmmmsso.',
  '.oossmmsoo.',
  '...ooooo...'
];
const BADGE_TIER = {
  1: { m: '#c8803a', h: '#e8a85a', s: '#8a5424' },
  2: { m: '#b8c4d8', h: '#e6edf8', s: '#7a869c' },
  3: { m: '#ffd24a', h: '#fff0a0', s: '#c8901c' }
};
function badgeSvg(tier, px) {
  const c = BADGE_TIER[tier] || BADGE_TIER[1], col = { o: '#1c1008', m: c.m, h: c.h, s: c.s, w: '#fffbe8', r: '#d8483c', R: '#9a2a2a' };
  let r = '';
  BADGE_ROWS.forEach((row, y) => { for (let x = 0; x < row.length; x++) { const k = row[x]; if (k !== '.') r += `<rect x="${x}" y="${y}" width="1" height="1" fill="${col[k]}"/>`; } });
  const p = px || 3;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 11 13" width="${11 * p}" height="${13 * p}" shape-rendering="crispEdges" style="display:inline-block;image-rendering:pixelated;vertical-align:middle">${r}</svg>`;
}

/* 道具圖示：改名卡＝一張米色小卡片，上面一條名牌線和一顆金星 */
const IT = {};
IT.renameCard = () => {
  const s = mk(20, 20);
  rect(s, 2, 4, 16, 12, '#f1e3b8'); rect(s, 2, 4, 16, 2, '#e8b64c'); rect(s, 2, 14, 16, 2, '#d9c58f');
  rect(s, 4, 8, 8, 2, '#6a42e8'); rect(s, 4, 11, 6, 1, '#8f6bff');
  rect(s, 13, 8, 3, 3, '#ffd24a'); put(s, 14, 7, '#ffd24a'); put(s, 14, 11, '#ffd24a'); put(s, 14, 9, '#fff2a8');
  return outline(s, '#1a1209');
};
/* 武器兌換券：一張藍色票券，左右各缺一個小半圓，中間一把小劍 */
IT.weaponVoucher = () => {
  const s = mk(20, 20);
  rect(s, 2, 5, 16, 11, '#6aa8e8'); rect(s, 2, 5, 16, 2, '#8fc4f4'); rect(s, 2, 14, 16, 2, '#4a86c4');
  put(s, 2, 10, null); put(s, 17, 10, null); put(s, 2, 11, null); put(s, 17, 11, null);
  rect(s, 9, 7, 2, 6, '#f1f1f1'); rect(s, 9, 7, 1, 6, '#ffffff'); rect(s, 7, 12, 6, 1, '#ffd24a'); rect(s, 9, 13, 2, 2, '#a0642c');
  return outline(s, '#1a1209');
};
/* 裝備圖示 16×16（UI-ART-SPEC §7）：一件一個函式，只用調色盤顏色，有輪廓。PX.canvas('gear', key, 倍率) */
const GR = {};
const g16 = () => mk(16, 16);
const GC = { cloth: '#a08a6a', coo: '#6aa84f', frog: '#3e9a96', shroom: '#c0392b', wolf: '#b8502a', feather: '#f0eee8' };
function capIcon(c, trimC) {
  const s = g16();
  sdisc(s, 8, 8, 5, c); rect(s, 2, 11, 12, 2, dk(c, .22)); rect(s, 2, 11, 12, 1, lt(c, .12)); rect(s, 4, 10, 8, 1, trimC || dk(c, .35));
  return s;
}
function vestIcon(c) {
  const s = g16();
  rect(s, 4, 4, 8, 10, c); rect(s, 2, 4, 3, 5, dk(c, .12)); rect(s, 11, 4, 3, 5, dk(c, .22));
  rect(s, 6, 4, 4, 2, null); rect(s, 4, 4, 2, 10, lt(c, .18)); rect(s, 4, 12, 8, 2, dk(c, .22)); line(s, 8, 6, 8, 13, dk(c, .3));
  return s;
}
function glovesIcon(c) {
  const s = g16();
  [[2, false], [9, true]].forEach(([x, flip]) => {
    rect(s, x, 5, 5, 7, c); rect(s, x, 5, 5, 2, lt(c, .2)); rect(s, flip ? x - 1 : x + 4, 8, 2, 3, dk(c, .12)); rect(s, x, 12, 5, 2, dk(c, .3));
    rect(s, x + 1, 3, 1, 3, c); rect(s, x + 3, 3, 1, 3, c);
  });
  return s;
}
function bootsIcon(c) {
  const s = g16();
  [[2], [9]].forEach(([x]) => { rect(s, x, 4, 5, 8, c); rect(s, x, 4, 5, 1, lt(c, .25)); rect(s, x, 12, 6, 2, dk(c, .45)); rect(s, x, 8, 5, 1, dk(c, .2)); });
  return s;
}
GR.cloth_hat = () => outline(capIcon(GC.cloth), OL);
GR.cloth_vest = () => outline(vestIcon(GC.cloth), OL);
GR.cloth_gloves = () => outline(glovesIcon(GC.cloth), OL);
GR.cloth_shoes = () => outline(bootsIcon(GC.cloth), OL);
GR.coo_hat = () => { const s = capIcon(GC.coo); rect(s, 8, 1, 1, 4, GC.feather); put(s, 7, 2, '#d8d4c8'); put(s, 9, 2, '#d8d4c8'); put(s, 7, 3, GC.feather); put(s, 9, 3, GC.feather); return outline(s, OL); };
GR.coo_gloves = () => { const s = glovesIcon(GC.coo); [[2, 12], [9, 12]].forEach(([x, y]) => { rect(s, x, y, 5, 1, GC.feather); put(s, x + 1, y + 1, GC.feather); put(s, x + 3, y + 1, GC.feather); }); return outline(s, OL); };
GR.frog_boots = () => { const s = bootsIcon(GC.frog); [[3, 6], [10, 6]].forEach(([x, y]) => { put(s, x, y, '#bfe8ff'); put(s, x + 1, y, '#bfe8ff'); }); return outline(s, OL); };
GR.frog_vest = () => { const s = vestIcon(GC.frog); [[5, 7], [9, 8], [6, 10], [10, 11], [5, 12]].forEach(([x, y]) => put(s, x, y, lt(GC.frog, .35))); return outline(s, OL); };
GR.shroom_cap = () => { const s = g16(); sdisc(s, 8, 7, 6, GC.shroom); rect(s, 1, 11, 14, 2, dk(GC.shroom, .25)); rect(s, 1, 11, 14, 1, lt(GC.shroom, .1)); [[5, 5], [9, 4], [11, 8], [7, 8]].forEach(([x, y]) => rect(s, x, y, 2, 2, GC.feather)); return outline(s, OL); };
/* 資料表新增了裝備、還沒畫圖示時用的「？」方塊，畫面不會壞掉（UI-ART-SPEC §7 要補圖示） */
GR.unknown = () => { const s = g16(); rect(s, 3, 3, 10, 10, '#5a5a6a'); rect(s, 3, 3, 10, 1, '#8a8a9a'); rect(s, 6, 5, 4, 1, '#e8e8f0'); rect(s, 9, 6, 1, 2, '#e8e8f0'); rect(s, 7, 8, 2, 1, '#e8e8f0'); rect(s, 7, 10, 2, 1, '#e8e8f0'); return outline(s, OL); };
GR.wolf_mail = () => { const s = vestIcon(GC.wolf); rect(s, 4, 3, 8, 2, '#8a6a4a'); [[5, 3], [7, 4], [9, 3], [11, 4]].forEach(([x, y]) => put(s, x, y, '#c8a070')); rect(s, 7, 8, 2, 3, '#ff8a3c'); put(s, 8, 7, '#ffd24a'); put(s, 8, 8, '#ffd24a'); return outline(s, OL); };

/* 藍色補齊的四件（炎牙套的頭盔／護手／靴，加苔蘚甲）：沿用同一組底圖，只加各自的記號 */
GR.wolf_helm = () => { const s = capIcon(GC.wolf, '#ffd24a'); rect(s, 2, 2, 2, 3, '#f0eee8'); rect(s, 12, 2, 2, 3, '#f0eee8'); put(s, 2, 1, '#f0eee8'); put(s, 13, 1, '#f0eee8'); rect(s, 7, 5, 2, 3, '#ff8a3c'); put(s, 8, 4, '#ffd24a'); return outline(s, OL); };
GR.wolf_gloves = () => { const s = glovesIcon(GC.wolf); [[2, 2], [4, 2], [9, 2], [11, 2]].forEach(([x, y]) => { put(s, x, y, '#f0eee8'); put(s, x, y + 1, '#f0eee8'); }); return outline(s, OL); };
GR.gale_boots = () => { const s = bootsIcon('#d8b04a'); [[0, 6], [13, 6]].forEach(([x, y]) => { rect(s, x, y, 3, 1, '#f0eee8'); rect(s, x, y + 1, 2, 1, '#bfe8ff'); }); rect(s, 3, 8, 3, 1, '#ffd24a'); rect(s, 10, 8, 3, 1, '#ffd24a'); return outline(s, OL); };
GR.moss_armor = () => { const s = vestIcon('#5a8a3a'); [[5, 6], [6, 7], [9, 6], [10, 9], [5, 10], [8, 11], [11, 7]].forEach(([x, y]) => put(s, x, y, '#9ae06a')); rect(s, 4, 12, 8, 1, '#3a5a2a'); return outline(s, OL); };

export { BADGE_ROWS, BADGE_TIER, badgeSvg, IT, GR, g16, GC, capIcon, vestIcon, glovesIcon, bootsIcon };
