/* 品質發光（SPEC-GEAR-LOOP §2.3）：顏色越高越亮——灰不發光、綠淡淡的、藍明顯、紫橙更亮、金最亮（會慢慢閃）。
   用 ::before 畫在格子外圍，不碰格子本身的 box-shadow（「穿著」「選中」的框要照舊）。人物身上的光暈等掉裝備那版再做。 */
import { COLOR_HEX } from '../data/mats.js';

const STR = { green: [4, .35], blue: [8, .6], purple: [12, .8], orange: [16, .9], gold: [20, 1] };   // [光暈半徑 px, 不透明度]
export const glowCss = () => `
${Object.entries(STR).map(([c, [r, a]]) => `.gl-${c}{position:relative}.gl-${c}::before{content:"";position:absolute;inset:-1px;pointer-events:none;z-index:0;box-shadow:0 0 ${r}px ${Math.round(r / 3)}px ${COLOR_HEX[c]}${Math.round(a * 255).toString(16).padStart(2, '0')}}`).join('\n')}
.gl-gold::before{animation:gl-pulse 2.4s ease-in-out infinite}
@keyframes gl-pulse{0%,100%{opacity:.75}50%{opacity:1}}
@media (prefers-reduced-motion:reduce){.gl-gold::before{animation:none}}`;
/** 只注入一次 */
export function ensureGlowCss() {
  if (document.getElementById('nw-glow-css')) return;
  const st = document.createElement('style'); st.id = 'nw-glow-css'; st.textContent = glowCss(); document.head.appendChild(st);
}
