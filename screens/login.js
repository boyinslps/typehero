// 登入畫面（新世界優先）：像素場景＋登入卡。登入「邏輯」（查紀錄、固定姓名、進新世界的判斷）
// 留在 oldworld/auth.js，因為舊世界也要用；這裡只管畫面與事件，所以需要的東西都從 app/main.js 傳進來（L），
// 不 import app/ 或 oldworld/（screens 不准往上依賴）。
// 舊世界會在之後移除，所以舊世界的入口與紀錄縮成小小的，但 id 都保留給測試與舊流程用。
import { PX } from '../art/px.js';
import { injectUi } from '../art/ui.js';
import { mountLoginScene } from '../art/login-scene.js';
import { chibiOf, heroOf, hrProgress } from '../art/card.js';
import { curWeapon, weaponBase } from '../core/gear/weapons.js';
import { normalizeNw } from '../core/save/normalize.js';
import { LOGIN_CSS } from './login-css.js';

/* 還沒登入、或撈不到紀錄時用的預設小人（跟場景裡的獵人同一套顏色） */
const GUEST = { armor: '#2f7a78', trim: '#e8b64c', hair: '#5a3a22', style: 'short' };

const MARKUP = `
<div class="lg-scene" id="lg-scene" aria-hidden="true">
  <div class="lg-title">
    <div class="lg-logo"><span class="lg-wp0" data-w="staff"></span><h2 class="px-title">打字勇者</h2><span class="lg-wp0" data-w="dagger"></span></div>
    <div class="lg-sub"><span class="px-chip">新世界</span><span class="px-text">全班一起討伐怪獸</span></div>
  </div>
</div>
<div class="lg-col">
 <form id="login-form" class="px-panel lg-card" novalidate>
  <div id="lg-who" class="px-panel in lg-who" aria-live="polite"></div>
  <div class="lg-row" role="group" aria-label="班級">
    <div class="lg-f s"><label for="in-grade">年級</label><div class="lg-sel"><select id="in-grade" class="lg-in"></select></div></div>
    <div class="lg-f"><label for="in-class">班別</label><div class="lg-sel"><select id="in-class" class="lg-in"></select></div></div>
  </div>
  <div class="lg-row">
    <div class="lg-f s"><label for="in-seat">座號</label>
      <input id="in-seat" class="lg-in" type="number" inputmode="numeric" min="1" max="60" placeholder="必填" autocomplete="off"></div>
    <div class="lg-f"><label for="in-name">姓名</label>
      <input id="in-name" class="lg-in" type="text" maxlength="10" placeholder="請填你想讓大家看到的名字" autocomplete="off"></div>
  </div>
  <p id="login-name-note" class="lg-note">名字第一次登入後就固定了，之後會加密碼。</p>
  <p id="login-hint" class="lg-note hint">第一次來把座號和姓名都填上；之後只要填座號，就會自動帶出你的紀錄。</p>
  <button id="btn-nw-enter" type="submit" class="px-btn gold lg-go">進入新世界</button>
  <div class="lg-alt">
    <button id="btn-enter" type="button" class="px-btn lg-small">舊世界</button>
    <button id="btn-nw" type="button" class="px-btn lg-small">新世界預告・投票</button>
    <a href="wiki.html" target="_blank" rel="noopener" class="px-btn lg-small" style="text-decoration:none">📖 冒險者圖鑑</a>
  </div>
  <p id="login-err" class="lg-err hidden" role="alert"></p>
  <details id="login-history" class="lg-old hidden">
    <summary>舊世界紀錄</summary>
    <div class="px-panel in">
      <div class="oh"><div id="lh-badge" class="ob"></div>
        <div><div id="lh-title" style="font-weight:900;font-size:18px;color:#fff">見習生</div><div id="lh-next" style="font-size:12px;color:#b9b0e8"></div></div></div>
      <div class="st">
        <div><b id="lh-best">0</b><span>歷史最高傷害</span></div>
        <div><b id="lh-wpm">0</b><span>每分鐘字</span></div>
        <div><b id="lh-kills">0</b><span>最高等級</span></div>
      </div>
      <p>挑戰次數：<span id="lh-plays">0</span></p>
      <p id="lh-bestgame"></p><p id="lh-unlock" style="color:#ffd98a"></p><p id="lh-last"></p>
    </div>
  </details>
 </form>
</div>`;

const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

/**
 * @param {{ $: (id: string) => any, doLogin: (toNw?: boolean) => any, scheduleLookup: () => void, nameTyped: () => void,
 *           onLoginEvent: (fn: (ev: any) => void) => void }} L
 */
export function installLogin(L) {
  const { $ } = L, root = $('screen-login');
  injectUi();
  const st = document.createElement('style'); st.textContent = LOGIN_CSS; document.head.appendChild(st);
  root.classList.remove('fade-in');                     // 舊的 fade-in 用 transform，會讓 fixed 的場景跑位
  root.innerHTML = MARKUP;
  root.querySelectorAll('.lg-wp0').forEach(s => s.appendChild(PX.canvas('weapon', s.dataset.w, 3)));

  let nwOn = true;
  const card = $('login-form');
  const scene = mountLoginScene($('lg-scene'), g => {
    const px = v => v * g.s + 'px';
    root.style.setProperty('--gx', px(g.gx));
    root.style.setProperty('--tt', Math.max(g.wide ? 70 : 52, g.gt * g.s - (g.wide ? 128 : 86)) + 'px');
    root.style.setProperty('--ct', px(g.gb + 8));
  });
  /* 場景角落的小光點：不影響操作，只是讓門看起來有魔力在飄 */
  const sc = $('lg-scene');
  for (let i = 0; i < 9; i++) {
    const s = el('i', 'lg-spark' + (i % 3 === 0 ? ' g' : ''));
    s.style.cssText = `left:${8 + i * 4.5}%;top:${48 + (i * 7) % 30}%;animation-delay:${(i * .7).toFixed(1)}s;--dx:${(i % 2 ? 14 : -14)}px`;
    sc.appendChild(s);
  }

  /* ── 歡迎卡：沒有資料＝邀請、只有舊世界紀錄＝問候、有新世界存檔＝獵人摘要 ── */
  const who = $('lg-who');
  const avatar = look => { const a = el('div', 'lg-av'); a.appendChild(PX.chibi(look, 'down', 0, 4)); return a; };
  function paintWho(ev) {
    who.replaceChildren();
    let nw = null;
    if (ev && ev.nw) { try { nw = normalizeNw(ev.nw); } catch (e) { nw = null; } }
    const name = ev && ev.hist && ev.hist.name;
    if (nw && nw.starter) {                              // 有新世界存檔：用他自己的造型、等級、武器
      const p = hrProgress(nw), wk = weaponBase(curWeapon(nw) || 'staff'), tx = el('div', 'tx');
      tx.append(el('div', 'nm', '歡迎回來，' + (name || '獵人')));
      const chips = el('div', 'chips'); chips.append(el('span', 'px-chip', '獵人 Lv ' + nw.hr));
      if (ev.nwTitle) chips.append(el('span', 'px-chip', ev.nwTitle));
      tx.append(chips);
      const bar = el('div', 'px-bar xp'), fill = el('i'); fill.style.width = p.pct + '%'; bar.append(fill);
      bar.setAttribute('role', 'img'); bar.setAttribute('aria-label', '獵人經驗 ' + p.text);
      tx.append(bar);
      const wp = el('div', 'lg-wp');
      try { wp.appendChild(PX.canvas('weapon', wk, 2)); } catch (e) { wp.appendChild(PX.canvas('weapon', 'staff', 2)); }
      who.append(avatar(chibiOf(nw)), tx, wp);
      scene.setHero(heroOf(nw));                         // 門前的獵人也換成他的樣子
      return;
    }
    scene.setHero(null);
    const tx = el('div', 'tx');
    if (name) { tx.append(el('div', 'nm', '歡迎回來，' + name), el('div', 'sm', '新世界還沒去過，進去看看吧！')); }
    else { tx.append(el('div', 'nm', '勇者，報上名來'), el('div', 'sm', '填好座號，就能出發！')); }
    who.append(avatar(GUEST), tx);
  }
  paintWho(null);

  /* ── 新世界入口開不開：關著時舊世界按鈕升成主要按鈕（規則在 auth.js 的 paintLoginNw） ── */
  function paintMode(on) {
    nwOn = on;
    card.classList.toggle('nwoff', !on);
    const old = $('btn-enter');
    old.className = on ? 'px-btn lg-small' : 'px-btn gold lg-go';
    old.textContent = on ? '舊世界' : '進入戰場';
  }
  L.onLoginEvent(ev => { if (ev.type === 'lookup') paintWho(ev.id ? ev : null); else if (ev.type === 'nwMode') paintMode(ev.on); });

  /* ── 事件 ── */
  const go = () => L.doLogin(nwOn);                      // Enter 與主要按鈕一樣：能進新世界就進新世界
  card.addEventListener('submit', e => { e.preventDefault(); go(); });
  /* 按鈕本身永遠「登入後交給新世界的門檻判斷」（就算 nwMode=關閉 被硬點，gate 也會擋並說明） */
  $('btn-nw-enter').addEventListener('click', e => { e.preventDefault(); L.doLogin(true); });
  $('btn-enter').addEventListener('click', () => L.doLogin());
  $('in-grade').addEventListener('change', L.scheduleLookup);
  $('in-class').addEventListener('change', L.scheduleLookup);
  $('in-seat').addEventListener('input', L.scheduleLookup);
  $('in-name').addEventListener('input', L.nameTyped);

  /* ── 場景只在登入頁顯示時才動：進遊戲後停掉計時器，不白白吃 CPU ── */
  const sync = () => {
    const on = !root.classList.contains('hidden');
    document.body.classList.toggle('on-login', on);
    if (on) scene.start(); else scene.stop();
  };
  new MutationObserver(sync).observe(root, { attributes: true, attributeFilter: ['class'] });
  addEventListener('resize', () => { if (!root.classList.contains('hidden')) scene.redraw(); });
  sync();
}
