/* 稱號特效的畫法：把稱號字包一層帶 class 的 span，樣式全是 CSS @keyframes（不用 JS 計時，排行榜一頁十幾個也不卡）。
   給「詞條清單」就能用：titleFxHtml(ids, 稱號字的 HTML, 純文字)；舊世界只有字串時，先用 core/progress/title-fx.js 的
   titleFxOfText 算出階級，再呼叫 titleFxWrap。之後組隊酒館的畫面直接呼叫這兩個就能帶上特效。
   階級 1～3＝glitch（RGB 色差→掃描線→切片錯位），4＝職業除錯師的黑底綠字代碼雨。0（含抓蟲新手）原樣回傳。
   階級判斷的規則在 core/progress/title-fx.js；art 只准依賴 data，所以這裡只留一行取最大值，單元測試確認兩邊一致。
   尊重 prefers-reduced-motion：關動畫，只留靜態的色差／黑底綠字。 */
import { TITLE_FX_RANK } from '../data/title-fx.js';

export const titleFxRankOf = ids => (ids || []).reduce((m, id) => Math.max(m, TITLE_FX_RANK[id] || 0), 0);

const escAttr = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const titleFxClass = rank => rank > 0 ? `tfx tfx${rank}` : '';

/* 階級 > 0 才包；text 是純文字（給 glitch 的分身用，會自己 escape），inner 是已經 escape 過的 HTML */
export function titleFxWrap(rank, inner, text) {
  if (!(rank > 0)) return inner;
  ensureTitleFxCss();
  const rain = rank >= 4 ? '<i class="tfx-r"></i><i class="tfx-r"></i><i class="tfx-r"></i><i class="tfx-r"></i><i class="tfx-r"></i><i class="tfx-r"></i>' : '';
  return `<span class="${titleFxClass(rank)}" data-t="${escAttr(text)}" data-fx="${rank}">${rain}<span class="tfx-t">${inner}</span></span>`;
}
export const titleFxHtml = (ids, inner, text) => titleFxWrap(titleFxRankOf(ids), inner, text);

export const TITLE_FX_CSS = `
.tfx{position:relative;display:inline-block;white-space:nowrap;isolation:isolate}
.tfx .tfx-t{position:relative;z-index:1}
.tfx1,.tfx2,.tfx3{text-shadow:-1px 0 #ff3b6b,1px 0 #3be8ff}
.tfx1{animation:tfx-blip 3.4s steps(1) infinite}
@keyframes tfx-blip{0%,92%,100%{text-shadow:-1px 0 #ff3b6b,1px 0 #3be8ff}94%{text-shadow:-3px 0 #ff3b6b,3px 0 #3be8ff}96%{text-shadow:2px 0 #ff3b6b,-2px 0 #3be8ff}}
.tfx2{overflow:hidden;padding:0 2px;animation:tfx-jit 2.2s steps(1) infinite}
.tfx2::after{content:"";position:absolute;left:0;right:0;top:-3px;bottom:0;z-index:2;pointer-events:none;background:repeating-linear-gradient(transparent 0 2px,rgba(0,0,0,.32) 2px 3px);animation:tfx-scan .6s steps(3) infinite}
@keyframes tfx-scan{to{transform:translateY(3px)}}
@keyframes tfx-jit{0%,86%,100%{text-shadow:-1px 0 #ff3b6b,1px 0 #3be8ff}88%{text-shadow:-2px 1px #ff3b6b,2px -1px #3be8ff}90%{text-shadow:2px 0 #ff3b6b,-2px 0 #3be8ff}93%{text-shadow:-3px 0 #ff3b6b,3px 0 #3be8ff}}
.tfx3{padding:0 3px}
.tfx3::before,.tfx3::after{content:attr(data-t);position:absolute;left:3px;top:0;z-index:0;pointer-events:none;font:inherit;opacity:.9}
.tfx3::before{color:#ff3b6b;animation:tfx-sliceA 1.5s steps(1) infinite}
.tfx3::after{color:#3be8ff;animation:tfx-sliceB 1.5s steps(1) infinite}
.tfx3 .tfx-t{text-shadow:none;animation:tfx-shake 1.5s steps(1) infinite}
@keyframes tfx-sliceA{0%{clip-path:inset(0 0 70% 0);transform:translateX(-2px)}12%{clip-path:inset(35% 0 35% 0);transform:translateX(3px)}24%{clip-path:inset(70% 0 0 0);transform:translateX(-3px)}36%{clip-path:inset(10% 0 55% 0);transform:translateX(2px)}48%,100%{clip-path:inset(0 0 100% 0);transform:none}}
@keyframes tfx-sliceB{0%{clip-path:inset(60% 0 10% 0);transform:translateX(3px)}14%{clip-path:inset(0 0 80% 0);transform:translateX(-3px)}28%{clip-path:inset(45% 0 25% 0);transform:translateX(2px)}40%{clip-path:inset(80% 0 0 0);transform:translateX(-2px)}52%,100%{clip-path:inset(0 0 100% 0);transform:none}}
@keyframes tfx-shake{0%,50%,100%{transform:none}8%{transform:translateX(-1px)}20%{transform:translateX(2px)}32%{transform:translateX(-2px)}}
.tfx4{overflow:hidden;padding:1px 7px;background:#021208;color:#5dff8a;box-shadow:inset 0 0 0 1px #14753a;text-shadow:0 0 2px #000,0 0 2px #000,0 0 7px #2fe068;border-radius:2px}
.tfx4 .tfx-t{z-index:2}
.tfx4 .tfx-r{position:absolute;top:0;z-index:1;width:.7em;font-style:normal;pointer-events:none;color:#3dff7a;opacity:.95;-webkit-mask-image:linear-gradient(transparent,#000 70%);mask-image:linear-gradient(transparent,#000 70%);animation:tfx-rain 1.8s steps(9) infinite;transform:translateY(-55%)}
.tfx4 .tfx-r::before{display:block;white-space:pre;font-size:.62em;line-height:1.05;font-weight:900;content:"1\\A ｱ\\A 0\\A ﾅ\\A 7\\A ﾎ\\A 3\\A ｻ\\A 9\\A ﾁ"}
.tfx4 .tfx-r:nth-child(1){left:2%}
.tfx4 .tfx-r:nth-child(2){left:19%;animation-duration:2.3s;animation-delay:-.7s}
.tfx4 .tfx-r:nth-child(2)::before{content:"ﾒ\\A 5\\A ｲ\\A 0\\A ﾄ\\A 2\\A ｳ\\A 8\\A ﾐ\\A 1"}
.tfx4 .tfx-r:nth-child(3){left:36%;animation-duration:1.5s;animation-delay:-1.1s}
.tfx4 .tfx-r:nth-child(3)::before{content:"4\\A ﾏ\\A 6\\A ｴ\\A 1\\A ﾘ\\A 0\\A ｹ\\A 7\\A ﾆ"}
.tfx4 .tfx-r:nth-child(4){left:53%;animation-duration:2.6s;animation-delay:-.3s}
.tfx4 .tfx-r:nth-child(4)::before{content:"ｦ\\A 3\\A ﾈ\\A 9\\A ｵ\\A 0\\A ﾗ\\A 5\\A ﾓ\\A 2"}
.tfx4 .tfx-r:nth-child(5){left:70%;animation-duration:2s;animation-delay:-1.5s}
.tfx4 .tfx-r:nth-child(5)::before{content:"ﾃ\\A 8\\A ｶ\\A 2\\A ﾇ\\A 6\\A ｷ\\A 0\\A ﾔ\\A 4"}
.tfx4 .tfx-r:nth-child(6){left:87%;animation-duration:1.7s;animation-delay:-.2s}
.tfx4 .tfx-r:nth-child(6)::before{content:"0\\A ﾊ\\A 5\\A ｸ\\A 3\\A ﾋ\\A 1\\A ｺ\\A 9\\A ﾌ"}
@keyframes tfx-rain{to{transform:translateY(0)}}
@media (prefers-reduced-motion:reduce){.tfx,.tfx::before,.tfx::after,.tfx .tfx-t,.tfx .tfx-r{animation:none!important}.tfx3::before,.tfx3::after{clip-path:inset(0 0 100% 0)}.tfx4 .tfx-r{transform:translateY(-30%)}}
`;

/* 舊世界的大廳與排行榜不載入 CARD_CSS，第一次畫特效時自己放一份樣式 */
export function ensureTitleFxCss() {
  if (typeof document === 'undefined' || document.getElementById('tfx-css')) return;
  const st = document.createElement('style'); st.id = 'tfx-css'; st.textContent = TITLE_FX_CSS; document.head.appendChild(st);
}
