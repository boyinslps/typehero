/* 星圖台的畫面入口（第 5 段才開，村莊建築 star 是 wip '5'，正式站看不到）：開一個全螢幕視窗，裡面是 renderStarmap 的星圖，
   點亮／重來都寫進 nw.starLit 並存檔。效果還沒接進戰鬥（要先用 tools/nw-sim 模擬，見 docs/SPEC-STARMAP.md §3），所以現在點亮只是記著、不改任何數字。 */
import { renderStarmap } from './starmap.js';
import { cleanLit } from '../core/progress/starmap.js';

/** @param {import('../app/ctx.js').NwContext} X */
export function installStarmapUI(X) {
  const { escHtml } = X;
  function close() { const s = document.getElementById('nw-star'); if (s) s.remove(); removeEventListener('keydown', onKey, true); }
  const onKey = e => { if (e.key === 'Escape' && document.getElementById('nw-star')) { e.stopPropagation(); close(); } };
  function openStarUI() {
    close();
    const sheet = document.createElement('div');
    sheet.id = 'nw-star'; sheet.className = 'nw-sheet fixed inset-0 z-[80] overflow-y-auto'; sheet.style.background = 'rgba(9,8,18,.94)';
    sheet.innerHTML = `<div class="max-w-2xl mx-auto p-3"><div class="flex items-center justify-between mb-2"><div class="px-title text-2xl">⭐ 星圖台</div><button class="px-btn" data-star-close>關閉</button></div><div data-star-host></div></div>`;
    const host = sheet.querySelector('[data-star-host]');
    const draw = () => renderStarmap(host, {
      have: X.nw.stars || 0, lit: cleanLit(X.nw.starLit, X.nw.stars), esc: escHtml, confirm: msg => window.confirm(msg),
      onChange: lit => { X.nw.starLit = cleanLit(lit, X.nw.stars); X.saveNw(); draw(); }
    });
    sheet.addEventListener('click', e => { if (e.target === sheet || (e.target instanceof Element && e.target.closest('[data-star-close]'))) close(); });
    addEventListener('keydown', onKey, true);
    document.body.appendChild(sheet); draw();
  }
  Object.assign(X, { openStarUI });
}
