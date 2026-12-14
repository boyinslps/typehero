/* 背包視窗：裝備、道具、材料、圖紙、圖鑑分頁，以及稱號編輯。按 B 開關背包的鍵盤監聽也在這裡。
   plainRegion／monSp 是 R6 時留的本地複本（舊 Pages 快取混搭用），行為跟 core/combat/monsters.js 同名函式一樣，這裡維持原樣。 */
import { curWeapon, weaponInfo } from '../core/gear/weapons.js';
import { gearTab, matsTab, bpTab } from './forge.js';
import { stageOpen } from '../core/util/flags.js';
import { ITEM_DEFS } from '../data/shop.js';
import { MONSTERS, ELEM } from '../data/monsters.js';
import { STARTERS, LOCKED_WEAPONS } from '../data/weapons.js';
import { titleFxHtml, ensureTitleFxCss } from '../art/title-fx.js';
import { titleBadgeHtml, tierOf, CARD_CSS, equipSlotHtml, flowText, EQUIP_LEFT, EQUIP_RIGHT } from '../art/card.js';
import { PX } from '../art/px.js';
import { wordById, WORDS, wordOpen, setTitleParts } from '../core/progress/words.js';
import { WORD_GROUPS } from '../data/words.js';
import { doEquip } from '../core/gear/forge.js'; import { mountGearTip } from './gear-compare.js'; import { lootOn } from '../core/gear/formula.js'; import './gear-manual.js';
import { REGIONS } from '../data/regions.js';

/* R6：nw-data.js 新增的 export 這版先不跨檔 import（Pages 快取讓新舊檔混搭），以下是 nw-data.js 同名函式的本地複本；下一版改回 import 並刪掉 */
const plainRegion = rk => !!(REGIONS[rk] && REGIONS[rk].plain);

const monSp = (mk, rk, elite) => {
  const m = MONSTERS[mk]; if (!m) return '';
  if (rk) return plainRegion(rk) && !elite ? '沒有特別的能力，專心打字就好。' : m.sp;
  const rs = Object.keys(REGIONS).filter(k => (REGIONS[k].mons || []).includes(mk));
  const hasPlain = rs.some(plainRegion), other = rs.find(k => !plainRegion(k));
  return hasPlain && other ? `${REGIONS.grass.name}：沒有特別的能力。${REGIONS[other].name}：${m.sp}` : m.sp;
};

/** @param {import('../app/ctx.js').NwContext} X */
export function installBag(X) {
  const { C, toast, escHtml, ME } = X;
  let bagSort = 'color';
  let bagSel = null;
  let bagMat = null;
  let bagDex = '';
  let bagItem = null;
  function bagBody(tab) {
    if (tab === 'equip') {
      const cur = curWeapon(X.nw), w = weaponInfo(cur);
      const gt = gearTab(X.forgeCtx(), bagSort, bagSel); bagSel = gt.current;
      return `${gt.html}
        <div class="mt-3"><div class="label">現在的武器</div>
          <div class="text-xl px-title">${w ? w.name : '還沒選'} <span class="text-sm" style="color:#aab0d8">${w ? w.kind : ''}</span></div>
          <p class="text-sm mt-1 px-text">${w ? w.desc : ''}</p>
          <p class="text-xs mt-2" style="color:#aab0d8">第一把武器選了就不能再換。${lootOn() ? '想用別的武器，去打魔物，會掉出新的武器。' : stageOpen('2b') ? '想用別的武器，到鐵匠鋪打造。' : '之後要打造新武器才能換。'}格子裡的裝備，點一下就能穿上。${lootOn() ? '掉出來的裝備' : '打造出來的裝備'}會放在這個背包裡。</p></div>`;
    }
    if (tab === 'items') {
      /* 道具跟商店沒關係：有就顯示、點了就用，不看商店開了沒、獵人等級幾級。格子沿用裝備背包的 fg-cell／fg-grid（樣式在 nw-forge.js 的 css()，
         背包直接開在道具頁時還沒人注入，所以先呼叫一次 gearTab 讓它補上，回傳值不用） */
      gearTab(X.forgeCtx(), bagSort, bagSel);
      const list = Object.entries(X.nw.items).filter(([, n]) => n > 0 && Number.isFinite(+n));
      if (!(bagItem && list.some(([id]) => id === bagItem))) bagItem = list.length ? list[0][0] : null;
      const cells = list.map(([id, n]) => { const d = ITEM_DEFS[id] || { name: id, icon: '📦' };
        return `<button class="fg-cell ${bagItem === id ? 'sel' : ''}" data-item="${escHtml(id)}"${id === 'weaponVoucher' ? ' data-voucher' : ''} title="${escHtml(d.name)}：${escHtml(d.desc || '')}" style="border-color:#6a5ab0">${d.pixel ? `<span class="px-img" data-sprite="item:${d.pixel}:3"></span>` : `<span style="font-size:30px;line-height:1">${d.icon}</span>`}<i class="fg-up">×${n}</i></button>`; }).join('');
      const empties = Array.from({ length: Math.max(0, 20 - list.length) }, () => '<div class="fg-empty" aria-hidden="true"></div>').join('');
      const sel = bagItem && (ITEM_DEFS[bagItem] || { name: bagItem, desc: '' });
      const usable = bagItem === 'renameCard' || bagItem === 'weaponVoucher';
      return `<h3 class="text-lg mb-2">道具</h3><div class="fg-wrap"><div class="fg-grid" data-item-cells>${cells}${empties}</div></div>
        ${list.length ? '' : '<p class="px-text mt-2">還沒有道具。</p>'}
        ${sel ? `<div class="px-panel in mt-3" data-item-info><b class="px-title">${escHtml(sel.name)}</b> <span class="px-chip">×${X.nw.items[bagItem]}</span><br><span class="px-text" style="font-weight:800">${escHtml(sel.desc || '')}</span></div>` : ''}
        <p class="text-xs mt-3" style="color:#aab0d8">${usable || !list.length ? '點一格道具就能使用。' : '這個道具現在還不能用，先幫你存著。'}</p>`;
    }
    if (tab === 'mats') return matsTab(X.forgeCtx(), bagMat);
    if (tab === 'bp') return bpTab(X.forgeCtx());
    const mons = Object.entries(MONSTERS).map(([k, m]) => `<div class="px-panel in text-center" data-dex="${(X.nw.dex[k] || 0) ? k : ''}" style="padding:6px;${(X.nw.dex[k] || 0) ? 'cursor:pointer;' : ''}${bagDex === k ? 'outline:3px solid #e8b64c' : ''}"><div class="px-img" data-sprite="monster:${k}:3" style="${(X.nw.dex[k] || 0) ? '' : 'filter:grayscale(1) brightness(.35)'}"></div>
      <div class="text-sm font-bold">${(X.nw.dex[k] || 0) ? m.name : '？？？'}</div><div class="text-xs" style="color:#aab0d8">打過 ${X.nw.dex[k] || 0} 次</div></div>`).join('');
    const own = Object.entries(STARTERS).map(([k, st]) => `<div class="px-panel in text-center" style="padding:6px;${k === X.nw.starter ? 'outline:3px solid #e8b64c' : ''}"><div class="px-img" data-sprite="weapon:${k}:3"></div><div class="text-sm font-bold">${st.kind}</div></div>`).join('');
    const locked = LOCKED_WEAPONS.map(([k, n, seg]) => `<div class="px-panel in text-center" style="padding:6px"><div class="px-img" data-sprite="weapon:${k}:3" style="filter:grayscale(1) brightness(.4)"></div><div class="text-sm font-bold" style="color:#aab0b8">🔒 ${n}</div><div class="text-xs" style="color:#aab0d8">施工中</div></div>`).join('');
    const dm = bagDex && MONSTERS[bagDex] && (X.nw.dex[bagDex] || 0) ? MONSTERS[bagDex] : null;
    const dinfo = dm ? `<div class="px-panel in mt-2" data-dexinfo><b>${dm.name}</b>　${ELEM[dm.elem]}${lootOn() ? '' : `<div class="text-sm mt-1">怕：${ELEM[dm.fear] || '—'}　不怕：${ELEM[dm.resist] || '—'}</div>`}<div class="text-sm">${monSp(bagDex)}</div></div>` : '<p class="text-xs mt-2" style="color:#aab0d8">點一隻打倒過的魔物，看看牠怕什麼。</p>';
    return `<h3 class="text-lg mb-2">魔物圖鑑</h3><div class="grid gap-2" style="grid-template-columns:repeat(auto-fill,minmax(110px,1fr))">${mons}</div>${dinfo}
      <h3 class="text-lg mt-4 mb-2">武器圖鑑</h3><div class="grid gap-2" style="grid-template-columns:repeat(auto-fill,minmax(110px,1fr))">${own}${locked}</div>`;
  }

  function syncTitle() { if (C.setTitle) C.setTitle(X.nw.title || '', (X.nw.titleParts || []).length); }

  function closeBag() { const b = document.getElementById('nw-bag'); if (b) b.remove(); }

  const titleLine = () => X.nw.title ? titleBadgeHtml(PX, X.nw, escHtml, 2) : `${PX.badge(1, 2)} <span style="color:#aab0d8">還沒有稱號・點我拚一個</span>`;

  function openTitleEditor(after) {
    X.introOnce('title'); ensureTitleFxCss();
    const ed = document.createElement('div');
    ed.id = 'nw-title'; ed.className = 'fixed inset-0 z-[88] grid place-items-center p-4'; ed.style.background = 'rgba(9,8,18,.88)';
    let parts = X.nw.titleParts.filter(id => X.nw.words.includes(id));
    const draw = () => {
      const names = parts.map(id => wordById(id).w);
      const slots = [0, 1, 2].map(i => parts[i] ? `<button class="px-btn gold" data-rm="${i}" title="點一下拿掉">${escHtml(names[i])} ✕</button>` : `<span class="px-panel in" style="padding:8px 14px;color:#6d6a90">空格</span>`).join('');
      const groups = WORD_GROUPS.map(g => {
        const cells = WORDS.filter(x => x.g === g && (wordOpen(x) || X.nw.words.includes(x.id))).map(x => X.nw.words.includes(x.id)
          ? `<button class="px-btn" data-add="${x.id}" ${parts.includes(x.id) || parts.length >= 3 ? 'disabled' : ''}>${escHtml(x.w)}</button>`
          : `<div class="px-panel in" style="padding:5px 9px;opacity:.55;filter:grayscale(1)"><b class="px-text">🔒 ${escHtml(x.w)}</b><div class="text-xs" style="color:#aab0d8">${escHtml(x.how)}</div></div>`).join('');
        return `<div class="px-text mt-3 mb-1" style="color:#ffd98a">${g}詞條</div><div class="flex flex-wrap gap-2">${cells}</div>`;
      }).join('');
      ed.querySelector('[data-box]').innerHTML = `
        <div class="px-title" style="font-size:1.4em">自己拚稱號</div>
        <p class="text-xs mb-2" style="color:#aab0d8">選 1～3 個詞條，順序就是你點的順序。解鎖的才能用，灰色的看條件。</p>
        <div class="px-panel in text-center" style="padding:12px;font-size:1.5em">${PX.badge(tierOf(parts.length), 3)} ${titleFxHtml(parts, `<b class="px-title" style="display:inline">${names.length ? escHtml(names.join('')) : '（還沒選）'}</b>`, names.join(''))}</div>
        <div class="flex gap-2 flex-wrap items-center mt-2">${slots}<button class="px-btn" data-clear style="margin-left:auto">清空</button></div>
        ${groups}
        <div class="text-right mt-4"><button class="px-btn gold" data-ok>完成</button></div>`;
    };
    ed.innerHTML = '<div class="px-panel" style="max-width:560px;width:100%;max-height:90vh;overflow-y:auto;padding:16px" data-box></div>';
    ed.addEventListener('click', e => {
      const add = e.target.closest('[data-add]'), rm = e.target.closest('[data-rm]');
      if (add && parts.length < 3 && !parts.includes(add.dataset.add)) parts.push(add.dataset.add);
      else if (rm) parts.splice(+rm.dataset.rm, 1);
      else if (e.target.closest('[data-clear]')) parts = [];
      else if (e.target.closest('[data-ok]') || e.target === ed) {
        setTitleParts(X.nw, parts); syncTitle(); X.saveNw(); ed.remove(); if (after) after(); return;
      } else return;
      draw();
    });
    document.body.appendChild(ed);
    draw();
  }

  function openBackpack(tab) {
    closeBag(); const qp = /** @type {any} */ (document.getElementById('nw-quests')); if (qp && qp._close) qp._close();
    const TABS = [['equip', '⚔', '裝備背包'], ['items', '🧪', '道具'], ['mats', '📦', '材料'], ['bp', '📜', '圖紙'], ['dex', '📖', '圖鑑'], ['mail', '✉', '信箱']];
    const sheet = document.createElement('div');
    sheet.id = 'nw-bag'; sheet.className = 'nw-sheet fixed inset-0 z-[75] overflow-y-auto'; sheet.style.background = 'rgba(9,8,18,.9)';
    sheet.innerHTML = `<style>
      ${CARD_CSS}
      .bp-title{display:block;width:100%;text-align:center;padding:6px 8px;background:#0a0714;border:3px solid #6a5ab0;color:#fff;font-weight:900;cursor:pointer}
      .bp-title:hover{border-color:#ffd24a}
      .bp-cell{aspect-ratio:1;display:grid;place-items:center;background:#0e0b16;border:3px solid #2a2450;position:relative}
      .bp-cell.on{border-color:#e8b64c}
      .bp-cell.dark{overflow:visible}
    </style><div class="nwb-box"><div class="px-panel" style="padding:12px">
      <div class="flex items-center justify-between mb-3"><div class="px-title text-2xl">🎒 背包</div><button class="px-btn" data-bag-close>關閉（B）</button></div>
      <div class="flex gap-3 flex-wrap items-start">
        <div class="px-panel in" style="width:340px;max-width:100%;padding:12px" data-card></div>
        <div class="flex-1" style="min-width:280px"><div class="flex gap-2 flex-wrap mb-2">${TABS.map(([k, i, n]) => `<button class="px-btn" data-bag-tab="${k}" style="position:relative">${i} ${n}${k === 'mail' ? `<i data-bagdot style="display:${X.mailCount > 0 ? 'block' : 'none'};position:absolute;top:-5px;right:-5px;width:14px;height:14px;background:#d83a3a;border:2px solid #0a0714"></i>` : ''}</button>`).join('')}</div>
          <div class="px-panel in" style="min-height:360px" data-body></div></div></div></div></div>`;
    const slot = (k, n) => equipSlotHtml(X.nw, k, n);
    const renderCard = () => {
      const c = sheet.querySelector('[data-card]');
      c.innerHTML = `<div class="text-center px-text" style="font-size:1.25em;font-weight:900">${escHtml(ME.name)}</div>
        ${X.cards() > 0 ? `<button class="px-btn mt-1" data-name-edit style="display:block;width:100%" title="名字會顯示在抓蟲榜上">✏ 改名字　用 1 張改名卡（有 ${X.cards()} 張）</button>`
          : '<p class="text-xs mt-1" style="color:#8a86b0">名字已經設定好了。想換名字，要用「改名卡」。</p>'}
        <button class="bp-title mt-1" data-title-edit title="點一下編輯稱號">${titleLine()}</button>
        ${flowText(X.nw) ? `<div class="px-text text-sm mt-1" data-bag-flow style="color:#8ec96b">裝備打法：${flowText(X.nw)}</div>` : ''}
        <div class="flex items-center justify-between gap-1 mt-3" style="padding-bottom:20px">
          <div class="flex flex-col gap-6">${EQUIP_LEFT.map(([k, n]) => slot(k, n)).join('')}</div>
          <div class="px-img" data-hero style="background:#0e0b16;padding:6px;border:3px solid #0a0714"></div>
          <div class="flex flex-col gap-6" style="align-self:flex-start">${EQUIP_RIGHT.map(([k, n]) => slot(k, n)).join('')}</div>
        </div>
        <div class="flex gap-2 mt-2 flex-wrap justify-center"><button class="px-btn" data-bag-act="creator">💇 改造型</button>${lootOn() ? '<button class="px-btn" data-open-manual>📖 裝備手冊</button>' : ''}</div>
        <p class="text-xs mt-2" style="color:#aab0d8">${lootOn() ? '打贏魔物會掉裝備，穿上去角色會跟著變。' : stageOpen('2b') ? '到鐵匠鋪打造裝備，穿上去角色會跟著變。' : '頭盔、盔甲、護手、護腳要等鐵匠鋪開張才能穿，穿上去角色會跟著變。'}</p>`;
      X.mountSprites(c);
      c.querySelector('[data-hero]').replaceChildren(PX.hero(X.myHero(), 5));
    };
    const render = t => {
      sheet.querySelectorAll('[data-bag-tab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.bagTab === t));
      const body = sheet.querySelector('[data-body]');
      body.innerHTML = bagBody(t);
      X.mountSprites(body);
    };
    sheet.addEventListener('click', e => {
      if (e.target === sheet || e.target.closest('[data-bag-close]')) { closeBag(); return; }
      const t = e.target.closest('[data-bag-tab]');
      if (t && t.dataset.bagTab === 'mail') { X.openMail(); return; }   // 信箱是獨立視窗，跟郵筒打開的是同一個
      if (t) { render(t.dataset.bagTab); return; }
      const dx = e.target.closest('[data-dex]');
      if (dx && dx.dataset.dex) { bagDex = dx.dataset.dex; render('dex'); X.sideEv('dex', { mk: bagDex }); return; }
      if (e.target.closest('[data-name-edit]')) { X.openRename(renderCard); return; }
      if (e.target.closest('[data-title-edit]')) { openTitleEditor(renderCard); return; }
      const so = e.target.closest('[data-sort]');
      if (so) { bagSort = so.dataset.sort; render('equip'); return; }
      const mt = e.target.closest('[data-mat]');
      if (mt) { bagMat = mt.dataset.mat; render('mats'); return; }
      const eq = e.target.closest('[data-equip]');
      if (eq) { doEquip(X.nw, eq.dataset.equip); bagSel = eq.dataset.equip; X.saveNw(); const fx = X.afterGear(); renderCard(); render('equip'); if (e.detail === 0) { const nb = sheet.querySelector(`[data-equip="${bagSel}"]`); if (nb) nb.focus(); } if (fx.note) toast(fx.note, 3600); return; }   // 鍵盤操作（Enter／空白鍵）重畫後把焦點放回同一格，不然要從頭 Tab
      const it = e.target.closest('[data-item]');
      if (it) {
        bagItem = it.dataset.item;
        if (bagItem === 'renameCard') { render('items'); X.openRename(() => { renderCard(); render('items'); }); return; }
        if (bagItem === 'weaponVoucher') { render('items'); X.openVoucher(() => render('items')); return; }
        render('items'); return;   // 不能直接用的道具：只換選中格，下面顯示白話說明
      }
      const a = e.target.closest('[data-bag-act]');
      if (a) { closeBag(); X.viewCreator(false); }
    });
    mountGearTip(sheet, () => X.nw, escHtml); document.body.appendChild(sheet);
    renderCard();
    render(tab || 'equip');
    X.introOnce('bag');
  }
  addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if (/INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '') || X.root.classList.contains('hidden') || !X.nw) return;
    if (k === 'b' && ['hub', 'board', 'room'].includes(X.view)) { document.getElementById('nw-bag') ? closeBag() : openBackpack('equip'); }
    if (k === 'escape') { const ne = document.getElementById('nw-rename') || document.getElementById('nw-mail'); if (ne) { if (!ne.dataset.first) ne.remove(); return; } const nt = document.getElementById('nw-notice'); if (nt && nt._esc) { nt._esc(); return; } const te = document.getElementById('nw-title'); if (te) te.querySelector('[data-ok]').click(); else closeBag(); }
  });

  Object.assign(X, { syncTitle, openBackpack });
}
