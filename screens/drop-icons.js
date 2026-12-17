/* 魔物掉落物的圖案清單：每一項畫「最高品質」的樣子（框與發光用最高色），旁邊小字寫品質範圍。
   為什麼獨立一檔：圖鑑（wiki-mons）與委託板（board）都要畫同一種清單，各畫各的會對不上；
   只吃 core/gear/drop-list.js 算好的清單，掉落表改了這裡不用改。
   材料沒有專屬像素圖，用小點陣寶石（顏色跟著品質）；裝備、武器用 PX 的圖。 */
import { PX } from '../art/px.js';
import { COLOR_HEX } from '../data/mats.js';
import { ensureGlowCss } from '../art/gear-glow.js';
import { rangeText } from '../core/gear/drop-list.js';

const GEM = ['....oo....', '...ohho...', '..ohhmmo..', '.ohhmmmmo.', 'ohhmmmmmmo', 'ommmmmmmso', '.ommmmmso.', '..ommmso..', '...ommso..', '....ooo...'];
function gemCanvas(color, scale) {
  const pal = { o: '#1a1209', h: '#ffffff', m: color, s: '#00000055' };
  const c = document.createElement('canvas'); c.width = GEM[0].length * scale; c.height = GEM.length * scale;
  const g = c.getContext('2d');
  GEM.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(x * scale, y * scale, scale, scale); } }));
  return c;
}
/* 畫不出來（資料表新增了但還沒畫圖）就用 emoji 頂著，清單不能整個壞掉 */
function picture(it) {
  try {
    /* 材料有畫的用專屬圖（art/mats.js），新材料還沒畫就先用寶石頂著 */
    let c = null; try { c = PX.canvas(it.kind === 'mat' ? 'mat' : it.kind, it.k, 4, false); } catch (e) { /* 這個材料還沒有圖 */ }
    if (!c && it.kind === 'mat') c = gemCanvas(COLOR_HEX[it.hi] || COLOR_HEX.gray, 4);
    /* 轉成 <img>：圖鑑的詳細資料是用 HTML 字串組的，canvas 放進字串會變空白 */
    if (c) { const im = document.createElement('img'); im.src = c.toDataURL(); im.alt = it.name; return im; }
  } catch (e) { /* 沒有這張圖 */ }
  const s = document.createElement('span'); s.textContent = it.kind === 'weapon' ? '⚔' : it.kind === 'gear' ? '🛡' : '💎'; return s;
}

/**
 * @param {{ kind: 'mat'|'gear'|'weapon', k: string, name: string, lo: string, hi: string, count?: string }[]} items
 * @returns {HTMLElement}
 */
export function dropIcons(items, compact = false) {   // compact＝委託板窄欄用：格子小一點、不寫數量，免得把「狩獵」鈕擠出畫面
  const W = compact ? 58 : 76, B = compact ? 40 : 52, A = compact ? 30 : 42;
  ensureGlowCss();
  const root = document.createElement('div');
  root.setAttribute('data-drops', '');
  root.style.cssText = 'display:flex;flex-wrap:wrap;gap:' + (compact ? '6px 4px' : '10px 8px') + ';align-items:flex-start';
  items.forEach(it => {
    const hex = COLOR_HEX[it.hi] || COLOR_HEX.gray;
    const cell = document.createElement('div');
    cell.setAttribute('data-drop', it.k); cell.setAttribute('data-kind', it.kind === 'mat' ? 'mat' : 'gear');   // 材料 shroom_cap 與頭盔 shroom_cap 同名，要靠 kind 分
    cell.setAttribute('data-hi', it.hi);
    cell.style.cssText = `width:${W}px;display:flex;flex-direction:column;align-items:center;gap:1px;text-align:center`;
    const box = document.createElement('div');
    box.className = it.hi === 'gray' ? '' : `gl-${it.hi}`;
    box.style.cssText = `width:${B}px;height:${B}px;display:flex;align-items:center;justify-content:center;background:#14102a;border:3px solid ${hex};box-sizing:border-box`;
    const art = picture(it);
    art.style.cssText = `max-width:${A}px;max-height:${A}px;width:auto;height:auto;image-rendering:pixelated;position:relative;z-index:1`;
    box.appendChild(art);
    const name = document.createElement('div'); name.textContent = it.name; name.style.cssText = `font-size:${compact ? '.68rem' : '.78rem'};font-weight:800;line-height:1.2;overflow-wrap:anywhere`;
    const note = document.createElement('div'); note.setAttribute('data-range', ''); note.textContent = rangeText(it.lo, it.hi); note.style.cssText = `font-size:.72rem;font-weight:800;color:${hex}`;
    cell.append(box, name);
    if (it.count && !compact) { const c = document.createElement('div'); c.textContent = it.count; c.style.cssText = 'font-size:.7rem;opacity:.85'; cell.appendChild(c); }
    cell.appendChild(note);
    root.appendChild(cell);
  });
  return root;
}

/** drop-list.js 的清單轉成 dropIcons 吃的格式（材料在前，裝備依部位） */
export function dropItems(list) {
  return [
    ...list.mats.map(m => ({ kind: 'mat', k: m.id, name: m.name, lo: m.lo, hi: m.hi, count: `${m.min}～${m.max} 個` })),
    ...list.gear.map(g => ({ kind: g.kind, k: g.k, name: g.name, lo: g.lo, hi: g.hi }))
  ];
}
