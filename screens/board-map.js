/* 委託板大地圖的「點地圖選區域」。獨立一檔：board.js 是行數只准降不准升的舊大檔。
   老師 2026-12-17：是點地圖篩選魔物，不是點魔物去切地圖；所以地圖固定看全圖，選中的區域用金色框標出來。 */
import { BIGMAP } from '../data/bigmap.js';

const REACH = 40;   // 點到離區域標記多遠以內算點到（地圖座標，全圖 240×180）

/**
 * 點到哪一區：只在開放的區域裡挑最近的，離太遠就當沒點到。
 * @param {number} mx 地圖座標 x
 * @param {number} my 地圖座標 y
 * @param {string[]} open
 * @returns {string|null}
 */
export function regionAt(mx, my, open) {
  let best = null, bd = REACH;
  open.forEach(rk => { const s = BIGMAP.sites[rk]; if (!s) return; const d = Math.hypot(mx - s[0], my - s[1]); if (d < bd) { bd = d; best = rk; } });
  return best;
}

/** 這一區在地圖上的範圍：魔物點位加區域標記圈起來，再留一圈邊 */
export function regionBox(rk) {
  const pts = Object.entries(BIGMAP.spots).filter(([k]) => k.startsWith(rk + ':')).map(([, p]) => p), s = BIGMAP.sites[rk];
  if (s) pts.push(s, [s[0], s[1] + 22]);   // 區域名字畫在標記下方 22
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), m = 14;
  return { x: Math.min(...xs) - m, y: Math.min(...ys) - m, w: Math.max(...xs) - Math.min(...xs) + 2 * m, h: Math.max(...ys) - Math.min(...ys) + 2 * m };
}

/** 畫金色選取框；X／Y 是 board.js 的地圖座標轉畫布座標，k 是倍率 */
export function drawRegionFrame(g, rk, X, Y, k, t) {
  if (!BIGMAP.sites[rk]) return;
  const b = regionBox(rk);
  g.save(); g.strokeStyle = '#ffd24a'; g.lineWidth = Math.max(3, 2 * k); g.setLineDash([]);
  g.globalAlpha = .75 + .25 * Math.sin(t * 4);
  g.strokeRect(X(b.x), Y(b.y), b.w * k, b.h * k);
  g.restore();
}

/** 畫布上的點擊轉成地圖座標，再找區域 */
export function pickFromEvent(cv, e, open) {
  const r = cv.getBoundingClientRect();
  return regionAt((e.clientX - r.left) / r.width * BIGMAP.w, (e.clientY - r.top) / r.height * BIGMAP.h, open);
}
