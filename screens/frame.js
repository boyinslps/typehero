/* 全螢幕面板的共用骨架：外框、標題列、左邊分類、只捲內容區、關閉鈕與 Esc。任務面板是第一個用的；
   之後的全螢幕面板（佈告欄、測試員手冊…）也用它，不要各自再寫一套。
   署名由 index.html 的 #made-by 統一顯示（z-index 100 在所有畫面之上），外框下緣留 18px 讓它不壓到內容。 */
import { ensureLayoutCss } from './layout-css.js';

/**
 * @param {{ id: string, icon: string, title: string, hint?: string, foot?: string,
 *   cats?: () => { k: string, icon: string, name: string, badge?: string }[], cat?: string,
 *   body: (k: string) => string, onClick?: (e: MouseEvent) => void, onClose?: () => void, blockEsc?: string }} o
 *   cats 不給＝沒有左欄（單欄面板）。blockEsc：這些視窗開著時 Esc 不關面板（讓上層視窗先處理）
 */
export function openFrame(o) {
  ensureLayoutCss();
  const old = /** @type {any} */ (document.getElementById(o.id)); if (old && old._close) old._close();
  let cat = o.cat || '';
  const el = /** @type {any} */ (document.createElement('div'));
  el.id = o.id; el.className = 'nw-sheet nwf'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', o.title);
  el.innerHTML = `<div class="px-panel nwf-box"><div class="nwf-head"><div class="px-title">${o.icon} ${o.title}</div>
    ${o.hint ? `<span class="nwf-hint">${o.hint}</span>` : ''}<button class="px-btn" data-frame-close>關閉（Esc）</button></div>
    <div class="nwf-main${o.cats ? '' : ' solo'}">${o.cats ? '<nav class="nwf-rail" data-frail></nav>' : ''}<section class="px-panel in nwf-body" data-fbody></section></div></div>`;
  const rail = () => (o.cats ? o.cats() : []).map(c => `<button class="px-btn ${c.k === cat ? 'gold' : ''}" data-fcat="${c.k}" aria-pressed="${c.k === cat}">${c.icon} ${c.name}${c.badge ? `<b>${c.badge}</b>` : ''}</button>`).join('') + (o.foot ? `<div class="nwf-foot">${o.foot}</div>` : '');
  const draw = () => { const r = el.querySelector('[data-frail]'); if (r) r.innerHTML = rail(); el.querySelector('[data-fbody]').innerHTML = o.body(cat); };
  const show = k => { cat = k; draw(); el.querySelector('[data-fbody]').scrollTop = 0; };
  const block = o.blockEsc || '#nw-intro, #nw-gift';
  /* capture＋stopPropagation：bag.js 在 window 上也聽 Esc（會去關背包、改名視窗），面板開著時由面板先吃掉 */
  const onKey = e => { if (e.key !== 'Escape' || document.getElementById(o.id) !== el || document.querySelector(block)) return; e.stopPropagation(); close(); };
  function close() { removeEventListener('keydown', onKey, true); el.remove(); if (o.onClose) o.onClose(); }
  el.addEventListener('click', e => {
    if (e.target === el || e.target.closest('[data-frame-close]')) { close(); return; }
    const c = e.target.closest('[data-fcat]'); if (c) { show(c.dataset.fcat); return; }
    if (o.onClick) o.onClick(e);
  });
  addEventListener('keydown', onKey, true);
  el._close = close;   // 給別的畫面關它用（背包打開時、J 再按一次），跟佈告欄的 _esc 同一種做法
  document.body.appendChild(el); draw();
  return { el, show, redraw: draw, close };
}
