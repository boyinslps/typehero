// 獵人、勇者造型（舊世界／新世界角色），以及把小圖蓋到大圖上的 stamp
import { mk, put, rect, line, tline, disc, tri, outline, tint, OL, lt, poly, sdisc, sell, dk } from './core.js';

function hunter() {
  const s = mk(26, 32);
  tline(s, 21, 29, 21, 8, '#a8763c', '#74491f'); disc(s, 22, 6, 3, '#6a42e8'); put(s, 21, 5, '#e6d9ff'); put(s, 22, 4, '#b79bff');
  for (let y = 15; y <= 27; y++) { const hw = 5 + Math.round((y - 15) * .35); rect(s, 11 - hw, y, hw * 2 + 1, 1, '#2f7a78'); rect(s, 11 - hw, y, 2, 1, '#3e9a96'); rect(s, 11 + hw - 1, y, 2, 1, '#215a58'); }
  disc(s, 11, 9, 7, '#2f7a78'); disc(s, 11, 9, 6, '#3e9a96');
  rect(s, 7, 6, 9, 7, '#2f7a78'); rect(s, 8, 7, 7, 6, '#f2c7a0'); rect(s, 8, 7, 7, 1, '#e0ae84');
  rect(s, 9, 9, 2, 2, '#2a1b10'); rect(s, 13, 9, 2, 2, '#2a1b10'); put(s, 9, 9, '#fff'); put(s, 13, 9, '#fff'); rect(s, 11, 12, 2, 1, '#c8836a');
  rect(s, 5, 20, 13, 2, '#7a4a22'); rect(s, 10, 20, 3, 2, '#e8b64c');
  rect(s, 18, 19, 4, 3, '#f2c7a0');
  rect(s, 7, 28, 4, 3, '#5a3a22'); rect(s, 13, 28, 4, 3, '#5a3a22'); rect(s, 7, 28, 4, 1, '#7a4a22'); rect(s, 13, 28, 4, 1, '#7a4a22');
  outline(s, OL); return s;
}

function hero(look) {
  const L = Object.assign({ skin: '#f2c7a0', hair: '#5a3a22', style: 'short', helm: 'none', armor: '#4a8fb8', trim: '#e8b64c', cape: null, weapon: 'staff', boots: '#5a3a22' }, look);
  const s = mk(26, 30), cx = 11, pants = dk(L.armor, .4);
  rect(s, cx - 5, 23, 4, 4, pants); rect(s, cx + 1, 23, 4, 4, pants);
  rect(s, cx - 5, 27, 4, 3, L.boots); rect(s, cx + 1, 27, 4, 3, L.boots); rect(s, cx - 5, 27, 4, 1, lt(L.boots, .25)); rect(s, cx + 1, 27, 4, 1, lt(L.boots, .25));
  rect(s, cx - 5, 13, 11, 10, L.armor); rect(s, cx - 5, 13, 3, 10, lt(L.armor, .2)); rect(s, cx + 3, 13, 3, 10, dk(L.armor, .2));
  rect(s, cx - 5, 21, 11, 1, L.trim);
  rect(s, cx - 7, 13, 3, 3, lt(L.armor, .15)); rect(s, cx + 5, 13, 3, 3, dk(L.armor, .1)); rect(s, cx - 7, 13, 3, 1, L.trim); rect(s, cx + 5, 13, 3, 1, L.trim);
  rect(s, cx - 7, 16, 2, 6, dk(L.armor, .1)); rect(s, cx + 6, 16, 2, 6, dk(L.armor, .2));
  rect(s, cx - 7, 22, 2, 2, L.hands || L.skin); rect(s, cx + 6, 22, 2, 2, L.hands || L.skin);
  if (L.cape) {
    rect(s, cx - 5, 14, 11, 13, L.cape); rect(s, cx - 5, 14, 2, 13, lt(L.cape, .2)); rect(s, cx + 4, 14, 2, 13, dk(L.cape, .25));
    rect(s, cx - 5, 26, 11, 1, L.trim); line(s, cx, 15, cx, 25, dk(L.cape, .2));
  }
  rect(s, cx - 1, 11, 3, 3, L.skin);
  if (L.style === 'long') rect(s, cx - 5, 9, 11, 8, L.hair);
  if (L.style === 'pony') { rect(s, cx - 1, 11, 3, 9, L.hair); rect(s, cx - 1, 11, 3, 1, L.trim); }
  sdisc(s, cx, 7, 5, L.hair);
  put(s, cx - 6, 8, L.skin); put(s, cx + 6, 8, L.skin);
  if (L.style === 'spiky') { tri(s, cx - 3, 0, 4, 1, L.hair); tri(s, cx, -1, 3, 1, L.hair); tri(s, cx + 3, 0, 4, 1, L.hair); }
  if (L.style === 'bun') sdisc(s, cx, 1, 2, L.hair);
  if (L.helm === 'hood') { sdisc(s, cx, 7, 6, L.armor); rect(s, cx - 6, 9, 13, 4, L.armor); rect(s, cx - 6, 12, 13, 1, L.trim); }
  if (L.helm === 'helm' || L.helm === 'horn') {
    sell(s, cx, 6, 6, 5, '#aeb8c4'); rect(s, cx, 1, 1, 10, L.trim); rect(s, cx - 6, 10, 13, 2, '#8e9aa6'); rect(s, cx - 6, 10, 13, 1, '#c8d0da');
  }
  /* 打造的頭盔（nw-data.js GEAR_DEFS）：helmC＝主色、helmTrim＝花邊（強化越高越亮） */
  if (L.helm === 'cloth' || L.helm === 'coo') {
    const c = L.helmC || '#a08a6a';
    sdisc(s, cx, 5, 5, c); rect(s, cx - 6, 8, 13, 2, dk(c, .22)); rect(s, cx - 6, 8, 13, 1, lt(c, .12)); rect(s, cx - 6, 9, 13, 1, L.helmTrim || dk(c, .35));
    if (L.helm === 'coo') { rect(s, cx, 0, 1, 3, '#f0eee8'); put(s, cx - 1, 1, '#d8d4c8'); put(s, cx + 1, 1, '#d8d4c8'); put(s, cx - 1, 2, '#f0eee8'); put(s, cx + 1, 2, '#f0eee8'); }
  }
  if (L.helm === 'shroom') {
    const c = L.helmC || '#c0392b';
    sdisc(s, cx, 5, 6, c); rect(s, cx - 7, 8, 15, 2, dk(c, .25)); rect(s, cx - 7, 8, 15, 1, lt(c, .1)); rect(s, cx - 7, 9, 15, 1, L.helmTrim || dk(c, .4));
    [[cx - 3, 3], [cx + 2, 2], [cx + 4, 5], [cx - 1, 5]].forEach(([x, y]) => rect(s, x, y, 2, 2, '#f0eee8'));
  }
  if (L.helm === 'horn') { line(s, cx - 6, 6, cx - 9, 1, '#f4efe0'); line(s, cx - 6, 5, cx - 8, 1, '#d8d0bc'); line(s, cx + 6, 6, cx + 9, 1, '#f4efe0'); line(s, cx + 6, 5, cx + 8, 1, '#d8d0bc'); }
  const wood = '#a8763c', steel = '#dfe6ec';
  if (L.weapon === 'staff') { tline(s, cx + 9, 28, cx + 9, 6, wood, '#74491f'); disc(s, cx + 9, 4, 3, '#6a42e8'); put(s, cx + 8, 3, '#e6d9ff'); }
  if (L.weapon === 'bow') {
    for (let a = -62; a <= 62; a += 3) { const t = a * Math.PI / 180; put(s, cx + 3 + 11 * Math.cos(t), 17 + 11 * Math.sin(t), wood); put(s, cx + 4 + 11 * Math.cos(t), 17 + 11 * Math.sin(t), '#74491f'); }
    line(s, cx + 8, 8, cx + 8, 26, '#efe6c8');
  }
  if (L.weapon === 'testblade') { rect(s, cx + 6, 11, 2, 11, '#2a1b3a'); rect(s, cx + 7, 11, 1, 11, '#9a5ae8'); rect(s, cx + 5, 22, 4, 1, '#c9a6ff'); put(s, cx + 9, 10, '#c9a6ff'); put(s, cx + 4, 14, '#9a5ae8'); }
  if (L.weapon === 'dagger') { const fire = L.wfx === 'fire'; rect(s, cx + 6, 12, 2, 10, fire ? '#ff8a3c' : steel); rect(s, cx + 7, 12, 1, 10, fire ? '#b8401a' : '#8e9aa6'); if (fire) { rect(s, cx + 6, 12, 2, 3, '#ffd24a'); put(s, cx + 9, 11, '#ffe27a'); } rect(s, cx + 5, 22, 4, 1, L.trim); }
  if (L.weapon === 'sword') {
    rect(s, cx + 6, 8, 2, 14, steel); rect(s, cx + 7, 8, 1, 14, '#8e9aa6'); rect(s, cx + 5, 22, 4, 1, L.trim);
    poly(s, [[cx - 12, 16], [cx - 6, 16], [cx - 6, 22], [cx - 9, 26], [cx - 12, 22]], '#3a6ea5'); rect(s, cx - 12, 16, 7, 1, L.trim); rect(s, cx - 10, 18, 3, 1, '#f0f4f8'); rect(s, cx - 9, 17, 1, 6, '#f0f4f8');
  }
  if (L.weapon === 'great') { rect(s, cx + 6, 3, 3, 17, steel); rect(s, cx + 8, 4, 1, 16, '#8e9aa6'); rect(s, cx + 7, 1, 1, 2, steel); rect(s, cx + 4, 20, 7, 2, '#e8b64c'); rect(s, cx + 7, 22, 1, 4, '#7a4a22'); put(s, cx + 7, 26, '#e8b64c'); }
  if (L.weapon === 'crossbow') { rect(s, cx - 6, 17, 12, 2, '#8a5a2b'); rect(s, cx - 7, 13, 2, 10, wood); rect(s, cx - 6, 14, 12, 1, '#efe6c8'); }
  outline(s, OL);
  return s;
}

function stamp(s, spr, ox, oy, k, o) {
  const opt = o || {};
  for (let y = 0; y < spr.h; y++) for (let x = 0; x < spr.w; x++) {
    const v = spr.d[y * spr.w + x]; if (!v) continue;
    if (opt.ghost && ((x + y) & 1)) continue;
    const c = opt.ghost ? '#9fd8ff' : opt.angry ? tint(v) : v;
    for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) put(s, ox + x * k + i, oy + y * k + j, c);
  }
}

export { hunter, hero, stamp };
