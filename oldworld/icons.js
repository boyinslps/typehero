/* SVG 圖示與名次徽章。全部 24×24、stroke 用 currentColor；不用 emoji 是因為 Windows 10 缺 🪄 等字形。 */

/* ══════════════════════════════════════════════════════════════
   SVG 圖示系統
   全部 24×24 viewBox、stroke 用 currentColor，所以顏色跟著文字走。
   不用 emoji 的原因：各作業系統字形版本不同，Windows 10 就缺 🪄。
   ══════════════════════════════════════════════════════════════ */

const ICONS = {
  /* ── 武器（實心＋線條混合，尺寸放大時仍清楚）── */
  staff: `<path d="M6.5 20.5 15 12" stroke-width="2.2"/>
          <path d="M13.2 10.2 16 7.4"/>
          <circle cx="17.4" cy="6" r="3.1" fill="currentColor" fill-opacity=".22"/>
          <circle cx="17.4" cy="6" r="3.1"/>
          <path d="M17.4 3.4v5.2M14.8 6h5.2" stroke-width="1.1" opacity=".8"/>
          <path d="M6.9 17.9 9 20" stroke-width="1.4" opacity=".6"/>`,

  bow:   `<path d="M17.5 3.2A13 13 0 0 1 17.5 20.8"/>
          <path d="M17.5 3.2 5.8 12l11.7 8.8" stroke-dasharray="0" stroke-width="1.1" opacity=".75"/>
          <path d="M4 20 15 9" stroke-width="1.9"/>
          <path d="M15.6 8.4 18 6M11.5 12.5l2.6 2.6M12.6 11.4 10 8.8"/>
          <path d="M4 20v-3.2M4 20h3.2" stroke-width="1.4"/>`,

  dagger:`<path d="M12 2.6 15 9v6H9V9z" fill="currentColor" fill-opacity=".18"/>
          <path d="M12 2.6 15 9v6H9V9z"/>
          <path d="M6.6 15.4h10.8"/>
          <path d="M12 15.4v5.9"/>
          <path d="M10.3 21.3h3.4"/>`,

  /* ── 介面 ── */
  swords:`<path d="M3.5 3.5h3l9.2 9.2-3 3L3.5 6.5z" fill="currentColor" fill-opacity=".16"/>
          <path d="M3.5 3.5h3l9.2 9.2-3 3L3.5 6.5z"/>
          <path d="M20.5 3.5h-3l-3.4 3.4 3 3L20.5 6.5z"/>
          <path d="M14.4 14.4 20.5 20.5M9.6 14.4 3.5 20.5"/>`,
  gear:  `<circle cx="12" cy="12" r="3.1"/>
          <path d="M19.5 14.4a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.11a1.7 1.7 0 0 0-1.1-1.56 1.7 1.7 0 0 0-1.88.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.56-1.04H3a2 2 0 1 1 0-4h.11a1.7 1.7 0 0 0 1.56-1.1 1.7 1.7 0 0 0-.34-1.88l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34H9a1.7 1.7 0 0 0 1-1.56V3a2 2 0 1 1 4 0v.11a1.7 1.7 0 0 0 1.04 1.56 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87V9a1.7 1.7 0 0 0 1.56 1H21a2 2 0 1 1 0 4h-.11a1.7 1.7 0 0 0-1.56 1.04z"/>`,
  lock:  `<rect x="4.5" y="10.5" width="15" height="10" rx="2"/>
          <path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/>
          <circle cx="12" cy="15.4" r="1.3" fill="currentColor"/>`,
  unlock:`<rect x="4.5" y="10.5" width="15" height="10" rx="2"/>
          <path d="M8 10.5V7a4 4 0 0 1 7.8-1.3"/>
          <circle cx="12" cy="15.4" r="1.3" fill="currentColor"/>`,
  door:  `<path d="M4 20.5V5a1.5 1.5 0 0 1 1.2-1.47l7-1.4A1.5 1.5 0 0 1 14 3.6v16.9"/>
          <path d="M14 20.5h5.5V8.5H14M3 20.5h17"/>
          <circle cx="11.4" cy="12.4" r="1" fill="currentColor"/>`,
  tent:  `<path d="M12 4.4 2.2 19.4h19.6z" fill="currentColor" fill-opacity=".13"/>
          <path d="M12 4.4 2.2 19.4h19.6z"/>
          <path d="M12 4.4v4.2"/>
          <path d="M12 8.6 8.8 19.4h6.4z" fill="currentColor" fill-opacity=".34"/>
          <path d="M12 8.6 8.8 19.4h6.4z"/>
          <path d="M1 19.4h22"/>
          <path d="M12 4.4 13.6 2M4.6 19.4 3 21.6M19.4 19.4 21 21.6" stroke-width="1.3" opacity=".7"/>`,
  target:`<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.8"/>
          <circle cx="12" cy="12" r="1.4" fill="currentColor"/>`,
  play:  `<path d="M7.5 4.7 19 12 7.5 19.3z" fill="currentColor" fill-opacity=".2"/>
          <path d="M7.5 4.7 19 12 7.5 19.3z"/>`,
  stop:  `<rect x="6" y="6" width="12" height="12" rx="1.6" fill="currentColor" fill-opacity=".2"/>
          <rect x="6" y="6" width="12" height="12" rx="1.6"/>`,
  reset: `<path d="M3.2 5.5v5.2h5.2"/>
          <path d="M4.4 14.2a8 8 0 1 0 2-8.3L3.2 8.7"/>`,
  book:  `<path d="M4 4.8A1.8 1.8 0 0 1 5.8 3H19v18H5.8A1.8 1.8 0 0 1 4 19.2z"/>
          <path d="M4 17.2h15M8 3v14"/>`,
  search:`<circle cx="10.8" cy="10.8" r="6.6"/><path d="M15.6 15.6 20.5 20.5"/>`,
  chart: `<path d="M3.5 20.5h17"/>
          <rect x="5.5" y="12" width="3.4" height="6" rx=".7" fill="currentColor" fill-opacity=".25"/>
          <rect x="5.5" y="12" width="3.4" height="6" rx=".7"/>
          <rect x="10.3" y="7.5" width="3.4" height="10.5" rx=".7" fill="currentColor" fill-opacity=".25"/>
          <rect x="10.3" y="7.5" width="3.4" height="10.5" rx=".7"/>
          <rect x="15.1" y="4" width="3.4" height="14" rx=".7" fill="currentColor" fill-opacity=".25"/>
          <rect x="15.1" y="4" width="3.4" height="14" rx=".7"/>`,
  save:  `<path d="M4.5 6.3A1.8 1.8 0 0 1 6.3 4.5h9.4L19.5 8.3v9.4a1.8 1.8 0 0 1-1.8 1.8H6.3a1.8 1.8 0 0 1-1.8-1.8z"/>
          <path d="M8 4.5v4.8h6.6V4.5M7.6 19.5v-5.6h8.8v5.6"/>`,
  trash: `<path d="M3.8 6.4h16.4M8.6 6.4V4.8a1.4 1.4 0 0 1 1.4-1.4h4a1.4 1.4 0 0 1 1.4 1.4v1.6"/>
          <path d="M6.2 6.4 7.2 20a1.5 1.5 0 0 0 1.5 1.4h6.6a1.5 1.5 0 0 0 1.5-1.4l1-13.6"/>
          <path d="M10.4 10.5v6.4M13.6 10.5v6.4"/>`,
  camera:`<path d="M3.5 8.4A1.9 1.9 0 0 1 5.4 6.5h2.4l1.5-2.3h5.4l1.5 2.3h2.4a1.9 1.9 0 0 1 1.9 1.9v9.2a1.9 1.9 0 0 1-1.9 1.9H5.4a1.9 1.9 0 0 1-1.9-1.9z"/>
          <circle cx="12" cy="13" r="3.9"/>`,
  trophy:`<path d="M8 3.5h8v6.2a4 4 0 0 1-8 0z" fill="currentColor" fill-opacity=".2"/>
          <path d="M8 3.5h8v6.2a4 4 0 0 1-8 0z"/>
          <path d="M8 5.2H5.2v1.4A3.4 3.4 0 0 0 8 9.9M16 5.2h2.8v1.4A3.4 3.4 0 0 1 16 9.9"/>
          <path d="M12 13.7v3.4M8.6 20.5h6.8l-.6-3.4H9.2z"/>`,
  skull: `<path d="M12 2.8c-4.6 0-7.6 3.1-7.6 7.3 0 2.5 1.1 4 2.4 5v3.3c0 1 .8 1.8 1.8 1.8h6.8c1 0 1.8-.8 1.8-1.8v-3.3c1.3-1 2.4-2.5 2.4-5 0-4.2-3-7.3-7.6-7.3z"/>
          <circle cx="9.2" cy="11" r="1.9" fill="currentColor"/>
          <circle cx="14.8" cy="11" r="1.9" fill="currentColor"/>
          <path d="M12 14.6l-1 2h2z" fill="currentColor"/>`,
  school:`<path d="M12 2.6 3 7v2h18V7z"/><path d="M4.6 9v9.5M19.4 9v9.5M2.6 21.4h18.8"/>
          <rect x="8.4" y="12.4" width="7.2" height="6.1" rx=".8"/>`,
  back:  `<path d="M20 12H4.6"/><path d="M10.4 5.6 4 12l6.4 6.4"/>`,
  flag:  `<path d="M5.4 21.4V3.2"/>
          <path d="M5.4 4.2h11.2l-2 3.6 2 3.6H5.4z" fill="currentColor" fill-opacity=".2"/>`,
  alert: `<path d="M12 3.8 21.2 19.8H2.8z"/><path d="M12 9.8v4.6"/>
          <circle cx="12" cy="17.2" r="1" fill="currentColor"/>`,
  flame: `<path d="M12 21.4c3.5 0 6.2-2.5 6.2-5.8 0-4.4-4.3-5.9-3.4-11.2-2.6 1-4.4 3.5-4.4 6 0 1.3-.9 2-1.7 1.4-.9-.6-.9-2-.9-2C6 11.3 5.8 13.2 5.8 15.6c0 3.3 2.7 5.8 6.2 5.8z"
          fill="currentColor" fill-opacity=".2"/>
          <path d="M12 21.4c3.5 0 6.2-2.5 6.2-5.8 0-4.4-4.3-5.9-3.4-11.2-2.6 1-4.4 3.5-4.4 6 0 1.3-.9 2-1.7 1.4-.9-.6-.9-2-.9-2C6 11.3 5.8 13.2 5.8 15.6c0 3.3 2.7 5.8 6.2 5.8z"/>`,
  clock: `<circle cx="12" cy="12" r="8.6"/><path d="M12 6.8V12l3.4 2"/>`,
  sparkle:`<path d="M12 3.2 13.7 9l5.8 1.7-5.8 1.7L12 18.2l-1.7-5.8L4.5 10.7 10.3 9z"
          fill="currentColor" fill-opacity=".2"/>
          <path d="M12 3.2 13.7 9l5.8 1.7-5.8 1.7L12 18.2l-1.7-5.8L4.5 10.7 10.3 9z"/>
          <path d="M18.6 3.4v3M20.1 4.9h-3" stroke-width="1.3"/>`,
  check: `<path d="M4.5 12.4 9.5 17.4 19.5 6.6"/>`,
  medal: `<circle cx="12" cy="14.6" r="5.9" fill="currentColor" fill-opacity=".22"/>
          <circle cx="12" cy="14.6" r="5.9"/>
          <path d="M8.6 9.2 6.2 3.4h4l2 4M15.4 9.2l2.4-5.8h-4l-1.2 2.6"/>`,
  user:  `<circle cx="12" cy="8.2" r="3.9"/>
          <path d="M4.8 20.6a7.2 7.2 0 0 1 14.4 0"/>`,
  keyboard:`<rect x="2.5" y="6" width="19" height="12" rx="2"/>
          <path d="M6 9.4h.01M9.4 9.4h.01M12.8 9.4h.01M16.2 9.4h.01M6 12.6h.01M9.4 12.6h.01M12.8 12.6h.01M16.2 12.6h.01" stroke-width="2.2" stroke-linecap="round"/>
          <path d="M8 15.6h8"/>`
};

/* 產生一個 SVG 字串。size 是像素，cls 會加到 class 上 */
export function ico(name, size = 18, cls = '', extra = '') {
  const p = ICONS[name];
  if (!p) return '';
  return `<svg class="ico ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24"
    fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"
    stroke-linejoin="round" aria-hidden="true" ${extra}>${p}</svg>`;
}

/* 名次徽章：1/2/3 用金銀銅獎牌，其餘顯示數字 */
function rankBadge(i) {
  const col = ['#f5c451', '#c9d1e0', '#cd8a54'][i];
  if (col) return `<span style="color:${col};display:inline-flex">${ico('medal', 20)}</span>`;
  return `<span class="mono" style="color:var(--dim);width:20px;display:inline-block;text-align:center">${i + 1}</span>`;
}

/* 把 HTML 裡的 <i data-ico="gear"></i> 換成真正的 SVG。
   靜態標記裡不方便直接寫一長串 path，用這個佔位法保持可讀性。 */
export function hydrateIcons(root = document) {
  root.querySelectorAll('[data-ico]').forEach(el => {
    const name = el.dataset.ico;
    const size = +(el.dataset.icoSize || 18);
    if (!ICONS[name]) { console.warn('未知圖示', name); return; }
    el.innerHTML = ico(name, size);
    el.removeAttribute('data-ico');
  });
}
