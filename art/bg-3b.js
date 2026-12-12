// 第 3b 段的戰鬥背景（珊瑚海岸、熔岩火山），配色照 art/regions.js 的 RG.coast／RG.volcano 小場景（GDD §6.2 的天空漸層、地面）。
// 為什麼另開一檔：art/bg.js 的草原、森林是已上線的畫面，新區域只在 3b 開了才會被畫到，分開放審查時一眼看得出沒動到舊圖。
import { put, rect, line, disc, ell, tri, mk, sky, rng, dth } from './core.js';

/* 地面的透視線，跟 bgGrassW／bgForestW 同一套（中間消失點、往下越來越疏） */
function floorW(s, W, top, col) {
  const cx = W / 2;
  for (let k = 0; k < 8; k++) { const y = Math.round(top + (96 - top) * Math.pow(k / 7, 1.7)); line(s, 0, y, W - 1, y, col); }
  for (let xb = -W; xb <= W * 2; xb += 24) line(s, cx + (xb - cx) * .25, top, xb, 95, col);
}
function bgCoastW(W) {
  const s = mk(W, 96), R = rng(41);
  sky(s, ['#5ec0e8', '#a0e0f0', '#e0f6f4'], 0, 30);
  disc(s, W - 26, 10, 6, '#fff3c4'); disc(s, W - 26, 10, 5, '#fffbe0');
  for (let i = 0; i < Math.ceil(W / 70); i++) { const x = 20 + i * 70, y = 8 + (i % 2) * 6; ell(s, x, y, 9, 2, '#fff'); ell(s, x - 3, y - 1, 5, 2, '#fff'); }
  /* 海：深淺兩色用網點混，浪花一排一排 */
  for (let y = 30; y < 47; y++) for (let x = 0; x < W; x++) put(s, x, y, dth(x, y) < (y - 30) / 16 ? '#2a86b8' : '#3ca4d4');
  for (let y = 32; y < 45; y += 3) for (let x = (y % 6) * 2; x < W; x += 14) { rect(s, x, y, 4, 1, '#bfe8f6'); put(s, x + 4, y + 1, '#8fd0ea'); }
  for (let x = 0; x < W; x++) put(s, x, 45 + (x % 4 === 0 ? 0 : 1), '#eaf8fb');
  sky(s, ['#e8d29a', '#e2c88a', '#d4b878'], 47, 96);
  floorW(s, W, 47, '#c8b27a');
  for (let i = 0; i < W / 5; i++) put(s, Math.floor(R() * W), 48 + Math.floor(R() * 48), i % 3 ? '#f6e6b4' : '#b89c62');
  /* 珊瑚與貝殼點綴在沙灘兩側 */
  [[10, 70], [W - 16, 76], [30, 88], [W - 40, 60]].forEach(([x, y], i) => { const c = i % 2 ? '#ff8a9a' : '#ff9ec4'; line(s, x, y, x, y - 6, c); line(s, x, y - 3, x - 3, y - 6, c); line(s, x, y - 4, x + 3, y - 7, c); });
  [[56, 80], [W - 70, 86]].forEach(([x, y]) => { ell(s, x, y, 2, 1, '#fff6e8'); put(s, x, y, '#e8c8a8'); });
  return s;
}
function bgVolcanoW(W) {
  const s = mk(W, 96), R = rng(43);
  sky(s, ['#220c12', '#661a1a', '#c4491e'], 0, 44);
  /* 遠方的火山與岩漿流 */
  const cx = Math.round(W * .62);
  tri(s, cx, 14, 44, 30, '#3a2a2a');
  for (let y = 14; y <= 44; y++) { const w = Math.round(30 * (y - 14) / 30); rect(s, cx + w - 6, y, 6, 1, '#2a1c1c'); rect(s, cx - w, y, 4, 1, '#5a4040'); }
  rect(s, cx - 5, 14, 11, 2, '#ff6a2e'); rect(s, cx - 3, 14, 7, 1, '#ffe27a');
  for (let y = 16; y < 44; y++) { const x = cx + Math.round(Math.sin(y * .5) * 2); rect(s, x, y, 2, 1, '#ff6a2e'); put(s, x, y, '#ffe27a'); }
  ell(s, cx + 8, 6, 12, 3, '#4a3636'); ell(s, cx - 2, 9, 8, 2, '#5a4444');
  for (let i = 0; i < W / 6; i++) put(s, Math.floor(R() * W), Math.floor(R() * 44), i % 3 ? '#8a7a7a' : '#ff9f3c');
  sky(s, ['#2e1b1b', '#241414', '#1a0f10'], 44, 96);
  floorW(s, W, 44, '#120a0a');
  /* 地上的岩漿裂縫（發光） */
  for (let i = 0; i < Math.ceil(W / 40); i++) { let x = 10 + i * 40 + Math.floor(R() * 12), y = 56 + Math.floor(R() * 30);
    for (let k = 0; k < 8; k++) { put(s, x, y, '#ff6a2e'); put(s, x, y + 1, '#ffb35a'); x += 1 + Math.floor(R() * 2); y += Math.floor(R() * 3) - 1; } }
  return s;
}

export { bgCoastW, bgVolcanoW };
