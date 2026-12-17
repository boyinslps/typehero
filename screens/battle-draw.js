/* 戰鬥畫布繪圖（batch-2 G 從 battle.js 拆出，繪圖逐字搬移）：三條線的預警、
   魔物與勇者、攻擊特效、暗影粒子。
   為什麼獨立一檔：battle.js 有行數上限；繪圖只讀狀態 S 與圖 art、只寫畫布 g，
   跟打字判定、傷害計算分開，改畫面不用碰規則。S.dark 由 battle.js 初始化，這裡只增刪粒子。 */

/** 三條線的中心 x（畫布座標）；battle.js 的起始站位也用它 */
export const LANE_C = [27, 80, 133];

/**
 * @param { g: any, S: any, art: any, SKY: string, LW: number, OX: number, EXTRA: number,
 *           RM: boolean, wmod: any, P: any, nowS: () => number, clamp: Function } o
 *   g＝畫布 2d context；S＝戰鬥狀態；art＝預先畫好的圖；RM＝減少動態效果；P＝組隊接口（可為 null）
 */
export function createBattleDraw({ g, S, art, SKY, LW, OX, EXTRA, RM, wmod, P, nowS, clamp }) {
  function drawDark(T, hx, hy) {
    if (Math.random() < .55) S.dark.push({ x: hx + 8 + Math.random() * 8, y: hy - 24 + Math.random() * 14, vx: (Math.random() - .5) * .3, vy: -.2 - Math.random() * .3, t0: T, life: .8 + Math.random() * .5 });
    S.dark = S.dark.filter(p => T - p.t0 < p.life).slice(-80);
    S.dark.forEach(p => {
      const k = (T - p.t0) / p.life, x = Math.round(p.x + p.vx * (T - p.t0) * 40), y = Math.round(p.y + p.vy * (T - p.t0) * 40);
      g.fillStyle = `rgba(14,6,24,${1 - k})`; g.fillRect(x - 1, y - 1, 3, 3);
      g.fillStyle = `rgba(170,100,240,${(1 - k) * .9})`; g.fillRect(x, y, 1, 1);
    });
  }
  function drawLanes(T) {
    g.save(); g.translate(OX, EXTRA);
    g.fillStyle = 'rgba(0,0,0,.2)'; [1, 54, 107, 159].forEach(x => g.fillRect(x, 52, 1, 44));
    if (S.cast) S.cast.strikes.forEach(st => {
      if (st.done || T < st.warn || (st.cancel && T >= st.cancel)) return;
      const k = clamp((T - st.warn) / (st.hit - st.warn), 0, 1);
      const a = .38 + .5 * k * (Math.sin(T * 22) > 0 ? 1 : .6);
      g.fillStyle = st.slam ? `rgba(80,140,255,${a})` : `rgba(255,50,50,${a})`;
      g.fillRect(LANE_C[st.lane] - 25, 52, 50, 44);
    });
    S.laneFlash = S.laneFlash.filter(f => T - f.t0 < .25);
    S.laneFlash.forEach(f => { g.fillStyle = `rgba(255,255,255,${(1 - (T - f.t0) / .25) * .8})`; g.fillRect(LANE_C[f.lane] - 25, 52, 50, 44); });
    g.restore();
  }
  function draw(T) {
    g.fillStyle = SKY; g.fillRect(0, 0, LW, 96 + EXTRA);
    g.drawImage(art.bg, 0, EXTRA);
    drawLanes(T);
    g.save(); g.translate(OX, EXTRA);
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(80, 61, 32, 4, 0, 0, 7); g.fill();
    const lunge = T - S.mon.lungeAt < .35 ? Math.sin((T - S.mon.lungeAt) / .35 * Math.PI) * 9 : 0;
    const jit = T < (S.mon.shakeUntil || 0) ? Math.round(Math.sin(T * 90) * 3 * ((S.mon.shakeUntil - T) / .28)) : 0;
    const mx = 40 + (S.mon.angry ? Math.round(Math.sin(T * 30)) : 0) + jit, my = -2 + Math.round(Math.sin(T * 2) * 1) + Math.round(lunge);
    g.drawImage(art.monE && !RM && Math.floor(nowS() / 0.8) % 2 ? art.monE[S.mon.angry ? 1 : 0] : (S.mon.angry ? art.monA : art.mon), mx, my);
    if (T < S.mon.flashUntil) g.drawImage(art.monW, mx, my);

    const hy = 88;
    S.hx += (LANE_C[S.lane] - 2 - S.hx) * .35;
    const hx = S.hx, offs = 0, shielding = S.shieldUntil > T;
    S.me.x = 0;
    g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(hx + offs, hy, 8, 2, 0, 0, 7); g.fill();
    const blink = T - S.me.hitAt < .4 && Math.floor(T * 20) % 2 === 0;
    const atk = T - S.me.atkAt < .18 ? -2 : 0;
    if (S.me.down) {
      g.save(); g.globalAlpha = .6; g.filter = 'grayscale(1)';
      g.translate(hx + offs, hy - 6); g.rotate(Math.PI / 2); g.drawImage(art.hero, -13, -15);
      g.restore();
    } else if (!blink) {
      g.drawImage(art.hero, Math.round(hx - 11 + offs), hy - 30 + atk + (Math.sin(T * 4) > 0 ? 0 : 1));
      g.fillStyle = '#ffd24a'; g.fillRect(Math.round(hx - 8), hy + 4, 20, 2);
      if (shielding) {
        g.fillStyle = '#3a6ea5'; g.fillRect(hx - 24, hy - 26, 12, 15); g.fillStyle = '#e8b64c'; g.fillRect(hx - 24, hy - 26, 12, 2);
        g.fillStyle = '#f0f4f8'; g.fillRect(hx - 19, hy - 23, 2, 9); g.fillRect(hx - 22, hy - 19, 8, 2);
        g.strokeStyle = 'rgba(159,216,255,.8)'; g.lineWidth = 1; g.beginPath(); g.arc(hx, hy - 16, 18 + Math.sin(T * 12), 0, 7); g.stroke();
      }
    }
    if (wmod && wmod.dark) drawDark(T, hx, hy); if (P) P.draw(g, T);   // 組隊：隊友固定站位
    S.fx = S.fx.filter(f => T - f.t0 < f.dur);
    S.fx.forEach(f => {
      const p = (T - f.t0) / f.dur, sx = hx + 20 + S.me.x, sy = hy - 24;
      g.lineWidth = 1;
      if (f.kind === 'bolt') { g.strokeStyle = '#c9a6ff'; g.lineWidth = f.w; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + (80 - sx) * p, sy + (34 - sy) * p); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 1; g.stroke(); }
      if (f.kind === 'arrow') { const ax = sx + (84 - sx) * p, ay = sy + (36 - sy) * p; g.strokeStyle = f.gold ? '#ffd24a' : '#dfe6ec'; g.lineWidth = f.gold ? 2 : 1; g.beginPath(); g.moveTo(ax - 9, ay + 3 * p); g.lineTo(ax, ay); g.stroke(); }
      if (f.kind === 'slash') for (let i = 0; i < f.n; i++) { const tp = clamp(p * f.n - i, 0, 1); if (tp > 0 && tp < 1) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(66 + i * 8, 14 + i * 6); g.lineTo(96 - i * 8, 40 + i * 4); g.stroke(); } }
      if (f.kind === 'mg') {
        const tx = 80, ty = 30 + f.jy, ax = sx + (tx - sx) * p, ay = sy + (ty - sy) * p;
        g.strokeStyle = '#ffe9a0'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(ax - 10 * (1 - p * .3), ay + (sy - ty) * .02); g.lineTo(ax, ay); g.stroke();
        g.fillStyle = '#fff'; g.fillRect(Math.round(ax) - 1, Math.round(ay) - 1, 2, 2);
      }
      if (f.kind === 'muzzle') { g.fillStyle = '#fff6c0'; g.fillRect(sx - 1, sy - 2, 5, 4); g.fillStyle = '#ffb030'; g.fillRect(sx + 3, sy - 3, 3, 6); g.fillRect(sx + 1, sy - 4, 2, 2); g.fillRect(sx + 1, sy + 2, 2, 2); }
      if (f.kind === 'cslash') {
        const q = Math.min(1, .55 + p * 2.4);   // 停格那一幀 p≈0 就要看得到斬擊，所以不從 0 開始
        [[62, 8, 98, 52], [98, 8, 62, 52]].forEach(([x0, y0, x1, y1], i) => {
          const e = clamp(q * 2 - i * .5, 0, 1), ex = x0 + (x1 - x0) * e, ey = y0 + (y1 - y0) * e;
          g.strokeStyle = `rgba(27,23,56,${1 - p * .5})`; g.lineWidth = 8; g.beginPath(); g.moveTo(x0, y0); g.lineTo(ex, ey); g.stroke();   // 深色外框：魔物閃白時斬擊才看得到
          g.strokeStyle = `rgba(80,170,255,${1 - p * .6})`; g.lineWidth = 5; g.beginPath(); g.moveTo(x0, y0); g.lineTo(ex, ey); g.stroke();
          g.strokeStyle = `rgba(255,255,255,${1 - p * .5})`; g.lineWidth = 2; g.stroke();
        });
        const r = 6 + p * 22;
        g.fillStyle = `rgba(255,246,192,${1 - p})`;
        for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + .4; g.fillRect(Math.round(80 + Math.cos(a) * r) - 1, Math.round(30 + Math.sin(a) * r) - 1, 3, 3); }
      }
      if (f.kind === 'cflash') { g.fillStyle = `rgba(255,255,255,${(1 - p) * .4})`; g.fillRect(-OX, -EXTRA, LW, 96 + EXTRA); }
      if (f.kind === 'spark') { g.fillStyle = '#fff'; g.fillRect(f.x, f.y - 2, 1, 5); g.fillRect(f.x - 2, f.y, 5, 1); g.fillStyle = '#ffd24a'; g.fillRect(f.x - 1, f.y - 1, 3, 3); }
    });
    g.restore();
  }
  return { draw, drawDark };
}
