/* 星圖台（第 5 段）的畫面骨架：一張星圖、滑過看說明、點了亮、一鍵重置。還沒接進村莊（建築 star 是 wip '5'）、也沒存檔。
   為什麼先做骨架：GDD §19 要老師先看樣子（WORKFLOW §3：新畫面先給樣稿）；存檔欄位（亮了哪些星）要老師同意才加，
   所以這裡只吃 { have, lit } 與 onChange，誰要存、存在哪，接的時候再決定。規則全在 core/progress/starmap.js。 */
import { STARS, STAR_ZONES } from '../data/starmap.js';
import { whyNot, lightStar, resetStars, starsLeft, starOf } from '../core/progress/starmap.js';

const CSS = `
.sm-map{position:relative;width:min(92vw,560px);aspect-ratio:1/1;margin:8px auto;background:radial-gradient(circle at 50% 50%,#2a2358,#0e0b22 72%);image-rendering:pixelated}
.sm-line{position:absolute;height:3px;background:#3a3070;transform-origin:0 50%}
.sm-line.on{background:#ffe27a}
.sm-star{position:absolute;transform:translate(-50%,-50%);width:22px;height:22px;border:3px solid #5a4ea0;background:#141030;color:#fff;font-size:12px;line-height:16px;padding:0;cursor:pointer}
.sm-star.b{width:30px;height:30px;font-size:16px;line-height:24px}
.sm-star.crown{width:34px;height:34px;border-color:#e8b64c;font-size:18px;line-height:28px}
.sm-star.c{width:34px;height:34px;background:#ffe27a;border-color:#fff}
.sm-star.on{background:#ffe27a;border-color:#fff7c8;color:#2a2358}
.sm-star.can{animation:sm-blink 1s steps(2) infinite}
@keyframes sm-blink{50%{border-color:#ffe27a}}
@media (prefers-reduced-motion:reduce){.sm-star.can{animation:none;border-color:#ffe27a}}
.sm-zone{position:absolute;transform:translate(-50%,-50%);font-weight:900;color:#c9c2ff;font-size:13px;white-space:nowrap;pointer-events:none}
.sm-tip{min-height:3.2em;font-size:1.15em}
`;

/**
 * @param {HTMLElement} host
 * @param {{ have: number, lit: string[], esc: (s: string) => string, onChange?: (lit: string[]) => void, confirm?: (msg: string) => boolean }} o
 * @returns {void}
 */
export function renderStarmap(host, o) {
  if (!document.getElementById('sm-style')) { const st = document.createElement('style'); st.id = 'sm-style'; st.textContent = CSS; document.head.appendChild(st); }
  const esc = o.esc, lit = new Set(o.lit), left = starsLeft(o.lit, o.have);
  const pos = (/** @type {number[]} */ p) => `left:${p[0]}%;top:${p[1]}%`;
  const lines = STARS.filter(s => s.need).map(s => {
    const a = /** @type {any} */ (starOf(s.need)).at, b = s.at, dx = b[0] - a[0], dy = b[1] - a[1];
    return `<i class="sm-line ${lit.has(s.id) ? 'on' : ''}" style="${pos(a)};width:${Math.hypot(dx, dy)}%;transform:rotate(${Math.atan2(dy, dx)}rad)"></i>`;
  }).join('');
  const zones = Object.values(STAR_ZONES).map(z => { const a = (z.deg + 18) * Math.PI / 180; return `<span class="sm-zone" style="${pos([50 + 44 * Math.sin(a), 50 - 44 * Math.cos(a)])}">${z.icon} ${esc(z.name)}</span>`; }).join('');
  const stars = STARS.map(s => {
    const on = s.id === 'c' || lit.has(s.id), can = !on && !whyNot(o.lit, s.id, o.have);
    const mark = s.k === 'crown' ? '👑' : s.k === 'b' ? '★' : s.k === 'c' ? '' : '·';
    return `<button class="sm-star ${s.k} ${on ? 'on' : ''} ${can ? 'can' : ''}" data-star="${s.id}" style="${pos(s.at)}" aria-label="${esc(s.name)}">${mark}</button>`;
  }).join('');
  host.innerHTML = `<div class="px-panel"><div class="px-title">⭐ 星圖台</div>
    <p class="px-text mt-1">還有 <b data-left>${left}</b> 顆星星可以點。點亮跟亮著的星星連在一起的星星，像連連看。隨時可以免費重來。</p>
    <div class="sm-map">${lines}${zones}${stars}</div>
    <div class="px-panel in sm-tip px-text" data-tip>把滑鼠移到星星上，看看它會讓你變得怎樣。</div>
    <div class="mt-2 text-center"><button class="px-btn" data-reset>↺ 全部重來（免費）</button></div></div>`;
  const tip = /** @type {HTMLElement} */ (host.querySelector('[data-tip]'));
  const show = (/** @type {string} */ id) => { const s = starOf(id); if (!s) return; const why = s.id === 'c' || lit.has(s.id) ? '' : whyNot(o.lit, s.id, o.have);
    tip.innerHTML = `<b>${esc(s.name)}</b>：${esc(s.text)}${s.cost ? `<br><span style="color:#ffb0a0">代價：${esc(s.cost)}</span>` : ''}${why ? `<br><span style="color:#aab0d8">${esc(why)}</span>` : ''}`; };
  host.querySelectorAll('[data-star]').forEach(b => {
    const id = /** @type {HTMLElement} */ (b).dataset.star || '';
    b.addEventListener('mouseenter', () => show(id)); b.addEventListener('focus', () => show(id));
    b.addEventListener('click', () => {
      show(id); const s = starOf(id);
      if (s && s.k === 'crown' && !lit.has(id) && o.confirm && !o.confirm(`點了「${s.name}」以後：${s.cost}。要點嗎？`)) return;
      const next = lightStar(o.lit, id, o.have); if (!next) return;
      if (o.onChange) o.onChange(next); renderStarmap(host, { ...o, lit: next });
    });
  });
  /** @type {HTMLElement} */ (host.querySelector('[data-reset]')).addEventListener('click', () => { const next = resetStars(); if (o.onChange) o.onChange(next); renderStarmap(host, { ...o, lit: next }); });
}
