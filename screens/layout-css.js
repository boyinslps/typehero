/* 寬版村莊、任務條、背包、委託板與全螢幕面板的版面 CSS。放在這裡是因為只蓋版面、不動各畫面自己的檔。 */
export const LAYOUT_CSS = `
/* 寬版畫面：app/nw.js 的 setView 對 hub、board 用 .nwv-wide 取代 max-w-5xl */
#nw-root>.nwv-wide{max-width:1600px;margin:0 auto;padding:10px 12px 8px}
#nw-root>.nwv-wide[data-view="board"]{max-width:1500px}
/* 村莊：整頁鎖住不捲動，標題列＋任務條照原高，地圖吃掉剩下的高度，隨視窗縮放（老師 2026-12-17） */
#nw-root:has(>.nwv[data-view="hub"]){overflow:hidden}
#nw-root>.nwv-wide[data-view="hub"]{height:100%;box-sizing:border-box;display:flex;flex-direction:column}
.nwv-wide[data-view="hub"] .nwh-stage{flex:1 1 auto;min-height:0}
.nwv-wide[data-view="hub"] #vmap{position:absolute!important;inset:0;height:auto!important}
/* 委託板：同樣整頁鎖住。左邊木板只有委託單區往內捲，右邊說明欄自己往內捲 */
#nw-root:has(>.nwv[data-view="board"]){overflow:hidden}
#nw-root>.nwv-wide[data-view="board"]{height:100%;box-sizing:border-box;display:flex;flex-direction:column}
.nwv-wide[data-view="board"]>#board{flex:1 1 auto;min-height:0;display:flex;flex-direction:column}
.nwv-wide[data-view="board"] #board>.nwbd-wrap{flex:1 1 auto;min-height:0;width:100%}
.nwv-wide[data-view="board"] .nwbd-wrap{grid-template-rows:minmax(0,1fr);align-items:stretch}
.nwv-wide[data-view="board"] .nwbd-board{display:flex;flex-direction:column;min-height:0;overflow:hidden}
.nwv-wide[data-view="board"] .nwbd-sheets{flex:1 1 auto;min-height:0;overflow-y:auto;align-content:flex-start;overflow-x:hidden}
.nwv-wide[data-view="board"] .nwbd-side{position:static;min-height:0;overflow-y:auto}
@media (max-width:860px){.nwv-wide[data-view="board"] .nwbd-wrap{overflow-y:auto;grid-template-rows:none}.nwv-wide[data-view="board"] .nwbd-board{overflow:visible}}
/* HUD */
.nwh-hud{display:flex;align-items:center;gap:12px;padding:6px 12px!important;white-space:nowrap}
.nwh-hud [data-hero]{background:#0e0b16;padding:2px;border:3px solid #0a0714}
.nwh-who{min-width:0}
.nwh-name{font-size:18px;font-weight:900;overflow:hidden;text-overflow:ellipsis;max-width:280px}
.nwh-lv{display:flex;align-items:center;gap:6px;font-size:15px}.nwh-lv .px-bar{width:110px}
.nwh-res{display:flex;gap:12px;font-size:15px}
.nwh-sp{flex:1}
.nwh-hud kbd{font:inherit;font-size:12px;padding:0 5px;margin-left:4px;border:2px solid currentColor;line-height:1.3}
.nwh-sec{display:flex;gap:4px}.nwh-sec .px-btn{padding:5px 10px;font-size:14px}
/* 任務條 */
.nwh-quest{display:flex;align-items:center;gap:12px;margin-top:6px;padding:6px 10px!important;white-space:nowrap}
.nwq-title{background:none;border:0;padding:0;cursor:pointer;font:inherit;font-size:20px;min-width:0;overflow:hidden;text-overflow:ellipsis}
.nwq-title:hover{filter:brightness(1.25)}
.nwq-prog,.nwq-lock{font-size:13px;color:#aab0d8}
.nwq-rew{font-size:15px;color:#ffd98a}
.nwq-sm{padding:4px 10px!important;font-size:14px}
.nwh-stage{position:relative;margin-top:6px}
.nwh-legend{position:absolute;left:8px;bottom:6px;z-index:4;font-size:13px;padding:3px 8px;background:rgba(10,7,20,.75);pointer-events:none}
@media (max-width:1299px){.nwh-lab,.nwq-lock{display:none}}
@media (max-width:999px){.nwh-hud,.nwh-quest{flex-wrap:wrap;white-space:normal}}
/* 小地圖往上 6px，讓出最底下一行給署名（nw10 要求離右下角 < 20px：底邊剩 19px） */
#nw-minimap-wrap{bottom:14px!important}
/* 背包 */
#nw-bag>.nwb-box{max-width:1440px;margin:12px auto 20px;padding:0 12px}
#nw-bag .fg-grid{grid-template-columns:repeat(var(--n,10),minmax(0,68px));justify-content:start}
@media (max-height:820px){#nw-bag .fg-grid{grid-template-columns:repeat(var(--n,10),minmax(0,56px))}}
/* 委託板 */
.nwbd-sheets{margin-top:16px}
#nwbd-elite{display:flow-root}   /* 有菁英卡時，上下兩邊的 margin 不要併在一起，紅標才不會壓到卡片 */
@media (min-width:861px){
  .nwv-wide[data-view="board"] .nwbd-wrap{grid-template-columns:minmax(0,1.55fr) minmax(300px,1fr)}
  .nwv-wide[data-view="board"] .nwbd-board{min-height:0}
  .nwv-wide[data-view="board"] .nwbd-mapbox{text-align:center;background:#0a0714}
  .nwv-wide[data-view="board"] .nwbd-mapbox canvas{width:min(100%,58vh);height:auto;margin:0 auto}
}
@media (min-width:1200px){.nwv-wide[data-view="board"] .nwbd-sheets.rot{grid-template-columns:repeat(4,minmax(0,1fr))}}
/* 房間分頁跟委託單共用同一個格子容器：房間列、快速加入、沒人開房的說明都要佔滿整列，不然會被擠成一字一行的直排 */
.nwbd-sheets>.nwbd-room,.nwbd-sheets>[data-quick],.nwbd-sheets>.px-text{grid-column:1/-1;justify-self:stretch;width:100%;flex:1 1 100%}
/* 兩種框（老師 2026-12-16「分為小提示框、大的面板」）：各畫面只放內容，不要自己再定外框大小。
   大面板＝建築與功能畫面（鐵匠鋪、商店、背包、信箱、佈告欄、榮譽碑、任務），跟 frame.js 的 .nwf-box 一樣大；
   小提示框＝確認、說明、領獎這類跳出來問一下的，寬度一律一樣 */
.nw-big{position:fixed;inset:12px 12px 18px;margin:0 auto;max-width:1440px;overflow-y:auto;box-sizing:border-box;padding:14px 18px!important;font-size:17px}
@media (max-width:699px){.nw-big{inset:6px;padding:10px!important}}
.nw-small{width:min(520px,100%);max-height:calc(100vh - 32px);overflow-y:auto;box-sizing:border-box;margin:0 auto;padding:18px!important}
/* 全螢幕面板（screens/frame.js） */
.nwf{position:fixed;inset:0;z-index:80;background:rgba(9,8,18,.92);font-size:17px;font-weight:600}
.nwf-box{position:absolute;inset:12px 12px 18px;margin:0 auto;max-width:1440px;display:flex;flex-direction:column;padding:0!important}
.nwf-head{display:flex;align-items:center;gap:12px;padding:12px 16px 8px}
.nwf-head .px-title{font-size:1.6em}
.nwf-hint{margin-left:auto;font-size:13px;color:#aab0d8}
.nwf-main{flex:1;min-height:0;display:grid;grid-template-columns:210px minmax(0,1fr);gap:12px;padding:0 16px 16px}
.nwf-main.solo{grid-template-columns:minmax(0,1fr)}
.nwf-rail{display:flex;flex-direction:column;gap:8px;min-height:0}
.nwf-rail .px-btn{justify-content:flex-start;width:100%;padding:10px 12px}
.nwf-rail .px-btn b{margin-left:auto;font-size:13px;padding:0 6px;background:#0a0714;color:#ffd98a;text-shadow:none}
.nwf-foot{margin-top:auto;font-size:13px;line-height:1.5;color:#aab0d8}
.nwf-body{overflow-y:auto;min-height:0;padding:12px 16px!important}
@media (min-width:1600px){.nwf-box{font-size:19px}}
@media (max-width:699px){.nwf-box{inset:6px}.nwf-main{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr)}
  .nwf-rail{flex-direction:row;flex-wrap:wrap}.nwf-rail .px-btn{width:auto}.nwf-foot{display:none}}
/* 任務面板內容 */
.nwq-chap{display:flex;align-items:center;gap:10px;color:#ffd98a;font-weight:900}.nwq-chap .px-bar{width:220px}
.nwq-now{margin-top:10px;border-color:#e8b64c!important;box-shadow:inset 0 0 0 2px #ffd98a!important;padding:14px 16px!important}
.nwq-big{font-size:1.5em;margin:4px 0}
.nwq-row{display:flex;align-items:center;gap:14px;margin-top:10px;flex-wrap:wrap}
.nwq-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(380px,1fr));gap:10px;margin-top:8px}
.nwq-grid3{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;margin-top:8px}
.nwq-card.far{opacity:.55}
.nwq-ct{font-weight:800}.nwq-cr{margin-top:3px;font-size:.85em;color:#ffd98a}.nwq-ch{margin-top:2px;font-size:.85em;color:#aab0d8}
.nwq-bar{margin-top:6px;max-width:260px}.nwq-n{font-size:.8em;color:#aab0d8}
.nwq-h3{margin:18px 0 4px;font-size:1.05em;color:#ffd98a;font-weight:900;text-shadow:2px 2px 0 #000}
.nwq-chips{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 6px}
.nwq-bonus{margin-top:12px;display:flex;align-items:center;gap:12px}
.nwq-done{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:4px 14px}
.nwq-drow{display:flex;justify-content:space-between;gap:8px;padding:3px 0;border-bottom:1px solid #2a2450}
.nwq-drow small{color:#8a86b0}
/* 小螢幕（手機）：村莊資訊列與任務條縮小字與間距、圖例不蓋小地圖，整頁不橫向捲（地圖本身照舊在框裡捲） */
@media (max-width:699px){#nw-root>.nwv-wide{padding:6px 6px 4px}.nwh-hud{gap:6px;padding:6px 8px!important}.nwh-name{font-size:15px;max-width:42vw}.nwh-lv{font-size:13px}.nwh-lv .px-bar{width:64px}.nwh-res{gap:6px;font-size:13px}.nwh-quest{gap:6px;padding:6px 8px!important}.nwq-title{font-size:16px}.nwh-legend{max-width:46vw;font-size:11px}}
@media (max-width:420px){.nwh-sec .px-btn{padding:4px 6px;font-size:12px}}
/* 窄視窗：卡片欄寬的下限不能比內容區寬，不然 390 寬會橫向捲 */
@media (max-width:699px){.nwq-grid,.nwq-grid3,.nwq-done{grid-template-columns:minmax(0,1fr)}.nwq-chap{flex-wrap:wrap}}
`;

export function ensureLayoutCss() {
  if (document.getElementById('nw-layout-css')) return;
  const st = document.createElement('style'); st.id = 'nw-layout-css'; st.textContent = LAYOUT_CSS; document.head.appendChild(st);
}
