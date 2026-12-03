/* 新手禮包（每人一次）與武器兌換券視窗。 */
import { normalizeNw } from '../core/save/normalize.js';
import { wordById, setTitleParts } from '../core/progress/words.js';
import { ITEM_DEFS } from '../data/shop.js';
import { STARTERS } from '../data/weapons.js';
import { GEAR_MAX } from '../data/gear.js';
import { giveGear } from '../core/gear/forge.js';
import { syncLegacy } from '../core/gear/legacy.js';

/** @param {import('../app/ctx.js').NwContext} X */
export function installPack(X) {
  const { C, toast, escHtml } = X;
  let packBusy = false;
  let voucherBusy = false;

  /* 新手禮包：每人一次（含老玩家），第一把武器選完、名字說明看完才發，直接放進背包再用視窗告知。
     旗標 NW.starterPack 是 0／1，跟著 saveNwNow 合併寫入；發之前先讀雲端存檔，另一個分頁、另一台電腦已領過就不再發
     （網路慢、重整、雙開都一樣）。內容全走信箱同一張 REWARD 表，不用新增跨檔 export（Pages 快取 R6）。
     武器不直接給：給「武器兌換券」，要在背包自己選（openVoucher）。測試機預設關，要測開 __NW_PACKPROMPT__。 */
  const PACK_COINS = 100, PACK_MAT = ['coo_feather', 3];
  const packItems = () => [{ type: 'coins', n: PACK_COINS }, { type: 'mat', key: PACK_MAT[0], n: PACK_MAT[1] }, { type: 'item', key: 'weaponVoucher', n: 1 }, { type: 'item', key: 'renameCard', n: 1 }];
  /* 舊版 nw-data.js（快取混搭）沒有這些欄位時不發：旗標存不住，之後會再領一次 */
  const packSupported = () => normalizeNw({ starterPack: 1 }).starterPack === 1 && !!wordById('hunter') && X.own(ITEM_DEFS, 'weaponVoucher');
  async function starterPack() {
    if (packBusy || X.nw.starterPack || !X.nw.starter || !packSupported() || ((window.__NW_NOINTRO__ || window.__NW_NOGIFT__) && !window.__NW_PACKPROMPT__)) return;
    packBusy = true;
    try {
      let cloud = null;
      try { const s = await C.withTimeout(C.getDoc(X.docRef()), 5000, 'nw-pack-read'); cloud = s.exists() && s.data().nw; }
      catch (er) { return; }   // 連不上網路就下次進來再發，不能發了又存不進雲端
      if (cloud && cloud.starterPack) { X.nw.starterPack = 1; X.saveNw(); return; }
      const items = packItems();
      const labels = items.map(r => X.rewardOf(r).label(r));
      items.forEach(r => X.applyReward(r));
      X.nw.starterPack = 1;
      X.afterGear();   // 稱號詞條與任務照其他拿東西的路徑一起檢查
      if (!X.nw.title) { setTitleParts(X.nw, ['hunter']); X.syncTitle(); }
      await X.saveNwNow();
      labels.push(`🏅 稱號「${wordById('hunter').w}」`);
      await new Promise(res => {
        const ed = document.createElement('div');
        ed.id = 'nw-pack'; ed.className = 'nw-sheet fixed inset-0 grid place-items-center p-4'; ed.style.zIndex = 93; ed.style.background = 'rgba(9,8,18,.9)';
        ed.innerHTML = `<div class="px-panel" style="max-width:460px;width:100%;padding:16px">
          <div class="px-title" style="font-size:1.4em">🎁 新手禮包</div>
          <p class="text-sm mb-3" style="color:#aab0d8">歡迎來到新世界！新手禮包已經放進你的背包了，每個獵人只有一份：</p>
          <div class="grid gap-2">${labels.map(l => `<div class="px-panel in" style="padding:8px 12px">${escHtml(l)}</div>`).join('')}</div>
          <p class="text-xs mt-3" style="color:#aab0d8">材料可以到鐵匠鋪做一件布帽。「武器兌換券」到背包的「道具」頁，點「兌換」選一把新武器。</p>
          <div class="flex justify-end mt-3"><button class="px-btn gold" data-ok>知道了</button></div></div>`;
        ed.addEventListener('click', e => { if (e.target.closest('[data-ok]')) { ed.remove(); res(); } });
        document.body.appendChild(ed);
      });
      if (X.view === 'hub') X.viewHub();
    } finally { packBusy = false; }
  }

  /* 兌換券：4 種新手武器選 1 把。新視窗（不重用第一把武器的 viewStarter）；可以選已經有的同一種，
     裝備是一件一件的（giveGear），同一種可以有好幾把。扣券與發武器在同一次存檔。 */
  function openVoucher(done) {
    if ((X.nw.items.weaponVoucher || 0) < 1) return;
    const old = document.getElementById('nw-voucher'); if (old) old.remove();
    let pick = '';
    const ed = document.createElement('div');
    ed.id = 'nw-voucher'; ed.className = 'nw-sheet fixed inset-0 overflow-y-auto grid place-items-center p-4'; ed.style.zIndex = 98; ed.style.background = 'rgba(9,8,18,.92)';
    const cards = Object.entries(STARTERS).map(([k, st]) => `<div class="px-panel in text-center" data-v="${k}" style="padding:8px;cursor:pointer"><div class="px-img" data-sprite="weapon:${k}:4"></div><div class="px-title" style="font-size:1.05em">${escHtml(st.name)}</div><div class="text-sm" style="color:#ffd98a">${escHtml(st.kind)}</div><div class="text-xs mt-1" style="color:#aab0d8">${escHtml(st.desc)}</div></div>`).join('');
    ed.innerHTML = `<div class="px-panel" style="max-width:640px;width:100%;padding:16px">
      <div class="px-title" style="font-size:1.4em">🎫 武器兌換券</div>
      <p class="text-sm mb-3" style="color:#aab0d8">選 1 把新武器放進背包（已經有的那種也可以再選）。換進背包以後，要到「裝備背包」點一下才會穿上。</p>
      <div class="grid gap-2" style="grid-template-columns:repeat(auto-fill,minmax(140px,1fr))">${cards}</div>
      <div class="flex justify-end gap-2 mt-3"><button class="px-btn" data-no>先不要</button><button class="px-btn gold" data-ok disabled style="opacity:.5">兌換</button></div></div>`;
    const okb = ed.querySelector('[data-ok]');
    ed.addEventListener('click', async e => {
      if (e.target === ed || e.target.closest('[data-no]')) { if (!voucherBusy) ed.remove(); return; }
      const c = e.target.closest('[data-v]');
      if (c && !voucherBusy) {
        pick = c.dataset.v; okb.disabled = false; okb.style.opacity = 1;
        ed.querySelectorAll('[data-v]').forEach(x => { x.style.outline = x.dataset.v === pick ? '3px solid #e8b64c' : 'none'; });
        return;
      }
      if (!e.target.closest('[data-ok]') || !pick || voucherBusy) return;
      voucherBusy = true; okb.disabled = true;
      try {
        if ((X.nw.items.weaponVoucher || 0) < 1) { ed.remove(); return; }
        if (X.nw.gear.length >= GEAR_MAX) { toast(`裝備滿了（最多 ${GEAR_MAX} 件），先整理再來兌換`, 3600); okb.disabled = false; return; }
        /* 別的分頁可能已經用掉這張券：以雲端的張數為準，沒有就不給 */
        try {
          const s = await C.withTimeout(C.getDoc(X.docRef()), 5000, 'nw-voucher-read');
          const cn = s.exists() && s.data().nw && s.data().nw.items && s.data().nw.items.weaponVoucher;
          if (typeof cn === 'number' && cn < (X.nw.items.weaponVoucher || 0)) { X.nw.items.weaponVoucher = cn; X.saveNw(); }
        } catch (er) { toast('現在連不上網路，等一下再來兌換', 3000); okb.disabled = false; return; }
        if ((X.nw.items.weaponVoucher || 0) < 1) { toast('這張券已經用掉了', 3000); ed.remove(); return; }
        X.nw.items.weaponVoucher -= 1;
        giveGear(X.nw, 'w_' + pick, 'gray', 0, X.now());
        syncLegacy(X.nw);
        const fx = X.afterGear();   // 跟打造、信箱拿到裝備同一條：任務、稱號詞條、支線一起算
        await X.saveNwNow();
        ed.remove();
        toast(`拿到「${STARTERS[pick].name}」了！到裝備背包點一下就能穿上${fx.note ? '　' + fx.note : ''}`, 4200);
        if (done) done();
      } finally { voucherBusy = false; }
    });
    document.body.appendChild(ed);
    X.mountSprites(ed);
  }

  Object.assign(X, { starterPack, openVoucher });
}
