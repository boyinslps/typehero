/* 村莊上方的資訊列（HUD）：頭像、等級、資源、主要按鈕。主要按鈕（任務、背包、佈告欄）金色在前；次要的（序號、手冊、回報、舊世界）小一號在後。
   data-act 的名字跟舊版一樣（測試與教學導覽 missions.js 都靠它們）。任務條在 quest-panel.js。 */
import { hrNeed } from '../core/progress/hr.js';
import { HR_MAX } from '../data/balance.js';

/** @param {import('../app/ctx.js').NwContext} X */
export function hudHtml(X) {
  const nw = X.nw, esc = X.escHtml, need = hrNeed(nw.hr), pct = nw.hr >= HR_MAX ? 100 : Math.min(100, nw.hrExp / need * 100);
  const matN = Object.values(nw.mats).reduce((a, b) => a + b, 0);
  const dot = (attr, on) => `<i ${attr} style="display:${on ? 'block' : 'none'};position:absolute;top:-5px;right:-5px;width:14px;height:14px;background:#d83a3a;border:2px solid #0a0714"></i>`;
  const sec = (act, ico, lab) => `<button class="px-btn" data-act="${act}" title="${lab}">${ico}<span class="nwh-lab"> ${lab}</span></button>`;
  return `<div class="px-panel nwh-hud">
    <div class="px-img" data-hero="1"></div>
    <div class="nwh-who"><div class="nwh-name px-text">${esc(X.ME.name)} ${nw.title ? `<span class="px-chip" style="color:var(--gold)">${esc(nw.title)}</span>` : ''}</div>
      <div class="nwh-lv"><b class="px-text" style="color:#ffd98a">獵人 Lv ${nw.hr}</b><div class="px-bar xp"><i style="width:${pct}%"></i></div><span class="mono">${nw.hr >= HR_MAX ? '滿級' : `${nw.hrExp}/${need}`}</span></div></div>
    <div class="nwh-res px-text"><span>🪙 ${nw.coins}</span><span>📦 ${matN}</span><span>⭐ ${nw.stars}</span></div>
    <span class="nwh-sp"></span>
    <button class="px-btn gold" data-qopen="">📜 任務<kbd>J</kbd></button>
    <button class="px-btn gold" data-act="bagopen" style="position:relative">🎒 背包<kbd>B</kbd>${dot('data-bagdot', X.mailCount > 0)}</button>
    <button class="px-btn" data-act="notice" style="position:relative">📢 佈告欄${dot('data-noticedot', X.nflags.any)}</button>
    <span class="nwh-sec">${sec('gift', '🎁', '序號')}${sec('book', '📓', '手冊')}${sec('bug', '🐛', '回報')}${sec('leave', '🚪', '舊世界')}</span></div>`;
}
