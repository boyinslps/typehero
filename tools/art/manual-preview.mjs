/* 裝備手冊插圖預覽：node tools/art/manual-preview.mjs 輸出.png [--scale 4] [鍵…]（不給鍵＝全部）。純 Node，不用瀏覽器；做完要自己看圖。 */
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { manualGrid } from '../../art/manual-art.js';
import { MANUAL_ART_KEYS } from '../../data/gear-manual.js';

const args = process.argv.slice(2), out = args.shift(), si = args.indexOf('--scale');
const SC = si >= 0 ? +args.splice(si, 2)[1] : 4, keys = args.length ? args : MANUAL_ART_KEYS;
const grids = keys.map(k => manualGrid(k)), W = Math.max(...grids.map(g => g.w)) * SC + 16, H = grids.reduce((a, g) => a + g.h * SC + 16, 16);
const px = Buffer.alloc(W * H * 3, 0x10); let oy = 16;
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
for (const g of grids) {
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) { const v = g.d[y * g.w + x]; if (!v) continue; const c = hex(v); for (let j = 0; j < SC; j++) for (let i = 0; i < SC; i++) px.set(c, (((oy + y * SC + j) * W) + 8 + x * SC + i) * 3); }
  oy += g.h * SC + 16;
}
const raw = Buffer.alloc((W * 3 + 1) * H); for (let y = 0; y < H; y++) { raw[y * (W * 3 + 1)] = 0; px.copy(raw, y * (W * 3 + 1) + 1, y * W * 3, (y + 1) * W * 3); }
const T = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = b => { let c = 0xffffffff; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]), c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(H, 4); ih[8] = 8; ih[9] = 2;
writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log(`${out}：${grids.length} 張，${W}×${H}`);
