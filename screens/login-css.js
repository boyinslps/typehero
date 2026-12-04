// 登入畫面的樣式。為什麼放 JS 字串而不是 game.css：跟 app/css.js 一樣，樣式跟著畫面走，
// 舊的 #screen-login／#login-form 規則已從 game.css 刪掉，這裡是唯一來源；色碼全部取自 UI-ART-SPEC §2 調色盤。
export const LOGIN_CSS = `
#screen-login:not(.hidden){position:fixed;inset:0;z-index:2;overflow-x:hidden;overflow-y:auto;display:flex;justify-content:flex-end;align-items:flex-start;
  box-sizing:border-box;padding:72px 6vw 24px;animation:lgIn .4s both}
@keyframes lgIn{from{opacity:0}to{opacity:1}}
/* 場景與標題固定在畫面上不跟著捲動；表單才會捲 */
.lg-scene{position:fixed;inset:0;z-index:0;overflow:hidden;background:#0b0818}
.lg-bg,.lg-gate,.lg-hero{position:absolute;display:block;image-rendering:pixelated;image-rendering:crisp-edges}
.lg-hero{animation:lgBob .8s steps(1) infinite}
@keyframes lgBob{0%{transform:translateY(0)}50%{transform:translateY(-3px)}}
.lg-title{position:absolute;z-index:1;left:var(--gx,50%);top:var(--tt,84px);transform:translateX(-50%);text-align:center;white-space:nowrap;pointer-events:none}
.lg-logo{display:flex;align-items:center;justify-content:center;gap:14px}
.lg-logo h2{margin:0;font-size:60px;line-height:1.05;letter-spacing:.06em;color:#ffd98a;
  text-shadow:0 1px 0 #e8b64c,0 2px 0 #c8912f,0 3px 0 #b4731a,0 4px 0 #8f5a12,0 5px 0 #000,3px 5px 0 #000,-2px 0 0 #000,2px 0 0 #000,0 -2px 0 #000}
.lg-logo canvas{image-rendering:pixelated;display:block}
.lg-sub{margin-top:10px;display:flex;align-items:center;justify-content:center;gap:10px;font-size:16px;font-weight:800}
.lg-sub .px-chip{color:#d9ccff;background:#2d1a5c;font-size:15px;padding:1px 10px}
.lg-spark{position:absolute;width:4px;height:4px;background:#d9ccff;box-shadow:0 0 0 2px rgba(123,77,255,.45);animation:lgUp 5s steps(10) infinite;opacity:0}
.lg-spark.g{background:#ffd98a;box-shadow:0 0 0 2px rgba(232,182,76,.4)}
@keyframes lgUp{0%{opacity:0;transform:translate(0,0)}20%{opacity:1}100%{opacity:0;transform:translate(var(--dx,8px),-90px)}}
.lg-col{position:relative;z-index:1;width:min(430px,100%);flex:none;margin:auto 0}   /* margin:auto＝垂直置中，內容比畫面高時不會被切掉上緣 */
.lg-card{padding:16px 18px 14px}
.lg-who{display:flex;gap:12px;align-items:center;margin:0 0 12px;min-height:80px;padding:8px 10px}
.lg-av canvas,.lg-wp canvas{display:block;image-rendering:pixelated}
.lg-who .tx{flex:1;min-width:0}
.lg-who .nm{font-size:22px;font-weight:900;line-height:1.2;color:#fff;text-shadow:1px 1px 0 #000;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lg-who .sm{font-size:14px;color:#d9ccff;margin-top:3px}
.lg-who .chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:5px}
.lg-who .chips .px-chip{color:#ffd98a;font-size:13px}
.lg-who .px-bar{margin-top:6px;height:10px}
.lg-wp{flex:none;background:#0e0a1e;border:2px solid #3a3070;padding:2px}
.lg-row{display:flex;gap:10px;margin-bottom:10px}
.lg-f{flex:1;min-width:0}
.lg-f.s{flex:0 0 112px}
.lg-f label,.lg-lab{display:block;margin:0 0 3px;font-size:14px;font-weight:900;color:#d9ccff;text-shadow:1px 1px 0 #000;text-align:left}
.lg-in{display:block;width:100%;box-sizing:border-box;height:46px;padding:0 8px;margin:0;font-family:inherit;font-weight:900;font-size:20px;color:#fff;text-align:center;
  background:#0e0a1e;border:3px solid #0a0714;border-radius:0;box-shadow:inset 0 0 0 2px #3a3070;-moz-appearance:textfield;appearance:none}
.lg-in::-webkit-inner-spin-button,.lg-in::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}
.lg-in::placeholder{color:#8a82c0;font-weight:700;font-size:15px}
.lg-in:focus-visible,.lg-card .px-btn:focus-visible,.lg-old summary:focus-visible{outline:3px solid #ffd98a;outline-offset:2px}
.lg-in:focus-visible{box-shadow:inset 0 0 0 2px #e8b64c}
.lg-sel{position:relative}
.lg-sel::after{content:"";position:absolute;right:10px;top:50%;margin-top:-3px;width:10px;height:6px;pointer-events:none;
  background:#ffd98a;clip-path:polygon(0 0,100% 0,50% 100%)}
.lg-sel select{padding-right:24px;cursor:pointer}
.lg-sel select option{background:#1b1738;color:#f0eee8}
.lg-note{margin:0 0 4px;font-size:12px;line-height:1.5;color:#b9b0e8;text-align:left}
.lg-note.hint{margin-bottom:12px}
.lg-go{display:flex;width:100%;box-sizing:border-box;padding:12px 10px 14px;font-size:22px;letter-spacing:.08em}
.lg-alt{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:12px}
.lg-small{font-size:14px;padding:4px 12px 6px;color:#cfc8ff;background:#2a2358;box-shadow:inset 0 -3px 0 #1b1738,inset 0 2px 0 #6a5ab0}
.lg-card.nwoff #btn-enter{flex:1 0 100%;order:-1;font-size:22px;padding:12px 10px 14px;letter-spacing:.08em}
.lg-card.nwoff .lg-alt{margin-top:0}
.lg-err{margin:10px 0 0;padding:6px 10px;font-size:15px;font-weight:800;color:#ffd0c8;background:#3a1218;border:2px solid #d83a3a;text-align:left}
.lg-old{margin-top:12px;font-size:14px;color:#d9ccff}
.lg-old summary{cursor:pointer;font-weight:800;padding:4px 2px;list-style:none}
.lg-old summary::before{content:"▶ ";color:#e8b64c}
.lg-old[open] summary::before{content:"▼ "}
.lg-old summary::-webkit-details-marker{display:none}
.lg-old .px-panel{margin-top:6px;text-align:left}
.lg-old .oh{display:flex;align-items:center;gap:10px}
.lg-old .ob{width:52px;height:50px;flex:none}
.lg-old .ob svg{width:100%;height:100%}
.lg-old .st{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:8px 0;text-align:center}
.lg-old .st div{background:#0e0a1e;border:2px solid #3a3070;padding:3px}
.lg-old .st b{display:block;font-size:18px;color:#ffd98a}
.lg-old .st span{font-size:11px;color:#b9b0e8}
.lg-old p{margin:3px 0 0;font-size:12px;color:#b9b0e8}
body.on-login #app-header{position:relative;z-index:5}
body.on-login #app-header h1,body.on-login #app-header .ico-slot{display:none}
/* hdr-sub 是舊世界的「每場幾秒、難度」，登入頁不顯示；但離線警告也寫在這裡，所以不用 display:none，
   改成字級 0（文字還在 DOM，測試讀得到），只有警告的 <span> 恢復字級 */
body.on-login #hdr-sub{font-size:0}
body.on-login #hdr-sub span{font-size:14px;text-shadow:1px 1px 0 #000}
body.on-login #btn-teacher{background:rgba(10,7,20,.7);border:2px solid #3a3070;border-radius:0;color:#cfc8ff}
@media (max-width:819px){
  body.on-login #btn-verlog{top:14px !important;left:12px !important;right:auto !important;bottom:auto !important}   /* 按鈕本身有 inline style，要 !important 才蓋得過 */   /* 手機右下角會壓到登入卡，搬到左上（那裡的 hdr-sub 已隱藏） */
  #screen-login:not(.hidden){justify-content:center;align-items:flex-start;padding:var(--ct,330px) 12px 24px}
  .lg-logo h2{font-size:40px}.lg-logo canvas{transform:scale(.7)}
  .lg-sub{margin-top:6px;font-size:14px}
  .lg-card{padding:12px 14px 12px}
  .lg-who{min-height:64px;margin-bottom:8px}
  .lg-who .nm{font-size:19px}
}
@media (prefers-reduced-motion:reduce){.lg-hero,.lg-spark{animation:none}.lg-spark{opacity:.8}}
`;
