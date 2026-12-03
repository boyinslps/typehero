/* 收到禮物的彈窗、搶先體驗禮物、序號兌換視窗。序號只存雜湊，領取紀錄一人一份（mg_gift_used）。 */
import { darkDots } from '../art/card.js';
import { PX } from '../art/px.js';
import { sha256Hex, cleanCode } from '../nw-access.js';

/** @param {import('../app/ctx.js').NwContext} X */
export function installGift(X) {
  const { C, escHtml, ME } = X;

  function showGift(g) {
    return new Promise(done => {
      const sheet = document.createElement('div');
      sheet.id = 'nw-gift'; sheet.className = 'nw-sheet fixed inset-0 z-[97] grid place-items-center p-3'; sheet.style.zIndex = 97; sheet.style.background = 'rgba(9,8,18,.92)';
      sheet.innerHTML = `<style>@keyframes giftPop{0%{transform:scale(.4) rotate(-8deg)}60%{transform:scale(1.12) rotate(3deg)}100%{transform:scale(1) rotate(0)}}@keyframes giftBob{50%{transform:translateY(-6px)}}</style>
        <div class="px-panel text-center" style="max-width:420px;width:100%;padding:20px;animation:giftPop .5s ease-out">
          <div class="px-title" style="font-size:1.5em">🎁 收到禮物！</div>
          <div data-ico style="position:relative;display:inline-block;margin:14px auto 6px;min-width:90px;min-height:90px;animation:giftBob 1.4s ease-in-out infinite">${g.dark ? darkDots() : ''}</div>
          <div class="px-title" style="font-size:1.3em;color:#ffd98a">${escHtml(g.title)}</div>
          <p class="px-text mt-2" style="font-size:.95em">${escHtml(g.note || '')}</p>
          <div class="mt-4"><button class="px-btn gold" style="padding:8px 30px" data-ok>收下</button></div></div>`;
      const ico = sheet.querySelector('[data-ico]');
      if (g.weapon) ico.prepend(PX.canvas('weapon', g.weapon, 4, false)); else if (g.gear) ico.prepend(PX.canvas('gear', g.gear, 5, false)); else if (g.itemPx) ico.prepend(PX.canvas('item', g.itemPx, 4, false)); else ico.insertAdjacentHTML('afterbegin', `<span style="font-size:60px;line-height:90px">${g.icon || '🎁'}</span>`);
      sheet.addEventListener('click', e => { if (e.target.closest('[data-ok]')) { sheet.remove(); done(); } });
      document.body.appendChild(sheet);
    });
  }

  async function earlyGift() {
    if (!X.nw.starter || X.nw.giftedEarly || X.nw.gw.includes('testblade') || window.__NW_NOGIFT__) return;
    if (!X.gate().early) return;
    X.nw.giftedEarly = true;
    const g = X.applyReward({ type: 'weapon', key: 'testblade' });
    X.saveNw();
    await showGift(Object.assign({}, g, { note: '謝謝你提前來測試新世界！' + g.note }));
    X.viewHub();
    X.weaponTour();
  }

  const giftHash = async raw => sha256Hex('gift:' + cleanCode(raw));
  function openGiftInput() {
    X.introOnce('gift');
    const sheet = document.createElement('div');
    sheet.className = 'nw-sheet fixed inset-0 z-[90] grid place-items-center p-3'; sheet.style.zIndex = 90; sheet.style.background = 'rgba(9,8,18,.9)';
    sheet.innerHTML = `<div class="px-panel" style="max-width:420px;width:100%;padding:18px">
      <div class="px-title" style="font-size:1.4em">🎁 兌換序號</div>
      <p class="px-text mt-1 text-sm">輸入老師給你的序號，就能領禮物。輸入的字會藏起來。</p>
      <input data-code type="password" autocomplete="new-password" autocapitalize="off" spellcheck="false" placeholder="輸入序號" class="w-full mt-3 p-3 px-panel in mono" style="color:#fff">
      <div data-err class="text-sm mt-2" style="color:#e5705f;min-height:1.3em"></div>
      <div class="flex gap-2 justify-end mt-2"><button class="px-btn" data-close>取消</button><button class="px-btn gold" data-ok style="padding:8px 22px">兌換</button></div></div>`;
    const inp = sheet.querySelector('[data-code]'), err = sheet.querySelector('[data-err]');
    let bad = 0, lockUntil = 0;
    const submit = async () => {
      if (Date.now() < lockUntil) { err.textContent = '錯太多次了，等一下再試試看'; return; }
      const raw = inp.value; if (!cleanCode(raw)) { err.textContent = '請先輸入序號'; return; }
      if (!C.online()) { err.textContent = '現在連不上網路'; return; }
      const h = await giftHash(raw), key = h.slice(0, 16);
      let entry = null;
      try { const s = await C.withTimeout(C.getDoc(C.doc(C.db, 'mg_config', 'gift_codes')), 5000, 'gift'); entry = s.exists() ? ((s.data().codes || {})[h] || null) : null; } catch (e) { err.textContent = '讀取失敗，再試一次'; return; }
      if (!entry) { bad++; err.textContent = '序號不對喔'; if (bad >= 5) { lockUntil = Date.now() + 30000; bad = 0; } return; }
      if (X.nw.gifts.includes(key)) { err.textContent = '這組序號你已經領過了'; return; }
      if (!X.rewardOk(entry.reward)) { err.textContent = '這組序號有問題，請告訴老師'; return; }
      /* 領取紀錄一人一份（mg_gift_used/{雜湊}_{我}）：先查自己領過沒、再用 count 數全班領了幾份，
         不再對 gift_codes 做 increment（學生不能寫 mg_config）。舊版 increment 出來的 used 要一起算。 */
      const usedRef = C.doc(C.db, 'mg_gift_used', `${h}_${ME.docId}`);
      try {
        if ((await C.withTimeout(C.getDoc(usedRef), 5000, 'gift-mine')).exists()) { X.nw.gifts.push(key); X.saveNw(); err.textContent = '這組序號你已經領過了'; return; }
        if (entry.max) {
          const n = (await C.withTimeout(C.getCountFromServer(C.query(C.collection(C.db, 'mg_gift_used'), C.where('h', '==', h))), 5000, 'gift-count')).data().count;
          if ((entry.used || 0) + n >= entry.max) { err.textContent = '這組序號已經被領完了'; return; }
        }
      } catch (e) { err.textContent = '讀取失敗，再試一次'; return; }
      /* 先寫紀錄、成功才給獎勵：同一人兩台電腦同時領，第二份會被規則擋下（已存在就不能再 create） */
      try { await C.withTimeout(C.setDoc(usedRef, { h, id: ME.docId, t: Date.now() }), 5000, 'gift-used'); }
      catch (e) { err.textContent = (e && e.code === 'permission-denied') ? '這組序號你已經領過了' : '送出失敗，再試一次'; return; }
      const g = X.applyReward(entry.reward);
      X.nw.gifts.push(key); X.saveNw();
      sheet.remove(); await showGift(g); X.viewHub();
      if (entry.reward.type === 'weapon') X.weaponTour();
    };
    sheet.addEventListener('click', e => { if (e.target === sheet || e.target.closest('[data-close]')) sheet.remove(); else if (e.target.closest('[data-ok]')) submit(); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) submit(); });
    document.body.appendChild(sheet); inp.focus();
  }

  Object.assign(X, { showGift, earlyGift, openGiftInput });
}
