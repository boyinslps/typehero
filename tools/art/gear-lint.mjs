/* 像素圖自動檢查（參考 pixel-art-studio skill 的品質規則，自己用 Node 實作，不依賴外部腳本）：
   ① 孤點：非輪廓色、四周沒有同色鄰居的單獨像素（雜訊）
   ② 色數：一張圖用了幾種顏色（建議 ≤ 12，同一套才像一家人）
   ③ 平均明暗：左上亮、右下暗的光源方向是否一致（左上半的平均亮度應 ≥ 右下半）
   ④ 填滿率：圖案佔格子的比例（太小＝在縮小圖裡看不清楚）
   用法：node tools/art/gear-lint.mjs gear:coo_g_hat weapon:wood_bow … */
import { grid } from '../../art/grid.js';
const lum = c => { const v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); return .299 * v[0] + .587 * v[1] + .114 * v[2]; };
let bad = 0;
for (const k of process.argv.slice(2)) {
  const [kind, key] = k.split(':'), g = grid(kind, key), at = (x, y) => (x >= 0 && y >= 0 && x < g.w && y < g.h) ? g.d[y * g.w + x] : null;
  const cols = new Set(), orphans = []; let filled = 0, tl = 0, ntl = 0, br = 0, nbr = 0;
  const OLC = '#1a1209';
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    const v = at(x, y); if (!v) continue; filled++; cols.add(v);
    if (v.toLowerCase() !== OLC && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => at(x + dx, y + dy) === v)) orphans.push(`(${x},${y})`);
    if (v.toLowerCase() === OLC) continue;
    if (x + y < g.w / 2 + g.h / 2 - 1) { tl += lum(v); ntl++; } else { br += lum(v); nbr++; }
  }
  const fill = filled / (g.w * g.h), light = ntl && nbr ? tl / ntl - br / nbr : 0;
  const warn = [];
  if (orphans.length > 4) warn.push(`孤點 ${orphans.length}`); if (cols.size > 14) warn.push(`色數 ${cols.size}`); if (fill < .3) warn.push(`填滿率 ${(fill * 100).toFixed(0)}%`); if (light < -8) warn.push(`光源反了 ${light.toFixed(0)}`);
  if (warn.length) bad++;
  console.log(`${warn.length ? '⚠' : '✓'} ${k.padEnd(24)} 色 ${String(cols.size).padStart(2)}｜孤點 ${String(orphans.length).padStart(2)}｜填滿 ${(fill * 100).toFixed(0)}%｜左上−右下亮度 ${light.toFixed(0)}${warn.length ? '｜' + warn.join('、') : ''}`);
}
process.exit(bad ? 1 : 0);
