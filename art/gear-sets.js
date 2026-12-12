// 第 2 段新套裝與主題武器的圖。放獨立一檔：icons.js／weapons.js 已經很長，這裡只加新東西，載入時登記進 GR／W。
// 防具用「半邊文字畫」：每列 8 個字元（左半邊），左右鏡射成 16 寬，再自動加輪廓；
// 同一套用同一組顏色，但 6 套的「形狀」各照魔物特性畫（鳥＝羽毛與爪、菇＝傘蓋與孢子、蛙＝眼睛與蹼、狼＝耳朵與獠牙），不是同一個模板換色。
import { mk, put, rect, line, tline, outline, OL } from './core.js';
import { GR, g16 } from './icons.js';
import { W } from './weapons.js';
import { disc } from './core.js';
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
    hat: ['.....f.f', '....ffff', '....ffff', '...mmmmm', '..mmlllm', '.mmlllmm', '.mmmmmmm', 'tmmmmmmm', 'ttmmmmmm', '.tmddddd', '..t.aaaa', '.....aaa'],
    vest: ['.tf.ttf.', '.tmmmmmm', 'mmmltmmm', 'mmltltmm', 'mmmltmmm', 'mmltltmm', '.mmmtmmm', '.dmltltm', '..ddmmmm', '..tf.tf.'],
    gloves: ['..mm....', '.mmmm...', '.mlmmm..', '.mmmmm..', '.dmmmd..', 'tttttt..', 'tftftf..', '.f.f.f..'],
    boots: ['tf.mm...', 'tft.mm..', '.t.mmm..', '..mmm...', '.dmmm...', '.mmmmm..', 'a.a.a...', 'aaaaaa..']
  },
  coo_f: {
    hat: ['.....mmm', '...mmmml', '..mmmlll', '.mmmllll', '.mmmmmmm', 'tmmbbbbb', 'ttdbbbbb', 'tbtddmmm', '.tb..ddd', '..t.....'],
    vest: ['.tmmmmmm', 'ttmmllmm', 'tbtmmmmm', 'tbtlllmm', '.tmmllmm', '..dmmmmm', '..dmmmmm', '..ddmmmm', '...dmmmm', '...ddmmm'],
    gloves: ['.mmmm...', '.mlmmm..', '.mmmmm..', '.mmmmm..', '.dmmmd..', '.ttttt..', '.tbtbt..', '..t.t...'],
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

/* ── 弓、弩、杖：照 WEAPON-REF 的樣子畫（short／recurve／composite；hand／twin／arbalest；scepter／wand／orb）── */
const poly = (s, pts, c1, c2, th = 1) => { for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < th; k++) { line(s, pts[i][0] + k, pts[i][1], pts[i + 1][0] + k, pts[i + 1][1], k ? c2 : c1); } };
const arc = (f, n = 24) => Array.from({ length: n + 1 }, (_, i) => f(-1 + 2 * i / n));   // t：-1（上端）→ 1（下端）
function bowFrame(s, ptsFn, c1, c2, th, strX, arrow) {
  const pts = arc(ptsFn); poly(s, pts, c1, c2, th);
  line(s, pts[0][0] + th, pts[0][1], pts[pts.length - 1][0] + th, pts[pts.length - 1][1], '#efe6c8');
  if (arrow) { line(s, strX, 14, 26, 14, '#e3e9ef'); line(s, strX, 15, 25, 15, '#8e9aa6'); [[26, 14], [27, 14], [26, 13], [26, 15]].forEach(([x, y]) => put(s, x, y, arrow.tip)); rect(s, strX + 4, 12, 3, 5, arrow.fl); }
}

function xbow(s, o) {
  rect(s, o.sx, o.sy, o.sl, o.sh, o.stock); rect(s, o.sx, o.sy, o.sl, 1, o.stockHi); rect(s, o.sx, o.sy + o.sh - 1, o.sl, 1, o.stockLo);
  const px = o.sx + o.sl - 1;
  for (let t = -1; t <= 1.001; t += .05) { const y = o.cy + t * o.pr, x = px + 2 + Math.round(o.pb * (1 - t * t)) * -1 + o.pb; put(s, x, y, o.prod); put(s, x + 1, y, o.prodLo); }
  const tipX = px + 2 + o.pb, ty0 = o.cy - o.pr, ty1 = o.cy + o.pr;
  line(s, tipX, ty0, px - 1, o.cy, '#efe6c8'); line(s, tipX, ty1, px - 1, o.cy, '#efe6c8');
  o.bolts.forEach(y => { line(s, o.sx + 3, y, 26, y, '#e3e9ef'); line(s, o.sx + 3, y + 1, 26, y + 1, '#8e9aa6'); put(s, 27, y, '#f0f4f8'); put(s, 26, y - 1, '#e8b64c'); put(s, 26, y + 1, '#e8b64c'); });
}
const SW = {
  /* 咕咕（木）：長弓插羽毛、雙刀像兩片羽毛 */
  coo_bow: () => { const s = mk(28, 28); bowFrame(s, t => [14 - 8 * t * t + 2, 14 + 11 * t], '#c89a50', '#8a5a2b', 2, 8, { tip: '#f0f4f8', fl: '#f0eee8' }); feather(s, 9, 3, '#f0eee8', '#c8522c'); feather(s, 9, 25, '#f0eee8', '#c8522c'); rect(s, 13, 12, 3, 5, '#6aa84f'); return outline(s, OL); },
  coo_dagger: () => { const s = mk(28, 28); drawBlade(s, REF.leaf, 5, 24, 22, 5, { edge: '#fff4d0', body: '#d8f0b0', spine: '#8fc86a', guard: '#e8b64c', hilt: '#7a4a22' }); [[11, 16], [14, 12], [17, 9]].forEach(([x, y]) => put(s, x, y, '#4f8a3a')); feather(s, 2, 26, '#f0eee8', '#c8522c'); return outline(s, OL); },
  /* 跳跳菇（木）：法杖頂端是菇傘；連弩的槍托是一朵紅菇 */
  shroom_staff: () => { const s = mk(28, 28); tline(s, 6, 24, 17, 13, '#a8763c', '#74491f'); rect(s, 16, 12, 3, 2, '#e8b64c'); rect(s, 20, 9, 3, 4, '#e8d8b0'); cap(s, 21, 8, 6, '#d04a3a', '#f6f0e0', '#962a22'); [[25, 3], [15, 5]].forEach(([x, y]) => { put(s, x, y, '#ffd24a'); put(s, x + 1, y, '#ffe88a'); }); return outline(s, OL); },
  shroom_crossbow: () => { const s = mk(28, 28); xbow(s, { sx: 5, sy: 13, sl: 10, sh: 4, stock: '#e8d8b0', stockHi: '#f6ecd0', stockLo: '#b8a070', cy: 14, pr: 7, pb: 3, prod: '#a8763c', prodLo: '#74491f', bolts: [14] }); cap(s, 7, 12, 4, '#d04a3a', '#f6f0e0', '#962a22'); rect(s, 11, 17, 2, 3, '#b8a070'); return outline(s, OL); },
  /* 泡泡蛙（水）：泡泡箭、水波刀、泡泡杖、蛙嘴連弩 */
  frog_bow: () => { const s = mk(28, 28); bowFrame(s, t => [12 - 8 * t * t + 7 * Math.pow(Math.max(0, Math.abs(t) - .62) / .38, 2), 14 + 13 * t], '#3e9a96', '#256a6a', 2, 5, { tip: '#bfe8ff', fl: '#6ac8c0' }); ring(s, 25, 14, '#bfe8ff', '#ffffff'); ring(s, 20, 7, '#7fd8e8', '#ffffff'); put(s, 22, 21, '#bfe8ff'); return outline(s, OL); },
  frog_dagger: () => { const s = mk(28, 28); drawBlade(s, REF.kris, 5, 24, 22, 5, { edge: '#bfe8ff', body: '#7fcaf0', spine: '#3e86c8', guard: '#e8b64c', hilt: '#256a6a' }); ring(s, 24, 4, '#bfe8ff', '#ffffff'); return outline(s, OL); },
  frog_staff: () => { const s = mk(28, 28); tline(s, 9, 22, 19, 11, '#3e9a96', '#256a6a'); rect(s, 18, 10, 3, 2, '#e8b64c'); ring(s, 22, 7, '#9fe0f8', '#ffffff'); ring(s, 25, 4, '#bfe8ff', '#ffffff'); ring(s, 19, 5, '#7fd8e8', '#ffffff'); put(s, 22, 7, '#3e9ad8'); return outline(s, OL); },
  frog_crossbow: () => { const s = mk(28, 28); xbow(s, { sx: 2, sy: 11, sl: 17, sh: 9, stock: '#3e9a96', stockHi: '#6ac8c0', stockLo: '#256a6a', cy: 15, pr: 12, pb: 5, prod: '#6ac8c0', prodLo: '#256a6a', bolts: [13, 17] }); [[3, 8], [8, 8]].forEach(([x, y]) => { rect(s, x, y, 3, 3, '#ffffff'); put(s, x + 1, y + 1, '#1a1209'); }); ring(s, 25, 7, '#bfe8ff', '#ffffff'); return outline(s, OL); },
  /* 炎牙狼（火）：骨白獠牙弓、炎牙刀、爪握火球杖、獠牙連弩 */
  wolf_bow: () => { const s = mk(28, 28); bowFrame(s, t => [13 - 6 * t * t - 3 * Math.pow(Math.max(0, Math.abs(t) - .6) / .4, 2), 14 + 10 * t], '#e8dcc0', '#b8a888', 3, 6, { tip: '#ffd24a', fl: '#ff8a3c' }); [0, 5, 10, 15, 20].forEach(i => { const y = 7 + i * .5 * 1.6; put(s, 11, Math.round(y), '#6e2a14'); }); rect(s, 4, 2, 2, 2, '#fffbe8'); rect(s, 4, 24, 2, 2, '#fffbe8'); return outline(s, OL); },
  wolf_dagger: () => { const s = mk(28, 28); drawBlade(s, REF.falchion, 5, 24, 21, 6, { edge: '#ffd24a', body: '#ff8a3c', spine: '#b8401a', guard: '#e8dcc0', hilt: '#5a2a1a' }); [[19, 4], [22, 6], [23, 9]].forEach(([x, y]) => { put(s, x, y, '#ffd24a'); put(s, x, y + 1, '#ff8a3c'); }); return outline(s, OL); },
  wolf_staff: () => { const s = mk(28, 28); tline(s, 3, 26, 15, 14, '#6e4a3a', '#3a2418'); rect(s, 14, 13, 3, 2, '#e8dcc0'); disc(s, 21, 8, 5, '#9a2a10'); disc(s, 21, 8, 4, '#e8601c'); disc(s, 21, 8, 2, '#ffa040'); put(s, 20, 7, '#fff4d8'); poly(s, [[16, 14], [15, 10], [15, 6], [17, 3]], '#e8dcc0', '#b8a888', 1); poly(s, [[17, 15], [22, 15], [26, 12], [27, 8]], '#e8dcc0', '#b8a888', 1); poly(s, [[18, 3], [21, 2]], '#e8dcc0', '#b8a888', 1); [[21, 0], [23, 1], [19, 1]].forEach(([x, y]) => { put(s, x, y, '#ffd24a'); put(s, x, y + 1, '#ff8a3c'); }); return outline(s, OL); },
  wolf_crossbow: () => { const s = mk(28, 28); xbow(s, { sx: 1, sy: 12, sl: 16, sh: 6, stock: '#6a5a58', stockHi: '#a89a94', stockLo: '#3a2e2c', cy: 15, pr: 13, pb: 6, prod: '#9aa6b2', prodLo: '#4a5560', bolts: [14] }); [[6, 12], [11, 12]].forEach(([x, y]) => rect(s, x, y, 1, 6, '#3a2e2c')); [[17, 18], [19, 18]].forEach(([x, y]) => { put(s, x, y, '#fffbe8'); put(s, x, y + 1, '#e8dcc0'); }); ring(s, 24, 21, '#9aa6b2', '#e8e8f0'); return outline(s, OL); },
};
const KINDS = { coo: { bow: 'coo_bow', dagger: 'coo_dagger' }, shroom: { staff: 'shroom_staff', crossbow: 'shroom_crossbow' }, frog: { bow: 'frog_bow', dagger: 'frog_dagger', staff: 'frog_staff', crossbow: 'frog_crossbow' }, wolf: { bow: 'wolf_bow', dagger: 'wolf_dagger', staff: 'wolf_staff', crossbow: 'wolf_crossbow' } };
for (const [mk, kinds] of Object.entries(KINDS)) for (const [kind, fn] of Object.entries(kinds)) W[`${mk}_${kind}`] = SW[fn];
/* 已上線的 7 件裝備不能改鍵（存檔裡的 k；cleanGear 不認得的鍵會整件丟掉），所以讓舊鍵的圖直接用新畫的圖。
   對照表另見 docs/research/GEAR-KEY-MAP.md。 */
const OLD_KEYS = { coo_hat: 'coo_g_hat', coo_gloves: 'coo_g_gloves', shroom_cap: 'shroom_g_hat', frog_vest: 'frog_g_vest', frog_boots: 'frog_g_boots', wolf_mail: 'wolf_f_vest' };
for (const [oldK, newK] of Object.entries(OLD_KEYS)) GR[oldK] = GR[newK];
W.flame_dagger = W.wolf_dagger;
