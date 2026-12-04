// 登入畫面的像素場景：夜空、月亮、遠山、獵人村剪影、發光的新世界之門與站在門前的獵人。
// 為什麼獨立一檔：登入畫面是學生每天第一眼看到的東西，要讓人一看就知道「這是新世界」，
// 所以場景用跟村莊、傳送門同一套 PX 工具畫（不放圖檔）；畫面程式（screens/login.js）只管表單。
// 為什麼像素格是整數倍：UI-ART-SPEC §1，整張場景只用一個倍率 s，不補間。
import { mk, put, rect, ell, disc, sky, rng, dth, mix, blit } from './core.js';
import { buildingGrid, doorGrid } from './village.js';
import { PX } from './px.js';

const TOWN = ['academy', 'shop', 'forge', 'quest', 'armor', 'equip', 'rooms', 'notice', 'storage'];
const LIT = new Set(['#f6d77a', '#ffe27a']);   // 窗戶的亮色：剪影裡只有它們保持亮著，看起來像夜裡的燈
const DEFAULT_HERO = { armor: '#2f7a78', trim: '#e8b64c', cape: '#4b22a8', hair: '#5a3a22', style: 'short', weapon: 'staff' };

/** 依視窗大小算出像素倍率與各物件位置（單位：邏輯像素），電腦與手機共用同一套規則 */
export function sceneLayout(W, H) {
  const wide = W >= 820;
  const s = wide ? (W >= 1600 ? 5 : 4) : 3;
  const lw = Math.ceil(W / s), lh = Math.ceil(H / s);
  const gk = wide ? 2 : 1;                                   // 門的倍率（整數）
  const hy = Math.round(lh * (wide ? .74 : .32));              // 地平線
  const gb = hy + 12, gh = 56 * gk, gw = 40 * gk;            // 門底、門高、門寬
  const gx = Math.round(wide ? lw * .27 : lw / 2);
  return { wide, s, lw, lh, gk, hy, gb, gh, gw, gx, gt: gb - gh };
}

function drawStatic(L) {
  const { lw, lh, hy, gb, gw, gx, wide } = L, g = mk(lw, lh), R = rng(11);
  sky(g, ['#0b0818', '#150f2e', '#241650', '#3a2178', '#5a2fa0'], 0, hy + 6);
  for (let i = 0, n = Math.round(lw * lh / 240); i < n; i++) {
    const x = Math.floor(R() * lw), y = Math.floor(R() * hy * .85), c = R() < .3 ? '#ffffff' : R() < .5 ? '#d9ccff' : '#8a76d8';
    put(g, x, y, c);
    if (c === '#ffffff' && R() < .5) { put(g, x - 1, y, '#8a76d8'); put(g, x + 1, y, '#8a76d8'); put(g, x, y - 1, '#8a76d8'); put(g, x, y + 1, '#8a76d8'); }
  }
  /* 月亮：暈光用抖動點，邊緣才不會像模糊的漸層 */
  const mx = Math.round(lw * (wide ? .52 : .86)), my = Math.round(hy * (wide ? .3 : .62)), mr = wide ? 11 : 8;
  for (let y = -mr * 2; y <= mr * 2; y++) for (let x = -mr * 2; x <= mr * 2; x++) {
    const d = Math.hypot(x, y); if (d > mr && d < mr * 2 && dth(x + mx, y + my) < (1 - (d - mr) / mr) * .5) put(g, mx + x, my + y, '#4a3590');
  }
  disc(g, mx, my, mr, '#d9d2c0'); disc(g, mx - 1, my - 1, mr - 1, '#f4efe0');
  [[-3, -2, 2], [3, 3, 2], [2, -4, 1]].forEach(([dx, dy, r]) => disc(g, mx + dx, my + dy, r, '#d9d2c0'));
  /* 遠山兩層 */
  const ridge = (base, amp, f1, f2, ph, c) => { for (let x = 0; x < lw; x++) { const h = Math.round(base + amp * Math.sin(x * f1 + ph) + amp * .6 * Math.sin(x * f2 + ph * 2)); rect(g, x, h, 1, hy + 8 - h, c); } };
  ridge(hy - 22, 7, .045, .13, 1, '#2a1c5a'); ridge(hy - 12, 5, .07, .21, 4, '#1d1440');
  /* 獵人村剪影：門兩側各排幾棟，離門遠的比較低，避開門的位置 */
  let k = 0;
  for (let x = -14; x < lw; x += 40, k++) {
    if (Math.abs(x + 24 - gx) < gw / 2 + 14) continue;
    const spr = buildingGrid(TOWN[k % TOWN.length]), oy = hy - 40 + (k % 2) * 5, f = .6 + (k % 3) * .04;
    for (let j = 0; j < 48; j++) for (let i = 0; i < 48; i++) {
      const c = spr.d[j * 48 + i]; if (c) put(g, x + i, oy + j, LIT.has(c) ? c : mix(c, '#150f2e', f));
    }
  }
  rect(g, 0, hy + 6, lw, lh - hy - 6, '#16122a');
  /* 地面：夜裡的草地，和一條從門口通到畫面下緣的石板路 */
  for (let y = hy + 6; y < lh; y++) for (let x = 0; x < lw; x++) {
    const n = (x * 13 + y * 7) % 11; put(g, x, y, n === 0 ? '#2c4a44' : n < 3 ? '#1f3a38' : '#1a2a34');
  }
  for (let y = gb - 2; y < lh; y++) {
    const t = (y - gb) / Math.max(1, lh - gb), hw = Math.round(gw * .42 + t * (wide ? 32 : 36));
    for (let x = gx - hw; x <= gx + hw; x++) {
      const row = Math.floor((y - gb) / 5), joint = (x + (row % 2) * 5) % 10 === 0 || (y - gb) % 5 === 0;
      put(g, x, y, joint ? '#2e2548' : (x - gx) < -hw + 2 ? '#6a5ab0' : ((row + x) % 7 === 0 ? '#5a4c8a' : '#4a3f68'));
    }
  }
  /* 門的光暈 */
  const gcy = gb - L.gh / 2, R2 = gw * 1.2;
  for (let y = Math.floor(gcy - R2); y < gcy + R2; y++) for (let x = Math.floor(gx - R2); x < gx + R2; x++) {
    const d = Math.hypot((x - gx) * .9, y - gcy); if (d < R2 && dth(x, y) < (1 - d / R2) * .5) put(g, x, y, d < R2 * .55 ? '#7b4dff' : '#4b22a8');
  }
  /* 火把 */
  [-1, 1].forEach(sd => {
    const tx = gx + sd * (gw / 2 + 9), ty = gb - 2;
    for (let y = -16; y <= 16; y++) for (let x = -16; x <= 16; x++) { const d = Math.hypot(x, y); if (d < 16 && dth(tx + x, ty - 14 + y) < (1 - d / 16) * .35) put(g, tx + x, ty - 14 + y, '#8a3a1a'); }
    rect(g, tx, ty - 10, 2, 12, '#7a4a22'); rect(g, tx - 1, ty - 11, 4, 2, '#3a2414');
    rect(g, tx - 1, ty - 16, 4, 5, '#ff6a2e'); rect(g, tx, ty - 18, 2, 7, '#ff9f3c'); rect(g, tx, ty - 15, 2, 3, '#ffe27a'); put(g, tx + 1, ty - 19, '#ff6a2e');
  });
  return g;
}

/**
 * @param {HTMLElement} host 場景要放的容器（position:fixed 鋪滿）
 * @param {(L: ReturnType<typeof sceneLayout>) => void} [onLayout] 排版算好就通知畫面（標題、表單要對齊門）
 */
export function mountLoginScene(host, onLayout) {
  const bg = document.createElement('canvas'), gate = document.createElement('canvas'), heroBox = document.createElement('div');
  bg.className = 'lg-bg px-img'; gate.className = 'lg-gate px-img'; heroBox.className = 'lg-hero px-img';
  host.append(bg, gate, heroBox);
  let L = null, phase = 0, timer = 0, heroLook = DEFAULT_HERO;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;   // 動態效果要尊重系統的「減少動態」

  function paintGate() {
    const c = blit(doorGrid('open', phase), L.gk * L.s, false), g = gate.getContext('2d');
    g.clearRect(0, 0, gate.width, gate.height); g.drawImage(c, 0, 0);
  }
  function paintHero() {
    if (!L) return;
    const c = PX.hero(heroLook, L.s);
    heroBox.replaceChildren(c);
    /* 站在門前偏右一點；腳下留影子（畫在場景裡），所以放在地平線之下 */
    heroBox.style.left = Math.round((L.gx + (L.wide ? 30 : 28) - 11) * L.s) + 'px';
    heroBox.style.top = Math.round((L.gb + (L.wide ? 8 : 6) - 30) * L.s) + 'px';
  }
  function redraw() {
    const W = host.clientWidth || innerWidth, H = host.clientHeight || innerHeight;
    const n = sceneLayout(W, H);
    if (L && n.lw === L.lw && n.lh === L.lh && n.s === L.s) return;
    L = n;
    bg.width = L.lw * L.s; bg.height = L.lh * L.s;
    const g = drawStatic(L);
    /* 英雄腳下的影子 */
    ell(g, L.gx + (L.wide ? 30 : 28), L.gb + (L.wide ? 8 : 6), 9, 2, '#0b0818');
    bg.getContext('2d').drawImage(blit(g, L.s, false), 0, 0);
    gate.width = 40 * L.gk * L.s; gate.height = 56 * L.gk * L.s;
    gate.style.left = Math.round((L.gx - 20 * L.gk) * L.s) + 'px'; gate.style.top = Math.round(L.gt * L.s) + 'px';
    paintGate(); paintHero();
    if (onLayout) onLayout(L);
  }
  const tick = () => { phase = (phase + .35) % 6.28; paintGate(); };
  return {
    redraw,
    /** 換成登入同學自己的造型（沒有就回預設） */
    setHero(look) { heroLook = look || DEFAULT_HERO; paintHero(); },
    start() { redraw(); if (!still && !timer) timer = setInterval(tick, 170); },
    stop() { clearInterval(timer); timer = 0; },
    layout: () => L
  };
}
