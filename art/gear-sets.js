// 第 2 段新套裝與主題武器的圖。放獨立一檔：icons.js／weapons.js 已經很長，這裡只加新東西，載入時登記進 GR／W。
// 防具用「半邊文字畫」：每列 8 個字元（左半邊），左右鏡射成 16 寬，再自動加輪廓；
// 同一套用同一組顏色，但 6 套的「形狀」各照魔物特性畫（鳥＝羽毛與爪、菇＝傘蓋與孢子、蛙＝眼睛與蹼、狼＝耳朵與獠牙），不是同一個模板換色。
import { mk, put, rect, outline, OL } from './core.js';
import { GR, g16 } from './icons.js';
import { W } from './weapons.js';
import { WEAPON_REF, drawBlade } from './weapon-ref.js';
const REF = Object.fromEntries(WEAPON_REF.dagger.map(r => [r.id, r]));

// 顏色代號：m 主色、d 暗、l 亮、t 配色、a 點綴、b 點綴二
const PAL = {   // 顏色沿用魔物原本的主色（咕咕綠、泡泡蛙青、跳跳菇紅、炎牙狼赭），靠形狀與配色區分，不另外亂換色相
  coo_g:    { m: '#6aa84f', d: '#3e7a34', l: '#8fd06a', t: '#f0eee8', a: '#e8a23c', b: '#2a1a10', f: '#c8522c' },   // 咕咕套：草綠＋白絨毛＋橘嘴＋赭紅尾羽
  coo_f:    { m: '#3e7a4a', d: '#254f30', l: '#62a870', t: '#f0eee8', a: '#d8a840', b: '#d8c890', f: '#8a5a2b' },   // 疾風套：深林綠＋金色風羽
  shroom_g: { m: '#d04a3a', d: '#962a22', l: '#ee7a64', t: '#f6f0e0', a: '#e8d8b0', b: '#c8b890' },                  // 菇菇套：紅傘白點＋米色菇柄
  shroom_f: { m: '#8a3a4a', d: '#5a2030', l: '#b8607a', t: '#f0d8e0', a: '#ffd24a', b: '#4a8a5a' },                  // 森菇套：暗紅傘＋金孢子＋青苔
  frog_g:   { m: '#3e9a96', d: '#256a6a', l: '#6ac8c0', t: '#bfe8ff', a: '#f0e8a0', b: '#ffffff' },                  // 泡泡套：蛙青＋米黃肚皮＋白泡泡
  wolf_f:   { m: '#b8502a', d: '#6e2a14', l: '#d8804c', t: '#e8dcc0', a: '#ff8a3c', b: '#ffd24a' }                   // 炎牙套：赭紅＋象牙獠牙＋火橘
};
// 圖形（上到下，垂直置中）。字元不在 PAL 裡＝透明
const ART = {
  coo_g: {
    hat: ['.....f.t', '....ff.t', '....fftt', '....mmml', '...mmlll', '..mmllll', '..mmmmmm', '.mmmmmmm', '.mmbmmmm', '.mmmmmmm', '..mmmmaa', '...mmmaa'],
    vest: ['.tf.ttf.', '.tmmmmmm', 'mmmltmmm', 'mmltltmm', 'mmmltmmm', 'mmltltmm', '.mmmtmmm', '.dmltltm', '..ddmmmm', '..tf.tf.'],
    gloves: ['..mm....', '.mmmm...', '.mlmmm..', '.mmmmm..', '.dmmmd..', 'tttttt..', 'tftftf..', '.f.f.f..'],
    boots: ['tf.mm...', 'tft.mm..', '.t.mmm..', '..mmm...', '.dmmm...', '.mmmmm..', 'a.a.a...', 'aaaaaa..']
  },
  coo_f: {
    hat: ['.t......', 'tt......', 'tbt.....', '.tbbmmm.', '..bmmmml', '..mmmlll', '.mmmllll', '.mmmmmmm', '.ddmmmmm', '..ddddd.'],
    vest: ['t.mmmm..', 'tbmllm..', 'tbmlllmt', 'ttmmllmt', '.tmmmmmt', '..dmmmmm', '..dmmmmm', '..ddmmmm', '...dmmmm', '...ddmmm'],
    gloves: ['..t.....', '.tbt....', '.tbmm...', '.mmmmm..', '.mlmmm..', '.mmmmm..', '.dmmmd..', '.ttttt..'],
    boots: ['.mmmm...', '.mlmm...', '.mmmm...', 'tdmmm...', 'tbmmm...', 'tbbmmm..', '.tbmmmm.', '..ddddd.', '..tt....']
  },
  shroom_g: {
    hat: ['....mmmm', '..mmmmtm', '.mmmtmmm', '.mmmmmmm', 'mmtmmmmm', 'mmmmmtmm', 'mmmmmmmm', 'ddddddmm', '.aaaaaaa', '..bbbbbb'],
    vest: ['..tmmmmm', '.mmmtmmt', 'mmmmmmmm', 'tmaaaaaa', '.maaabaa', '.maaaaaa', '.maabaaa', '.maaaaaa', '.mbaaaaa', '.dbbbbbb'],
    gloves: ['.mmmm...', 'mmtmmm..', 'mmmmmm..', 'mmmmmm..', '.mmmm...', 'aaaaaa..', 'aabaaa..', '.bbbb...'],
    boots: ['aaaaa...', 'aaaaa...', 'aabaa...', 'aaaaa...', 'abaaa...', 'mmmmmm..', 'mtmmtm..', 'mmmmmmm.', 'ddddddd.']
  },
  shroom_f: {
    hat: ['.....aaa', '....mmmm', '..mmmlmm', '.mmltmmm', '.mmmmmma', 'mmmmtmmm', 'mmmmmmmm', 'dmmmmmmm', 'ddddddbd', '.bdbdbdb', '..b.b.b.'],
    vest: ['b.mmmm..', 'bbmllmm.', 'bmmlmmmm', 'bbmmmmab', '.bmmmmmm', '.bbmmbmm', '..bmmmmm', '..bbmbmm', '...dddmd', '...ddddd'],
    gloves: ['.a.a....', '.mmmm...', '.mlmmm..', '.mmmmm..', '.mmmmm..', '.dmmmd..', '.bbbbb..', '.b.b.b..'],
    boots: ['.mmmm...', '.mlmm...', '.mmmm...', 'bmmmm...', 'bbmmm...', 'bbmmmm..', '.bmmmmm.', '.bbbbbbb', '..d.d.d.']
  },
  frog_g: {
    hat: ['.tttt...', 'ttbbtt..', 'ttbdtt..', '.tttt.mm', '..mmmmmm', '.mmmlmmm', '.mmlllmm', '.mmmmmmm', '.mmmmmmm', '.dddddmm', '..aaaaaa'],
    vest: ['.mmmmm..', '.mlmmm..', 'dmmmmmaa', 'dmmmmmaa', 'dmdmmaab', 'dmmmmaaa', '.mdmmaaa', '.mmmmaaa', '..mmmaaa', '..ddmmdd'],
    gloves: ['.mm.mm..', '.mm.mm..', '.mmmmmm.', '.mlmmmm.', '.mmmmmm.', '.dmmmmd.', '.dtttd..', '.tbtbt..'],
    boots: ['.mmmm...', '.mlmm...', '.mmmm...', '.mmmm...', 'dmmmmm..', 'mmmmmmm.', 'mmlmmmm.', 'dmmmmmm.', 'tdtdtdt.', '.t.t.t..']
  },
  wolf_f: {
    hat: ['d.......', 'dd......', 'dmd.....', 'dmmd....', 'dmmmmmmm', 'dmmmlmmm', '.mmmmmmm', '.mmaammm', '.mmmmmmm', '.mtmmtmm', '.mt.mt..'],
    vest: ['d.......', 'dd.mmm..', 'dmmmmmm.', 'dmmllmmt', 'mmmlmmmt', 'dmmmmmtt', 'mmdmmmmt', 'dmmmaamm', '.dmmaamm', '.dmmmmmm', '..dddddd'],
    gloves: ['..t.t.t.', '.mmmmmm.', '.mlmmmm.', '.mmmmmm.', '.mmmmmm.', '.dmmmmd.', '.dddddd.', '..dd.dd.'],
    boots: ['.dmmm...', '.dmlm...', '.dmmm...', '.dmmm...', 'dmmmmm..', 'dmmmmmm.', 'ddmmmmm.', 'ddddddd.', 'tt.tt.t.']
  }
};
const SLOT = { hat: 'hat', vest: 'vest', gloves: 'gloves', boots: 'boots' };
function draw(rows, pal) {
  const s = g16(), top = Math.floor((16 - rows.length) / 2);
  rows.forEach((r, j) => [...r].forEach((ch, i) => { const c = pal[ch]; if (!c) return; put(s, i, top + j, c); put(s, 15 - i, top + j, c); }));
  return outline(s, OL);
}
for (const [id, pieces] of Object.entries(ART)) for (const slot of Object.keys(SLOT)) GR[`${id}_${slot}`] = () => draw(pieces[slot], PAL[id]);

/* 主題武器（12 把）：外觀有屬性、數字沒有差別（SPEC-GEAR-LOOP §2.7，老師 2026-12-12：只留換色，不加屬性記號）。
   每把照「魔物＋武器種類」畫出不同的樣子：拿基本款換色，再用 sw() 蓋上這隻魔物的特徵（羽毛、菇傘、泡泡、獠牙）。 */
const recolor = (s, map) => { s.d = s.d.map(v => (v && map[v]) || v); return s; };
const ring = (s, cx, cy, c, hi) => { [[0, -1], [-1, 0], [1, 0], [0, 1]].forEach(([dx, dy]) => put(s, cx + dx, cy + dy, c)); put(s, cx - 1, cy - 1, hi); };
const clear = (s, x, y, w, h) => rect(s, x, y, w, h, null);
const feather = (s, x, y, c, c2) => { put(s, x, y, c); put(s, x + 1, y - 1, c); put(s, x + 1, y, c2); put(s, x + 2, y - 2, c); put(s, x + 2, y - 1, c2); };
const cap = (s, cx, cy, hw, c, dot, d) => { for (let j = 0; j < hw; j++) { const w = Math.round(hw * Math.sqrt(1 - (1 - j / hw) ** 2)); rect(s, cx - w, cy + j - hw + 1, 2 * w + 1, 1, j >= hw - 1 ? d : c); } [[-hw / 2, -hw / 2], [hw / 3, -hw / 3], [-1, 0]].forEach(([dx, dy]) => rect(s, Math.round(cx + dx), Math.round(cy + dy), 1, 1, dot)); };
function waveBlade(s, hx, hy, tx, ty, c1, c2, hilt) {   // 蛙的水刀：刀身像水波，左右搖擺
  const dx = tx - hx, dy = ty - hy, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, px = -uy, py = ux;
  for (let t = 5; t < L; t += .5) { const o = Math.sin(t * .6) * .9; put(s, hx + ux * t + px * o, hy + uy * t + py * o, c1); put(s, hx + ux * t + px * (o + 1), hy + uy * t + py * (o + 1), c2); }
  for (let t = 0; t < 4.5; t += .5) put(s, hx + ux * t, hy + uy * t, hilt);
  for (let o = -3; o <= 3; o += .5) put(s, hx + ux * 4.8 + px * o, hy + uy * 4.8 + py * o, '#e8b64c');
}
const SW = {
  /* 咕咕（木）：長弓插羽毛、雙刀像兩片羽毛 */
  coo_bow: () => { const s = recolor(W.bow(), { '#a8763c': '#c89a50', '#74491f': '#8a5a2b', '#e5533c': '#fff2c0', '#c0392b': '#f0c84a' }); feather(s, 6, 3, '#f0eee8', '#c8522c'); feather(s, 3, 26, '#f0eee8', '#c8522c'); return outline(s, OL); },
  coo_dagger: () => { const s = mk(28, 28); drawBlade(s, REF.leaf, 5, 24, 22, 5, { edge: '#fff4d0', body: '#d8f0b0', spine: '#8fc86a', guard: '#e8b64c', hilt: '#7a4a22' }); [[11, 16], [14, 12], [17, 9]].forEach(([x, y]) => put(s, x, y, '#4f8a3a')); feather(s, 2, 26, '#f0eee8', '#c8522c'); return outline(s, OL); },
  /* 跳跳菇（木）：法杖頂端是菇傘；連弩的槍托是一朵紅菇 */
  shroom_staff: () => { const s = W.staff(); clear(s, 15, 0, 13, 17); rect(s, 19, 8, 3, 4, '#e8d8b0'); cap(s, 21, 7, 6, '#d04a3a', '#f6f0e0', '#962a22'); rect(s, 16, 9, 3, 3, '#e8b64c'); [[25, 2], [16, 3]].forEach(([x, y]) => { put(s, x, y, '#ffd24a'); put(s, x + 1, y, '#ffe88a'); }); return outline(s, OL); },
  shroom_crossbow: () => { const s = W.crossbow(); recolor(s, { '#8a5a2b': '#e8d8b0', '#b0814a': '#f6ecd0', '#5a3a22': '#b8a070', '#6d4320': '#d04a3a' }); cap(s, 4, 11, 5, '#d04a3a', '#f6f0e0', '#962a22'); return outline(s, OL); },
  /* 泡泡蛙（水）：泡泡箭、水波刀、泡泡杖、蛙嘴連弩 */
  frog_bow: () => { const s = recolor(W.bow(), { '#a8763c': '#3e9a96', '#74491f': '#256a6a', '#e5533c': '#bfe8ff', '#c0392b': '#6ac8c0', '#f0f4f8': '#ffffff' }); ring(s, 25, 14, '#bfe8ff', '#ffffff'); ring(s, 21, 8, '#7fd8e8', '#ffffff'); put(s, 23, 20, '#bfe8ff'); return outline(s, OL); },
  frog_dagger: () => { const s = mk(28, 28); drawBlade(s, REF.kris, 5, 24, 22, 5, { edge: '#bfe8ff', body: '#7fcaf0', spine: '#3e86c8', guard: '#e8b64c', hilt: '#256a6a' }); ring(s, 24, 4, '#bfe8ff', '#ffffff'); return outline(s, OL); },
  frog_staff: () => { const s = W.staff(); recolor(s, { '#6a42e8': '#3e9ad8', '#8f6bff': '#9fe0f8', '#4a2bb0': '#2a6ab0', '#a8763c': '#3e9a96', '#74491f': '#256a6a' }); clear(s, 12, 0, 16, 5); clear(s, 25, 1, 3, 15); clear(s, 13, 1, 4, 14); ring(s, 26, 3, '#bfe8ff', '#ffffff'); ring(s, 14, 4, '#bfe8ff', '#ffffff'); ring(s, 26, 15, '#bfe8ff', '#ffffff'); return outline(s, OL); },
  frog_crossbow: () => { const s = recolor(W.crossbow(), { '#8a5a2b': '#3e9a96', '#b0814a': '#6ac8c0', '#5a3a22': '#256a6a', '#6d4320': '#256a6a', '#a8763c': '#6ac8c0', '#74491f': '#256a6a' }); [[4, 9], [8, 9]].forEach(([x, y]) => { rect(s, x, y, 2, 2, '#ffffff'); put(s, x + 1, y + 1, '#1a1209'); }); return outline(s, OL); },
  /* 炎牙狼（火）：骨白獠牙弓、炎牙刀、爪握火球杖、獠牙連弩 */
  wolf_bow: () => { const s = recolor(W.bow(), { '#a8763c': '#e8dcc0', '#74491f': '#b8a888', '#e5533c': '#ff8a3c', '#c0392b': '#e8601c', '#f0f4f8': '#ffd24a', '#cfd6dc': '#ffb04a', '#8d96a0': '#b8401a' }); [[4, 1], [5, 1], [4, 2], [4, 26], [5, 26], [4, 25]].forEach(([x, y]) => put(s, x, y, '#fffbe8')); return outline(s, OL); },
  wolf_dagger: () => { const s = mk(28, 28); drawBlade(s, REF.falchion, 5, 24, 21, 6, { edge: '#ffd24a', body: '#ff8a3c', spine: '#b8401a', guard: '#e8dcc0', hilt: '#5a2a1a' }); [[19, 4], [22, 6], [23, 9]].forEach(([x, y]) => { put(s, x, y, '#ffd24a'); put(s, x, y + 1, '#ff8a3c'); }); return outline(s, OL); },
  wolf_staff: () => { const s = recolor(W.staff(), { '#6a42e8': '#e8601c', '#8f6bff': '#ffa040', '#4a2bb0': '#9a2a10', '#f1e8ff': '#fff4d8', '#d9c8ff': '#ffd890', '#e6d9ff': '#ffe8b0', '#9d80ff': '#ff9a40', '#5a35c9': '#b8401a', '#a8763c': '#6e4a3a', '#74491f': '#3a2418' }); [[17, 5], [16, 8], [17, 11], [26, 11], [27, 8]].forEach(([x, y]) => { put(s, x, y, '#e8dcc0'); put(s, x - 1, y, '#e8dcc0'); }); [[20, 1], [22, 0], [24, 1]].forEach(([x, y]) => { put(s, x, y, '#ffd24a'); put(s, x, y + 1, '#ff8a3c'); }); return outline(s, OL); },
  wolf_crossbow: () => { const s = recolor(W.crossbow(), { '#8a5a2b': '#6a5a58', '#b0814a': '#a89a94', '#5a3a22': '#3a2e2c', '#6d4320': '#3a2e2c', '#a8763c': '#e8dcc0', '#74491f': '#b8a888', '#e3e9ef': '#ffb04a', '#8e9aa6': '#b8401a' }); [[18, 18], [20, 18], [18, 19], [20, 19]].forEach(([x, y]) => put(s, x, y, '#fffbe8')); return outline(s, OL); }
};
const KINDS = { coo: { bow: 'coo_bow', dagger: 'coo_dagger' }, shroom: { staff: 'shroom_staff', crossbow: 'shroom_crossbow' }, frog: { bow: 'frog_bow', dagger: 'frog_dagger', staff: 'frog_staff', crossbow: 'frog_crossbow' }, wolf: { bow: 'wolf_bow', dagger: 'wolf_dagger', staff: 'wolf_staff', crossbow: 'wolf_crossbow' } };
for (const [mk, kinds] of Object.entries(KINDS)) for (const [kind, fn] of Object.entries(kinds)) W[`${mk}_${kind}`] = SW[fn];
