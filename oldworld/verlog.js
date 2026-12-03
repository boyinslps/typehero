/* 版本紀錄視窗。 */
import { setTxt, show, $ } from './ui.js';
import { APP_VERSION } from '../config/version.js';
import { VERSION_LOG } from '../data/versions.js';

export function paintVerlogButton() {
  setTxt('btn-verlog-num', APP_VERSION);
  // 一開機停在登入畫面，但 gotoLogin() 這時候還沒被呼叫過（那是「換人／回登入」
  // 才會走的路徑），所以按鈕要在這裡自己亮出來，不然第一眼看到的登入畫面
  // 右下角是空的——這個 bug 只有真的開瀏覽器看才發現得了。
  show('btn-verlog', true);
}

export function openVerlog() {
  const body = $('verlog-body');
  if (body) body.innerHTML = VERSION_LOG.map((e, i) => `
    <div class="panel-flat p-3 mb-2">
      <div class="flex items-baseline gap-2 mb-1">
        <span class="font-black" style="color:var(--gold)">v${e.v}</span>
        <span class="text-xs" style="color:var(--dim2)">${e.date}</span>
        <span class="font-bold text-sm">${e.title}</span>
      </div>
      ${['added', 'changed', 'fixed'].map(k => {
        if (!e[k] || !e[k].length) return '';
        const label = k === 'added' ? '新增' : k === 'changed' ? '改變' : '修正';
        const color = k === 'added' ? 'var(--gr)' : k === 'changed' ? 'var(--mp)' : 'var(--dim)';
        return `<div class="text-xs mt-1">
          <span class="font-bold" style="color:${color}">${label}</span>
          <ul class="mt-0.5 pl-4" style="list-style:disc">
            ${e[k].map(t => `<li style="color:var(--dim)">${t}</li>`).join('')}
          </ul></div>`;
      }).join('')}
    </div>`).join('');
  show('verlog-modal', true);
}
