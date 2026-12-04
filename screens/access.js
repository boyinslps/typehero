/* 進新世界的入口判斷與搶先體驗密語：gate()、通關密語視窗、標點挑戰通關提示。
   進場開關（nwMode）與密語雜湊由 index.html 透過 C 傳進來，這裡不存任何明文密語。 */
import { DEFAULT_CODE_HASH, sha256Hex, cleanCode } from '../nw-access.js';
import { PX } from '../art/px.js';
import { LS } from '../svc/paths.js';

/** @param {import('../app/ctx.js').NwContext} X */
export function installAccess(X) {
  const { C, toast } = X;
  let access = false;

  const unlocked = () => C.bestLevel() >= C.unlockLevel;
  const HKEY = LS.nwCode;
  const effHash = () => (location.hostname === 'localhost' && window.__NW_CODE_HASH__) || C.nwCodeHash() || DEFAULT_CODE_HASH;

  async function refreshAccess() {
    let h = '';
    try { h = localStorage.getItem(HKEY) || ''; } catch (e) { h = ''; }
    access = !!h && h === effHash();
    return access;
  }

  async function redeem(raw) {
    const h = await sha256Hex(cleanCode(raw));
    if (h !== effHash()) return false;
    try { localStorage.setItem(HKEY, h); } catch (e) { /* 存不了就只有這次有效 */ }
    access = true;
    return true;
  }

  function showTicket() {
    const sheet = document.createElement('div');
    sheet.id = 'nw-ticket'; sheet.className = 'nw-sheet fixed inset-0 z-[95] grid place-items-center p-4'; sheet.style.background = 'rgba(9,8,18,.9)';
    sheet.innerHTML = `<div class="px-panel text-center" style="max-width:420px;width:100%;padding:20px">
      <div class="px-title" style="font-size:1.5em">${PX.badge(3, 4)} 🏅 標點挑戰通關！</div>
      <p class="px-text mt-2">標點符號挑戰全部通關，你好棒！</p>
      <p class="px-text mt-3" style="font-size:.95em">回到大廳，點「新世界之門」就能進去玩。</p>
      <div class="mt-4"><button class="px-btn gold" style="padding:8px 28px" data-x>知道了</button></div></div>`;
    sheet.addEventListener('click', e => { if (e.target === sheet || e.target.closest('[data-x]')) sheet.remove(); });
    document.body.appendChild(sheet);
  }

  function gate() {
    /* 預設全開（老師 2026-12-02 決定）；教師控制台明確關閉才關。
       early 只管「搶先體驗禮物」：以前打完標點挑戰或有密語的人才拿得到，新進來的人不補發 */
    const early = !!(access || (C.punctDone && C.punctDone()));
    const mode = C.nwMode();
    if (access) return { ok: true, early };
    if (mode === 'closed') return { ok: false, closed: true, why: '新世界現在先關起來了，等老師通知！' };
    if (mode === 'epic' && !unlocked()) return { ok: false, why: `把打字練到 LV ${C.unlockLevel}（解鎖史詩）才能穿過傳送門！你目前最高 LV ${C.bestLevel()}。` };
    return { ok: true, early };
  }

  function openCodeSheet(after) {
    const sheet = document.createElement('div');
    sheet.className = 'nw-sheet fixed inset-0 z-[80] grid place-items-center p-4';
    sheet.style.background = 'rgba(9,8,18,.88)';
    sheet.innerHTML = `<div class="px-panel p-6 w-full max-w-md">
      <div class="text-xl font-black mb-1">🔑 搶先體驗</div>
      <p class="text-sm mb-3" style="color:var(--dim)">老師有給你通關密語嗎？輸入在下面。</p>
      <input id="nw-code-in" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="輸入通關密語"
        class="w-full p-3 rounded-lg px-panel in mono text-sm">
      <div id="nw-code-err" class="text-sm mt-2" style="color:#e5705f;min-height:1.2em"></div>
      <div class="flex gap-2 justify-end mt-3">
        <button class="px-btn px-4 py-2" data-close>取消</button>
        <button class="px-btn gold px-5 py-2" data-ok>確定</button></div></div>`;
    const inp = sheet.querySelector('#nw-code-in'), err = sheet.querySelector('#nw-code-err');
    const submit = async () => {
      if (!cleanCode(inp.value)) { err.textContent = '先輸入密語。'; return; }
      err.textContent = '檢查中…';
      if (await redeem(inp.value)) { sheet.remove(); toast('歡迎搶先體驗新世界！', 2600); after && after(); }
      else err.textContent = '密語不對，再確認一次（要分大小寫）。';
    };
    sheet.addEventListener('click', e => { if (e.target === sheet || e.target.closest('[data-close]')) sheet.remove(); if (e.target.closest('[data-ok]')) submit(); });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') submit(); });
    document.body.appendChild(sheet);
    inp.focus();
  }

  Object.assign(X, { refreshAccess, showTicket, gate, openCodeSheet });
}
