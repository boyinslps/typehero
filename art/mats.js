// 魔物掉的材料圖（16×16）。為什麼獨立一檔：icons.js／grid.js 是「只減不增」的舊大檔；
// 材料原本全部用同一顆寶石頂著（名字寫羽毛、圖卻是寶石），老師 2026-12-17 要求圖跟名字對得上。
// 顏色沿用魔物原色（咕咕綠白、泡泡蛙青、跳跳菇紅、炎牙狼赭）；品質色不畫在圖裡，由外框與發光表示。
import { mk, put, rect, line, outline, OL, disc, ell, poly, lt, dk, spark } from './core.js';

const MT = {};

/* 咕咕羽毛：斜放的一根羽毛，羽軸一邊亮一邊暗，尖端染咕咕綠 */
MT.coo_feather = () => {
  const s = mk(16, 16);
  poly(s, [[3, 12], [3, 8], [5, 5], [9, 3], [13, 1], [14, 3], [13, 7], [10, 10], [6, 12]], '#f6f2e6');
  poly(s, [[5, 12], [8, 10], [12, 6], [14, 3], [13, 7], [10, 10], [6, 12]], '#cfc9b6');
  poly(s, [[9, 3], [13, 1], [14, 3], [12, 4], [10, 5]], '#6aa84f'); put(s, 11, 3, '#8fd06a'); put(s, 12, 2, '#8fd06a');
  [[5, 9, 8, 6], [6, 11, 10, 8]].forEach(([x0, y0, x1, y1]) => line(s, x0, y0, x1, y1, '#cfc9b6'));
  line(s, 2, 14, 13, 2, '#a8946a'); put(s, 1, 15, '#a8946a');
  return outline(s, OL);
};

/* 柔軟絨毛：三團蓬蓬的絨球疊在一起，旁邊飄一小撮 */
MT.coo_down = () => {
  const s = mk(16, 16);
  ell(s, 6, 9, 5, 4, '#cfc9b6'); ell(s, 10, 8, 4, 4, '#cfc9b6'); ell(s, 8, 11, 5, 3, '#cfc9b6');
  ell(s, 5, 8, 4, 3, '#f6f2e6'); ell(s, 9, 7, 3, 3, '#fffdf4'); ell(s, 8, 10, 4, 2, '#ece6d4');
  put(s, 3, 7, '#cfe6b8'); put(s, 11, 10, '#cfe6b8'); put(s, 6, 12, '#cfe6b8');
  put(s, 13, 4, '#f6f2e6'); put(s, 14, 5, '#f6f2e6'); put(s, 13, 5, '#cfc9b6'); put(s, 2, 12, '#f6f2e6');
  return outline(s, OL);
};

/* 泡泡黏液：一灘半透明的青色黏液，上面浮著幾顆泡泡 */
MT.frog_slime = () => {
  const s = mk(16, 16);
  ell(s, 8, 11, 6, 3, '#256a6a'); ell(s, 8, 10, 5, 3, '#3e9a96'); ell(s, 7, 9, 3, 2, '#6ac8c0');
  put(s, 5, 8, '#d8f6f2'); put(s, 6, 8, '#d8f6f2'); put(s, 5, 9, '#bfe8ff');
  rect(s, 7, 13, 2, 2, '#3e9a96'); put(s, 7, 15, '#256a6a'); put(s, 8, 15, '#256a6a');
  [[11, 5, 2], [6, 4, 1], [13, 8, 1]].forEach(([x, y, r]) => { disc(s, x, y, r, '#bfe8ff'); if (r > 1) put(s, x - 1, y - 1, '#ffffff'); else put(s, x, y, '#ffffff'); });
  return outline(s, OL);
};

/* 濕潤蛙皮：一塊攤開的蛙皮，邊緣不規則，有深色斑點，上面有水光 */
MT.frog_skin = () => {
  const s = mk(16, 16);
  poly(s, [[2, 5], [6, 3], [11, 4], [14, 7], [13, 12], [9, 14], [4, 13], [2, 9]], '#3e9a96');
  poly(s, [[3, 6], [6, 4], [10, 5], [12, 8], [8, 9], [4, 9]], '#6ac8c0');
  [[5, 11], [9, 12], [11, 9], [4, 8]].forEach(([x, y]) => { put(s, x, y, '#256a6a'); put(s, x + 1, y, '#256a6a'); });
  put(s, 6, 6, '#d8f6f2'); put(s, 7, 6, '#d8f6f2'); put(s, 6, 7, '#bfe8ff'); put(s, 10, 6, '#bfe8ff');
  put(s, 14, 10, '#6ac8c0'); put(s, 15, 11, '#bfe8ff');
  return outline(s, OL);
};

/* 蘑菇傘：紅色傘蓋、白點、底下一圈米色傘褶 */
MT.shroom_cap = () => {
  const s = mk(16, 16);
  ell(s, 8, 8, 7, 5, '#962a22'); ell(s, 8, 7, 6, 4, '#d04a3a'); ell(s, 6, 5, 3, 2, '#ee7a64');
  rect(s, 2, 10, 13, 1, '#962a22');
  rect(s, 3, 11, 11, 2, '#e8d8b0'); rect(s, 4, 13, 9, 1, '#c8b890');
  for (let x = 4; x <= 12; x += 2) put(s, x, 12, '#c8b890');
  [[5, 6, 1], [10, 5, 1], [8, 8, 1], [12, 8, 1]].forEach(([x, y]) => { rect(s, x, y, 2, 2, '#f6f0e0'); });
  return outline(s, OL);
};

/* 閃亮孢子：三顆金黃色的孢子，旁邊閃著星光 */
MT.shroom_spore = () => {
  const s = mk(16, 16);
  [[5, 10, 3, '#e8b83c'], [11, 9, 2, '#8fd06a'], [8, 5, 2, '#ffd24a']].forEach(([x, y, r, c]) => { disc(s, x, y, r, dk(c, .3)); disc(s, x - 1, y - 1, Math.max(1, r - 1), c); put(s, x - 1, y - 1, '#fffbe8'); });
  spark(s, 13, 3, '#ffffff', '#ffe98a'); spark(s, 2, 5, '#ffffff', '#ffe98a'); put(s, 12, 13, '#ffe98a'); put(s, 3, 14, '#ffe98a');
  return outline(s, OL);
};

/* 狼毛：一撮赭紅色的毛，用皮繩綁在底部 */
MT.wolf_fur = () => {
  const s = mk(16, 16);
  [[1, 6, '#8a3a1a'], [3, 2, '#b8502a'], [6, 0, '#d8804c'], [9, 1, '#b8502a'], [12, 0, '#d8804c'], [14, 3, '#8a3a1a'], [15, 7, '#6e2a14']].forEach(([tx, ty, c]) => poly(s, [[6, 12], [10, 12], [tx + 0.5, ty]], c));
  [[5, 3], [8, 2], [11, 3]].forEach(([tx, ty]) => line(s, 8, 11, tx, ty + 1, '#f0b480'));
  rect(s, 5, 11, 7, 3, '#e8dcc0'); rect(s, 5, 13, 7, 1, '#a89870'); [6, 8, 10].forEach(x => put(s, x, 12, '#a89870'));
  line(s, 7, 14, 6, 15, '#b8502a'); line(s, 9, 14, 10, 15, '#b8502a');
  return outline(s, OL);
};

/* 強化石：切面寶石，顏色跟著品質（灰、綠、藍） */
[['gray', '#b0b0b8'], ['green', '#4caf50'], ['blue', '#3a8ee8']].forEach(([c, m]) => {
  MT['ust_' + c] = () => {
    const s = mk(16, 16);
    poly(s, [[8, 1], [14, 6], [8, 15], [2, 6]], dk(m, .35)); poly(s, [[8, 2], [13, 6], [8, 13], [3, 6]], m);
    poly(s, [[8, 2], [3, 6], [8, 6]], lt(m, .55)); poly(s, [[8, 2], [13, 6], [8, 6]], lt(m, .25));
    line(s, 3, 6, 13, 6, dk(m, .2)); put(s, 6, 4, '#ffffff'); put(s, 7, 3, '#ffffff');
    return outline(s, OL);
  };
});

/* 炎牙：彎彎的象牙色獠牙，根部帶一圈火光 */
MT.wolf_fang = () => {
  const s = mk(16, 16);
  for (let y = 0; y <= 10; y++) {
    const t = y / 10, cx = 9 - 3 * Math.sin(t * Math.PI * 0.6), hw = Math.max(0, Math.round(3.2 * t));
    for (let d = -hw; d <= hw; d++) put(s, cx + d, y, d < 0 ? '#fffbe8' : (d === hw ? '#a89870' : '#e8dcc0'));
  }
  rect(s, 5, 11, 7, 1, '#ffd24a'); rect(s, 4, 12, 9, 2, '#e8dcc0'); rect(s, 4, 13, 9, 1, '#a89870');
  [[5, 3], [8, 4], [11, 3]].forEach(([x, h]) => { poly(s, [[x - 1, 15], [x + 1, 15], [x, 15 - h]], '#ff8a3c'); put(s, x, 14, '#ffd24a'); });
  rect(s, 4, 15, 9, 1, '#d8481c');
  return outline(s, OL);
};

import { MT_EXTRA } from './mats-extra.js'; Object.assign(MT, MT_EXTRA); export { MT };
