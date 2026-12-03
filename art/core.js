// 像素美術共用：調色盤、點陣圖基本繪製、轉成 canvas。各種類的圖都從這裡取工具，所以只放「不屬於任何一種圖」的東西。

const mk = (w, h) => ({ w, h, d: new Array(w * h).fill(null) });
const put = (s, x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < s.w && y < s.h) s.d[y * s.w + x] = c; };
const get = (s, x, y) => (x >= 0 && y >= 0 && x < s.w && y < s.h) ? s.d[y * s.w + x] : null;
function rect(s, x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(s, x + i, y + j, c); }
function line(s, x0, y0, x1, y1, c) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let e = dx + dy;
  for (;;) { put(s, x0, y0, c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
}
const tline = (s, x0, y0, x1, y1, c1, c2) => { line(s, x0 + 1, y0, x1 + 1, y1, c2); line(s, x0, y0, x1, y1, c1); };
function disc(s, cx, cy, r, c) { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) put(s, cx + x, cy + y, c); }
function ell(s, cx, cy, rx, ry, c) { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x * x) / (rx * rx + .5) + (y * y) / (ry * ry + .5) <= 1) put(s, cx + x, cy + y, c); }
function tri(s, cx, top, base, hw, c) { for (let y = top; y <= base; y++) { const w = Math.round(hw * (y - top) / Math.max(1, base - top)); rect(s, cx - w, y, 2 * w + 1, 1, c); } }
function outline(s, c) {
  const o = s.d.slice();
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (!get(s, x, y)) {
    if (get(s, x - 1, y) || get(s, x + 1, y) || get(s, x, y - 1) || get(s, x, y + 1)) o[y * s.w + x] = c;
  }
  s.d = o; return s;
}
const bayer = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const dth = (x, y) => (bayer[y & 3][x & 3] + .5) / 16;
function sky(s, cols, y0, y1) {
  for (let y = y0; y < y1; y++) for (let x = 0; x < s.w; x++) {
    const t = (y - y0) / Math.max(1, y1 - y0 - 1) * (cols.length - 1), i = Math.min(cols.length - 2, Math.floor(t)), f = t - i;
    put(s, x, y, dth(x, y) < f ? cols[i + 1] : cols[i]);
  }
}
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const tintCache = {};
const tint = c => tintCache[c] || (tintCache[c] = (() => { const v = [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16)); return '#' + [Math.min(255, v[0] * 1.15 + 45), v[1] * .6, v[2] * .6].map(n => Math.round(n).toString(16).padStart(2, '0')).join(''); })());
function blit(s, scale, angry) {
  const c = document.createElement('canvas'); c.width = s.w * scale; c.height = s.h * scale;
  const g = c.getContext('2d');
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const v = s.d[y * s.w + x]; if (v) { g.fillStyle = angry ? tint(v) : v; g.fillRect(x * scale, y * scale, scale, scale); } }
  return c;
}
const OL = '#1a1209';

const hx2 = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const rgb2 = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const mix = (c, t, k) => { const a = hx2(c), b = hx2(t); return rgb2(a.map((v, i) => v + (b[i] - v) * k)); };
const lt = (c, k = .3) => mix(c, '#ffffff', k), dk = (c, k = .3) => mix(c, '#000000', k);
function poly(s, pts, c) {
  const ys = pts.map(p => p[1]); const y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys));
  for (let y = y0; y <= y1; y++) {
    const xs = [];
    for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length]; if ((ay <= y && by > y) || (by <= y && ay > y)) xs.push(ax + (y - ay) / (by - ay) * (bx - ax)); }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x <= Math.round(xs[i + 1]); x++) put(s, x, y, c);
  }
}
function ring(s, cx, cy, r, c) { for (let a = 0; a < 360; a += 6) put(s, cx + r * Math.cos(a * Math.PI / 180), cy + r * Math.sin(a * Math.PI / 180), c); }
const sdisc = (s, cx, cy, r, c) => { disc(s, cx, cy, r, dk(c, .3)); disc(s, cx - 1, cy - 1, r - 1, c); if (r > 3) disc(s, cx - 2, cy - 3, Math.max(1, Math.round(r * .4)), lt(c, .22)); };
const sell = (s, cx, cy, rx, ry, c) => { ell(s, cx, cy, rx, ry, dk(c, .3)); ell(s, cx - 1, cy - 1, rx - 1, ry - 1, c); ell(s, cx - 2, cy - 3, Math.max(1, Math.round(rx * .45)), Math.max(1, Math.round(ry * .3)), lt(c, .22)); };
const spark = (s, x, y, c1, c2) => { put(s, x, y, c1); put(s, x - 1, y, c2); put(s, x + 1, y, c2); put(s, x, y - 1, c2); put(s, x, y + 1, c2); };

export { mk, put, get, rect, line, tline, disc, ell, tri, outline, bayer, dth, sky, rng, tintCache, tint, blit, OL, hx2, rgb2, mix, lt, poly, ring, sdisc, sell, spark, dk };
