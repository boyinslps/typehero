/* 進新世界的載入畫面：整頁蓋一張傳送門動畫，讀完存檔才掀開，不讓學生看到舊世界跟新世界切來切去。
   同時間只會有一張；讀失敗時退回舊世界營地（從登入頁直接進來時，後面什麼畫面都沒有）。 */
import { PX } from '../art/px.js';

const CSS = `
#nw-loading{position:fixed;inset:0;z-index:98;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px}
#nw-loading canvas{width:160px;height:224px;image-rendering:pixelated}
#nw-loading p{font-size:22px}
#nw-loading .nwl-dots{display:flex;gap:10px}
#nw-loading .nwl-dots i{width:12px;height:12px;background:#e8b64c;border:2px solid #0a0714;animation:nwl-hop .9s steps(3) infinite}
#nw-loading .nwl-dots i:nth-child(2){animation-delay:.15s}
#nw-loading .nwl-dots i:nth-child(3){animation-delay:.3s}
#nw-loading small{position:absolute;right:18px;bottom:2px;font-size:10px;opacity:.6;color:#d9ccff}
@keyframes nwl-hop{0%,60%,100%{transform:translateY(0)}30%{transform:translateY(-9px)}}
@media (prefers-reduced-motion:reduce){#nw-loading .nwl-dots i{animation:none}}
`;
/* 讀得很快也至少停一下（毫秒），一閃而過反而更怪 */
const MIN_MS = 500;

function show() {
  if (!document.getElementById('nw-loading-css')) {
    const st = document.createElement('style'); st.id = 'nw-loading-css'; st.textContent = CSS; document.head.appendChild(st);
  }
  const el = document.createElement('div');
  el.id = 'nw-loading'; el.className = 'px-bg'; el.setAttribute('role', 'status');
  el.innerHTML = '<canvas width="40" height="56"></canvas><p class="px-title">穿過傳送門…</p><div class="nwl-dots" aria-hidden="true"><i></i><i></i><i></i></div><small>made by 資訊老師黃博胤</small>';
  const g = el.querySelector('canvas').getContext('2d');
  g.imageSmoothingEnabled = false;
  let t = 0;
  const draw = () => { g.clearRect(0, 0, 40, 56); g.drawImage(PX.door('open', t += .125, 1), 0, 0); };
  draw();
  const timer = setInterval(draw, 120), since = Date.now();
  document.body.appendChild(el);
  return () => setTimeout(() => { clearInterval(timer); el.remove(); }, Math.max(0, MIN_MS - (Date.now() - since)));
}

let busy = false;
/**
 * @param {import('../app/ctx.js').NwContext} X
 * @param {() => Promise<void>} work 讀存檔並畫出新世界的第一個畫面
 */
export async function throughPortal(X, work) {
  if (busy) return;
  busy = true;
  const done = show();
  try {
    await work();
  } catch (e) {
    console.warn('進新世界失敗', e);
    X.show('nw-root', false); X.C.gotoLobby(); X.toast('新世界現在進不去，等一下再試一次！', 3600);
  } finally {
    busy = false; done();
  }
}
