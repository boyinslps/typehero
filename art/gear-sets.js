// 第 2 段新套裝與主題武器的圖。放獨立一檔：icons.js／weapons.js 已經很長，這裡只加新東西，載入時登記進 GR／W。
import { put, rect, line, outline, OL, lt, dk, disc } from './core.js';
import { GR, g16, capIcon, vestIcon, glovesIcon, bootsIcon } from './icons.js';
import { W } from './weapons.js';

/* 一套的色彩：main 主色、trim 配色、acc 點綴；每套只靠這三個顏色與一個小記號（mark）區分，
   這樣 6 套長得像一家人，又一眼分得出來（UI-ART-SPEC §7：只用調色盤、要有輪廓）。 */
const SETS = {
  coo_g: { main: '#6aa84f', trim: '#f0eee8', acc: '#f0eee8' },     // 咕咕套：草綠＋羽毛白
  coo_f: { main: '#4fae8a', trim: '#cfeedd', acc: '#ffffff' },     // 疾風套：青綠＋風的白色弧線
  shroom_g: { main: '#c0392b', trim: '#f0eee8', acc: '#f0eee8' },  // 菇菇套：紅帽白點
  shroom_f: { main: '#8a4a9a', trim: '#e8d0f0', acc: '#ffd24a' },  // 森菇套：紫菇＋金孢子
  frog_g: { main: '#3e9a96', trim: '#bfe8ff', acc: '#bfe8ff' },    // 泡泡套：青藍＋泡泡
  wolf_f: { main: '#b8502a', trim: '#c8a070', acc: '#ff8a3c' }     // 炎牙套：赭紅＋獠牙＋火
};
const marks = {
  coo_g: s => { rect(s, 8, 1, 1, 3, '#f0eee8'); put(s, 7, 2, '#d8d4c8'); put(s, 9, 2, '#d8d4c8'); },
  coo_f: s => { line(s, 8, 1, 12, 3, '#ffffff'); line(s, 8, 2, 11, 4, '#cfeedd'); put(s, 12, 3, '#ffffff'); }
};

function build(id) {
  const c = SETS[id], mark = marks[id] || (() => {});
  const icons = {};
  icons.hat = () => { const s = capIcon(c.main, dk(c.main, .35)); mark(s); return outline(s, OL); };
  icons.vest = () => { const s = vestIcon(c.main); if (id === 'coo_f') { line(s, 5, 7, 10, 9, c.acc); line(s, 5, 10, 10, 12, c.trim); } else { [[5, 7], [9, 8], [6, 10], [10, 11]].forEach(([x, y]) => put(s, x, y, c.acc)); } return outline(s, OL); };
  icons.gloves = () => { const s = glovesIcon(c.main); [[2, 12], [9, 12]].forEach(([x, y]) => { rect(s, x, y, 5, 1, c.trim); put(s, x + 1, y + 1, c.trim); put(s, x + 3, y + 1, c.trim); }); return outline(s, OL); };
  icons.boots = () => { const s = bootsIcon(c.main); [[3, 6], [10, 6]].forEach(([x, y]) => { put(s, x, y, c.acc); put(s, x + 1, y, c.acc); }); if (id === 'coo_f') { [[2, 13], [9, 13]].forEach(([x, y]) => { put(s, x - 1, y, c.trim); put(s, x - 2, y - 1, c.trim); }); } return outline(s, OL); };
  return icons;
}
for (const id of ['coo_g', 'coo_f']) { const I = build(id); GR[id + '_hat'] = I.hat; GR[id + '_vest'] = I.vest; GR[id + '_gloves'] = I.gloves; GR[id + '_boots'] = I.boots; }

/* 主題武器：外觀有屬性、數字沒有差別（SPEC-GEAR-LOOP §2.7）。拿基本款換色，再在左上角加一個屬性記號 */
const ELEM = {
  wood: { map: { '#e3e9ef': '#b8e0a0', '#8e9aa6': '#5a9a46', '#cfd6dc': '#b8e0a0', '#8d96a0': '#5a9a46', '#6a42e8': '#4f9a3a', '#8f6bff': '#9fdc7a', '#4a2bb0': '#2e6a24', '#f1e8ff': '#effbe0', '#d9c8ff': '#cdeeb0', '#e6d9ff': '#dff5c8', '#9d80ff': '#7cc05a', '#5a35c9': '#3e7a2e' }, acc: '#6aa84f', mark: (s) => { put(s, 2, 2, '#6aa84f'); put(s, 3, 1, '#6aa84f'); put(s, 3, 2, '#8fd06a'); put(s, 1, 3, '#4a7a34'); put(s, 2, 3, '#6aa84f'); } },
  water: { map: { '#e3e9ef': '#bfe8ff', '#8e9aa6': '#3e86c8', '#cfd6dc': '#bfe8ff', '#8d96a0': '#3e86c8', '#a8763c': '#4a86c4', '#74491f': '#2e5a8c', '#6a42e8': '#3e9ad8', '#8f6bff': '#7fcaf0', '#4a2bb0': '#2a6ab0' }, mark: (s) => { put(s, 2, 1, '#bfe8ff'); put(s, 2, 2, '#7fcaf0'); put(s, 1, 3, '#7fcaf0'); put(s, 2, 3, '#7fcaf0'); put(s, 3, 3, '#7fcaf0'); } },
  fire: { map: { '#e3e9ef': '#ffb04a', '#8e9aa6': '#b8401a', '#cfd6dc': '#ffb04a', '#8d96a0': '#b8401a', '#6a42e8': '#e8601c', '#8f6bff': '#ffa040', '#4a2bb0': '#9a2a10' }, mark: (s) => { put(s, 2, 1, '#ffd24a'); put(s, 1, 2, '#ff8a3c'); put(s, 2, 2, '#ffd24a'); put(s, 3, 2, '#ff8a3c'); put(s, 2, 3, '#e8601c'); } }
};
export function elemWeapon(kind, elem) {
  const e = ELEM[elem], s = W[kind]();
  s.d = s.d.map(v => (v && e.map[v]) || v);
  e.mark(s); return s;
}
for (const el of ['wood']) for (const k of ['bow', 'dagger', 'staff', 'crossbow']) W[`${el}_${k}`] = () => elemWeapon(k, el);
