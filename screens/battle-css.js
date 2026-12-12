/* 戰鬥畫面的樣式（從 screens/battle.js 搬出來，原樣不動）。獨立一檔：battle.js 是行數只准降不准升的舊大檔，要接新武器與魔物能力得先讓出空間。 */
export const CSS = `
#nwb-root{position:fixed;inset:0;z-index:70;display:flex;flex-direction:column;background:#000;color:var(--ink);font-size:clamp(13px,1.5vmin + 7px,21px);font-weight:700}
.nwb3-stage{position:relative;flex:1;min-height:0;overflow:hidden}
.nwb3-cvw{position:absolute;bottom:0;left:50%;transform:translateX(-50%)}
.nwb3-cvw canvas{display:block;image-rendering:pixelated;image-rendering:crisp-edges}
.nwb2-ov{position:absolute;inset:0;pointer-events:none}
.nwb3-hud{position:absolute;left:0;right:0;top:0;padding:10px 12px;display:flex;gap:10px;align-items:flex-start;pointer-events:none}
.nwb3-hud>*{pointer-events:auto}
.nwb3-plate{flex:1;max-width:560px;margin:0 auto;padding:6px 14px!important}
.nwb3-time{flex:none;text-align:center;padding:6px 14px!important}
.nwb2-cast{position:absolute;left:50%;top:84px;transform:translateX(-50%);min-width:min(520px,80%);text-align:center;font-weight:900;display:none;
  background:#1b1738;border:4px solid #ff8a6a;box-shadow:inset 0 0 0 2px #0a0714;padding:6px 12px;z-index:3}
.nwb2-cast.defend{border-color:#9fd8ff}
.nwb2-cast .bar{height:14px;background:#0a0714;border:2px solid #0a0714;margin-top:4px;padding:1px}
.nwb2-cast .bar i{display:block;height:100%;width:0;background:repeating-linear-gradient(90deg,#d83a3a 0 6px,transparent 6px 8px)}
.nwb2-cast.defend .bar i{background:repeating-linear-gradient(90deg,#3a7ad8 0 6px,transparent 6px 8px)}
.nwb2-cast small{display:block;font-weight:800;color:#ffd98a;margin-top:2px}
.nwb2-float{position:absolute;transform:translate(-50%,0);font-weight:900;white-space:nowrap;text-shadow:2px 2px 0 #000,-1px -1px 0 #000,1px -1px 0 #000,-1px 1px 0 #000;animation:nwbRise 1s steps(8) forwards}
@keyframes nwbRise{0%{opacity:0;margin-top:6px}15%{opacity:1}100%{opacity:0;margin-top:-34px}}
.nwb2-banner{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);font-weight:900;font-size:2.2em;color:#fff;
  text-shadow:4px 4px 0 #000,-2px -2px 0 #000,2px -2px 0 #000,-2px 2px 0 #000;animation:nwbBan 1.1s steps(10) forwards;white-space:nowrap}
@keyframes nwbBan{0%{opacity:0;transform:translate(-50%,-50%) scale(.6)}20%{opacity:1;transform:translate(-50%,-50%) scale(1.1)}100%{opacity:0;transform:translate(-50%,-70%) scale(1)}}
.nwb2-down{position:absolute;inset:0;display:none;place-items:center;background:rgba(10,8,18,.6);font-weight:900;font-size:1.6em;text-align:center;z-index:4}
.nwb3-dock{margin:0!important;display:grid;grid-template-columns:minmax(150px,1fr) minmax(0,3fr) minmax(150px,1fr);gap:14px;align-items:center;padding:10px 16px!important;flex:none}
@media (max-width:760px){.nwb3-dock{grid-template-columns:1fr;gap:6px}}
.nwb2-q{font-weight:900;min-height:2.4em;display:flex;flex-wrap:wrap;gap:.1em .15em;align-items:flex-start;transform-origin:left top}
#nwb-in{width:100%;margin-top:6px;padding:8px 12px;background:#0a0714;border:3px solid #6a5ab0;color:var(--ink);font-weight:800;font-family:inherit}
#nwb-in:focus{border-color:#ffd98a;outline:none}
#nwb-in:disabled{opacity:.45}
.nwb-stance{margin-top:6px;padding:4px 8px 6px;background:#0a0714;border:3px solid #3a3070;--sc:#7b6ac8}
.nwb-stance[data-state="dodge"]{border-color:#9fd8ff}
.nwb-stance[data-state="defend"]{border-color:#ffd24a}
.nwb-stance[data-state="danger"]{border-color:#ff5a5a;--sc:#ff5a5a;animation:nwbGo .45s steps(2) infinite}
.nwb-stance[data-state="go"]{border-color:#8ec96b;--sc:#8ec96b;animation:nwbGo .45s steps(2) infinite}
.nwb-stance[data-state="wait"]{--sc:#7b6ac8}
@keyframes nwbGo{50%{background:#16301c}}
.nwb-stance .row{display:flex;justify-content:space-between;gap:8px;font-weight:900;flex-wrap:wrap}
.nwb-stance .row small{font-weight:700;color:#aab0d8}
.nwb-stance .bar{position:relative;height:16px;margin-top:4px;background:#14102a;border:2px solid #6a5ab0}
.nwb-stance .bar i{display:block;height:100%;width:0;background:repeating-linear-gradient(90deg,var(--sc) 0 6px,transparent 6px 8px)}
.nwb-stance .bar b{position:absolute;top:-5px;width:4px;height:23px;background:#ff4a4a;border:1px solid #fff;transform:translateX(-2px);display:none}
.nwb2-spore{transform:scale(.62)}
.nwb2-inkL{-webkit-mask-image:linear-gradient(90deg,transparent 50%,#000 50%);mask-image:linear-gradient(90deg,transparent 50%,#000 50%)}
.nwb2-inkR{-webkit-mask-image:linear-gradient(90deg,#000 50%,transparent 50%);mask-image:linear-gradient(90deg,#000 50%,transparent 50%)}
.nwb2-nozy .zy-bpmf{visibility:hidden}
.nwb2-bubbles{position:absolute;inset:0;pointer-events:none;display:none;overflow:hidden}
.nwb2-bubbles i{position:absolute;width:2.2em;height:2.2em;border-radius:50%;border:3px solid #bfe8ff;background:rgba(191,232,255,.25)}
.nwb2-chip{display:inline-block;padding:0 8px;font-size:.8em;font-weight:800;background:#0a0714;border:2px solid currentColor}
.nwb3-lbl{font-size:.8em;color:#aab0d8;font-weight:800}
`;
