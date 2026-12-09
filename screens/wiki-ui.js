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
.wk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px}
.wk-card{display:flex;flex-direction:column;gap:6px;font-size:.92rem}
.wk-top{display:flex;gap:10px;align-items:center}
.wk-art{flex:none;min-width:56px;min-height:56px;display:flex;align-items:center;justify-content:center;background:#0a0714;border:2px solid #3a3070;font-size:2rem}
.wk-art canvas,.wk-art svg{image-rendering:pixelated;max-width:96px;max-height:96px}
.wk-name{font-weight:900;font-size:1.05rem}
.wk-uid{font-family:ui-monospace,monospace;font-size:.78rem;color:#9ad0ff;background:#0a0714;border:1px solid #3a3070;padding:0 6px;cursor:pointer;display:inline-block}
.wk-uid:hover{border-color:#e8b64c}
.wk-line{margin:0}
.wk-line b{color:#ffd98a}
.wk-src{margin:0;padding-left:1.1em;color:#d8d2c0}
.wk-lock{opacity:.7}
.wk-lock .wk-name{color:#9a927f}
.wk-empty{color:#9a927f;padding:14px}
.wk-toast{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);background:#e8b64c;color:#2a1a00;font-weight:900;padding:6px 14px;z-index:9}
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

export function toast(msg) {
  const t = document.createElement('div'); t.className = 'wk-toast'; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), 1400);
}
const copy = text => {
  const done = () => toast('已複製 ' + text);
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, () => toast(text));
  else toast(text);
};

/**
 * 一張卡片。lines＝HTML 字串陣列（呼叫端負責 esc）；sources＝取得管道白話陣列。
 * search 只放名字與 uid：沒開放的卡片不放 uid，免得搜 uid 就洩漏
 */
export function card({ uid, name, rarity, art, lines = [], sources = [], search }) {
  const el = document.createElement('div');
  el.className = 'px-panel in wk-card';
  el.dataset.search = (search || (name + ' ' + (uid || ''))).toLowerCase();
  const col = rarity ? rarHex(rarity) : '#f0eee8';
  el.innerHTML = `<div class="wk-top"><div class="wk-art"></div><div><div class="wk-name" style="color:${col}">${esc(name)}</div>
    ${rarity ? `<span class="px-chip" style="color:${col}">${rarName(rarity)}</span> ` : ''}
    ${uid ? `<span class="wk-uid" title="點一下複製">${esc(uid)}</span>` : ''}</div></div>
    ${lines.map(l => `<p class="wk-line">${l}</p>`).join('')}
    ${sources.length ? `<div class="wk-line"><b>怎麼拿到</b><ul class="wk-src">${sources.map(s => `<li>${s}</li>`).join('')}</ul></div>` : ''}`;
  el.querySelector('.wk-art').appendChild(art);
  const u = el.querySelector('.wk-uid');
  if (u) u.addEventListener('click', () => copy(uid));
  return el;
}

/* 沒開放：只給名字與「還沒開放」，不放 uid、圖、數值、掉落 */
export function lockedCard(name, hint) {
  const el = document.createElement('div');
  el.className = 'px-panel in wk-card wk-lock';
  el.dataset.search = String(name).toLowerCase();
  el.innerHTML = `<div class="wk-top"><div class="wk-art">🔒</div><div><div class="wk-name">🔒 ${esc(name)}</div></div></div>
    <p class="wk-line">還沒開放${hint ? '（' + esc(hint) + '）' : ''}</p>`;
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
    case 'npc': return '第一次進鐵匠鋪，鐵匠會送你';
    case 'achievement': return esc(s.how);
    default: return '';
  }
}

export function section(title, note) {
  const sec = document.createElement('div');
  sec.innerHTML = `<h2>${esc(title)}</h2>${note ? `<p class="wk-note">${esc(note)}</p>` : ''}`;
  return sec;
}
export const grid = cards => { const g = document.createElement('div'); g.className = 'wk-grid'; cards.forEach(c => g.appendChild(c)); return g; };
