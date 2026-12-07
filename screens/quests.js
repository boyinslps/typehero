/* 任務：主線檢查（checkQuests）、支線事件入口（sideEv）、補算與自選綠材料的排隊視窗、任務面板在 quest-panel.js。 */
import { MAIN_QUESTS } from '../core/progress/quests.js';
import { syncUnlocks } from '../core/progress/unlocks.js';
import { applyQuestReward, sideEvent, greenChoices, moveGreen } from '../core/progress/side.js';
import { sideOn } from '../core/util/flags.js';
import { MAT_INFO } from '../data/mats.js';
import { installQuestPanel } from './quest-panel.js';

/** @param {import('../app/ctx.js').NwContext} X */
export function installQuests(X) {
  const { toast, escHtml } = X;
  let pendingCatch = [];

  /* 等級夠、段有開的建築記成「解開了還沒慶祝」。任務獎勵的經驗也可能讓等級跳上去，所以每個任務前都算一次 */
  /* 第 2、3 章的新任務：舊存檔第一次進來（questV 0→1）已經達成的，不要連跳一串通知，收進 pendingCatch 用一個視窗列出（獎勵照發）。
     pendingGreen＝「自選綠材料」已經先自動給了庫存最少的，視窗讓孩子換成想要的 */
  const NEW_MAIN = new Set(MAIN_QUESTS.filter(q => q.ch >= 2 && !q.unlock).map(q => q.id));
  function checkQuests() {
    const got = [], first = !X.nw.questV;
    let unl = syncUnlocks(X.nw).length;
    const award = q => {
      X.nw.quest.done.push(q.id);
      const r = applyQuestReward(X.nw, q.reward);
      X.pendingGreen.push(...r.green);
      if (first && NEW_MAIN.has(q.id)) pendingCatch.push(q); else got.push(q);
    };
    /* early：計數類任務（1-3）排在要等級的解鎖任務後面，下面的 break 會讓它永遠輪不到；先單獨檢查，達標就給 */
    for (const q of MAIN_QUESTS) if (q.early && !X.nw.quest.done.includes(q.id) && !(q.hold && q.hold(X.nw)) && q.test(X.nw)) award(q);
    for (const q of MAIN_QUESTS) {
      if (X.nw.quest.done.includes(q.id)) continue;
      if (q.hold && q.hold(X.nw)) continue;
      unl += syncUnlocks(X.nw).length;
      if (!q.test(X.nw)) { if (q.soft) continue; break; }
      award(q);
    }
    unl += syncUnlocks(X.nw).length;
    if (first) X.nw.questV = 1;
    if (got.length || unl || first || pendingCatch.length) X.saveNw();
    if (pendingCatch.length || X.pendingGreen.length) setTimeout(flushPending, 600);
    return got;
  }
  /* 支線／每週：事件送進 nw-side.js，完成的一次最多跳 2 則，其餘併成一句；自選綠材料排隊等視窗 */
  function sideNotify(got) {
    if (!got || !got.length) return;
    X.saveNw();
    got.slice(0, 2).forEach((g, i) => setTimeout(() => toast(`${g.id ? '支線完成：' : ''}${g.t}　獎勵：${g.rewardText}`, 3400), i * 3500));
    if (got.length > 2) setTimeout(() => toast(`還有 ${got.length - 2} 個任務完成了，按 J 打開任務看看`, 3400), 7000);
    got.forEach(g => X.pendingGreen.push(...g.green));
    setTimeout(flushPending, 400);
  }
  function sideEv(type, e) { if (!X.nw || !sideOn()) return []; const got = sideEvent(X.nw, type, e, X.now()); sideNotify(got); return got; }
  function flushPending() {
    if (document.getElementById('nw-qcatch') || document.getElementById('nw-pickgreen')) return;
    if (pendingCatch.length) {
      const list = pendingCatch; pendingCatch = [];
      const sheet = document.createElement('div');
      sheet.id = 'nw-qcatch'; sheet.className = 'nw-sheet fixed inset-0 z-[96] grid place-items-center p-3'; sheet.style.zIndex = 96; sheet.style.background = 'rgba(9,8,18,.92)';
      sheet.innerHTML = `<div class="px-panel" style="max-width:460px;width:100%;padding:16px;max-height:92vh;overflow-y:auto">
        <div class="px-title" style="font-size:1.35em">📌 新的任務，你已經做到了！</div>
        <p class="px-text mt-2">你之前就做到了這些，獎勵已經放進背包：</p>
        <div class="grid gap-2 mt-2">${list.map(q => `<div class="px-panel in flex justify-between gap-2"><span>✅ ${escHtml(q.t)}</span><span class="text-sm" style="color:#ffd98a;text-align:right">${escHtml(q.rewardText)}</span></div>`).join('')}</div>
        <div class="mt-4 text-center"><button class="px-btn gold" style="padding:8px 28px" data-x>知道了</button></div></div>`;
      sheet.addEventListener('click', e => { if (e.target === sheet || e.target.closest('[data-x]')) { sheet.remove(); flushPending(); } });
      document.body.appendChild(sheet);
      return;
    }
    if (X.pendingGreen.length) {
      const auto = X.pendingGreen.shift(), opts = greenChoices(X.nw);
      if (!opts.length) return;
      const sheet = document.createElement('div');
      sheet.id = 'nw-pickgreen'; sheet.className = 'nw-sheet fixed inset-0 z-[96] grid place-items-center p-3'; sheet.style.zIndex = 96; sheet.style.background = 'rgba(9,8,18,.92)';
      sheet.innerHTML = `<div class="px-panel" style="max-width:460px;width:100%;padding:16px">
        <div class="px-title" style="font-size:1.35em">🟩 選一個綠色材料</div>
        <p class="px-text mt-2">任務獎勵：想要哪一種？不選也可以，已經先幫你放了一個（<b>${escHtml(MAT_INFO[auto] ? MAT_INFO[auto][0] : '')}</b>）。</p>
        <div class="grid gap-2 mt-3" style="grid-template-columns:repeat(auto-fit,minmax(120px,1fr))">${opts.map(o => `<button class="px-btn ${o.id === auto ? 'gold' : ''}" data-pick="${o.id}">${escHtml(MAT_INFO[o.id][0])}<small>　有 ${X.nw.mats[o.id] || 0}</small></button>`).join('')}</div>
        <div class="mt-3 text-center"><button class="px-btn" data-x>就這樣</button></div></div>`;
      sheet.addEventListener('click', e => {
        const b = e.target.closest('[data-pick]');
        if (b) { moveGreen(X.nw, auto, b.dataset.pick); X.saveNw(); toast(`拿到 ${MAT_INFO[b.dataset.pick][0]} ×1`, 2400); }
        if (b || e.target === sheet || e.target.closest('[data-x]')) { sheet.remove(); flushPending(); }
      });
      document.body.appendChild(sheet);
    }
  }

  installQuestPanel(X);
  Object.assign(X, { checkQuests, sideNotify, sideEv, flushPending });
}
