// 武器圖示（28×28），PX.canvas('weapon', 名字, 倍率)
import { mk, put, get, rect, line, tline, disc, tri, outline, OL } from './core.js';

const W = {};
W.staff = () => {
  const s = mk(28, 28);
  tline(s, 5, 25, 18, 12, '#a8763c', '#74491f');
  rect(s, 16, 11, 3, 2, '#e8b64c'); put(s, 16, 13, '#c8912f'); put(s, 19, 10, '#e8b64c');
  disc(s, 21, 8, 5, '#4a2bb0'); disc(s, 21, 8, 4, '#6a42e8'); disc(s, 21, 8, 3, '#8f6bff');
  put(s, 20, 7, '#f1e8ff'); put(s, 19, 7, '#d9c8ff'); put(s, 20, 6, '#d9c8ff'); put(s, 22, 10, '#5a35c9'); put(s, 23, 9, '#5a35c9');
  outline(s, OL);
  [[26, 2], [14, 4], [26, 14]].forEach(([x, y]) => { put(s, x, y, '#e6d9ff'); put(s, x - 1, y, '#9d80ff'); put(s, x + 1, y, '#9d80ff'); put(s, x, y - 1, '#9d80ff'); put(s, x, y + 1, '#9d80ff'); });
  return s;
};
W.bow = () => {
  const s = mk(28, 28), cx = 3, cy = 14, r = 13;
  for (let a = -72; a <= 72; a += 1.5) { const t = a * Math.PI / 180, x = cx + r * Math.cos(t), y = cy + r * Math.sin(t); put(s, x, y, '#a8763c'); put(s, x + 1, y, '#74491f'); }
  const tx = cx + r * Math.cos(72 * Math.PI / 180), ty = cy - r * Math.sin(72 * Math.PI / 180);
  line(s, tx + 1, ty, tx + 1, 2 * cy - ty, '#efe6c8');
  line(s, tx + 1, 14, 25, 14, '#cfd6dc'); line(s, tx + 1, 15, 24, 15, '#8d96a0');
  tri(s, 25, 0, 0, 0, null);
  put(s, 25, 14, '#f0f4f8'); put(s, 26, 14, '#f0f4f8'); put(s, 25, 13, '#f0f4f8'); put(s, 25, 15, '#f0f4f8'); put(s, 24, 12, '#c8912f'); put(s, 24, 17, '#c8912f');
  rect(s, 10, 12, 3, 1, '#e5533c'); rect(s, 10, 17, 3, 1, '#e5533c'); put(s, 9, 13, '#e5533c'); put(s, 9, 16, '#e5533c'); rect(s, 10, 13, 3, 4, '#c0392b');
  outline(s, OL); return s;
};
function dagger(s, hx, hy, tx, ty) {
  const dx = tx - hx, dy = ty - hy, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, px = -uy, py = ux;
  const at = (t, o = 0) => [hx + ux * t + px * o, hy + uy * t + py * o];
  for (let t = 5; t < L; t += .5) { const w = t > L - 3 ? 0 : 1; const [x, y] = at(t); put(s, x, y, '#e3e9ef'); if (w) { const [x2, y2] = at(t, 1); put(s, x2, y2, '#8e9aa6'); } }
  for (let t = 0; t < 4.5; t += .5) { const [x, y] = at(t); put(s, x, y, '#7a4a22'); }
  for (let o = -3; o <= 3; o += .5) { const [x, y] = at(4.8, o); put(s, x, y, '#e8b64c'); }
  const [ex, ey] = at(-.8); put(s, ex, ey, '#e8b64c');
}
W.dagger = () => { const s = mk(28, 28); dagger(s, 4, 24, 23, 4); dagger(s, 24, 24, 5, 4); outline(s, OL); return s; };
function fireBlade(s, hx, hy, tx, ty) {
  const dx = tx - hx, dy = ty - hy, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, px = -uy, py = ux;
  const at = (t, o = 0) => [hx + ux * t + px * o, hy + uy * t + py * o];
  for (let t = 5; t < L; t += .5) { const w = t > L - 3 ? 0 : 1; const [x, y] = at(t); put(s, x, y, t > L * .62 ? '#ffd24a' : '#ff8a3c'); if (w) { const [x2, y2] = at(t, 1); put(s, x2, y2, '#b8401a'); } }
  for (let t = 0; t < 4.5; t += .5) { const [x, y] = at(t); put(s, x, y, '#5a2a1a'); }
  for (let o = -3; o <= 3; o += .5) { const [x, y] = at(4.8, o); put(s, x, y, '#e8b64c'); }
  const [ex, ey] = at(-.8); put(s, ex, ey, '#e8b64c');
}
W.flame_dagger = () => { const s = mk(28, 28); fireBlade(s, 4, 24, 23, 4); fireBlade(s, 24, 24, 5, 4); outline(s, OL); [[14, 9], [9, 15], [19, 17], [16, 5]].forEach(([x, y]) => put(s, x, y, '#ffe27a')); return s; };
function darkBlade(s, hx, hy, tx, ty) {
  const dx = tx - hx, dy = ty - hy, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, px = -uy, py = ux;
  const at = (t, o = 0) => [hx + ux * t + px * o, hy + uy * t + py * o];
  for (let t = 5; t < L; t += .5) { const w = t > L - 3 ? 0 : 1; const [x, y] = at(t); put(s, x, y, '#2a1b3a'); if (w) { const [x2, y2] = at(t, 1); put(s, x2, y2, '#9a5ae8'); } }
  for (let t = 0; t < 4.5; t += .5) { const [x, y] = at(t); put(s, x, y, '#4a2a6a'); }
  for (let o = -3; o <= 3; o += .5) { const [x, y] = at(4.8, o); put(s, x, y, '#c9a6ff'); }
  const [ex, ey] = at(-.8); put(s, ex, ey, '#c9a6ff');
}
W.testblade = () => { const s = mk(28, 28); darkBlade(s, 4, 24, 23, 4); darkBlade(s, 24, 24, 5, 4); outline(s, '#0d0714'); [[14, 8], [9, 14], [19, 17], [13, 21]].forEach(([x, y]) => put(s, x, y, '#c9a6ff')); return s; };
W.crossbow = () => {
  const s = mk(28, 28), cx = 30, cy = 14, r = 11;
  rect(s, 2, 12, 19, 5, '#8a5a2b'); rect(s, 2, 12, 19, 1, '#b0814a'); rect(s, 2, 16, 19, 1, '#5a3a22');
  rect(s, 1, 11, 3, 7, '#6d4320'); rect(s, 9, 17, 3, 4, '#5a3a22'); rect(s, 10, 17, 1, 2, '#cfd6dc');
  rect(s, 17, 10, 4, 9, '#9aa6b2'); rect(s, 17, 10, 4, 1, '#dfe6ec');
  for (let a = 118; a <= 242; a += 1.2) { const t = a * Math.PI / 180, x = cx + r * Math.cos(t), y = cy + r * Math.sin(t); put(s, x, y, '#a8763c'); put(s, x + 1, y, '#74491f'); put(s, x - 1, y, '#a8763c'); }
  const tx = cx + r * Math.cos(118 * Math.PI / 180), ty = cy + r * Math.sin(118 * Math.PI / 180);
  line(s, tx, ty, 12, 14, '#efe6c8'); line(s, tx, 2 * cy - ty, 12, 14, '#efe6c8');
  line(s, 12, 14, 26, 14, '#e3e9ef'); line(s, 12, 15, 26, 15, '#8e9aa6'); rect(s, 12, 13, 3, 3, '#e5533c');
  put(s, 26, 14, '#f0f4f8'); put(s, 27, 14, '#f0f4f8'); put(s, 26, 13, '#e8b64c'); put(s, 26, 15, '#e8b64c');
  outline(s, OL); return s;
};
W.book = () => {
  const s = mk(28, 28);
  rect(s, 5, 3, 19, 22, '#f1e8cc'); rect(s, 4, 2, 19, 22, '#4b2c7a'); rect(s, 4, 2, 3, 22, '#35205a');
  rect(s, 7, 4, 14, 1, '#e8b64c'); rect(s, 7, 21, 14, 1, '#e8b64c'); rect(s, 7, 4, 1, 18, '#e8b64c'); rect(s, 20, 4, 1, 18, '#e8b64c');
  const gem = (x, y, a, b) => { rect(s, x, y, 3, 3, a); put(s, x, y, b); put(s, x + 1, y, b); rect(s, x - 1, y - 1, 5, 1, '#c8912f'); rect(s, x - 1, y + 3, 5, 1, '#c8912f'); put(s, x - 1, y, '#c8912f'); put(s, x - 1, y + 1, '#c8912f'); put(s, x - 1, y + 2, '#c8912f'); put(s, x + 3, y, '#c8912f'); put(s, x + 3, y + 1, '#c8912f'); put(s, x + 3, y + 2, '#c8912f'); };
  gem(10, 7, '#e5533c', '#ffb09c'); gem(10, 12, '#3f9be0', '#a9dcff'); gem(10, 17, '#4fbf5c', '#b4f2b9');
  put(s, 16, 10, '#e8b64c'); put(s, 17, 11, '#e8b64c'); put(s, 16, 12, '#e8b64c'); put(s, 15, 11, '#e8b64c');
  outline(s, OL); return s;
};
W.shield = () => {
  const s = mk(28, 28);
  rect(s, 22, 2, 3, 15, '#dfe6ec'); rect(s, 24, 2, 1, 15, '#8e9aa6'); put(s, 23, 1, '#dfe6ec'); rect(s, 20, 17, 7, 2, '#e8b64c'); rect(s, 22, 19, 3, 6, '#7a4a22'); rect(s, 22, 25, 3, 1, '#e8b64c');
  for (let y = 5; y <= 25; y++) {
    const half = y < 15 ? 9 : Math.round(9 * (25 - y) / 10);
    for (let x = -half; x <= half; x++) {
      const edge = (Math.abs(x) >= half - 1) || y <= 6 || y >= 24 - 0;
      put(s, 13 + x, y, edge ? '#e8b64c' : (x < 0 ? '#4a86c5' : '#3a6ea5'));
    }
  }
  rect(s, 12, 8, 3, 12, '#f0f4f8'); rect(s, 8, 11, 11, 3, '#f0f4f8');
  rect(s, 12, 8, 1, 12, '#cfd8e0'); rect(s, 8, 11, 11, 1, '#cfd8e0');
  outline(s, OL); return s;
};
W.fist = () => {
  const s = mk(28, 28);
  rect(s, 6, 10, 18, 11, '#c07a3e');
  for (let i = 0; i < 4; i++) { disc(s, 8 + i * 4, 9, 2, '#d88f4d'); put(s, 7 + i * 4, 8, '#f0b074'); }
  rect(s, 6, 13, 18, 1, '#a45f2a'); rect(s, 6, 17, 18, 1, '#a45f2a');
  rect(s, 5, 14, 20, 4, '#9aa6b2'); rect(s, 5, 14, 20, 1, '#dfe6ec'); rect(s, 5, 17, 20, 1, '#6f7a86');
  for (let i = 0; i < 4; i++) { put(s, 8 + i * 4, 15, '#e8b64c'); put(s, 8 + i * 4, 16, '#c8912f'); }
  rect(s, 2, 15, 4, 6, '#d88f4d'); put(s, 2, 15, '#f0b074');
  rect(s, 7, 21, 16, 5, '#5a3a22'); rect(s, 7, 21, 16, 1, '#e8b64c'); rect(s, 7, 24, 16, 1, '#3d2614');
  outline(s, OL); return s;
};
W.great = () => {
  const s = mk(28, 28);
  for (let y = 1; y <= 19; y++) { const hw = y < 4 ? y - 1 : 3; for (let x = -hw; x <= hw; x++) put(s, 14 + x, y, x < 0 ? '#eef2f6' : (x === 0 ? '#aab5c0' : '#8e9aa6')); }
  for (let y = 4; y <= 18; y++) put(s, 14, y, '#6f7a86');
  rect(s, 6, 20, 17, 2, '#e8b64c'); rect(s, 6, 20, 17, 1, '#f6d77a'); rect(s, 5, 19, 2, 4, '#c8912f'); rect(s, 22, 19, 2, 4, '#c8912f');
  rect(s, 13, 22, 3, 4, '#7a4a22'); put(s, 13, 23, '#a8763c'); put(s, 13, 25, '#a8763c');
  disc(s, 14, 26, 1, '#e8b64c'); put(s, 14, 12, '#e5533c');
  outline(s, OL); return s;
};
W.bell = () => {
  const s = mk(28, 28);
  rect(s, 12, 2, 5, 1, '#e8b64c'); rect(s, 11, 3, 1, 3, '#e8b64c'); rect(s, 17, 3, 1, 3, '#c8912f'); rect(s, 12, 5, 5, 1, '#c8912f');
  for (let y = 6; y <= 21; y++) {
    const half = Math.min(11, Math.round(4 + (y - 6) * .36 + Math.max(0, y - 17) * .9));
    for (let x = -half; x <= half; x++) put(s, 14 + x, y, x < -half + 3 ? '#f6d77a' : (x > half - 3 ? '#b8821f' : '#e8b64c'));
  }
  rect(s, 3, 21, 23, 2, '#c8912f'); rect(s, 3, 21, 23, 1, '#f6d77a'); rect(s, 3, 22, 23, 1, '#8f6416');
  disc(s, 14, 25, 2, '#c8912f'); put(s, 13, 24, '#f6d77a');
  rect(s, 12, 11, 5, 5, '#c0392b'); put(s, 14, 13, '#ffb09c');
  outline(s, OL);
  [[24, 6], [4, 9]].forEach(([x, y]) => { put(s, x, y, '#fff'); put(s, x - 1, y, '#f6d77a'); put(s, x + 1, y, '#f6d77a'); put(s, x, y - 1, '#f6d77a'); put(s, x, y + 1, '#f6d77a'); });
  return s;
};

/* 屬性武器：拿同種類的底圖換色（木頭、寶石、箭換成屬性色），再補幾個屬性的亮點。這樣跟底圖的手感一致，不用重畫整把 */
function recolor(base, map, dots) {
  const s = base();
  s.d = s.d.map(c => (c && map[c]) || c);
  dots.forEach(([x, y, c]) => { if (!get(s, x, y)) put(s, x, y, c); });
  return s;
}
W.tide_bow = () => recolor(W.bow, { '#a8763c': '#3f9be0', '#74491f': '#1f5f9e', '#e5533c': '#7fd0ff', '#c0392b': '#2f7ac0', '#c8912f': '#bfe8ff' }, [[7, 4, '#bfe8ff'], [7, 24, '#bfe8ff'], [19, 9, '#7fd0ff'], [19, 19, '#7fd0ff']]);
W.vine_crossbow = () => recolor(W.crossbow, { '#a8763c': '#4fa04a', '#74491f': '#2f6a2a', '#8a5a2b': '#6a4a22', '#e5533c': '#9ae06a' }, [[6, 9, '#6ac04a'], [12, 9, '#4fa04a'], [8, 19, '#6ac04a'], [15, 19, '#9ae06a'], [3, 9, '#9ae06a']]);
W.ember_staff = () => recolor(W.staff, { '#4a2bb0': '#b8401a', '#6a42e8': '#ff8a3c', '#8f6bff': '#ffd24a', '#f1e8ff': '#fff2c4', '#d9c8ff': '#ffe27a', '#5a35c9': '#c8501a', '#9d80ff': '#ffb04a', '#e6d9ff': '#ffe27a' }, []);

export { W, dagger, fireBlade, darkBlade };
