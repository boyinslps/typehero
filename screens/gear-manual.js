/* 裝備手冊畫面：一頁一張像素插圖＋幾句話，上一頁／下一頁／關閉。內容在 data/gear-manual.js，圖在 art/manual-art.js，這裡只負責畫與翻頁。
   為什麼不靠 ctx、自己掛全站的點擊監聽：背包、鐵匠鋪、信箱三個地方都要放「📖 裝備手冊」鈕，
   這三個檔（bag／forge／mail）是行數只准降不准升的舊檔，各自接事件要多好幾行；改成「按鈕寫 data-open-manual、import 這個檔就生效」，每處只多一個屬性。
   為什麼 z-index 比信箱（92）、背包（75）高：手冊要蓋在它們上面，關掉後回到原本的視窗。
   為什麼擋掉 Esc 與 B 鍵往下傳：背包的 B／Esc 監聽會把背後的背包關掉，手冊開著時只該關手冊。 */
import { MANUAL_PAGES } from '../data/gear-manual.js';
import { manualCanvas } from '../art/manual-art.js';

const ID = 'nw-manual';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/**
 * 打開裝備手冊。
 * @param {number} [page]  從第幾頁開始（0 起算）
 * @returns {void}
 */
export function openGearManual(page = 0) {
  closeGearManual();
  const N = MANUAL_PAGES.length;
  let cur = Math.max(0, Math.min(N - 1, page | 0));
  const sheet = document.createElement('div');
  sheet.id = ID; sheet.className = 'nw-sheet fixed inset-0 overflow-y-auto p-3'; sheet.style.zIndex = '130'; sheet.style.background = 'rgba(9,8,18,.94)';
  sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', '裝備手冊');
  sheet.innerHTML = `<div class="px-panel" style="max-width:560px;width:100%;padding:12px;margin:0 auto;box-sizing:border-box" data-box>
    <div class="flex items-center justify-between gap-2"><div class="px-title" style="font-size:1.4em">📖 裝備手冊</div><button class="px-btn" data-man-close>關閉</button></div>
    <div class="px-panel in mt-2" style="padding:8px"><div data-man-art style="line-height:0"></div></div>
    <div class="px-title mt-3" style="font-size:1.25em;overflow-wrap:anywhere" data-man-title></div>
    <div class="px-text mt-1" data-man-lines style="font-size:1.05em;line-height:1.7;overflow-wrap:anywhere"></div>
    <div class="flex items-center justify-between gap-2 mt-3"><button class="px-btn" data-man-prev>◀ 上一頁</button><span class="px-text" data-man-no style="font-weight:900;white-space:nowrap"></span><button class="px-btn gold" data-man-next>下一頁 ▶</button></div></div>`;
  const q = s => /** @type {HTMLElement} */ (sheet.querySelector(s));
  const draw = () => {
    const p = MANUAL_PAGES[cur];
    const cv = manualCanvas(p.art, 4); cv.style.cssText = 'width:100%;height:auto;image-rendering:pixelated;display:block';
    q('[data-man-art]').replaceChildren(cv);
    q('[data-man-title]').textContent = p.title;
    q('[data-man-lines]').innerHTML = p.lines.map(l => `<p style="margin:0 0 4px">${esc(l)}</p>`).join('');
    q('[data-man-no]').textContent = `${cur + 1} ／ ${N}`;
    /** @type {HTMLButtonElement} */ (q('[data-man-prev]')).disabled = cur === 0;
    const nx = /** @type {HTMLButtonElement} */ (q('[data-man-next]')); nx.disabled = cur === N - 1;
    sheet.scrollTop = 0;
  };
  const go = d => { const n = Math.max(0, Math.min(N - 1, cur + d)); if (n !== cur) { cur = n; draw(); } };
  const onKey = e => {
    if (!sheet.isConnected) { removeEventListener('keydown', onKey, true); return; }   // 關閉鈕沒有按鍵事件，舊的監聽器要在這裡自己收掉，不然再開一次時舊的先吃掉方向鍵
    const k = e.key.toLowerCase();
    if (k === 'escape' || k === 'b') { e.stopImmediatePropagation(); e.preventDefault(); if (k === 'escape') closeGearManual(); return; }
    if (k === 'arrowleft') { e.stopImmediatePropagation(); go(-1); } else if (k === 'arrowright') { e.stopImmediatePropagation(); go(1); }
  };
  sheet.addEventListener('click', e => {
    const t = /** @type {Element} */ (e.target);
    if (t === sheet || t.closest('[data-man-close]')) { closeGearManual(); return; }
    if (t.closest('[data-man-prev]')) go(-1); else if (t.closest('[data-man-next]')) go(1);
  });
  addEventListener('keydown', onKey, true);
  document.body.appendChild(sheet);
  draw();
}

/** @returns {void} */
export function closeGearManual() { const o = document.getElementById(ID); if (o) o.remove(); }

/* 任何地方寫了 data-open-manual 的按鈕都能打開手冊（背包、鐵匠鋪、信箱的「📖」鈕）；只掛一次 */
if (typeof document !== 'undefined' && !(/** @type {any} */ (window).__manualClick)) {
  /** @type {any} */ (window).__manualClick = true;
  document.addEventListener('click', e => { const b = e.target instanceof Element && e.target.closest('[data-open-manual]'); if (b) { e.preventDefault(); openGearManual(); } });
}
