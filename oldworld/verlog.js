/* 版本紀錄視窗。紀錄本體 data/versions.js（36KB）點開才載，首屏只畫右下角那顆版本鈕。 */
import { setTxt, show, $ } from './ui.js';
import { APP_VERSION } from '../config/version.js';

export function paintVerlogButton() {
  setTxt('btn-verlog-num', APP_VERSION);
  // 一開機停在登入畫面、gotoLogin() 還沒被呼叫過，所以按鈕要在這裡自己亮出來，不然右下角是空的
  show('btn-verlog', true);
}

export async function openVerlog() {
  const body = $('verlog-body');
  let VERSION_LOG;
  try { ({ VERSION_LOG } = await import('../data/versions.js')); }
  catch (e) { if (body) body.textContent = '版本紀錄現在打不開，等一下再試一次！'; show('verlog-modal', true); return; }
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
