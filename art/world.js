// 木板、紙、圖釘、單色剪影、菁英魔物、大地圖（佈告欄與地圖畫面用）
import { mk, put, get, rect, line, tline, disc, ell, tri, outline, dth, rng, OL, hx2, lt, poly, sdisc, dk } from './core.js';
import { grid } from './grid.js';

function woodGrid() {
  const s = mk(48, 48), R = rng(77), tones = ['#6a4a2a', '#735030', '#5f4224', '#6d4c2c'];
  for (let p = 0; p < 4; p++) {
    const y0 = p * 12, c = tones[p];
    rect(s, 0, y0, 48, 12, c);
    for (let i = 0; i < 9; i++) { const y = y0 + 1 + Math.floor(R() * 10), x = Math.floor(R() * 40); rect(s, x, y, 4 + Math.floor(R() * 12), 1, R() < .5 ? dk(c, .16) : lt(c, .1)); }
    for (let i = 0; i < 14; i++) put(s, Math.floor(R() * 48), y0 + Math.floor(R() * 12), dk(c, .28));
    rect(s, 0, y0 + 11, 48, 1, '#2a1a0c'); rect(s, 0, y0, 48, 1, lt(c, .1));
    const kx = 8 + Math.floor(R() * 30), ky = y0 + 4 + Math.floor(R() * 4);
    if (R() < .6) { ell(s, kx, ky, 3, 2, dk(c, .35)); ell(s, kx, ky, 1, 1, dk(c, .5)); }
    [3, 44].forEach(x => { disc(s, x, y0 + 6, 1, '#2a2a30'); put(s, x, y0 + 5, '#8a8a94'); });
  }
  return s;
}

function paperGrid(tint) {
  const s = mk(32, 32), R = rng(tint.length * 11 + 5);
  rect(s, 0, 0, 32, 32, tint);
  for (let i = 0; i < 60; i++) put(s, Math.floor(R() * 32), Math.floor(R() * 32), R() < .6 ? dk(tint, .1) : lt(tint, .08));
  for (let i = 0; i < 6; i++) rect(s, Math.floor(R() * 24), Math.floor(R() * 32), 3 + Math.floor(R() * 6), 1, dk(tint, .06));
  for (let i = 0; i < 3; i++) ell(s, 4 + Math.floor(R() * 24), 4 + Math.floor(R() * 24), 3 + Math.floor(R() * 3), 2 + Math.floor(R() * 2), dk(tint, .05));
  return s;
}

function pinGrid(c) {
  const s = mk(9, 11);
  rect(s, 4, 6, 1, 4, '#5a5a64'); disc(s, 4, 3, 3, dk(c, .3)); disc(s, 4, 3, 2, c); put(s, 3, 2, lt(c, .5)); put(s, 3, 1, lt(c, .5));
  outline(s, OL);
  return s;
}

function inkGrid(spr) {
  const s = mk(spr.w, spr.h);
  for (let i = 0; i < spr.d.length; i++) {
    const v = spr.d[i]; if (!v) continue;
    if (v === OL) { s.d[i] = '#1f1409'; continue; }
    const [r, g, b] = hx2(v), l = (r * .3 + g * .59 + b * .11) / 255;
    s.d[i] = l < .3 ? '#2e1f10' : l < .55 ? '#5c4228' : l < .8 ? '#8c6a42' : '#b89868';
  }
  return s;
}

/* 菁英魔物（UI-ART-SPEC §1：同一張 40×32、同倍率，不放大）：主色壓深、輪廓改金色、頭頂 7×4 金冠；phase 1 時輪廓換亮金（待機閃一下）。
   ink 版（委託卡）：單色圖加冠 */
const CROWN = ['a.a.a.a', 'GaGGGaG', 'GGGGGGG', 'ooooooo'];
function eliteGrid(key, phase, ink) {
  const src = ink ? inkGrid(grid('monster', key)) : grid('monster', key), s = mk(src.w, src.h);
  const gold = phase ? '#ffd98a' : '#e8b64c';
  for (let i = 0; i < src.d.length; i++) { const v = src.d[i]; if (v) s.d[i] = ink ? v : (v === OL ? gold : dk(v, .25)); }
  if (ink) for (let i = 0; i < src.d.length; i++) if (s.d[i] === '#1f1409') s.d[i] = gold;
  let top = 0; outer: for (let y = 0; y < s.h; y++) for (let x = (s.w >> 1) - 4; x < (s.w >> 1) + 4; x++) if (get(s, x, y)) { top = y; break outer; }
  const x0 = (s.w - 7) >> 1, y0 = Math.max(0, top - 2), col = { a: '#ffd98a', G: '#e8b64c', o: '#9a6a14' };
  CROWN.forEach((row, dy) => [...row].forEach((ch, dx) => { if (ch !== '.') put(s, x0 + dx, y0 + dy, col[ch]); }));
  return s;
}

function bigMapGrid(L) {
  const W = L.w, H = L.h, s = mk(W, H), R = rng(21);
  const sites = L.sites, names = Object.keys(sites);
  const warp = (x, y) => [x + 8 * Math.sin(y * .07 + 1) + 5 * Math.sin(y * .13), y + 8 * Math.sin(x * .06) + 5 * Math.sin(x * .11 + 2)];
  const landAt = (x, y) => { const [wx, wy] = warp(x, y); return ((wx - 118) / 108) ** 2 + ((wy - 104) / 68) ** 2 < 1 || ((wx - 190) / 34) ** 2 + ((wy - 30) / 19) ** 2 < 1; };
  const biomeAt = (x, y) => {
    const [wx, wy] = warp(x, y); let best = '', bd = 1e9;
    names.forEach(k => { const [sx, sy] = sites[k]; const d = Math.hypot(wx - sx, (wy - sy) * 1.1) * (k === 'sky' ? .7 : 1); if (d < bd) { bd = d; best = k; } });
    return best;
  };
  const col = { grass: ['#68b84c', '#5fae45', '#7cc35a'], forest: ['#2f6a40', '#2a5e38', '#3a7a4a'], coast: ['#e8d29a', '#dcc588', '#f0dea8'], snow: ['#e8f1f8', '#dbe8f2', '#ffffff'], volcano: ['#4a3434', '#3a2828', '#5a4040'], abyss: ['#241438', '#2e1a46', '#1a0e2a'], sky: ['#eaf4ff', '#ffffff', '#d6e8fa'] };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const f = y / H, o = dth(x, y) < f * .8 ? '#3a86c8' : '#2c6fb8';
    put(s, x, y, o);
    if ((x * 7 + y * 13) % 53 === 0) { rect(s, x, y, 3, 1, '#7fc0ee'); }
  }
  const biome = new Array(W * H), land = new Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const l = landAt(x, y); land[y * W + x] = l;
    if (!l) continue;
    const b = biomeAt(x, y); biome[y * W + x] = b;
    const c = col[b], r = R();
    put(s, x, y, (x + y) % 2 ? c[0] : (r < .2 ? c[2] : c[1]));
  }
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    if (!land[y * W + x]) continue;
    if (!land[y * W + x - 1] || !land[y * W + x + 1] || !land[(y - 1) * W + x] || !land[(y + 1) * W + x]) put(s, x, y, biome[y * W + x] === 'sky' ? '#ffffff' : biome[y * W + x] === 'snow' ? '#e8f1f8' : '#e8d29a');
  }
  for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
    const a = biome[y * W + x], b2 = biome[y * W + x + 2];
    if (a && b2 && a !== b2 && land[y * W + x] && land[y * W + x + 2] && (x + y) % 3 === 0) put(s, x, y, dk(col[a][0], .15));
  }
  const pond = L.pond;
  ell(s, pond[0], pond[1], 17, 10, '#e8d29a'); ell(s, pond[0], pond[1], 15, 8, '#3ca4d4'); ell(s, pond[0] - 4, pond[1] - 3, 7, 3, '#5ab8e6');
  [[-6, 2], [4, -2], [8, 3]].forEach(([dx, dy]) => { ell(s, pond[0] + dx, pond[1] + dy, 3, 1, '#3f9a45'); });
  const scatter = (b, n, fn) => { let t = 0; while (n > 0 && t++ < n * 40) { const x = 4 + Math.floor(R() * (W - 8)), y = 6 + Math.floor(R() * (H - 12)); if (biome[y * W + x] === b && Math.hypot(x - pond[0], (y - pond[1]) * 1.4) > 20) { fn(x, y); n--; } } };
  const tree = (x, y, c1, c2) => { rect(s, x, y, 2, 3, '#5a3a22'); sdisc(s, x, y - 3, 4, c1); put(s, x - 1, y - 5, c2); };
  scatter('grass', 30, (x, y) => tree(x, y, '#3f9a45', '#7cc35a'));
  scatter('grass', 40, (x, y) => { put(s, x, y, ['#fff', '#ff9ec4', '#ffe27a'][Math.floor(R() * 3)]); });
  scatter('forest', 90, (x, y) => { rect(s, x, y + 3, 1, 2, '#5a3a22'); tri(s, x, y - 3, y + 3, 3, R() < .5 ? '#1f5a32' : '#2a6a38'); });
  scatter('coast', 14, (x, y) => { tline(s, x, y + 4, x + 1, y - 4, '#8a5a2b', '#5a3a22'); [[-4, 1], [-3, -2], [4, -1], [4, 2], [0, -4]].forEach(([dx, dy]) => line(s, x + 2, y - 4, x + 2 + dx, y - 4 + dy, '#3f9a45')); });
  scatter('snow', 40, (x, y) => { rect(s, x, y + 3, 1, 2, '#5a3a22'); tri(s, x, y - 3, y + 3, 2, '#2f7a50'); tri(s, x, y - 3, y - 1, 1, '#f4f8fc'); });
  scatter('volcano', 26, (x, y) => { ell(s, x, y, 3, 2, '#2a1c1c'); put(s, x - 1, y - 1, '#6a5050'); });
  const vc = sites.volcano;
  tri(s, vc[0], vc[1] - 22, vc[1] + 6, 20, '#3a2a2a'); for (let y = vc[1] - 22; y <= vc[1] + 6; y++) { const w = Math.round(20 * (y - vc[1] + 22) / 28); rect(s, vc[0] + w - 6, y, 6, 1, '#2a1c1c'); rect(s, vc[0] - w, y, 5, 1, '#5a4040'); }
  rect(s, vc[0] - 6, vc[1] - 22, 12, 3, '#ff6a2e'); rect(s, vc[0] - 3, vc[1] - 22, 6, 1, '#ffe27a');
  for (let y = vc[1] - 19; y < vc[1] + 7; y++) rect(s, vc[0] + Math.round(Math.sin(y * .5) * 2), y, 2, 1, '#ff6a2e');
  scatter('abyss', 22, (x, y) => { tri(s, x, y - 8, y + 2, 2, '#120a1e'); line(s, x - 1, y + 1, x, y - 8, '#4a2a80'); });
  scatter('abyss', 12, (x, y) => { let px = x; for (let i = 0; i < 4; i++) { const nx = px + 2 + Math.floor(R() * 3); line(s, px, y + (i % 2), nx, y + ((i + 1) % 2), '#b36bff'); px = nx; } });
  const sk = sites.sky;
  [[-18, 6, 7], [14, 9, 6], [0, 12, 8]].forEach(([dx, dy, r]) => ell(s, sk[0] + dx, sk[1] + dy, r + 4, 3, '#ffffff'));
  [[-8, -6], [0, -9], [9, -5]].forEach(([dx, dy]) => { rect(s, sk[0] + dx, sk[1] + dy, 3, 10, '#f1ead8'); rect(s, sk[0] + dx, sk[1] + dy, 1, 10, '#fff'); rect(s, sk[0] + dx - 1, sk[1] + dy - 1, 5, 1, '#e8b64c'); });
  const vp = L.village;
  rect(s, vp[0] - 8, vp[1] - 2, 16, 2, '#c9a66b');
  [[-6, 0], [0, -2], [6, 0]].forEach(([dx, dy], i) => { rect(s, vp[0] + dx - 3, vp[1] + dy - 6, 7, 5, '#f0e4cc'); poly(s, [[vp[0] + dx - 4, vp[1] + dy - 6], [vp[0] + dx, vp[1] + dy - 10], [vp[0] + dx + 4, vp[1] + dy - 6]], ['#c0392b', '#3a5aa8', '#a84a8a'][i]); rect(s, vp[0] + dx - 1, vp[1] + dy - 3, 2, 2, '#5a3a22'); });
  return s;
}

export { woodGrid, paperGrid, pinGrid, inkGrid, CROWN, eliteGrid, bigMapGrid };
