/* 名字：改名卡改名、第一次進新世界的名字說明。名字規則的判斷在 core/util/name-rule.js。 */
import { normName } from '../core/util/name.js';
import { nameProblem } from '../core/util/name-rule.js';

/** @param {import('../app/ctx.js').NwContext} X */
export function installName(X) {
  const { C, toast, escHtml, ME } = X;

  /* ── 改名字（SPEC §8）：改了馬上生效，不用等老師。
     兩個入口：背包「改名字」用 1 張改名卡；第一次進新世界問一次「沿用還是改」，這次改不扣卡。 ── */
  const cards = () => (X.nw.items.renameCard || 0);
  /* 雲端 name、nw.name0、nwNick 都跟著換（pushCloud 一起寫），舊世界下次用新名字登入就不會被鎖 */
  function applyName(n, useCard) {
    if (useCard) X.nw.items.renameCard = cards() - 1;
    /* 記一筆在存檔裡給老師看；不寫 mg_nw_flags，免得被教師頁當成「冒名」的待處理 */
    X.nw.nameLog = (X.nw.nameLog || []).concat([{ t: Date.now(), from: ME.name, to: n, card: useCard ? 1 : 0 }]).slice(-5);
    X.nw.name0 = n; ME.name = n; ME.typed = n; X.nameBase = n;
    if (C.onRename) C.onRename(n);
  }
  function openRename(after) {
    return new Promise(res => {
      if (cards() < 1) { toast('名字已經設定好了，要有「改名卡」才能換', 3600); res(); return; }
      const ed = document.createElement('div');
      ed.id = 'nw-rename'; ed.className = 'nw-sheet fixed inset-0 grid place-items-center p-4'; ed.style.zIndex = 93; ed.style.background = 'rgba(9,8,18,.9)';
      ed.innerHTML = `<div class="px-panel" style="max-width:460px;width:100%;padding:16px">
            <div class="px-title" style="font-size:1.4em">✏ 改名字</div>
            <p class="text-xs mb-2" style="color:#aab0d8">請填你想讓大家看到的名字，會出現在抓蟲榜和活動榜。<b>會用掉 1 張改名卡</b>，按「確定」名字馬上換好，想好再按。</p>
            <input class="w-full p-3 text-center font-bold text-xl" data-rn maxlength="10" placeholder="新的名字" value="" style="background:#0e0b16;border:3px solid #6a5ab0;color:#fff">
            <p class="text-xs mt-1" style="min-height:1.2em;color:#ff9a8a" data-rn-err></p>
            <div class="flex gap-2 justify-end mt-3"><button class="px-btn" data-cancel>取消</button><button class="px-btn gold" data-ok>確定</button></div></div>`;
      const inp = () => ed.querySelector('[data-rn]'), err = () => ed.querySelector('[data-rn-err]');
      const done = () => { ed.remove(); if (after) after(); res(); };
      const commit = () => {
        const n = inp().value.trim(), pb = nameProblem(n);
        if (pb) { err().textContent = pb; return; }
        if (normName(n) === normName(ME.name)) { err().textContent = '跟現在的名字一樣喔'; return; }
        /* 開著視窗時卡可能已經在別的分頁用掉了 */
        if (cards() < 1) { ed.remove(); toast('改名卡不夠了', 2600); res(); return; }
        applyName(n, true); X.saveNwNow(); toast(`名字換好了！現在是「${n}」`, 2600); done();
      };
      ed.addEventListener('click', e => {
        if (e.target === ed || e.target.closest('[data-cancel]')) { ed.remove(); res(); return; }
        if (e.target.closest('[data-ok]')) commit();
      });
      /* 注音輸入選字時的 Enter 不算送出 */
      ed.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing && e.target.matches && e.target.matches('[data-rn]')) commit(); });
      document.body.appendChild(ed);
      const i0 = inp(); if (i0) i0.focus();
    });
  }
  /* 第一次進新世界（含已經在玩的老玩家，所以用新旗標 nameNote，不用舊的 nameSet）跳一次說明。
     旗標是 0／1，跟著 saveNwNow 合併寫入。測試機用 __NW_NOINTRO__ 關掉，要測這個再開 __NW_NICKPROMPT__。 */
  function nameFirst() {
    if (X.nw.nameNote || (window.__NW_NOINTRO__ && !window.__NW_NICKPROMPT__)) return Promise.resolve();
    return new Promise(res => {
      const ed = document.createElement('div');
      ed.id = 'nw-namenote'; ed.className = 'nw-sheet fixed inset-0 grid place-items-center p-4'; ed.style.zIndex = 93; ed.style.background = 'rgba(9,8,18,.9)';
      ed.innerHTML = `<div class="px-panel" style="max-width:460px;width:100%;padding:16px">
          <div class="px-title" style="font-size:1.4em">你的名字</div>
          <p class="text-sm mb-3" style="color:#aab0d8">你的名字已經設定好了：<b>${escHtml(ME.name)}</b>。以後不能隨便改。<br>想換名字，要用「<b>改名卡</b>」。</p>
          <div class="flex justify-end mt-3"><button class="px-btn gold" data-ok>知道了</button></div></div>`;
      ed.addEventListener('click', e => {
        if (!e.target.closest('[data-ok]')) return;
        X.nw.nameNote = 1; X.saveNwNow(); ed.remove(); res();
      });
      document.body.appendChild(ed);
    });
  }

  Object.assign(X, { cards, openRename, nameFirst });
}
