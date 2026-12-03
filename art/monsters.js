// 魔物圖（40×32），PX.canvas('monster', 名字, 倍率, 生氣)
import { mk, put, get, rect, line, tline, disc, ell, tri, outline, dth, OL, lt, poly, ring, sdisc, sell, spark, dk } from './core.js';

const M = {};
M.coo = () => {
  const s = mk(40, 32), b = '#8cc152';
  rect(s, 15, 27, 2, 3, '#f0a030'); rect(s, 23, 27, 2, 3, '#f0a030'); rect(s, 12, 29, 5, 1, '#f0a030'); rect(s, 22, 29, 5, 1, '#f0a030');
  ell(s, 9, 19, 3, 6, dk(b, .25)); ell(s, 31, 19, 3, 6, dk(b, .25));
  tri(s, 20, 3, 10, 1, '#4a9a3a'); tri(s, 16, 5, 11, 1, '#6ab04a'); tri(s, 24, 5, 11, 1, '#6ab04a');
  sdisc(s, 20, 18, 10, b);
  ell(s, 20, 23, 6, 4, '#f6f0c4'); ell(s, 19, 22, 4, 2, '#fffbe0');
  rect(s, 14, 12, 4, 5, '#fff'); rect(s, 16, 13, 2, 3, '#222'); put(s, 16, 13, '#fff');
  rect(s, 22, 12, 4, 5, '#fff'); rect(s, 22, 13, 2, 3, '#222'); put(s, 22, 13, '#fff');
  tri(s, 20, 17, 20, 2, '#f0a030'); put(s, 19, 17, '#ffd070');
  rect(s, 12, 18, 2, 1, '#f59ab0'); rect(s, 26, 18, 2, 1, '#f59ab0');
  outline(s, OL); return s;
};
M.frog = () => {
  const s = mk(40, 32), b = '#4a9ad8';
  sell(s, 8, 27, 5, 3, b); sell(s, 32, 27, 5, 3, b);
  sell(s, 20, 21, 13, 8, b);
  ell(s, 20, 25, 9, 4, '#d4ecfa');
  [[12, 18], [27, 17], [22, 15], [16, 16], [30, 21], [9, 21]].forEach(([x, y]) => disc(s, x, y, 1, dk(b, .22)));
  sell(s, 12, 11, 4, 4, b); sell(s, 28, 11, 4, 4, b);
  disc(s, 12, 10, 3, '#fff'); disc(s, 28, 10, 3, '#fff');
  rect(s, 12, 9, 2, 3, '#222'); rect(s, 28, 9, 2, 3, '#222'); put(s, 12, 9, '#fff'); put(s, 28, 9, '#fff');
  line(s, 10, 19, 30, 19, '#1d4a78'); put(s, 9, 18, '#1d4a78'); put(s, 31, 18, '#1d4a78');
  rect(s, 10, 21, 2, 2, '#f59ab0'); rect(s, 28, 21, 2, 2, '#f59ab0');
  outline(s, OL);
  [[4, 7, 3], [35, 5, 2], [36, 13, 3], [3, 17, 2], [20, 3, 2]].forEach(([x, y, r]) => { ring(s, x, y, r, '#bfe8ff'); put(s, x - 1, y - 1, '#fff'); });
  return s;
};
M.shroom = () => {
  const s = mk(40, 32);
  rect(s, 14, 17, 12, 11, '#f3e6c4'); rect(s, 14, 17, 3, 11, '#fff6dc'); rect(s, 23, 17, 3, 11, '#d6c496');
  sell(s, 15, 29, 3, 2, '#e8d5a8'); sell(s, 25, 29, 3, 2, '#e8d5a8');
  sell(s, 20, 12, 16, 9, '#c8433f');
  rect(s, 4, 17, 32, 3, '#a8302d'); rect(s, 4, 17, 32, 1, '#d8605a');
  [[11, 11, 3], [22, 7, 2], [29, 12, 3], [17, 14, 1], [8, 15, 1], [33, 15, 1]].forEach(([x, y, r]) => { disc(s, x, y, r, '#fff6dc'); });
  rect(s, 16, 21, 2, 3, '#222'); rect(s, 22, 21, 2, 3, '#222'); put(s, 16, 21, '#fff'); put(s, 22, 21, '#fff');
  rect(s, 19, 25, 2, 1, '#222'); rect(s, 14, 23, 2, 1, '#f59ab0'); rect(s, 24, 23, 2, 1, '#f59ab0');
  outline(s, OL);
  [[3, 6], [36, 4], [2, 24], [37, 22], [30, 2], [8, 3]].forEach(([x, y], i) => { put(s, x, y, i % 2 ? '#b79bff' : '#9cf08a'); put(s, x + 1, y + 1, '#6a8a5a'); });
  return s;
};
M.wolf = () => {
  const s = mk(40, 32);
  for (let i = 0; i < 9; i++) { const x = Math.round(6 + i * 3.4), top = 4 + (i % 2) * 3; tri(s, x, top, 17, 2, i % 2 ? '#ff9f3c' : '#ff6a2e'); tri(s, x, top + 3, 17, 1, '#ffe27a'); }
  tri(s, 36, 15, 27, 2, '#ff6a2e'); tri(s, 36, 19, 27, 1, '#ffe27a');
  sell(s, 20, 26, 10, 5, '#c24a22');
  rect(s, 11, 28, 5, 3, '#f0e0c8'); rect(s, 24, 28, 5, 3, '#f0e0c8'); rect(s, 14, 28, 1, 3, '#c9b89a'); rect(s, 27, 28, 1, 3, '#c9b89a');
  tri(s, 10, 3, 11, 3, '#c24a22'); tri(s, 30, 3, 11, 3, '#c24a22'); tri(s, 10, 6, 11, 1, '#f0a050'); tri(s, 30, 6, 11, 1, '#f0a050');
  sell(s, 20, 15, 11, 9, '#d8572a');
  ell(s, 20, 20, 6, 4, '#f3d7b0'); ell(s, 19, 19, 3, 2, '#fff0d8');
  rect(s, 19, 17, 3, 2, '#222'); line(s, 20, 19, 20, 21, '#222');
  line(s, 16, 23, 24, 23, '#222'); rect(s, 16, 23, 1, 2, '#fff'); rect(s, 24, 23, 1, 2, '#fff');
  rect(s, 13, 13, 4, 2, '#ffe27a'); rect(s, 24, 13, 4, 2, '#ffe27a'); put(s, 15, 14, '#222'); put(s, 25, 14, '#222');
  line(s, 11, 10, 17, 13, '#4a1a0a'); line(s, 30, 10, 24, 13, '#4a1a0a');
  outline(s, OL); return s;
};
M.lava = () => {
  const s = mk(40, 32);
  tri(s, 13, 5, 14, 2, '#7a6a62'); tri(s, 21, 3, 12, 2, '#7a6a62'); tri(s, 29, 5, 14, 2, '#7a6a62');
  rect(s, 9, 24, 6, 6, '#6b5a55'); rect(s, 27, 24, 6, 6, '#6b5a55'); rect(s, 9, 29, 6, 1, '#3a2e2c'); rect(s, 27, 29, 6, 1, '#3a2e2c');
  sell(s, 5, 21, 5, 4, '#8a7a72');
  sell(s, 21, 18, 15, 10, '#4a3c3a');
  rect(s, 6, 23, 31, 4, '#5a4a45'); rect(s, 6, 23, 31, 1, '#6b5a55');
  const lv = '#ff6a2e', hi = '#ffb35a';
  line(s, 21, 9, 21, 22, lv); line(s, 11, 13, 31, 13, lv); line(s, 8, 18, 34, 18, lv);
  line(s, 15, 9, 11, 18, lv); line(s, 27, 9, 31, 18, lv);
  [[21, 13], [21, 18], [15, 13], [27, 13], [12, 18], [30, 18]].forEach(([x, y]) => { put(s, x, y, hi); put(s, x + 1, y, hi); });
  rect(s, 3, 19, 2, 2, hi); put(s, 3, 19, '#fff'); line(s, 1, 23, 6, 23, '#222');
  rect(s, 37, 24, 3, 2, '#6b5a55');
  for (let i = 0; i < 6; i++) put(s, 10 + i * 4, 24 + (i % 2), lv);
  outline(s, OL);
  [[8, 4], [33, 3], [37, 10]].forEach(([x, y]) => { put(s, x, y, hi); put(s, x, y + 1, lv); });
  return s;
};
M.ink = () => {
  const s = mk(40, 32), b = '#2f56b0', belly = '#a9c4f2', mane = '#4ad0e0', gold = '#f6d77a';
  const way = [[14, 13, 4], [19, 15, 4], [24, 17, 4], [29, 16, 3.8], [33, 18, 3.5], [34, 22, 3], [31, 26, 2.5], [26, 28, 2], [21, 29, 1.5], [17, 28, 1]];
  const body = [];
  for (let i = 0; i < way.length - 1; i++) {
    const [ax, ay, ar] = way[i], [bx, by, br] = way[i + 1];
    for (let t = 0; t < 1; t += .2) body.push([ax + (bx - ax) * t, ay + (by - ay) * t, ar + (br - ar) * t]);
  }
  body.forEach(([x, y, r], i) => { if (i % 3 === 1) tri(s, Math.round(x), Math.round(y - r - 3), Math.round(y - r + 1), 1, mane); });
  [[22, 21], [31, 23]].forEach(([x, y]) => { rect(s, x, y, 3, 5, dk(b, .2)); rect(s, x - 1, y + 5, 5, 1, gold); put(s, x - 1, y + 6, gold); put(s, x + 1, y + 6, gold); put(s, x + 3, y + 6, gold); });
  body.forEach(([x, y, r]) => disc(s, x, y, Math.round(r), dk(b, .35)));
  body.forEach(([x, y, r]) => disc(s, x, y - .5, Math.max(1, Math.round(r) - 1), b));
  body.forEach(([x, y, r], i) => { if (r > 2) put(s, x, y + Math.round(r) - 1, belly); if (i % 4 === 0) put(s, x - 1, y - 1, lt(b, .35)); if (i % 4 === 2) put(s, x + 1, y, dk(b, .2)); });
  line(s, 12, 6, 15, 1, gold); line(s, 14, 3, 17, 3, gold); line(s, 8, 6, 8, 1, gold); line(s, 8, 3, 5, 2, gold);
  sell(s, 10, 11, 7, 5, b);
  sell(s, 4, 13, 4, 3, lt(b, .12));
  ell(s, 5, 16, 4, 2, dk(b, .1));
  line(s, 1, 15, 8, 15, '#12204a');
  put(s, 2, 16, '#fff'); put(s, 4, 16, '#fff'); put(s, 3, 14, '#fff');
  put(s, 2, 12, '#12204a'); put(s, 3, 12, '#12204a');
  rect(s, 9, 9, 3, 2, gold); put(s, 10, 9, '#222'); put(s, 10, 10, '#222');
  line(s, 8, 8, 12, 8, '#12204a');
  line(s, 3, 17, 0, 21, mane); line(s, 5, 18, 3, 24, mane);
  outline(s, OL);
  disc(s, 3, 28, 2, '#0e1638'); disc(s, 8, 30, 1, '#0e1638'); disc(s, 37, 29, 1, '#0e1638');
  return s;
};
M.crab = () => {
  const s = mk(40, 32), m = '#8a96a6', c = '#e0573a', leg = '#5a6470';
  for (let i = 0; i < 3; i++) { line(s, 12, 21 + i * 2, 4 + i, 25 + i * 2 + 1, leg); line(s, 27, 21 + i * 2, 35 - i, 25 + i * 2 + 1, leg); }
  tline(s, 11, 17, 7, 12, m, dk(m, .25)); tline(s, 28, 17, 32, 12, m, dk(m, .25));
  rect(s, 3, 8, 9, 5, c); rect(s, 3, 3, 3, 6, c); rect(s, 9, 3, 3, 6, c); rect(s, 3, 8, 9, 1, lt(c, .3)); rect(s, 3, 3, 1, 6, lt(c, .3)); rect(s, 9, 3, 1, 6, lt(c, .3));
  rect(s, 28, 8, 9, 5, c); rect(s, 28, 3, 3, 6, c); rect(s, 34, 3, 3, 6, c); rect(s, 28, 8, 9, 1, lt(c, .3)); rect(s, 28, 3, 1, 6, lt(c, .3)); rect(s, 34, 3, 1, 6, lt(c, .3));
  sell(s, 20, 21, 11, 6, m);
  rect(s, 13, 17, 14, 3, lt(m, .25)); rect(s, 16, 25, 8, 1, '#3a424c');
  line(s, 16, 16, 15, 10, leg); line(s, 24, 16, 25, 10, leg);
  disc(s, 15, 9, 2, '#222'); disc(s, 25, 9, 2, '#222'); put(s, 15, 9, '#ff4a4a'); put(s, 25, 9, '#ff4a4a'); put(s, 14, 8, '#fff'); put(s, 24, 8, '#fff');
  rect(s, 19, 21, 2, 2, '#ff4a4a');
  [[12, 20], [28, 20], [14, 24], [26, 24]].forEach(([x, y]) => put(s, x, y, '#dfe6ec'));
  outline(s, OL); return s;
};
M.octo = () => {
  const s = mk(40, 32), b = '#8a5ac8';
  for (let i = 0; i < 6; i++) {
    const sx = 11 + i * 3.6;
    for (let k = 0; k <= 14; k++) { const t = k / 14, x = sx + Math.sin(t * 5 + i * 1.3) * 3.2 * t + (i - 2.5) * t * 1.6, y = 19 + t * 11; disc(s, x, y, t > .8 ? 1 : 2 - (t > .5 ? 0 : 0), dk(b, .1)); if (k % 3 === 1) put(s, x, y + 1, '#e6d0ff'); }
  }
  sell(s, 20, 12, 11, 9, b);
  rect(s, 9, 7, 22, 4, '#d63a3a'); rect(s, 9, 7, 22, 1, '#ff6a5a'); rect(s, 9, 10, 22, 1, '#9a2020');
  tri(s, 8, 9, 15, 1, '#d63a3a'); put(s, 6, 12, '#d63a3a'); put(s, 5, 14, '#d63a3a');
  disc(s, 20, 9, 1, '#fff'); put(s, 19, 11, '#fff'); put(s, 21, 11, '#fff');
  rect(s, 13, 13, 4, 4, '#fff'); rect(s, 14, 14, 2, 3, '#222'); put(s, 14, 14, '#fff');
  rect(s, 23, 12, 6, 5, '#222'); line(s, 31, 10, 22, 12, '#222'); line(s, 11, 11, 13, 12, '#222');
  line(s, 16, 20, 24, 20, '#3a1a5a'); put(s, 25, 19, '#3a1a5a'); put(s, 15, 19, '#3a1a5a'); rect(s, 22, 21, 1, 1, '#fff');
  outline(s, OL); return s;
};
M.qilin = () => {
  const s = mk(40, 32), st = '#9a9aa2', gold = '#f6d77a';
  poly(s, [[4, 14], [9, 12], [8, 20], [3, 24], [2, 19]], gold); poly(s, [[6, 15], [8, 14], [7, 19], [4, 21]], '#e8b64c');
  rect(s, 9, 23, 3, 7, dk(st, .25)); rect(s, 14, 24, 3, 6, dk(st, .25)); rect(s, 24, 24, 3, 6, st); rect(s, 29, 23, 3, 7, st);
  [9, 14, 24, 29].forEach(x => rect(s, x, 29, 3, 2, '#e8b64c'));
  sell(s, 19, 19, 12, 6, st);
  ell(s, 28, 15, 4, 7, st);
  poly(s, [[24, 4], [28, 6], [27, 14], [23, 18], [21, 12]], gold); poly(s, [[25, 7], [27, 8], [26, 13], [23, 15]], '#e8b64c');
  sell(s, 31, 10, 5, 5, '#a8a8b0'); ell(s, 35, 12, 3, 2, '#b8b8c0'); put(s, 36, 12, '#222');
  tri(s, 31, 0, 6, 1, gold); put(s, 31, 1, '#fff');
  rect(s, 31, 8, 2, 2, '#ffe27a'); put(s, 32, 9, '#222');
  line(s, 12, 17, 15, 21, '#6a6a72'); line(s, 22, 15, 20, 19, '#6a6a72'); line(s, 20, 19, 23, 22, '#6a6a72');
  [[13, 16], [18, 19], [23, 18]].forEach(([x, y]) => { put(s, x, y, gold); put(s, x + 1, y, '#e8b64c'); });
  outline(s, OL);
  spark(s, 6, 6, '#fff', gold); spark(s, 36, 24, '#fff', gold);
  return s;
};
M.crane = () => {
  const s = mk(40, 32), w = '#f4f4f0';
  line(s, 19, 22, 19, 29, '#c8602a'); line(s, 22, 22, 22, 29, '#c8602a'); rect(s, 16, 30, 5, 1, '#c8602a'); rect(s, 21, 30, 5, 1, '#c8602a');
  poly(s, [[4, 17], [10, 15], [11, 21], [5, 22]], '#e8e8e2'); poly(s, [[2, 21], [6, 19], [7, 23]], '#222');
  sell(s, 20, 18, 10, 6, w);
  poly(s, [[8, 16], [24, 14], [26, 20], [12, 24]], '#e0e0da'); poly(s, [[8, 21], [13, 22], [10, 26], [5, 26]], '#222');
  line(s, 8, 20, 22, 17, '#c8c8c2'); line(s, 10, 22, 22, 20, '#c8c8c2');
  tline(s, 27, 15, 30, 9, w, '#d8d8d2'); tline(s, 30, 9, 29, 5, w, '#d8d8d2');
  disc(s, 29, 4, 2, w); rect(s, 28, 1, 3, 1, '#e5533c'); put(s, 29, 2, '#e5533c');
  line(s, 31, 4, 37, 6, '#f0a030'); put(s, 30, 4, '#222'); put(s, 28, 4, '#222');
  outline(s, OL);
  spark(s, 6, 6, '#fff', '#f6d77a'); spark(s, 35, 18, '#fff', '#f6d77a'); spark(s, 14, 4, '#fff', '#f6d77a');
  return s;
};
M.cat = () => {
  const s = mk(40, 32), b = '#3a2a5a', rim = '#8a6ac0';
  const tail = []; for (let i = 0; i <= 14; i++) { const t = i / 14; tail.push([28 + t * 6 + Math.sin(t * 3) * 2, 28 - t * 16]); }
  tail.forEach(([x, y]) => disc(s, x, y, 2, b));
  sell(s, 20, 23, 9, 8, b);
  rect(s, 14, 28, 4, 3, dk(b, .1)); rect(s, 22, 28, 4, 3, dk(b, .1));
  tri(s, 13, 2, 10, 3, b); tri(s, 27, 2, 10, 3, b); tri(s, 13, 5, 10, 1, '#a06ad8'); tri(s, 27, 5, 10, 1, '#a06ad8');
  sdisc(s, 20, 13, 8, '#44326a');
  rect(s, 14, 12, 4, 4, '#ffe27a'); rect(s, 22, 12, 4, 4, '#ffe27a'); rect(s, 16, 12, 1, 4, '#222'); rect(s, 23, 12, 1, 4, '#222'); put(s, 14, 12, '#fff'); put(s, 22, 12, '#fff');
  put(s, 19, 17, '#f59ab0'); put(s, 20, 17, '#f59ab0'); put(s, 20, 18, '#222');
  line(s, 9, 16, 14, 17, rim); line(s, 9, 19, 14, 18, rim); line(s, 31, 16, 26, 17, rim); line(s, 31, 19, 26, 18, rim);
  outline(s, '#7a5ab8');
  for (let i = 0; i < 26; i++) { const x = 4 + (i * 7) % 33, y = 3 + (i * 11) % 27; if (!get(s, x, y) && dth(x, y) < .4) put(s, x, y, '#5a3a90'); }
  return s;
};
M.dragon = () => {
  const s = mk(40, 32), d = '#5a3a80';
  poly(s, [[15, 15], [1, 3], [4, 12], [2, 19], [9, 18], [14, 23]], '#d8402a'); poly(s, [[3, 6], [6, 12], [4, 16]], '#ff8a3a');
  poly(s, [[25, 15], [39, 3], [36, 12], [38, 19], [31, 18], [26, 23]], '#3a7ad8'); poly(s, [[37, 6], [34, 12], [36, 16]], '#6ab4ff');
  line(s, 15, 15, 2, 3, '#2a1a40'); line(s, 15, 15, 4, 12, '#2a1a40'); line(s, 15, 16, 3, 19, '#2a1a40');
  line(s, 25, 15, 38, 3, '#2a1a40'); line(s, 25, 15, 36, 12, '#2a1a40'); line(s, 25, 16, 37, 19, '#2a1a40');
  poly(s, [[17, 26], [23, 26], [21, 31], [19, 31]], d); tri(s, 20, 28, 32, 2, '#c060ff');
  sell(s, 20, 21, 8, 8, d);
  ell(s, 20, 23, 5, 6, '#c8a0e8'); [19, 22, 25, 28].forEach(y => rect(s, 16, y, 9, 1, '#a07ac8'));
  tri(s, 15, 2, 8, 1, '#f6d77a'); tri(s, 25, 2, 8, 1, '#f6d77a');
  sdisc(s, 20, 11, 6, '#6a4a90');
  rect(s, 16, 9, 3, 3, '#ffe27a'); rect(s, 22, 9, 3, 3, '#ffe27a'); put(s, 17, 10, '#222'); put(s, 23, 10, '#222');
  ell(s, 20, 15, 3, 2, '#8a6ab0'); put(s, 19, 15, '#222'); put(s, 21, 15, '#222'); put(s, 18, 17, '#fff'); put(s, 22, 17, '#fff');
  put(s, 20, 20, '#ff4a4a'); put(s, 19, 21, '#4ad0ff'); put(s, 21, 21, '#6aff6a'); put(s, 20, 22, '#ffe27a');
  outline(s, OL); return s;
};

export { M };
