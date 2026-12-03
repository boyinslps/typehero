// 地區圖、傳送門、戰鬥背景（PX.canvas('region'|'portal'|'battle', ...)）
import { mk, put, get, rect, line, tline, disc, ell, tri, dth, sky, rng, spark } from './core.js';
import { hero, stamp } from './hero.js';
import { M } from './monsters.js';

function portal() {
  const s = mk(80, 44), R = rng(7);
  sky(s, ['#0b0818', '#1a1038', '#2d1a5c'], 0, 36);
  for (let i = 0; i < 38; i++) { const x = Math.floor(R() * 80), y = Math.floor(R() * 24); put(s, x, y, R() < .3 ? '#fff' : '#b9a8ff'); }
  for (let x = 0; x < 80; x++) { const h = 28 + Math.round(3 * Math.sin(x * .13) + 2 * Math.sin(x * .31)); rect(s, x, h, 1, 12, '#1a1230'); }
  rect(s, 0, 36, 80, 8, '#241c36'); rect(s, 0, 36, 80, 1, '#3a2f55');
  for (let y = 38; y < 44; y += 3) rect(s, 0, y, 80, 1, '#2e2445');
  for (let x = 0; x < 80; x += 8) for (let y = 37; y < 44; y += 3) put(s, x + ((y / 3 | 0) % 2) * 4, y, '#1a1230');
  const cx = 40, cy = 22, ro = 17, ri = 12;
  const inside = (x, y) => (y <= cy ? Math.hypot(x - cx, y - cy) <= ri : (Math.abs(x - cx) <= ri && y < 36));
  const frame = (x, y) => (y <= cy ? (Math.hypot(x - cx, y - cy) <= ro && !inside(x, y)) : (Math.abs(x - cx) <= ro && Math.abs(x - cx) > ri && y < 36));
  const pur = ['#2a1068', '#4b22a8', '#7b4dff', '#a98bff', '#d9ccff'];
  for (let y = 0; y < 36; y++) for (let x = 0; x < 80; x++) {
    if (inside(x, y)) {
      const dx = x - cx, dy = y - 24, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      const v = Math.sin(d * .75 - a * 2 + 1.6) * .5 + .5, k = Math.min(4, Math.floor((v * .75 + (1 - Math.min(1, d / 14)) * .45) * 5));
      put(s, x, y, pur[Math.max(0, k)]);
    } else if (frame(x, y)) {
      const n = (x * 7 + y * 13) % 5; put(s, x, y, n === 0 ? '#575069' : (x < cx ? '#8a829f' : '#6b6580'));
    }
  }
  for (let a = -90; a <= 90; a += 18) { const t = a * Math.PI / 180 - Math.PI / 2; for (let r = ri + 1; r < ro; r++) put(s, cx + Math.cos(t) * r, cy + Math.sin(t) * r, '#3d3750'); }
  for (let y = 24; y < 36; y += 4) { rect(s, cx - ro, y, ro - ri, 1, '#3d3750'); rect(s, cx + ri + 1, y, ro - ri, 1, '#3d3750'); }
  rect(s, cx - ro - 1, 35, 2 * ro + 3, 2, '#575069'); rect(s, cx - ro - 1, 35, 2 * ro + 3, 1, '#8a829f');
  put(s, cx - 1, cy - ro, '#e8b64c'); put(s, cx, cy - ro, '#e8b64c'); put(s, cx + 1, cy - ro, '#e8b64c'); put(s, cx, cy - ro + 1, '#e8b64c');
  [[18, 31], [62, 31]].forEach(([x, y]) => {
    rect(s, x, y, 2, 6, '#7a4a22'); rect(s, x - 1, y, 4, 1, '#5a3a22');
    rect(s, x, y - 3, 2, 3, '#ff9f3c'); put(s, x, y - 4, '#ff6a2e'); put(s, x + 1, y - 2, '#ffe27a'); put(s, x, y - 1, '#ffe27a'); put(s, x - 1, y - 2, '#ff6a2e'); put(s, x + 2, y - 1, '#ff6a2e');
  });
  for (let i = 0; i < 16; i++) { const a = R() * 6.28, r = 17 + R() * 9; const x = cx + Math.cos(a) * r, y = 26 + Math.sin(a) * r * .8; if (y < 35) put(s, x, y, R() < .5 ? '#a98bff' : '#d9ccff'); }
  const hx = 40, hy = 28;
  rect(s, hx - 2, hy + 3, 5, 5, '#2f7a78'); rect(s, hx - 3, hy + 6, 7, 2, '#2f7a78'); disc(s, hx, hy + 1, 2, '#3e9a96'); put(s, hx + 3, hy + 2, '#8f6bff'); rect(s, hx + 3, hy + 3, 1, 5, '#a8763c'); rect(s, hx - 2, hy + 8, 2, 2, '#5a3a22'); rect(s, hx + 1, hy + 8, 2, 2, '#5a3a22');
  return s;
}

const RG = {};
RG.grass = () => {
  const s = mk(56, 28), R = rng(3);
  sky(s, ['#6ec1ee', '#a5dcf5', '#d9f2fa'], 0, 20);
  disc(s, 46, 6, 4, '#ffe9a0'); disc(s, 46, 6, 3, '#fff3c4');
  [[10, 7, 5], [28, 11, 4], [40, 4, 3]].forEach(([x, y, r]) => { ell(s, x, y, r + 3, 2, '#fff'); ell(s, x - 2, y - 1, r, 2, '#fff'); rect(s, x - r - 2, y + 2, 2 * r + 6, 1, '#d0e6f2'); });
  for (let x = 0; x < 56; x++) rect(s, x, 16 + Math.round(2 * Math.sin(x * .16)), 1, 12, '#93d46d');
  for (let x = 0; x < 56; x++) rect(s, x, 20 + Math.round(2 * Math.sin(x * .2 + 2)), 1, 8, '#62b24a');
  for (let x = 0; x < 56; x++) rect(s, x, 24 + Math.round(1 * Math.sin(x * .3)), 1, 4, '#4a9a3a');
  for (let i = 0; i < 34; i++) { const x = Math.floor(R() * 56), y = 21 + Math.floor(R() * 7); put(s, x, y, ['#fff', '#ff9ec4', '#ffe27a', '#fff'][i % 4]); put(s, x, y + 1, '#3a7d2c'); }
  for (let i = 0; i < 14; i++) { const x = Math.floor(R() * 56), y = 22 + Math.floor(R() * 6); put(s, x, y, '#85d062'); put(s, x + 1, y - 1, '#85d062'); }
  return s;
};
function pine(s, x, base, h, c1, c2) {
  rect(s, x, base - 2, 1, 3, '#5a3a22');
  for (let i = 0; i < 3; i++) { const top = base - h + i * Math.round(h / 3.4), b = top + Math.round(h / 2.2); tri(s, x, top, Math.min(base - 2, b), 2 + i + (h > 12 ? 1 : 0), c1); tri(s, x - 1, top + 1, Math.min(base - 2, b - 1), 1 + i, c2); }
}
RG.forest = () => {
  const s = mk(56, 28), R = rng(5);
  sky(s, ['#2a4a3e', '#4d7a64', '#9cc0aa'], 0, 28);
  [4, 13, 22, 31, 41, 50].forEach((x, i) => pine(s, x, 20, 11 + (i % 2) * 2, '#3a6a52', '#4a8266'));
  for (let y = 14; y < 23; y++) for (let x = 0; x < 56; x++) if (dth(x, y) < .42 * (1 - Math.abs(y - 18) / 5)) put(s, x, y, '#a9cbb7');
  [8, 26, 46].forEach((x, i) => pine(s, x, 25, 17 + i % 2 * 2, '#1f4a32', '#2a6044'));
  rect(s, 0, 24, 56, 4, '#18301f');
  for (let x = 0; x < 56; x++) if (R() < .4) put(s, x, 24, '#2a6044');
  for (let i = 0; i < 9; i++) put(s, Math.floor(R() * 56), Math.floor(R() * 26), i % 2 ? '#e0933c' : '#c8602a');
  return s;
};
RG.coast = () => {
  const s = mk(56, 28), R = rng(9);
  sky(s, ['#5ec0e8', '#a0e0f0', '#e0f6f4'], 0, 14);
  disc(s, 44, 6, 3, '#fff3c4'); ell(s, 14, 5, 7, 2, '#fff'); ell(s, 11, 4, 4, 2, '#fff');
  for (let y = 14; y < 23; y++) for (let x = 0; x < 56; x++) { const f = (y - 14) / 8; put(s, x, y, dth(x, y) < f ? '#2a86b8' : '#3ca4d4'); }
  for (let y = 15; y < 22; y += 2) for (let x = (y % 4) * 2; x < 56; x += 8) { rect(s, x, y, 3, 1, '#bfe8f6'); put(s, x + 3, y + 1, '#8fd0ea'); }
  rect(s, 0, 22, 56, 6, '#e8d29a'); for (let x = 0; x < 56; x++) { if (x % 3 === 0) put(s, x, 22, '#fff'); put(s, x, 23 + (x % 2), '#f6e6b4'); }
  for (let i = 0; i < 20; i++) put(s, Math.floor(R() * 56), 24 + Math.floor(R() * 4), '#c8b27a');
  for (let x = 0; x < 56; x += 2) put(s, x, 21, '#eaf8fb');
  tline(s, 47, 25, 49, 12, '#8a5a2b', '#5a3a22'); tline(s, 49, 12, 50, 8, '#8a5a2b', '#5a3a22');
  [[-6, 2], [-5, -3], [5, -2], [6, 3], [0, -5]].forEach(([dx, dy]) => { line(s, 51, 8, 51 + dx, 8 + dy, '#3f9a45'); line(s, 51, 9, 51 + dx, 9 + dy, '#2c7a35'); });
  disc(s, 51, 9, 1, '#6d4320');
  [[8, 18, 1], [10, 15, 1], [30, 17, 2], [6, 12, 1]].forEach(([x, y, r]) => { rect(s, x, y, 1, 1, '#e6f8ff'); });
  disc(s, 24, 25, 1, '#ff9ec4'); put(s, 24, 25, '#fff');
  return s;
};
RG.volcano = () => {
  const s = mk(56, 28), R = rng(11);
  sky(s, ['#220c12', '#661a1a', '#c4491e'], 0, 24);
  for (let i = 0; i < 26; i++) put(s, Math.floor(R() * 56), Math.floor(R() * 20), i % 3 ? '#8a7a7a' : '#ff9f3c');
  ell(s, 36, 3, 8, 2, '#4a3636'); ell(s, 30, 5, 6, 2, '#5a4444'); ell(s, 38, 6, 4, 1, '#6a5050');
  tri(s, 28, 8, 25, 21, '#3a2a2a');
  for (let y = 8; y <= 25; y++) { const w = Math.round(21 * (y - 8) / 17); rect(s, 28 + w - 4, y, 4, 1, '#2a1c1c'); rect(s, 28 - w, y, 3, 1, '#5a4040'); }
  rect(s, 24, 8, 9, 2, '#ff6a2e'); rect(s, 26, 8, 5, 1, '#ffe27a'); put(s, 23, 9, '#ff6a2e'); put(s, 33, 9, '#ff6a2e');
  for (let y = 10; y < 24; y++) { const x = 28 + Math.round(Math.sin(y * .7) * 1.5); rect(s, x, y, 2, 1, '#ff6a2e'); put(s, x, y, '#ffe27a'); }
  rect(s, 0, 24, 56, 4, '#1a0f10'); for (let x = 0; x < 56; x++) { put(s, x, 24 + (x % 3 === 0 ? 0 : 1), '#2e1b1b'); }
  for (let x = 0; x < 56; x++) { put(s, x, 26 + Math.round(Math.sin(x * .4)), '#ff6a2e'); put(s, x, 27, '#ff9f3c'); }
  for (let i = 0; i < 9; i++) put(s, Math.floor(R() * 56), 16 + Math.floor(R() * 9), '#ffb35a');
  return s;
};
RG.snow = () => {
  const s = mk(56, 28), R = rng(13);
  sky(s, ['#8e9db4', '#bcc8d8', '#e6ecf3'], 0, 20);
  [[10, 7, 14], [26, 5, 17], [44, 8, 13]].forEach(([x, t, h]) => { tri(s, x, t, t + h, h, '#8795ab'); tri(s, x, t, t + Math.round(h * .35), Math.round(h * .35), '#f4f8fc'); for (let y = t; y <= t + h; y++) put(s, x + Math.round(h * (y - t) / h) - 3, y, '#6f7d93'); });
  rect(s, 0, 20, 56, 8, '#f0f6fb'); for (let x = 0; x < 56; x++) { put(s, x, 20 + Math.round(Math.sin(x * .25)), '#dfe9f3'); rect(s, x, 23 + Math.round(Math.sin(x * .2 + 1)), 1, 5, '#cfdcea'); }
  [[8, 25], [20, 24], [38, 26], [49, 24]].forEach(([x, b], i) => { rect(s, x, b - 1, 1, 2, '#5a3a22'); for (let k = 0; k < 3; k++) { tri(s, x, b - 11 + k * 3, b - 6 + k * 3, 2 + k, '#2f6a4e'); tri(s, x, b - 11 + k * 3, b - 9 + k * 3, 1 + k, '#f4f8fc'); } });
  for (let i = 0; i < 40; i++) put(s, Math.floor(R() * 56), Math.floor(R() * 28), '#fff');
  for (let i = 0; i < 8; i++) { const x = Math.floor(R() * 54) + 1, y = Math.floor(R() * 26) + 1; put(s, x, y, '#fff'); put(s, x - 1, y, '#dfe9f3'); put(s, x + 1, y, '#dfe9f3'); put(s, x, y - 1, '#dfe9f3'); put(s, x, y + 1, '#dfe9f3'); }
  return s;
};
RG.sky = () => {
  const s = mk(56, 28), R = rng(17);
  sky(s, ['#f4c868', '#f9dc92', '#fff1cf'], 0, 28);
  for (let y = 22; y < 28; y++) for (let x = 0; x < 56; x++) if (dth(x, y) < (y - 21) / 7) put(s, x, y, '#fff8e8');
  ell(s, 8, 25, 9, 2, '#fff'); ell(s, 44, 26, 11, 2, '#fff');
  const isl = (cx, cy, rx, big) => {
    for (let y = 0; y < rx; y++) { const w = Math.round(rx * (1 - y / rx)); rect(s, cx - w, cy + 1 + y, w * 2 + 1, 1, y % 3 === 0 ? '#8a6a46' : '#a8834f'); }
    rect(s, cx - rx, cy - 1, rx * 2 + 1, 3, '#6fbf5a'); rect(s, cx - rx, cy - 1, rx * 2 + 1, 1, '#9ae07a');
    if (big) { [-6, -2, 3].forEach((dx, i) => { const h = 7 - i; rect(s, cx + dx, cy - 1 - h, 3, h, '#f1ead8'); rect(s, cx + dx, cy - 1 - h, 1, h, '#fff'); rect(s, cx + dx + 2, cy - 1 - h, 1, h, '#cfc4a8'); rect(s, cx + dx - 1, cy - 2 - h, 5, 1, '#e8b64c'); }); rect(s, cx - 7, cy - 2, 17, 1, '#cfc4a8'); }
  };
  isl(24, 17, 14, true); isl(48, 8, 5, false); isl(6, 6, 4, false);
  for (let i = 0; i < 14; i++) { const x = Math.floor(R() * 56), y = Math.floor(R() * 20); put(s, x, y, '#fff'); if (i % 3 === 0) { put(s, x - 1, y, '#ffe9a0'); put(s, x + 1, y, '#ffe9a0'); put(s, x, y - 1, '#ffe9a0'); put(s, x, y + 1, '#ffe9a0'); } }
  return s;
};
RG.abyss = () => {
  const s = mk(56, 28), R = rng(19);
  sky(s, ['#0a0516', '#26124a', '#5a2a8a'], 0, 22);
  disc(s, 44, 6, 5, '#3a2468'); disc(s, 44, 6, 4, '#d9ccff'); disc(s, 43, 5, 2, '#fff'); put(s, 45, 8, '#b79bff');
  for (let i = 0; i < 22; i++) put(s, Math.floor(R() * 56), Math.floor(R() * 14), i % 4 ? '#6a4a9a' : '#d9ccff');
  [[6, 6, 11], [17, 10, 7], [34, 5, 12], [47, 9, 8], [53, 7, 6]].forEach(([x, t, h]) => { tri(s, x, t, 22, Math.round(h / 3), '#140a26'); for (let y = t; y < 22; y += 1) put(s, x - Math.round((h / 3) * (y - t) / (22 - t)), y, '#4a2a80'); });
  rect(s, 0, 22, 56, 6, '#120a1e');
  const crack = (x0, y0, x1, y1) => { let x = x0, y = y0; while (x < x1) { const nx = x + 2 + Math.floor(R() * 3), ny = Math.max(22, Math.min(27, y + Math.floor(R() * 3) - 1)); line(s, x, y, nx, ny, '#b36bff'); x = nx; y = ny; } };
  crack(0, 24, 56, 24); crack(6, 26, 30, 26);
  for (let x = 0; x < 56; x++) for (let y = 22; y < 28; y++) if (!get(s, x, y) || get(s, x, y) === '#120a1e') { const near = [get(s, x, y - 1), get(s, x, y + 1)].some(c => c === '#b36bff'); if (near && dth(x, y) < .5) put(s, x, y, '#4a2a7a'); }
  for (let y = 18; y < 24; y++) for (let x = 0; x < 56; x++) if (dth(x, y) < .22) put(s, x, y, '#3a2a5a');
  put(s, 24, 14, '#ff4a4a'); put(s, 26, 14, '#ff4a4a');
  return s;
};

function battle() {
  const W = 160, H = 96, s = mk(W, H), R = rng(23);
  sky(s, ['#1b0b14', '#5a1c1c', '#d0501f'], 0, 44);
  for (let i = 0; i < 40; i++) put(s, Math.floor(R() * W), Math.floor(R() * 38), i % 3 ? '#8a7a7a' : '#ff9f3c');
  tri(s, 24, 14, 44, 30, '#241216'); rect(s, 18, 14, 13, 2, '#ff6a2e'); rect(s, 21, 14, 7, 1, '#ffe27a');
  tri(s, 138, 24, 44, 22, '#2a1618'); rect(s, 133, 24, 11, 1, '#ff6a2e');
  sky(s, ['#1d1316', '#2f2226', '#46343c'], 44, H);
  for (let k = 0; k < 8; k++) { const y = Math.round(44 + (H - 44) * Math.pow(k / 7, 1.7)); line(s, 0, y, W - 1, y, '#15100f'); }
  for (let xb = -80; xb <= 240; xb += 24) line(s, 80 + (xb - 80) * .25, 44, xb, H - 1, '#15100f');
  [[8, 58, 26, 62], [128, 50, 152, 55], [140, 88, 158, 82], [2, 80, 16, 86]].forEach(([a, b, c, d]) => { line(s, a, b, c, d, '#ff6a2e'); line(s, a, b + 1, c, d + 1, '#7a2a1a'); });
  for (let y = 60; y <= 90; y++) {
    const t = (y - 60) / 30, xl = Math.round(56 - 16 * t), xr = Math.round(106 + 16 * t);
    for (let x = xl; x <= xr; x++) if (((x + y) & 1) === 0) put(s, x, y, '#d83a3a');
    put(s, xl, y, '#ff8a6a'); put(s, xr, y, '#ff8a6a');
  }
  line(s, 56, 60, 106, 60, '#ff8a6a');
  ell(s, 80, 61, 32, 4, '#120a0c');
  stamp(s, M.wolf(), 40, -2, 2);

  const mates = [
    { x: 90, y: 74, look: { armor: '#9aa6b2', helm: 'helm', weapon: 'sword', hair: '#5a3a22' } },
    { x: 22, y: 78, look: { armor: '#6a4aa8', helm: 'hood', weapon: 'staff' } },
    { x: 134, y: 80, look: { armor: '#5fae45', style: 'spiky', hair: '#e8b64c', weapon: 'bow', boots: '#3a5a2a' } },
    { x: 62, y: 88, look: { armor: '#3e9a96', helm: 'horn', cape: '#c0392b', weapon: 'dagger', hair: '#2a1b10' }, me: true }
  ];
  mates.forEach(m => ell(s, m.x, m.y, 8, 2, '#120a0c'));
  stamp(s, hero(mates[2].look), 112 - 11, 80 - 30, 1, { ghost: true });
  line(s, 114, 64, 126, 64, '#bfe8ff'); line(s, 112, 68, 124, 68, '#bfe8ff'); line(s, 114, 72, 126, 72, '#bfe8ff');
  mates.forEach(m => {
    stamp(s, hero(m.look), m.x - 11, m.y - 30, 1);
    if (m.me) {
      for (let a = 0; a < 360; a += 5) put(s, m.x + 11 * Math.cos(a * Math.PI / 180), m.y + 3 * Math.sin(a * Math.PI / 180), '#ffd24a');
      rect(s, m.x - 2, m.y - 40, 5, 1, '#ffd24a'); rect(s, m.x - 1, m.y - 39, 3, 1, '#ffd24a'); put(s, m.x, m.y - 38, '#ffd24a');
    }
  });
  for (let a = 200; a <= 340; a += 5) put(s, 90 + 14 * Math.cos(a * Math.PI / 180), 60 + 14 * Math.sin(a * Math.PI / 180), '#9fd8ff');
  [[13, 52], [30, 50], [26, 58], [10, 60], [36, 55]].forEach(([x, y], i) => spark(s, x, y, '#e6d9ff', i % 2 ? '#9d80ff' : '#6a42e8'));
  return s;
}

export { portal, RG, pine, battle };
