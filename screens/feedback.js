/* 回報問題、我的回報、測試員手冊，以及打贏新手魔物後的測試回饋視窗。寫進 mg_nw_flags 的格式照舊。 */
import { BUG_REWARD_MAX, FB_MINLEN, FB_COINS } from '../data/rewards.js';
import { bugCoins } from '../core/economy/rewards.js';
import { TESTER_MISSIONS } from '../core/progress/quests.js';
import { MONSTERS } from '../data/monsters.js';
import * as P from '../svc/paths.js';

/** @param {import('../app/ctx.js').NwContext} X */
export function installFeedback(X) {
  const { C, toast, escHtml, ME } = X;

  function openBugReport() {
    const sheet = document.createElement('div');
    sheet.className = 'nw-sheet fixed inset-0 overflow-y-auto p-3'; sheet.style.zIndex = 96; sheet.style.background = 'rgba(9,8,18,.92)';
    sheet.innerHTML = `<div class="px-panel" style="max-width:520px;width:100%;padding:16px;margin:0 auto">
      <div class="px-title" style="font-size:1.4em">🐛 回報問題</div>
      <p class="px-text mt-1 text-sm">遊戲哪裡怪怪的？幫忙抓蟲的人會得到「除蟲員」稱號和字元，<b>抓得最多的人，老師會頒發特別稱號「👑 職業除錯師」</b>！</p>
      <div class="px-panel in mt-2" style="padding:8px 10px"><div class="px-text text-sm" style="color:#ffd98a;font-weight:900">怎麼寫，老師才找得到蟲？寫清楚兩件事：</div>
        <div class="px-text text-sm mt-1">① 你<b>做了什麼事</b>　② <b>出現什麼錯誤狀況</b></div>
        <div class="text-xs mt-1" style="color:#aab0d8;line-height:1.6">✅ 好的例子<br>做了什麼：我在背包裡很快連點 3 次「裝備背包」<br>錯誤狀況：背包整個黑掉，按什麼都沒有反應<br>❌ 不好的例子：「壞掉了」「很爛」（看不出哪裡壞）</div></div>
      <div class="flex gap-2 mt-3 flex-wrap" data-cat><span class="px-text text-sm" style="align-self:center">哪一類？</span>${['畫面', '按鍵／操作', '題目', '魔物', '其他'].map(t => `<button class="px-btn" data-c="${t}">${t}</button>`).join('')}</div>
      <div class="px-text text-sm mt-3" style="font-weight:900">① 我做了什麼事？</div>
      <textarea data-did maxlength="150" rows="2" placeholder="例：我在背包裡很快連點 3 次「裝備背包」" class="w-full mt-1 p-3 px-panel in" style="color:#fff"></textarea>
      <div class="px-text text-sm mt-2" style="font-weight:900">② 出現什麼錯誤狀況？</div>
      <textarea data-what maxlength="150" rows="2" placeholder="例：背包整個黑掉，按什麼都沒有反應" class="w-full mt-1 p-3 px-panel in" style="color:#fff"></textarea>
      <p class="text-xs mt-1" style="color:#ffd98a">送出後，要等<b>老師看過、確認</b>，才會有獎勵：前 ${BUG_REWARD_MAX} 個被確認的回報有字元：小問題 🪙 ${bugCoins(1)}、中 ${bugCoins(2)}、大 ${bugCoins(3)}，並解鎖「除蟲員」。亂寫的不會被確認喔。</p>
      <div data-err class="text-sm mt-1" style="color:#e5705f;min-height:1.2em"></div>
      <div class="flex gap-2 justify-end mt-2"><button class="px-btn" data-close>取消</button><button class="px-btn gold" data-send style="padding:8px 22px">送出</button></div></div>`;
    let cat = '';
    sheet.addEventListener('click', async e => {
      const c = e.target.closest('[data-c]');
      if (c) { cat = c.dataset.c; sheet.querySelectorAll('[data-c]').forEach(b => b.classList.toggle('gold', b === c)); return; }
      if (e.target === sheet || e.target.closest('[data-close]')) { sheet.remove(); return; }
      if (!e.target.closest('[data-send]')) return;
      const err = sheet.querySelector('[data-err]'), did = sheet.querySelector('[data-did]').value.trim(), what = sheet.querySelector('[data-what]').value.trim();
      if (did.length < 4) { err.textContent = '① 多寫幾個字：你做了什麼事？（至少 4 個字）'; return; }
      if (what.length < 4) { err.textContent = '② 多寫幾個字：出現了什麼錯誤狀況？（至少 4 個字）'; return; }
      const text = `【我做了什麼】${did}\n【錯誤狀況】${what}`;
      if (!C.online()) { err.textContent = '現在連不上網路'; return; }
      if (Date.now() - (openBugReport.last || 0) < 20000) { err.textContent = '剛剛才送過，等一下再送下一個'; return; }
      const fid = `bug_${ME.docId}_${Date.now()}`;
      try {
        await C.withTimeout(C.fb.set(C.db, P.nwFlag(fid), { type: 'bug', status: 'pending', docId: ME.docId, cat, text, did, what, view: X.view, cls: ME.className, seat: ME.seat, name: ME.name, t: Date.now() }), 6000, 'nw-bug');
      } catch (er) { err.textContent = '送出失敗，再試一次'; return; }
      openBugReport.last = Date.now();
      /* 老師頁的回報代號就是這個 ID。mg_bugboard 大家都讀得到，不能放內文，所以「我的回報」要看得到自己寫了什麼，只能留在自己的存檔 */
      X.nw.bugLog = X.nw.bugLog || {}; X.nw.bugLog[fid] = `${did.slice(0, 24)}／${what.slice(0, 24)}`;
      Object.keys(X.nw.bugLog).sort().slice(0, -20).forEach(k => delete X.nw.bugLog[k]);
      X.nw.bugsSent = (X.nw.bugsSent || 0) + 1; X.saveNw(); sheet.remove();
      await X.showGift({ icon: '🐛', title: '回報收到了！', note: '老師看過、確認以後，獎勵（字元和「除蟲員」）會在你下次進新世界時寄給你。' });
      if (X.view === 'hub') X.viewHub();
    });
    document.body.appendChild(sheet);
  }

  /* 「我的回報」：讀 mg_bugboard.reports（老師確認時寫入：id、st 狀態、sev 嚴重度、reply 回覆、t 送出時間）。
     mg_bugboard 所有同學都讀得到，所以老師的回覆另外寄成信給本人（bug_／bugr_ 加回報代號），有信就用信裡那句，沒有才用 reports 裡的 */
  const mailReply = id => {
    const m = X.mailList.find(x => x.id === 'bug_' + id) || X.mailList.find(x => x.id === 'bugr_' + id);
    const r = m && /老師說：([\s\S]*)$/.exec(String(m.body || ''));
    return r ? r[1].trim() : null;
  };
  /* 老師的信會引用他回報的內容（「你回報的：…」）：沒存在自己存檔裡的舊回報，就用信裡那句 */
  const mailQuote = id => {
    const m = X.mailList.find(x => x.id === 'bug_' + id) || X.mailList.find(x => x.id === 'bugr_' + id);
    const r = m && /你回報的：([^\r\n]*)/.exec(String(m.body || ''));
    return r ? r[1].trim() : '';
  };
  function myReportsHtml() {
    const rs = (X.board && Array.isArray(X.board.reports)) ? X.board.reports.slice().sort((a, b) => (b.t || 0) - (a.t || 0)).slice(0, 8) : [];
    const score = X.nw.bugScore > 0 ? `<span class="px-chip" style="color:#8ec96b">抓蟲分 ${X.nw.bugScore}</span>` : '';
    const replyOf = r => { const m = mailReply(r.id); return m !== null ? m : r.reply; };
    if (!rs.length) return `<div class="px-text text-sm mt-3" style="color:#aab0d8">我的回報：老師還沒有看過你的回報。${score}</div>`;
    /* 重複與不採用都用溫和的話：不讓同學覺得自己做錯了。老師有寫回覆就顯示老師的話 */
    const st = r => r.st === 'approved' ? '<b style="color:#8ec96b">✓ 老師確認了</b>'
      : r.st === 'dup' ? '<span style="color:#9ec9ff">老師已經收到其他同學的回報，謝謝你！</span>'
      : r.st === 'rejected' ? '<span style="color:#e5705f">這次沒有採用，謝謝你</span>' : '<span style="color:#ffd98a">老師還沒看</span>';
    return `<div class="px-text mt-3" style="font-weight:900;color:#ffd98a">我的回報 ${score}</div>
      <div class="flex flex-col gap-1 mt-1" data-reports>${rs.map(r => `<div class="px-panel in text-sm" style="padding:6px 10px">${r.t ? new Date(r.t).toLocaleDateString('zh-TW') + '　' : ''}${st(r)}${(X.nw.bugLog || {})[r.id] || mailQuote(r.id) ? `<div style="color:#dfe3ff;overflow-wrap:anywhere">你寫的：${escHtml((X.nw.bugLog || {})[r.id] || mailQuote(r.id))}</div>` : ''}${r.sev ? `　嚴重度 ${'★'.repeat(Math.min(3, +r.sev || 0))}` : ''}${replyOf(r) ? `<div style="color:#aab0d8">老師說：${escHtml(String(replyOf(r)).slice(0, 80))}</div>` : ''}</div>`).join('')}</div>`;
  }

  async function openTesterBook() {
    await X.refreshBoard(true);
    await X.refreshMail(true);   // 老師的回覆優先用寄給本人的信（見 mailReply）
    X.introOnce('book');
    const sheet = document.createElement('div');
    sheet.className = 'nw-sheet fixed inset-0 overflow-y-auto'; sheet.style.zIndex = 94; sheet.style.background = 'rgba(9,8,18,.94)';
    const done = TESTER_MISSIONS.filter(m => X.nw.tm[m.id]).length;
    sheet.innerHTML = `<div class="max-w-2xl mx-auto p-3"><div class="px-panel" style="padding:14px">
      <div class="flex items-center justify-between gap-2"><div class="px-title" style="font-size:1.5em">📓 測試員手冊</div><button class="px-btn" data-close>關閉</button></div>
      <p class="px-text mt-1 text-sm">新世界還在試玩中，你是第一批冒險者！完成任務、抓到蟲蟲，都會蓋章、得字元和稱號。已完成 <b>${done} / ${TESTER_MISSIONS.length}</b>。</p>
      <div class="flex flex-col gap-2 mt-3">${TESTER_MISSIONS.map(m => `<div class="px-panel in flex items-center gap-3" style="padding:8px 12px;${X.nw.tm[m.id] ? '' : 'opacity:.75'}"><span style="font-size:28px">${m.icon}</span><span style="flex:1"><b class="px-text">${m.t}</b><br><span class="text-xs" style="color:#aab0d8">${m.how}</span></span><span class="px-chip" style="color:${X.nw.tm[m.id] ? '#8ec96b' : '#ffd98a'}">${X.nw.tm[m.id] ? '✓ 已蓋章' : '🪙 ' + m.coins}</span></div>`).join('')}</div>
      ${myReportsHtml()}
      <div class="flex gap-2 justify-end mt-3 flex-wrap"><span class="px-text text-sm" style="align-self:center">已送出 ${X.nw.bugsSent || 0} 個問題・老師確認 ${X.nw.bugs} 個・寫了 ${Object.values(X.nw.fb).filter(v => v === 1).length} 份回饋</span><button class="px-btn gold" data-bug>🐛 回報問題</button></div></div></div>`;
    sheet.addEventListener('click', e => {
      if (e.target.closest('[data-close]')) sheet.remove();
      else if (e.target.closest('[data-bug]')) { sheet.remove(); openBugReport(); }
    });
    document.body.appendChild(sheet);
  }

  function askFeedback(res) {
    return new Promise(done => {
      const m = MONSTERS[res.mk];
      const sheet = document.createElement('div');
      sheet.id = 'nw-fb'; sheet.className = 'nw-sheet fixed inset-0 z-[96] grid place-items-center p-3'; sheet.style.zIndex = 96; sheet.style.background = 'rgba(9,8,18,.92)';
      sheet.innerHTML = `<div class="px-panel" style="max-width:520px;width:100%;padding:16px;max-height:94vh;overflow-y:auto">
        <div class="px-title" style="font-size:1.4em">🧪 測試回饋</div>
        <p class="px-text mt-2">你剛打完「<b>${escHtml(m.name)}</b>」，謝謝你幫忙測試！覺得好打嗎？紅線看得清楚嗎？有什麼想法？<b>可以寫，也可以不寫。</b></p>
        <div class="flex gap-2 mt-3" data-rate>${[['😀', '好玩'], ['😐', '普通'], ['😣', '太難']].map(([e, t]) => `<button class="px-btn" data-r="${t}" style="flex:1;font-size:1.1em">${e} ${t}</button>`).join('')}</div>
        <textarea data-text maxlength="200" rows="4" placeholder="想說什麼都可以寫在這裡（最多 200 字）" class="w-full mt-3 p-3 px-panel in" style="color:#fff;font-size:1.05em"></textarea>
        <p class="text-sm mt-2" style="color:#ffd98a">寫了（至少 ${FB_MINLEN} 個字）就送你 🪙 <b>${FB_COINS} 字元</b>！字元是新世界的<b>貨幣</b>，之後可以在商店買東西、到鐵匠鋪打造裝備。</p>
        <div class="flex gap-2 justify-end mt-3"><button class="px-btn" data-skip>先不要</button><button class="px-btn gold" data-send style="padding:8px 22px">送出</button></div></div>`;
      let rate = '', sending = false;
      sheet.addEventListener('click', async e => {
        const r = e.target.closest('[data-r]');
        if (r) { rate = r.dataset.r; sheet.querySelectorAll('[data-r]').forEach(b => b.classList.toggle('gold', b === r)); return; }
        if (e.target.closest('[data-skip]')) { X.nw.fb[res.mk] = 'skip'; X.saveNw(); sheet.remove(); done(); return; }
        if (!e.target.closest('[data-send]')) return;
        const text = sheet.querySelector('[data-text]').value.trim();
        if (!text && !rate) { X.nw.fb[res.mk] = 'skip'; X.saveNw(); sheet.remove(); done(); return; }
        if (!C.online()) { toast('現在連不上網路，回饋還沒送出，等一下再試試看', 3000); return; }
        if (sending) return;
        sending = true;
        const sendBtn = sheet.querySelector('[data-send]'); sendBtn.disabled = true; sendBtn.textContent = '送出中…';
        const id = `fb_${ME.docId}_${res.mk}_${Date.now()}`;
        /* Firestore 遇到 undefined 欄位會直接拒絕整份文件，所以先過一次 JSON 把它們濾掉；
           學校網路慢，6 秒常不夠，給 12 秒並自動再試一次 */
        const body = JSON.parse(JSON.stringify({ type: 'feedback', mk: res.mk, mon: m.name, star: res.star, rate, text, cls: ME.className, seat: ME.seat, name: ME.name, t: Date.now() }));
        let sentOk = false, lastErr = null;
        for (let k = 0; k < 2 && !sentOk; k++) {
          try { await C.withTimeout(C.fb.set(C.db, P.nwFlag(id), body), 12000, 'nw-fb'); sentOk = true; } catch (err) { lastErr = err; console.warn('回饋送出失敗', err); }
        }
        sending = false; sendBtn.disabled = false; sendBtn.textContent = '送出';
        if (!sentOk) { toast(`送出失敗（${(lastErr && (lastErr.code || lastErr.message)) || '不明原因'}），再試一次，或按「先不要」`, 4500); return; }
        const gift = text.length >= FB_MINLEN;
        X.nw.fb[res.mk] = 1;
        if (gift) X.nw.coins += FB_COINS;
        X.saveNw(); sheet.remove();
        if (gift) await X.showGift({ icon: '🪙', title: `字元 ×${FB_COINS}`, note: '謝謝你的回饋！字元是新世界的貨幣，之後可以買東西、打造裝備。' }); else toast('收到你的回饋了，謝謝！', 2600);
        done();
      });
      document.body.appendChild(sheet);
    });
  }

  Object.assign(X, { openBugReport, openTesterBook, askFeedback });
}
