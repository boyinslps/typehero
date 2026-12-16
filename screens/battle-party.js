/* 組隊戰鬥接進 battle.js 的接口（GDD §17.3、§23.3）。
   為什麼獨立一檔：battle.js 有行數上限、只准減不准增；組隊要的東西（共用血條、全隊共用倒下次數、每 3 秒回報、
   隊友在戰場上的樣子與動作、點名條打字拉起倒下的隊友、四個固定表情）全收在這裡，battle.js 只在 tick／畫面／倒下／結束／結果幾處留一小段呼叫。
   魔物血量＝最大血量 − 全員累計傷害：每個人只回報自己的累計傷害，所以不會有人覆蓋別人的寫入。
   誰先把血打到 0 誰就 finish('win') 並回報 over:'win'，其他人在下一次收到時一起結束；隊友的傷害晚幾秒才看到，只影響血條，不影響輸贏。
   動作（打擊、舉盾、閃避）搭每 3 秒回報的便車，另外每人最多每秒多寫 1 次（GDD §23.3），所以畫面上的隊友動作最多晚 1～3 秒，只是好看。
   拉起：倒下的人不會自己站起來（隊友都倒了、或躺超過 20 秒除外）；隊友點左邊他的名條、打對一題，就寫一個 rv 時間戳到他的文件，他收到後以半血站起來。 */
import { BAL } from '../data/balance.js';
import { weaponBase } from '../core/gear/weapons.js';

const REPORT_S = 3, ACT_GAP_S = 1, SOLO_STAND_S = 20, EMO_SHOW_S = 4;
/** 隊友在戰場上的固定站位（不傳座標）：最多 3 位隊友 */
const SLOT = [[12, 76], [148, 76], [46, 70]];
/** 每位隊友一個顏色：戰場上頭頂的箭頭和左邊名條的色塊同色，才認得出誰是誰（畫布太小，寫不了名字） */
const MATE_C = ['#5ec8ff', '#ff8ad8', '#9be36b'];
export const EMOTES = ['👍', '加油', '等我一下', '謝謝'];
const esc = s => String(s == null ? '' : s).replace(/[<>&"]/g, '');

/**
 * @param {any} S  戰鬥狀態（battle.js 的 S）
 * @param {any} cfg  startBattle 的設定；cfg.party＝{ n, guest, others(), peers(), report(snap), heal(id), selfRv(), emote(k) }
 * @param {{ finish: (r: string) => void, banner: (t: string, c?: string, small?: boolean) => void, root: HTMLElement, PX: any, floatText?: (t: string, x: number, y: number, c: string, big: boolean) => void }} api
 */
export function partyHooks(S, cfg, api) {
  const P = cfg.party, rv0 = Date.now(), nowT = () => performance.now() / 1000;
  let nextReport = 0, nextHud = 0, hud = null, lastHtml = '', lastImm = -9, wasDown = false, healId = '', myAct = null, actN = 0, rvSeen = rv0, pend = false;
  const sprites = new Map(), anim = new Map(), emoSeen = new Map(), dmgSeen = new Map();
  const dealt = () => Math.round(S.dmgType + S.dmgFlow);
  const snap = over => ({ dmg: dealt(), hp: Math.max(0, Math.round(S.me.hp)), max: S.me.max, downs: S.me.downs, down: S.me.down ? 1 : 0, over: over || '', acc: S.typed ? Math.round(S.correct / S.typed * 100) : 0, ok: S.dodgeOk + S.defOk, act: myAct });
  /* 動作來得太密（1 秒內第二下）先記著，等滿 1 秒就補送，不要等到下一次 3 秒回報才送（不然隊友常常看不到舉盾） */
  const send = (force, T) => { if (force || T - lastImm >= ACT_GAP_S) { lastImm = T; pend = false; P.report(snap('')); } else pend = true; };

  /* 名條：點倒下的隊友就進入「治療」，下一題打對就拉起他；再點一次取消 */
  function paintHud(T) {
    if (!hud) {
      hud = document.createElement('div');
      hud.className = 'px-panel'; hud.style.cssText = 'position:absolute;left:8px;top:64px;z-index:5;padding:6px 8px;font-size:.78em;min-width:136px';
      api.root.appendChild(hud);
      hud.addEventListener('click', e => {
        const h = e.target.closest('[data-heal]'), em = e.target.closest('[data-emo]');
        if (em) P.emote(+em.dataset.emo);
        else if (h) { const id = h.dataset.heal; healId = healId === id ? '' : id; if (healId) api.banner('打字治療！打對一題就拉起來', '#8ec96b', true); lastHtml = ''; paintHud(nowT()); }
      });
    }
    const html = P.peers().map((m, i) => {
      let em = emoSeen.get(m.id); if (m.emo && (!em || em.n !== m.emo.n)) emoSeen.set(m.id, em = { n: m.emo.n, t0: T });
      const bubble = em && m.emo && T - em.t0 < EMO_SHOW_S ? ` <b style="color:#ffd98a">${EMOTES[m.emo.k] || ''}</b>` : '';
      const pct = m.max ? Math.max(0, Math.min(100, m.hp / m.max * 100)) : 0, sel = healId === m.id;
      return `<div ${m.down ? `data-heal="${esc(m.id)}" style="cursor:pointer;pointer-events:auto;` : 'style="'}margin:2px 0;${m.down ? 'opacity:.9' : ''}${sel ? ';outline:2px solid #8ec96b' : ''}"><div class="px-text"><span style="display:inline-block;width:9px;height:9px;background:${MATE_C[i % MATE_C.length]};border:2px solid #0a0714;margin-right:3px"></span>${m.down ? '💤' : '🛡'} ${esc(m.name)}${bubble}${m.title ? `<div style="font-size:.85em;color:#ffd98a">${api.PX.badge(Math.min(3, Math.max(1, +m.tn || 1)), 1)} ${esc(m.title)}</div>` : ''}${m.down ? ` <span style="color:#8ec96b">${sel ? '打字中…' : '點我治療'}</span>` : ''}</div><div class="px-bar"><i style="width:${pct}%"></i></div></div>`;
    }).join('') + `<div style="display:flex;gap:3px;margin-top:4px;flex-wrap:wrap">${EMOTES.map((t, i) => `<button class="px-btn" data-emo="${i}" style="font-size:.85em;padding:1px 5px">${t}</button>`).join('')}</div>`;
    if (html !== lastHtml) { lastHtml = html; hud.innerHTML = html; }
  }

  return {
    n: P.n,
    /** 回傳 true＝這一格已經結束戰鬥，battle.js 的 tick 不用再往下跑 */
    tick(T) {
      const o = P.others();
      S.mon.hp = Math.max(0, S.mon.max - dealt() - o.dmg);
      if (!S.mon.angry && S.mon.hp > 0 && S.mon.hp <= S.mon.max * BAL.angryAt) { S.mon.angry = true; api.banner('吼！牠生氣了！', '#ff6a4a'); }
      if (S.mon.hp <= 0 || o.over === 'win') { api.finish('win'); return true; }
      if (o.over === 'fail' || S.me.downs + o.downs >= BAL.downMax) { api.finish('fail'); return true; }
      /* 隊友拉起我：rv 是他寫進我文件的時間戳；站起來由 battle.js 原本的起身那段做，這裡只告訴它「半血、可以起來了」 */
      const rv = P.selfRv();
      if (S.me.down && rv > rvSeen) { rvSeen = rv; S.reviveHalf = true; S.me.downUntil = 0; }
      if (S.me.down !== wasDown) { wasDown = S.me.down; if (healId && S.me.down) healId = ''; send(true, T); }
      if (T >= nextReport) { nextReport = T + REPORT_S; lastImm = T; pend = false; P.report(snap('')); }
      else if (pend && T - lastImm >= ACT_GAP_S) send(false, T);
      if (T >= nextHud) { nextHud = T + 0.5; paintHud(T); }
      return false;
    },
    othersDowns: () => P.others().downs,
    /** 倒下的人什麼時候可以自己站起來：被拉起了、隊友都倒了或走了、或躺太久（不然全隊倒光會卡住） */
    mayStand(T) { return !!S.reviveHalf || P.peers().every(m => m.down || m.out) || T - S.downAt > SOLO_STAND_S; },
    /** 送出一題之後：正在治療就把這題拿去拉人，回傳 true＝這題用掉了、不打魔物 */
    heal(res) {
      if (!healId) return false;
      const m = P.peers().find(p => p.id === healId);
      if (!m || !m.down || S.me.down) { healId = ''; lastHtml = ''; return false; }
      if (res.perfect) { P.heal(healId); api.banner('💗 拉起來了！', '#8ec96b'); healId = ''; lastHtml = ''; }
      else api.banner('打錯了，再試一次！', '#e5a95f', true);
      return true;
    },
    /** 自己的動作（打擊、舉盾、閃避）：記下來，搭下一次回報；每秒最多額外多寫 1 次 */
    act(kind) { myAct = { k: kind, n: ++actN }; send(false, nowT()); },
    /** 在戰場上畫隊友：固定站位，看到對方的新動作（n 變了）就演一次；動作晚 1～3 秒才到，所以演得比自己的大、久一點，才看得到 */
    draw(g, T) {
      P.peers().forEach((m, i) => {
        const [x0, y] = SLOT[i % SLOT.length], col = MATE_C[i % MATE_C.length];
        let spr = sprites.get(m.id); if (!spr && m.hero) { try { spr = api.PX.hero(m.hero, 1); } catch (e) { spr = null; } if (spr) sprites.set(m.id, spr); }
        if (!spr) return;
        let a = anim.get(m.id); if (!a) anim.set(m.id, a = { n: -1, t0: -9, k: '', hp: m.hp, hurt: -9 });
        if (m.act && m.act.n !== a.n) { a.n = m.act.n; a.t0 = T; a.k = m.act.k; }
        if (m.hp < a.hp) a.hurt = T; a.hp = m.hp;
        /* 隊友的傷害一跳就在魔物身上冒數字、閃一下：隊友打中了，自己這邊也看得到 */
        const d0 = dmgSeen.get(m.id), dmg = +m.dmg || 0;
        if (d0 !== undefined && dmg > d0 && api.floatText) { api.floatText(String(dmg - d0), 60 + Math.random() * 40, 16 + Math.random() * 16, col, false); S.mon.flashUntil = Math.max(S.mon.flashUntil || 0, T + .12); }
        dmgSeen.set(m.id, dmg);
        const dt = T - a.t0;
        g.save();
        g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(x0, y, 8, 2, 0, 0, 7); g.fill();
        if (m.down) { g.globalAlpha = .6; g.filter = 'grayscale(1)'; g.translate(x0, y - 6); g.rotate(Math.PI / 2); g.drawImage(spr, -13, -15); }
        else {
          const dx = a.k === 'dodge' && dt < .45 ? Math.round(Math.sin(dt / .45 * Math.PI) * 10) * (x0 > 80 ? -1 : 1) : 0, up = a.k === 'atk' && dt < .25 ? -3 : 0, hx = x0 + dx;
          const blink = T - a.hurt < .4 && Math.floor(T * 20) % 2 === 0;
          g.globalAlpha = blink ? .35 : 1; g.drawImage(spr, Math.round(hx - 11), y - 30 + up + (Math.sin(T * 4 + i) > 0 ? 0 : 1));
          g.globalAlpha = 1;
          /* 頭上的顏色箭頭（跟名條同色） */
          g.fillStyle = '#0a0714'; g.fillRect(Math.round(hx) - 3, y - 35, 7, 4); g.fillStyle = col; g.fillRect(Math.round(hx) - 2, y - 35, 5, 2); g.fillRect(Math.round(hx) - 1, y - 33, 3, 1);
          if (a.k === 'dodge' && dt < .45) { g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(Math.round(hx - dx * .6) - 1, y - 24, 2, 14); }
          if (a.k === 'guard' && dt < 1.6) {   // 跟自己舉盾一樣的盾＋光圈
            const sx = Math.round(hx) - 24;
            g.fillStyle = '#3a6ea5'; g.fillRect(sx, y - 26, 12, 15); g.fillStyle = '#e8b64c'; g.fillRect(sx, y - 26, 12, 2);
            g.fillStyle = '#f0f4f8'; g.fillRect(sx + 5, y - 23, 2, 9); g.fillRect(sx + 2, y - 19, 8, 2);
            g.strokeStyle = 'rgba(159,216,255,.8)'; g.lineWidth = 1; g.beginPath(); g.arc(hx, y - 16, 18 + Math.sin(T * 12), 0, 7); g.stroke();
          }
          if (a.k === 'atk' && dt < .35) {   // 武器的招式飛向魔物：法杖紫色光束、弓／弩箭、刀劍白色劍氣
            const p = dt / .35, sx = hx, sy = y - 22, ex = sx + (80 - sx) * p, ey = sy + (34 - sy) * p, wk = m.wk || '';
            if (wk === 'staff') { g.strokeStyle = '#c9a6ff'; g.lineWidth = 3; g.beginPath(); g.moveTo(sx + (ex - sx) * .4, sy + (ey - sy) * .4); g.lineTo(ex, ey); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 1; g.stroke(); }
            else if (wk === 'bow' || wk === 'crossbow') { const ux = (80 - sx) / 80, uy = (34 - sy) / 80; g.strokeStyle = '#dfe6ec'; g.lineWidth = 1; g.beginPath(); g.moveTo(ex - ux * 9, ey - uy * 9); g.lineTo(ex, ey); g.stroke(); g.fillStyle = col; g.fillRect(Math.round(ex - ux * 9) - 1, Math.round(ey - uy * 9) - 1, 2, 2); }
            else { g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.beginPath(); g.arc(ex, ey, 6, -1.2, 1.2); g.stroke(); }
            if (p > .85) { g.fillStyle = '#fff7c8'; g.fillRect(78, 32, 5, 5); }
          }
        }
        g.restore();
      });
    },
    /** 結束時多寫一次最後的狀態（含輸贏），隊友才會一起結束；撤退只記自己的傷害，不影響別人 */
    final(result) { P.report(snap(result === 'win' || result === 'fail' ? result : 'out')); if (hud) hud.remove(); }
  };
}
