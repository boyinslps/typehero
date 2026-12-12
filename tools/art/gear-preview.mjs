/* 裝備圖預覽：不用開瀏覽器，直接把 art/ 的點陣畫成放大的 PNG（純 Node，無相依）。
   用法：node tools/art/gear-preview.mjs <輸出.png> gear:coo_g_hat weapon:wood_bow … [--scale 8] [--bg #2a2438]
   種類：gear（GR 16×16）、weapon（W 28×28）、item（IT）、monster（M）。一格一個，依序排成一列，列寬 8 個。 */
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { grid } from '../../art/grid.js';

const args = process.argv.slice(2), out = args.shift();
const opt = (k, d) => { const i = args.indexOf(k); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v; };
const SC = +opt('--scale', 8), BG = opt('--bg', '#2a2438'), COLS = +opt('--cols', 8);
const items = args.filter(a => a.includes(':'));
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const grids = items.map(k => { const [kind, key] = k.split(':'); return { k, g: grid(kind, key) }; });
const cell = Math.max(...grids.map(x => Math.max(x.g.w, x.g.h))) * SC + 16, rows = Math.ceil(grids.length / COLS);
const W = COLS * cell, H = rows * cell, px = Buffer.alloc(W * H * 3);
const bg = hex(BG); for (let i = 0; i < W * H; i++) px.set(bg, i * 3);
grids.forEach(({ g }, n) => {
  const ox = (n % COLS) * cell + Math.floor((cell - g.w * SC) / 2), oy = Math.floor(n / COLS) * cell + Math.floor((cell - g.h * SC) / 2);
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) { const v = g.d[y * g.w + x]; if (!v) continue; const c = hex(v); for (let j = 0; j < SC; j++) for (let i = 0; i < SC; i++) px.set(c, ((oy + y * SC + j) * W + ox + x * SC + i) * 3); }
});
const raw = Buffer.alloc((W * 3 + 1) * H); for (let y = 0; y < H; y++) { raw[y * (W * 3 + 1)] = 0; px.copy(raw, y * (W * 3 + 1) + 1, y * W * 3, (y + 1) * W * 3); }
const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = b => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]), c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(H, 4); ih[8] = 8; ih[9] = 2;
writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log(`${out}：${grids.length} 張，${W}×${H}`);
