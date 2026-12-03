// 新世界村莊：小人、建築、門、裝飾、整張村莊地圖（PX.village／chibi／building／door）
import { mk, put, rect, line, disc, ell, tri, outline, rng, blit, OL, lt, poly, sdisc, sell, dk } from './core.js';

function chibiGrid(look, dir, frame) {
  const L = Object.assign({ skin: '#f2c7a0', hair: '#5a3a22', style: 'short', armor: '#8d8d8d', trim: '#b8b8b8', boots: '#5a3a22' }, look);
  const s = mk(16, 20), st = frame % 2, pants = dk(L.armor, .4);
  const dy = [st ? 1 : 0, st ? 0 : 1];
  rect(s, 5, 15 + dy[0] - 1, 3, 4, pants); rect(s, 8, 15 + dy[1] - 1, 3, 4, pants);
  rect(s, 5, 18 + dy[0] - 1, 3, 2, L.boots); rect(s, 8, 18 + dy[1] - 1, 3, 2, L.boots);
  rect(s, 4, 10, 8, 6, L.armor); rect(s, 4, 10, 2, 6, lt(L.armor, .2)); rect(s, 4, 14, 8, 1, L.trim);
  rect(s, 2, 11, 2, 4, dk(L.armor, .15)); rect(s, 12, 11, 2, 4, dk(L.armor, .25));
  const hd = L.hands || L.skin;
  put(s, 2, 15, hd); put(s, 3, 15, hd); put(s, 12, 15, hd); put(s, 13, 15, hd);
  if (L.style === 'long' && dir !== 'down') rect(s, 3, 8, 10, 6, L.hair);
  sdisc(s, 8, 6, 5, L.hair);
  if (dir === 'down') { rect(s, 5, 5, 6, 5, L.skin); put(s, 6, 7, '#222'); put(s, 9, 7, '#222'); rect(s, 5, 3, 6, 2, L.hair); }
  if (dir === 'left') { rect(s, 3, 5, 5, 5, L.skin); put(s, 4, 7, '#222'); rect(s, 5, 3, 6, 2, L.hair); }
  if (dir === 'right') { rect(s, 8, 5, 5, 5, L.skin); put(s, 11, 7, '#222'); rect(s, 5, 3, 6, 2, L.hair); }
  if (L.helm === 'cloth' || L.helm === 'coo') { const c = L.helmC || '#a08a6a'; rect(s, 4, 2, 8, 3, c); rect(s, 3, 4, 10, 1, dk(c, .22)); rect(s, 4, 4, 8, 1, L.helmTrim || dk(c, .35)); if (L.helm === 'coo') { rect(s, 8, 0, 1, 2, '#f0eee8'); put(s, 7, 1, '#d8d4c8'); put(s, 9, 1, '#d8d4c8'); } }
  if (L.helm === 'shroom') { const c = L.helmC || '#c0392b'; rect(s, 3, 1, 10, 3, c); rect(s, 2, 4, 12, 1, dk(c, .25)); rect(s, 3, 4, 10, 1, L.helmTrim || dk(c, .4)); put(s, 5, 2, '#f0eee8'); put(s, 9, 1, '#f0eee8'); put(s, 11, 3, '#f0eee8'); }
  if (L.style === 'bun') sdisc(s, 8, 1, 2, L.hair);
  if (L.style === 'spiky') { tri(s, 5, 0, 3, 1, L.hair); tri(s, 8, -1, 2, 1, L.hair); tri(s, 11, 0, 3, 1, L.hair); }
  if (L.style === 'pony' && dir !== 'down') { rect(s, 7, 10, 2, 5, L.hair); }
  outline(s, OL);
  return s;
}

function buildingGrid(kind) {
  const s = mk(48, 48), stone = '#9a8f84', wood = '#8a5a2b';
  const body = (roof, wall) => {
    rect(s, 5, 20, 38, 24, wall); rect(s, 5, 20, 38, 2, lt(wall, .2)); rect(s, 5, 42, 38, 2, dk(wall, .3));
    for (let x = 5; x < 43; x += 6) rect(s, x, 24, 1, 18, dk(wall, .08));
    poly(s, [[2, 20], [10, 6], [38, 6], [46, 20]], roof); poly(s, [[6, 20], [12, 9], [36, 9], [42, 20]], lt(roof, .16));
    for (let y = 9; y < 20; y += 3) line(s, 6 + (y - 9) * .6, y, 42 - (y - 9) * .6, y, dk(roof, .22));
    rect(s, 2, 19, 44, 2, dk(roof, .3));
  };
  const door = (w = 8) => { const x = 24 - w / 2; rect(s, x, 31, w, 13, '#3a2414'); disc(s, 24, 32, w / 2, '#3a2414'); rect(s, x, 31, 1, 13, '#5a3a22'); put(s, x + w - 2, 38, '#e8b64c'); };
  const win = (x, y) => { rect(s, x, y, 6, 6, '#26345a'); rect(s, x, y, 6, 1, '#f6d77a'); rect(s, x + 2, y, 1, 6, '#f6d77a'); rect(s, x, y + 2, 6, 1, '#f6d77a'); };
  const awning = (a, b, x0, w) => { for (let i = 0; i < w; i += 4) { rect(s, x0 + i, 24, 4, 5, (i / 4) % 2 ? b : a); } rect(s, x0, 29, w, 1, dk(a, .35)); };
  if (kind === 'board') {
    rect(s, 9, 20, 3, 24, wood); rect(s, 36, 20, 3, 24, wood); rect(s, 7, 20, 34, 18, wood); rect(s, 9, 22, 30, 14, '#c8a56a');
    [[11, 24, '#fff6dc'], [20, 23, '#ffe27a'], [29, 25, '#fbcfe8'], [14, 30, '#d9f2fa'], [26, 30, '#fff6dc']].forEach(([x, y, c]) => { rect(s, x, y, 7, 6, c); put(s, x + 3, y, '#c0392b'); rect(s, x + 1, y + 2, 5, 1, '#7a6a52'); });
    poly(s, [[4, 20], [10, 12], [38, 12], [44, 20]], '#a8421a'); rect(s, 4, 19, 40, 2, '#7a2c10');
    rect(s, 20, 38, 8, 6, '#6d4320');
  } else if (kind === 'notice') {
    /* 佈告欄：兩根木柱撐一塊大木板，紅（活動）金（公告）綠（抓蟲榜）三張紙，頂上小屋簷。
       木板、紙、圖釘的畫法跟 PX.wood／PX.paper／PX.pin 一樣：深淺木紋＋底邊暗線、紙的斑點、圓釘帶高光 */
    const plank = (x, y, w, h, c) => { rect(s, x, y, w, h, c); rect(s, x, y, w, 1, lt(c, .12)); rect(s, x, y + h - 1, w, 1, '#2a1a0c'); for (let i = 0; i < w; i += 5) put(s, x + i + 1, y + 1 + (i % 3), dk(c, .2)); };
    plank(9, 22, 4, 24, '#5f4224'); plank(35, 22, 4, 24, '#5f4224');
    rect(s, 7, 45, 8, 2, '#2a1a0c'); rect(s, 33, 45, 8, 2, '#2a1a0c');
    rect(s, 4, 16, 40, 24, '#2a1a0c'); plank(5, 17, 38, 22, '#735030'); rect(s, 7, 19, 34, 18, '#8a6a3a');
    const sheet = (x, y, w, h, c, ink) => { rect(s, x, y, w, h, c); rect(s, x, y, w, 1, lt(c, .3)); rect(s, x, y + h - 1, w, 1, dk(c, .2)); put(s, x + 1, y + 3, dk(c, .1)); for (let ly = y + 4; ly < y + h - 2; ly += 2) rect(s, x + 2, ly, w - 4 - (ly % 3), 1, ink); };
    sheet(9, 22, 9, 12, '#e0584a', '#7a2018'); sheet(20, 21, 10, 14, '#f6d77a', '#8a6a1a'); sheet(32, 23, 8, 11, '#8ec96b', '#2a5a2a');
    [[13, 22, '#2a6ad8'], [25, 21, '#d83a3a'], [36, 23, '#e8b64c']].forEach(([x, y, c]) => { rect(s, x - 1, y - 1, 3, 3, dk(c, .3)); put(s, x, y, c); put(s, x - 1, y - 1, lt(c, .5)); });
    poly(s, [[2, 17], [9, 8], [39, 8], [46, 17]], '#a8421a'); poly(s, [[6, 16], [12, 10], [36, 10], [42, 16]], lt('#a8421a', .16));
    for (let y = 10; y < 17; y += 3) line(s, 8 + (y - 10) * .8, y, 40 - (y - 10) * .8, y, dk('#a8421a', .22));
    rect(s, 2, 16, 44, 2, '#7a2c10');
  } else if (kind === 'rank') {
    poly(s, [[14, 44], [16, 14], [32, 14], [34, 44]], stone); poly(s, [[16, 44], [18, 16], [24, 16], [24, 44]], lt(stone, .18));
    poly(s, [[16, 14], [24, 4], [32, 14]], dk(stone, .1)); rect(s, 12, 42, 24, 4, dk(stone, .25));
    rect(s, 19, 6, 10, 2, '#e8b64c'); rect(s, 20, 8, 8, 5, '#f6d77a'); rect(s, 22, 13, 4, 2, '#c8912f'); rect(s, 17, 8, 3, 3, '#e8b64c'); rect(s, 28, 8, 3, 3, '#e8b64c');
    rect(s, 20, 24, 8, 1, '#e8b64c'); rect(s, 20, 28, 8, 1, '#e8b64c'); rect(s, 20, 32, 8, 1, '#e8b64c');
  } else if (kind === 'star') {
    rect(s, 14, 18, 20, 26, stone); rect(s, 14, 18, 4, 26, lt(stone, .18)); rect(s, 30, 18, 4, 26, dk(stone, .2));
    disc(s, 24, 14, 11, '#3a4a9a'); disc(s, 24, 14, 9, '#4a5ab8'); rect(s, 11, 14, 26, 6, stone);
    poly(s, [[24, 3], [26, 9], [32, 9], [27, 13], [29, 19], [24, 15], [19, 19], [21, 13], [16, 9], [22, 9]], '#ffe27a');
    win(21, 24); win(21, 34); door(7);
  } else {
    const defs = {
      quest: ['#3a5aa8', '#c9b8a0'], equip: ['#a84a8a', '#e8d8c0'], forge: ['#6a4a3a', '#8a6a5a'], storage: ['#7a5a2a', '#a8844f'],
      shop: ['#c0392b', '#e8d8c0'], armor: ['#5a6a7a', '#aab0b8'], rooms: ['#8a3a2a', '#c8a070'], academy: ['#2a6a9a', '#e8e0c8']
    };
    const [roof, wall] = defs[kind];
    if (kind === 'forge') { rect(s, 34, 0, 7, 16, '#7a5a4a'); rect(s, 34, 0, 7, 2, '#4a3a2a'); }
    body(roof, wall);
    if (kind === 'forge') {
      for (let y = 22; y < 42; y += 4) for (let x = 5 + ((y / 4) % 2) * 3; x < 43; x += 6) rect(s, x, y, 5, 3, dk(wall, .15));
      rect(s, 9, 28, 7, 7, '#2a1a10'); rect(s, 10, 29, 5, 5, '#ff6a2e'); rect(s, 11, 30, 3, 3, '#ffe27a'); door(8);
      rect(s, 33, 38, 10, 3, '#3a3a44'); rect(s, 35, 35, 6, 3, '#4a4a54'); rect(s, 31, 36, 5, 2, '#4a4a54');
    } else if (kind === 'storage') {
      door(14); rect(s, 17, 31, 14, 13, '#5a3a22'); rect(s, 24, 31, 1, 13, '#2a1a10'); line(s, 17, 31, 24, 44, '#7a5a3a'); line(s, 31, 31, 24, 44, '#7a5a3a');
      rect(s, 6, 34, 8, 8, '#c8964f'); rect(s, 6, 34, 8, 1, '#e8c07a'); rect(s, 6, 38, 8, 1, '#8a5a2b'); rect(s, 34, 34, 8, 8, '#c8964f'); rect(s, 34, 34, 8, 1, '#e8c07a'); rect(s, 34, 38, 8, 1, '#8a5a2b');
    } else {
      door(8); win(9, 26); win(34, 26);
      if (kind === 'academy') { rect(s, 21, 0, 6, 9, '#c8912f'); rect(s, 22, 1, 4, 7, '#f6d77a'); put(s, 24, 9, '#6a4a12'); rect(s, 8, 12, 1, 8, '#e8e8e8'); poly(s, [[9, 12], [17, 14], [9, 16]], '#e8453a'); rect(s, 20, 24, 8, 1, '#2a6a9a'); rect(s, 22, 26, 4, 3, '#2a6a9a'); }
      if (kind === 'quest') { [[8, 0, '#c0392b'], [38, 0, '#3a7ad8']].forEach(([x, y, c]) => { rect(s, x, y + 4, 1, 12, '#e8e8e8'); poly(s, [[x + 1, y + 4], [x + 9, y + 7], [x + 1, y + 10]], c); }); }
      if (kind === 'equip') { awning('#e8b64c', '#a84a8a', 5, 38); rect(s, 21, 30, 6, 2, '#3a2414'); disc(s, 40, 14, 3, '#f2c7a0'); }
      if (kind === 'shop') { awning('#c0392b', '#fff6dc', 5, 38); disc(s, 24, 14, 4, '#e8b64c'); rect(s, 23, 12, 2, 5, '#c8912f'); }
      if (kind === 'armor') { poly(s, [[19, 10], [29, 10], [29, 17], [24, 21], [19, 17]], '#3a6ea5'); rect(s, 23, 11, 2, 9, '#f0f4f8'); rect(s, 20, 13, 8, 2, '#f0f4f8'); rect(s, 19, 10, 10, 1, '#e8b64c'); }
      if (kind === 'rooms') { rect(s, 38, 18, 2, 8, '#5a3a22'); rect(s, 34, 24, 8, 8, '#f6d77a'); rect(s, 35, 25, 6, 6, '#e8b64c'); rect(s, 41, 26, 2, 4, '#e8b64c'); rect(s, 8, 14, 5, 5, '#ffe27a'); put(s, 10, 13, '#fff'); }
    }
  }
  outline(s, OL);
  return s;
}

function doorGrid(state, phase) {
  const s = mk(40, 56), cx = 20, cy = 22;
  const stone = state === 'locked' ? '#7a7a82' : '#8a829f';
  for (let y = 0; y < 56; y++) for (let x = 0; x < 40; x++) {
    const d = Math.hypot(x - cx, y - cy), inTop = y <= cy, inner = inTop ? d <= 11 : (Math.abs(x - cx) <= 11 && y < 52);
    const outer = inTop ? d <= 18 : (Math.abs(x - cx) <= 18 && y < 52);
    if (inner) {
      if (state === 'locked') put(s, x, y, ((x + y) % 7 === 0) ? '#1a1a22' : '#101018');
      else {
        const dx = x - cx, dy = y - 26, dd = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
        const v = Math.sin(dd * .8 - a * 2 + 1.6 + phase * 2) * .5 + .5, k = Math.min(4, Math.floor((v * .75 + (1 - Math.min(1, dd / 15)) * .45) * 5));
        put(s, x, y, ['#2a1068', '#4b22a8', '#7b4dff', '#a98bff', '#d9ccff'][Math.max(0, k)]);
      }
    } else if (outer) put(s, x, y, (x * 7 + y * 13) % 5 === 0 ? dk(stone, .25) : (x < cx ? lt(stone, .12) : stone));
  }
  rect(s, 0, 51, 40, 5, dk(stone, .2)); rect(s, 0, 51, 40, 1, lt(stone, .15));
  if (state === 'locked') {
    line(s, 4, 10, 36, 46, '#c8ccd4'); line(s, 4, 11, 36, 47, '#5a5f6a'); line(s, 36, 10, 4, 46, '#c8ccd4'); line(s, 36, 11, 4, 47, '#5a5f6a');
    rect(s, 15, 24, 10, 9, '#e8b64c'); rect(s, 15, 24, 10, 1, '#fff2b8'); rect(s, 15, 32, 10, 1, '#8f6416'); rect(s, 18, 26, 4, 3, '#2a1a10'); rect(s, 19, 29, 2, 2, '#2a1a10');
    rect(s, 16, 18, 2, 6, '#c8ccd4'); rect(s, 22, 18, 2, 6, '#c8ccd4'); rect(s, 16, 18, 8, 2, '#c8ccd4');
  } else { rect(s, 17, 2, 6, 3, '#e8b64c'); rect(s, 19, 5, 2, 2, '#e8b64c'); }
  outline(s, OL);
  return s;
}

function grayOut(c) {
  const g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height), a = d.data;
  for (let i = 0; i < a.length; i += 4) { const l = (a[i] * .3 + a[i + 1] * .59 + a[i + 2] * .11) * .62 + 10; a[i] = l; a[i + 1] = l; a[i + 2] = l * 1.03; }
  g.putImageData(d, 0, 0);
  return c;
}

function decorGrid(k) {
  const s = mk(18, 24);
  if (k === 'barrel') { sell(s, 9, 15, 6, 7, '#8a5a2b'); rect(s, 3, 11, 12, 1, '#3a2a1a'); rect(s, 3, 17, 12, 1, '#3a2a1a'); rect(s, 5, 9, 8, 1, '#a8763c'); }
  else if (k === 'crate') { rect(s, 3, 12, 12, 11, '#c8964f'); rect(s, 3, 12, 12, 1, '#e8c07a'); line(s, 3, 12, 14, 22, '#8a5a2b'); line(s, 14, 12, 3, 22, '#8a5a2b'); rect(s, 3, 22, 12, 1, '#8a5a2b'); }
  else if (k === 'lamp') { rect(s, 8, 8, 2, 15, '#3a3a44'); rect(s, 6, 3, 6, 6, '#ffe27a'); rect(s, 7, 4, 4, 4, '#fff6c0'); rect(s, 5, 2, 8, 2, '#3a3a44'); rect(s, 6, 22, 6, 2, '#3a3a44'); }
  else if (k === 'bench') { rect(s, 1, 14, 16, 3, '#a8763c'); rect(s, 1, 14, 16, 1, '#c8964f'); rect(s, 2, 17, 2, 5, '#5a3a22'); rect(s, 14, 17, 2, 5, '#5a3a22'); rect(s, 1, 10, 16, 2, '#8a5a2b'); }
  else if (k === 'sign') { rect(s, 8, 12, 2, 11, '#5a3a22'); rect(s, 2, 5, 14, 8, '#c8a56a'); rect(s, 2, 5, 14, 1, '#e8c88a'); rect(s, 4, 8, 10, 1, '#7a5a3a'); rect(s, 4, 10, 7, 1, '#7a5a3a'); }
  else if (k === 'flowers') { rect(s, 1, 17, 16, 5, '#6a4a2a'); for (let i = 0; i < 9; i++) { const x = 2 + i * 1.7, c = ['#ff9ec4', '#ffe27a', '#fff', '#ff6a8a'][i % 4]; rect(s, x, 12 + (i % 3) * 2, 2, 2, c); rect(s, x, 14 + (i % 3) * 2, 1, 4, '#3a7d2c'); } }
  else if (k === 'mailbox') { rect(s, 8, 14, 2, 9, '#5a3a22'); rect(s, 3, 5, 12, 9, '#3a6ac8'); rect(s, 3, 5, 12, 2, '#5a8ae8'); rect(s, 5, 8, 8, 1, '#0a0714'); rect(s, 4, 11, 10, 1, '#2a4a98'); rect(s, 14, 3, 2, 5, '#d83a3a'); rect(s, 14, 3, 4, 2, '#d83a3a'); rect(s, 6, 22, 6, 1, '#3a2a1a'); }
  else if (k === 'scarecrow') { rect(s, 8, 8, 2, 15, '#5a3a22'); rect(s, 2, 11, 14, 2, '#7a5226'); rect(s, 5, 12, 8, 7, '#c8964f'); rect(s, 5, 12, 8, 1, '#e8c07a'); rect(s, 6, 13, 6, 1, '#8a5a2b'); disc(s, 9, 6, 3, '#e8c060'); rect(s, 8, 5, 1, 1, '#1a1209'); rect(s, 10, 5, 1, 1, '#1a1209'); rect(s, 5, 2, 8, 2, '#8a4ad8'); rect(s, 7, 0, 4, 2, '#8a4ad8'); line(s, 2, 13, 0, 17, '#e8c060'); line(s, 15, 13, 17, 17, '#e8c060'); }
  else if (k === 'hay') { sell(s, 9, 16, 8, 6, '#e8c060'); for (let i = 0; i < 6; i++) line(s, 3 + i * 2, 12, 5 + i * 2, 21, '#c89a30'); }
  outline(s, OL);
  return s;
}

function villageCanvas(V, openIds) {
  const T = 16, W = V.cols * T, H = V.rows * T, R = rng(5);
  const s = mk(W, H), tk = (x, y) => x + ',' + y;
  const plaza = [V.plaza.x * T, V.plaza.y * T], PR = V.plaza.r || 52;
  const zoneOf = (tx, ty) => (V.zones || []).find(z => tx >= z.x0 && tx <= z.x1 && ty >= z.y0 && ty <= z.y1);
  for (let ty = 0; ty < V.rows; ty++) for (let tx = 0; tx < V.cols; tx++) {
    const z = zoneOf(tx, ty), grass = !z || z.id === 'learn';
    if (z) rect(s, tx * T, ty * T, T, T, z.floor[(tx + ty) % 2]);
    else rect(s, tx * T, ty * T, T, T, (tx + ty) % 2 ? '#5fae45' : '#68b84c');
    for (let k = 0; k < 4; k++) put(s, tx * T + Math.floor(R() * 16), ty * T + Math.floor(R() * 16), grass ? (R() < .5 ? '#4a9a3a' : '#7cc35a') : (R() < .5 ? dk(z.floor[0], .18) : lt(z.floor[1], .15)));
    if (grass && R() < .1) { const fx = tx * T + 3 + Math.floor(R() * 10), fy = ty * T + 3 + Math.floor(R() * 10); put(s, fx, fy, ['#fff', '#ff9ec4', '#ffe27a'][Math.floor(R() * 3)]); put(s, fx, fy + 1, '#3a7d2c'); }
  }
  /* 小路：沿著每條折線取點，畫成圓滑的彎路。路徑上與旁邊的格子記下來，樹不長在路上，避免把路堵死 */
  const pathTiles = new Set(), stamp = (x, y, r, c) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r) put(s, Math.round(x + dx), Math.round(y + dy), c); };
  const samples = [];
  (V.roads || []).forEach(pts => {
    const P = pts.map(([x, y]) => [x * T + 8, y * T + 8]);
    for (let i = 0; i < P.length - 1; i++) {
      const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
      const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 1.5));
      const cr = (a, b, c, d, t) => .5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
      for (let k = 0; k <= n; k++) { const t = k / n; samples.push([cr(p0[0], p1[0], p2[0], p3[0], t), cr(p0[1], p1[1], p2[1], p3[1], t)]); }
    }
  });
  [[8, '#a88550'], [7, '#c9a66b']].forEach(([r, c]) => samples.forEach(([x, y]) => {
    stamp(x + (R() - .5) * 1.5, y + (R() - .5) * 1.5, r, c);
    if (r === 7) for (const dx of [-6, 0, 6]) for (const dy of [-6, 0, 6]) pathTiles.add(tk(Math.floor((x + dx) / T), Math.floor((y + dy) / T)));
  }));
  for (let i = 0; i < samples.length / 3; i++) { const [x, y] = samples[Math.floor(R() * samples.length)]; put(s, x + (R() - .5) * 10, y + (R() - .5) * 10, R() < .5 ? '#dcc088' : '#a88550'); }
  stamp(plaza[0], plaza[1], PR + 2, '#8a8478'); stamp(plaza[0], plaza[1], PR, '#bdb5a4');
  for (let y = -PR; y <= PR; y += 4) for (let x = -PR; x <= PR; x += 4) if (x * x + y * y <= PR * PR - 20) { rect(s, plaza[0] + x, plaza[1] + y, 4, 4, ((x + y) / 4) % 2 ? '#b0a898' : '#c4bcab'); }
  stamp(plaza[0], plaza[1], 15, '#6a645a'); stamp(plaza[0], plaza[1], 13, '#9a9488'); stamp(plaza[0], plaza[1], 10, '#3a8ac8'); stamp(plaza[0], plaza[1], 8, '#4aa8e0');
  rect(s, plaza[0] - 1, plaza[1] - 6, 3, 10, '#bfe8f6'); rect(s, plaza[0] - 2, plaza[1] - 7, 5, 2, '#e8f7ff');
  /* 高台下緣的石牆與樓梯 */
  const cl = V.cliff;
  if (cl) for (let tx = 0; tx < V.cols; tx++) {
    const x0 = tx * T, y0 = cl.y * T, st = tx >= cl.stairs.x0 && tx <= cl.stairs.x1;
    if (!st) {
      rect(s, x0, y0, T, T, '#8a8478'); rect(s, x0, y0, T, 3, '#bdb5a4'); rect(s, x0, y0 + 3, T, 1, '#6a645a');
      for (let r = 0; r < 3; r++) { const yy = y0 + 4 + r * 4, off = (r + tx) % 2 ? 0 : 8; rect(s, x0, yy + 3, T, 1, '#6a645a'); rect(s, x0 + off, yy, 1, 3, '#6a645a'); rect(s, x0 + off + 8 - (off ? 16 : 0), yy, 1, 3, '#6a645a'); }
      rect(s, x0, y0 + T - 2, T, 2, '#4a453d');
    } else for (let r = 0; r < 4; r++) { rect(s, x0, y0 + r * 4, T, 3, r % 2 ? '#a8a091' : '#c4bcab'); rect(s, x0, y0 + r * 4 + 3, T, 1, '#6a645a'); }
  }
  if (cl) { rect(s, cl.stairs.x0 * T - 2, cl.y * T, 2, T, '#4a453d'); rect(s, (cl.stairs.x1 + 1) * T, cl.y * T, 2, T, '#4a453d'); }
  const pd = V.pond;
  if (pd) {
    const px0 = pd.x0 * T, py0 = pd.y0 * T, pw = (pd.x1 - pd.x0 + 1) * T, ph = (pd.y1 - pd.y0 + 1) * T;
    ell(s, px0 + pw / 2, py0 + ph / 2, pw / 2, ph / 2, '#e8d29a'); ell(s, px0 + pw / 2, py0 + ph / 2, pw / 2 - 3, ph / 2 - 3, '#3ca4d4'); ell(s, px0 + pw / 2 - 4, py0 + ph / 2 - 4, pw / 4, ph / 5, '#5ab8e6');
    [[10, 12], [24, 22], [34, 10]].forEach(([x, y]) => { ell(s, px0 + x + 6, py0 + y + 6, 4, 2, '#3f9a45'); put(s, px0 + x + 6, py0 + y + 4, '#ff9ec4'); });
    for (let i = 0; i < 5; i++) { const x = px0 + 4 + i * 9, y = py0 + ph - 5; rect(s, x, y - 7, 1, 8, '#3a7d2c'); rect(s, x + 2, y - 5, 1, 6, '#4a9a3a'); }
  }
  /* 小溪與小橋：溪是直的但邊緣用沙子與波紋畫出彎彎的感覺 */
  const ck = V.creek;
  if (ck) {
    const cx0 = ck.x0 * T, cy0 = ck.y0 * T, cw = (ck.x1 - ck.x0 + 1) * T, ch = (ck.y1 - ck.y0 + 1) * T;
    for (let y = 0; y < ch; y++) {
      const wob = Math.round(Math.sin(y * .22) * 2), l = cx0 - 3 + wob, r = cx0 + cw + 3 + wob;
      rect(s, l, cy0 + y, r - l, 1, '#e8d29a'); rect(s, l + 3, cy0 + y, r - l - 6, 1, '#3ca4d4');
      if ((y + ck.x0) % 7 === 0) rect(s, l + 6 + (y * 5) % (r - l - 12), cy0 + y, 4, 1, '#5ab8e6');
    }
    const b = ck.bridge, bx = cx0 - 4, by = b.y0 * T, bw = cw + 8, bh = (b.y1 - b.y0 + 1) * T;
    rect(s, bx, by, bw, bh, '#a8763c');
    for (let x = 0; x < bw; x += 4) rect(s, bx + x, by, 1, bh, '#7a5226');
    rect(s, bx, by, bw, 3, '#5a3a22'); rect(s, bx, by + 3, bw, 1, '#c8964f'); rect(s, bx, by + bh - 3, bw, 3, '#5a3a22'); rect(s, bx, by + bh - 4, bw, 1, '#c8964f');
    [bx, bx + bw - 3].forEach(x => { rect(s, x, by - 2, 3, 6, '#3a2a1a'); rect(s, x, by + bh - 4, 3, 6, '#3a2a1a'); });
  }
  const blocked = new Set();
  V.buildings.forEach(b => { for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) blocked.add(tk(b.x + i, b.y + j)); });
  const gb = V.gateBlock; for (let y = gb.y0; y <= gb.y1; y++) for (let x = gb.x0; x <= gb.x1; x++) blocked.add(tk(x, y));
  if (pd) for (let y = pd.y0; y <= pd.y1; y++) for (let x = pd.x0; x <= pd.x1; x++) blocked.add(tk(x, y));
  if (ck) for (let y = ck.y0; y <= ck.y1; y++) for (let x = ck.x0; x <= ck.x1; x++) if (y < ck.bridge.y0 || y > ck.bridge.y1) blocked.add(tk(x, y));
  if (cl) for (let x = 0; x < V.cols; x++) if (x < cl.stairs.x0 || x > cl.stairs.x1) blocked.add(tk(x, cl.y));
  for (let y = 0; y < V.rows; y++) for (let x = 0; x < V.cols; x++) if (Math.hypot(x * T + 8 - plaza[0], y * T + 8 - plaza[1]) < 18) blocked.add(tk(x, y));
  const keep = new Set(); V.buildings.forEach(b => { for (let j = 3; j <= 4; j++) for (let i = -1; i <= 1; i++) keep.add(tk(b.x + 1 + i, b.y + j)); });
  keep.add(tk(...V.start));
  (V.decor || []).forEach(d => { const g = blit(decorGrid(d.k), 1, false); s.__d = s.__d || []; s.__d.push([g, d]); if (d.b) blocked.add(tk(d.x, d.y)); keep.add(tk(d.x, d.y)); if (d.k === 'mailbox') keep.add(tk(d.x, d.y + 1)); });
  const trees = [], forestP = (tx, ty) => Math.max(0, ...(V.forests || []).filter(f => tx >= f.x0 && tx <= f.x1 && ty >= f.y0 && ty <= f.y1).map(f => f.p));
  for (let ty = 0; ty < V.rows; ty++) for (let tx = 0; tx < V.cols; tx++) {
    const k = tk(tx, ty), z = zoneOf(tx, ty);
    if (blocked.has(k) || keep.has(k) || pathTiles.has(k) || pathTiles.has(tk(tx, ty - 1)) || blocked.has(tk(tx, ty + 1)) || blocked.has(tk(tx, ty + 2))) continue;
    if (z && (z.id === 'plateau' || z.id === 'market' && ty < V.rows - 2)) continue;
    if (Math.hypot(tx * T + 8 - plaza[0], ty * T + 8 - plaza[1]) < PR + 8) continue;
    const edge = tx === 0 || tx === V.cols - 1 || ty === 0 || ty >= V.rows - 1;
    const p = Math.max(forestP(tx, ty), edge ? .45 : .06);
    if (R() < p) trees.push([tx, ty]);
  }
  trees.forEach(([tx, ty]) => blocked.add(tk(tx, ty)));
  V.trees = trees; V.blocked = blocked;
  trees.forEach(([tx, ty]) => {
    const x = tx * T + 8, y = ty * T + 15;
    ell(s, x, y + 1, 6, 2, '#3b8a3a'); rect(s, x - 1, y - 5, 3, 6, '#5a3a22'); sdisc(s, x, y - 11, 7, '#3f9a45'); sdisc(s, x - 3, y - 8, 4, '#4faa55'); put(s, x + 2, y - 13, '#7cc35a');
  });
  return s;
}

function villageDraw(V, openIds, lockIds = []) {
  const T = 16, W = V.cols * T, H = V.rows * T;
  const grid = villageCanvas(V, openIds), c = blit(grid, 1, false), g = c.getContext('2d');
  (grid.__d || []).forEach(([gc, d]) => g.drawImage(gc, d.x * T - 1, d.y * T - 8));
  V.buildings.forEach(b => {
    /* lockIds＝等級不夠的建築：維持正常顏色，只在右上角掛一個小鎖頭（跟灰色斜紋的「施工中」分開） */
    const lock = lockIds.includes(b.id), open = openIds.includes(b.id) || lock;
    const bc = blit(buildingGrid(b.kind), 1, false);
    if (!open) grayOut(bc);
    g.drawImage(bc, b.x * T, b.y * T);
    if (lock) {
      const lx = b.x * T + 36, ly = b.y * T + 2;
      g.fillStyle = '#0a0714'; g.fillRect(lx - 1, ly + 4, 11, 10); g.fillRect(lx + 1, ly - 1, 7, 7);
      g.fillStyle = '#c8ccd4'; g.fillRect(lx + 2, ly, 5, 5); g.fillStyle = '#0a0714'; g.fillRect(lx + 3, ly + 1, 3, 4);
      g.fillStyle = '#e8b64c'; g.fillRect(lx, ly + 5, 9, 8); g.fillStyle = '#8f6416'; g.fillRect(lx, ly + 12, 9, 1); g.fillStyle = '#2a1a10'; g.fillRect(lx + 4, ly + 7, 2, 3);
    }
    if (!open) {
      const x0 = b.x * T + 3, y0 = b.y * T + 14;
      for (let i = 0; i < 40; i += 2) { g.fillStyle = (i / 2) % 2 ? '#c8ccd4' : '#6a6f7a'; g.fillRect(x0 + i, y0 + i * .6, 2, 2); g.fillRect(x0 + i, y0 + 26 - i * .6, 2, 2); }
      g.fillStyle = '#e8b64c'; g.fillRect(b.x * T + 20, b.y * T + 26, 8, 7); g.fillStyle = '#8f6416'; g.fillRect(b.x * T + 20, b.y * T + 32, 8, 1);
      g.fillStyle = '#2a1a10'; g.fillRect(b.x * T + 22, b.y * T + 28, 4, 2);
      g.fillStyle = '#e8b64c'; g.fillRect(b.x * T + 21, b.y * T + 23, 2, 4); g.fillRect(b.x * T + 25, b.y * T + 23, 2, 4); g.fillRect(b.x * T + 21, b.y * T + 22, 6, 2);
    }
  });
  g.drawImage(blit(doorGrid('open', 0), 1, false), V.gate.x * T - 4, V.gate.y * T - 56);
  return c;
}

export { chibiGrid, buildingGrid, doorGrid, grayOut, decorGrid, villageCanvas, villageDraw };
