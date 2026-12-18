/* 冒險者圖鑑（wiki.html）共用的小工具：樣式、卡片外框、像素圖的安全取法、取得管道的白話。
   為什麼獨立一檔：武器／裝備／魔物／區域各區塊都要同一種卡片與「沒開放只顯示名字」的規則，
   放在一起才不會各畫各的、漏掉某一區的未開放檢查。圖鑑不讀存檔、不登入，只讀 data/ 與 core/ 的純資料。 */
import { PX } from '../art/px.js';
import { COLOR_HEX, COLOR_NAME, MAT_INFO } from '../data/mats.js';
import { MONSTERS } from '../data/monsters.js';
import { MAIN_QUEST_ROWS } from '../data/quests.js';
import { SIDE_QUEST_ROWS } from '../data/side.js';
import { VILLAGE } from '../data/village.js';
import { stageOpen } from '../core/util/flags.js';

export const WIKI_CSS = `
body{margin:0;background:#0e0a1e;color:#f0eee8;font-family:system-ui,'Noto Sans TC',sans-serif;line-height:1.5}
.wk-wrap{max-width:1180px;margin:0 auto;padding:12px}
.wk-head{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin-bottom:10px}
.wk-head h1{margin:0;font-size:1.5rem}
.wk-search{flex:1 1 260px;max-width:460px;padding:10px 12px;font-size:1rem;color:#f0eee8;background:#141030;border:3px solid #6a5ab0;font-family:inherit}
.wk-tabs{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px}
.wk-sec{display:none}.wk-sec.on{display:block}
.wk-sec h2{margin:6px 0 10px;font-size:1.15rem;color:#ffd98a}
.wk-sec h3{margin:14px 0 8px;font-size:1rem;color:#e8c37a}
.wk-note{color:#b8b0a0;font-size:.9rem;margin:0 0 10px}
.wk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px}
.wk-tile{display:flex;flex-direction:column;align-items:center;gap:2px;font:inherit;color:inherit;cursor:pointer;text-align:center;min-width:0}
.wk-tile:hover,.wk-tile:focus-visible{outline:3px solid #e8b64c}
.wk-tile .wk-art{min-width:0;min-height:56px;font-size:2rem}
.wk-tile .wk-art canvas,.wk-tile .wk-art svg{max-width:56px;max-height:56px}
.wk-tile .wk-tname{font-weight:900;font-size:.88rem;line-height:1.25;overflow-wrap:anywhere}
.wk-tile .wk-uid{font-size:.66rem;max-width:100%;overflow-wrap:anywhere;color:#9ad0ff}
.wk-card{display:flex;flex-direction:column;gap:8px;font-size:.95rem}
.wk-modal{position:fixed;inset:0;background:rgba(5,3,14,.82);z-index:20;display:flex;align-items:center;justify-content:center;padding:12px}
.wk-modal .wk-win{position:relative;width:min(460px,100%);max-height:92vh;overflow:auto}
.wk-x{position:absolute;top:6px;right:8px;z-index:2;font:inherit;font-weight:900;font-size:1.1rem;color:#f0eee8;background:#3a3280;border:2px solid #0a0714;cursor:pointer;padding:0 8px}
.wk-tbl{border-collapse:collapse;width:100%;font-size:.88rem}
.wk-tbl th{color:#cfc8ee;text-align:left;font-weight:800;border-bottom:2px solid #3a3070;padding:1px 6px 1px 0}
.wk-tbl td{padding:1px 6px 1px 0;vertical-align:top}
.wk-bar{margin:0;text-align:center;background:#2c2562;border:2px solid #4a3f94;border-radius:10px;padding:3px 8px}
.wk-name{font-weight:900;font-size:1.3rem}
.wk-subbar{font-size:.85rem;font-weight:800;color:#cfc8ee;padding:1px 8px}
.wk-art{align-self:center;min-width:64px;min-height:64px;display:flex;align-items:center;justify-content:center;font-size:2.4rem}
.wk-art canvas,.wk-art svg{image-rendering:pixelated;max-width:150px;max-height:130px;width:auto;height:auto}
.wk-rows{display:grid;grid-template-columns:minmax(4.2em,34%) 1fr;gap:3px 10px;margin:0;align-items:baseline}
.wk-rows dt{text-align:right;font-weight:900;color:#7fd8e8}
.wk-rows dd{margin:0;color:#fff;overflow-wrap:anywhere}
.wk-box{display:inline-block;border:2px solid #6a5ab0;border-radius:6px;padding:0 8px;background:#0a0714}
.wk-uid{font-family:ui-monospace,monospace;font-size:.78rem;color:#9ad0ff;cursor:pointer}
.wk-uid:hover{color:#e8b64c}
.wk-tile[hidden],.wk-grid[hidden],.wk-sec h3[hidden]{display:none}
.wk-lock{opacity:.7}
.wk-lock .wk-name{color:#9a927f;font-size:1.05rem}
.wk-empty{color:#9a927f;padding:14px}
.wk-toast{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);background:#e8b64c;color:#2a1a00;font-weight:900;padding:6px 14px;z-index:30}
.wk-guide p,.wk-guide li{margin:4px 0}
.wk-keys kbd{background:#3a3280;border:2px solid #0a0714;padding:0 6px;font-family:inherit;font-weight:900}
`;

export const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const rarHex = c => COLOR_HEX[c] || COLOR_HEX.gray;
export const rarName = c => (COLOR_NAME[c] || '') + (COLOR_NAME[c] ? '色' : '');
export const ELEM_NAME = { wood: '木', water: '水', fire: '火', light: '光', dark: '暗', none: '無' };
export const matName = id => (MAT_INFO[id] ? MAT_INFO[id][0] : id);
/* 段號有字母（'2b'），不能拿數字比大小；一律問 stageOpen。沒寫 wip＝一開始就有 */
export const isOpen = wip => wip == null || stageOpen(wip);

/* 畫不出來就退回 emoji：資料表新增了東西卻還沒畫圖時，圖鑑不能整頁壞掉 */
export function pxArt(kind, key, scale, fallback) {
  try {
    const c = kind === 'building' ? PX.building(key, scale) : PX.canvas(kind, key, scale);
    if (c) return c;
  } catch (e) { /* 沒有這張圖 */ }
  const s = document.createElement('span'); s.textContent = fallback || '❔'; return s;
}

/* 材料、圖紙、稱號遊戲裡沒有專屬像素圖：用小點陣自己畫（只用調色盤色），顏色跟著稀有度 */
const GEM = ['....oo....', '...ohho...', '..ohhmmo..', '.ohhmmmmo.', 'ohhmmmmmmo', 'ommmmmmmso', '.ommmmmso.', '..ommmso..', '...ommso..', '....ooo...'];
const SCROLL = ['.ooooooooo.', 'owwwwwwwwwo', 'owwlllllwwo', 'owwwwwwwwwo', 'owwlllllwwo', 'owwwwwwwwwo', 'owwllllwwwo', 'owwwwwwwwwo', '.ooooooooo.'];
export function dotArt(rows, color, scale) {
  const pal = { o: '#1a1209', h: '#ffffff', m: color, s: '#00000055', w: '#f1e3b8', l: color };
  const c = document.createElement('canvas'); c.width = rows[0].length * scale; c.height = rows.length * scale;
  const g = c.getContext('2d');
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(x * scale, y * scale, scale, scale); } }));
  return c;
}
export const gemArt = color => dotArt(GEM, color, 5);
export const scrollArt = color => dotArt(SCROLL, color, 5);
export const badgeArt = tier => { const s = document.createElement('span'); s.innerHTML = PX.badge(tier, 5); return s; };

/* wip:true＝暫代內容（名字、數值都還沒定稿）：只給剪影和「？？？」，不放名字、不放資料；搜尋也搜不到（老師 2026-12-18） */
export const hidden = wip => wip === true;
export function mysteryCard(art) {
  const el = document.createElement('button'); el.type = 'button';
  el.className = 'px-panel in wk-tile wk-lock'; el.dataset.search = '';
  const a = document.createElement('div'); a.className = 'wk-art'; a.style.filter = 'grayscale(1) brightness(.35)'; a.appendChild(art());
  const n = document.createElement('div'); n.className = 'wk-tname'; n.textContent = '？？？';
  el.append(a, n); el.addEventListener('click', () => toast('還沒開放'));
  return el;
}

export function toast(msg) {
  const t = document.createElement('div'); t.className = 'wk-toast'; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 1400);
}
const copy = text => {
  const done = () => toast('已複製 ' + text);
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, () => toast(text));
  else toast(text);
};

/* 彈出框：點背景、✕、Esc 都能關。同時只開一個 */
function openModal(content) {
  const m = document.createElement('div'); m.className = 'wk-modal';
  const win = document.createElement('div'); win.className = 'px-panel wk-win';
  const x = document.createElement('button'); x.className = 'wk-x'; x.textContent = '✕'; x.setAttribute('aria-label', '關閉');
  const close = () => { m.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  x.addEventListener('click', close);
  m.addEventListener('click', e => { if (e.target === m) close(); });
  document.addEventListener('keydown', onKey);
  win.append(x, content); m.appendChild(win); document.body.appendChild(m); x.focus();
}
export const table = (heads, rows) => `<table class="wk-tbl"><tr>${heads.map(h => `<th>${h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;

/* 詳細資料（Terraria wiki 資訊框的樣子）。rows＝[標籤, HTML]（呼叫端負責 esc，值是 null 就略過） */
function detail({ uid, name, rarity, art, rows }) {
  const el = document.createElement('div'); el.className = 'wk-card';
  const col = rarity ? rarHex(rarity) : '#f0eee8';
  const all = rows.filter(r => r && r[1] != null && r[1] !== '');
  if (uid) all.push(['uid', `<span class="wk-uid" title="點一下複製">${esc(uid)}</span>`]);
  el.innerHTML = `<div class="wk-bar" style="margin-right:34px"><div class="wk-name" style="color:${col}">${esc(name)}</div></div><div class="wk-art"></div>
    <div class="wk-bar wk-subbar">屬性</div>
    <dl class="wk-rows">${all.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join('')}</dl>`;
  el.querySelector('.wk-art').appendChild(art());
  const u = el.querySelector('.wk-uid');
  if (u) u.addEventListener('click', () => copy(uid));
  return el;
}

/**
 * 列表上的小格子（圖＋名字＋uid），點了才開詳細資料。art 是函式：格子和彈出框各畫一張。
 * search 只放名字與 uid：沒開放的格子不放 uid，免得搜 uid 就洩漏
 */
export function card(o) {
  const el = document.createElement('button'); el.type = 'button';
  el.className = 'px-panel in wk-tile';
  el.dataset.search = (o.search || (o.name + ' ' + (o.uid || ''))).toLowerCase();
  el.innerHTML = `<div class="wk-art"></div><div class="wk-tname" style="color:${o.rarity ? rarHex(o.rarity) : '#f0eee8'}">${esc(o.name)}</div>${o.uid ? `<div class="wk-uid">${esc(o.uid)}</div>` : ''}`;
  el.querySelector('.wk-art').appendChild(o.art());
  el.addEventListener('click', () => openModal(detail(o)));
  return el;
}
export const box = t => `<span class="wk-box">${esc(t)}</span>`;
export const rarRow = c => c ? ['稀有度', `<b style="color:${rarHex(c)}">${rarName(c)}</b>`] : null;

/* 沒開放：只給鎖與名字，點了只說「還沒開放」，不放 uid、圖、數值、掉落 */
export function lockedCard(name) {
  const el = document.createElement('button'); el.type = 'button';
  el.className = 'px-panel in wk-tile wk-lock';
  el.dataset.search = String(name).toLowerCase();
  el.innerHTML = `<div class="wk-art">🔒</div><div class="wk-tname">${esc(name)}</div>`;
  el.addEventListener('click', () => toast('還沒開放'));
  return el;
}

/* 任務獎勵的任務名稱：任務所屬建築還沒開時不寫任務名，免得提早洩漏 */
const QUESTS = [...MAIN_QUEST_ROWS, ...SIDE_QUEST_ROWS];
function questLabel(id) {
  const q = QUESTS.find(x => x.id === id); if (!q) return '任務獎勵';
  const b = q.building && VILLAGE.buildings.find(x => x.id === q.building);
  return b && !isOpen(b.wip) ? '任務獎勵' : `任務獎勵：${esc(q.t || q.id)}`;
}

/* sources（data/items.js 反查出來的）轉成學生看得懂的句子 */
export function sourceText(s) {
  switch (s.type) {
    case 'drop': {
      const m = MONSTERS[s.mk]; const n = m ? esc(m.name) : esc(s.mk);
      return s.rare ? `${n}有機會掉落（很少見）` : `${n}掉落 ${s.range[0]}～${s.range[1]} 個`;
    }
    case 'shop': return `商店 ${s.price} 字元${s.perDay ? `，每天限 ${s.perDay} 個` : ''}`;
    case 'craft': return s.bp ? `打造：需要「${esc(matName(s.bp))}」` : '打造：不用圖紙';
    case 'quest': return questLabel(s.id);
    case 'mail': return '老師送的';
    case 'npc': return s.how ? esc(s.how) : '第一次進鐵匠鋪，鐵匠會送你';
    case 'achievement': return esc(s.how);
    default: return '';
  }
}

/* 「怎麼拿」一行：同一種管道合併（例：好幾隻魔物掉同一個材料），用「／」串起來 */
export function howText(sources, first = []) {
  const parts = [...first], names = [], rare = [];
  for (const s of sources) {
    if (s.type === 'drop') { const m = MONSTERS[s.mk]; (s.rare ? rare : names).push(esc(m ? m.name : s.mk)); }
    else if (s.type === 'craft') parts.push(s.bp ? `打造（${esc(matName(s.bp))}）` : '打造');
    else if (s.type === 'npc') parts.push(s.how ? '鐵匠鋪分解' : '鐵匠送的');
    else parts.push(sourceText(s));
  }
  if (names.length) parts.push(`${[...new Set(names)].join('、')}掉落`);
  if (rare.length) parts.push(`${[...new Set(rare)].join('、')}有機會掉（很少見）`);
  return [...new Set(parts.filter(Boolean))].join('／') || null;
}

export function section(title, note) {
  const sec = document.createElement('div');
  sec.innerHTML = `<h2>${esc(title)}</h2>${note ? `<p class="wk-note">${esc(note)}</p>` : ''}`;
  return sec;
}
export const grid = cards => { const g = document.createElement('div'); g.className = 'wk-grid'; cards.forEach(c => g.appendChild(c)); return g; };
