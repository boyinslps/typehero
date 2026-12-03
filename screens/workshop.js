/* 鐵匠鋪、商店、倉庫的入口：把存檔與同步函式包成 forge.js／shop.js 要的 ctx，並處理「做完／買完後」的任務與稱號檢查。 */
import { MAT_INFO } from '../data/mats.js';
import { PX } from '../art/px.js';
import { normalizeNw } from '../core/save/normalize.js';
import { checkWords } from '../core/progress/words.js';
import { openShop } from './shop.js';
import { giveClothBps, craftList } from '../core/gear/forge.js';
import { openForge } from './forge.js';
import { tour } from './academy.js';

/** @param {import('../app/ctx.js').NwContext} X */
export function installWorkshop(X) {
  const { C, toast, escHtml } = X;

  const MAT = MAT_INFO;
  const matName = id => MAT[id] || [id, 'gray'];
  /* ── 鐵匠鋪、倉庫（2b，SPEC-STAGE2 §3.6、§3.7、§3.11）── */
  const forgeCtx = () => ({ PX, NW: () => X.nw, save: X.saveNw, saveNow: X.saveNwNow, toast, esc: escHtml, now: X.now, fast: X.FAST, sync: syncGear, after: afterGear, event: X.sideEv });
  /* 兩個分頁同時開：動作前先看雲端存檔有沒有比自己新，有就先換成雲端的，不然兩邊各扣一次材料、各做一件 */
  async function syncGear() {
    if (!C.online()) return false;
    try {
      const s = await C.withTimeout(C.getDoc(X.docRef()), 4000, 'nw-gear-sync');
      const cloud = s.exists() ? s.data().nw : null;
      if (cloud && (cloud.savedAt || 0) > (X.nw.savedAt || 0)) {
        X.nw = normalizeNw(cloud);
        try { localStorage.setItem(X.lkey(), JSON.stringify(X.nw)); } catch (e) { /* 空間滿了就只存雲端 */ }
        return true;
      }
    } catch (e) { console.warn('同步裝備存檔失敗', e); }
    return false;
  }
  /* 做完、穿上、強化後：算任務（1-5、1-6）和稱號詞條，回要跳的一句話 */
  function afterGear() {
    const qs = X.checkQuests(), ws = checkWords(X.nw);
    if (qs.length || ws.length) X.saveNw();
    X.sideEv('');
    const parts = [];
    if (qs.length) parts.push(`任務完成：${qs[0].t}　獎勵：${qs[0].rewardText}`);
    if (ws.length) parts.push(`新的稱號詞條：${ws.join('、')}`);
    return { note: parts.join('　') };
  }
  /* 商店（階段 '3s'）：買之前先比雲端存檔（比照 syncGear），上限與字元用買的那一刻最新的存檔判斷 */
  const shopCtx = () => ({ PX, NW: () => X.nw, saveNow: X.saveNwNow, toast, esc: escHtml, now: X.now, sync: syncGear, event: X.sideEv, after: afterGear });
  function openShopUI() { openShop(shopCtx(), { onClose: () => { if (X.view === 'hub') X.viewHub(); } }); }
  async function openForgeUI() {
    await X.introOnce('forge');
    if (!X.nw.forge.gift) {
      const got = giveClothBps(X.nw); X.saveNwNow();
      if (got.length) await X.showGift({ icon: '📜', title: `布裝圖紙 ×${got.length}`, note: '鐵匠送你一套布裝圖紙：布帽、布衣、布手套、布鞋。先做一件試試看！' });
    }
    const h = openForge(forgeCtx(), { onClose: () => { if (X.view === 'hub') X.viewHub(); } });
    if (!X.nw.intro.forgeTour && !window.__NW_NOINTRO__ && craftList(X.nw).some(x => x.can)) {
      X.nw.intro.forgeTour = 1; X.saveNw();
      const st = h.state, made0 = X.nw.forge.made;
      /* 導覽中關掉鐵匠鋪：導覽的提示指著不存在的按鈕，自動收起來，不卡住畫面 */
      const watch = setInterval(() => {
        if (!document.getElementById('nw-tour')) { clearInterval(watch); return; }
        if (!document.getElementById('nw-forge')) { const sk = document.querySelector('#nw-tour [data-skip]'); if (sk) sk.click(); clearInterval(watch); }
      }, 400);
      tour([
        { text: '左邊發亮的圖紙（有 ✨）就是材料夠了。點一下你想做的那張！', target: () => document.querySelector('#nw-forge .fg-row.can'), done: () => st.clicked || st.result || X.nw.forge.made > made0 },
        { text: '右邊寫著要用哪些材料。都打勾了，就按「打造」！', target: () => document.querySelector('#nw-forge [data-do-craft]'), done: () => !!st.result || X.nw.forge.made > made0, back: () => !document.getElementById('nw-forge') },
        { text: '做好了！按「穿上」，角色就會變。', target: () => document.querySelector('#nw-forge [data-wear]'), done: () => !st.result || !document.getElementById('nw-forge') }
      ], { title: '鐵匠鋪教學' });
    }
  }
  async function openStorageUI() {
    await X.introOnce('storage');
    X.openBackpack('mats');
  }

  Object.assign(X, { matName, forgeCtx, syncGear, afterGear, openShopUI, openForgeUI, openStorageUI });
}
