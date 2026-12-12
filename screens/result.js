/* 結算畫面：用時、正確率、獲得的材料與經驗、升級提示。 */
import { MONSTERS } from '../data/monsters.js';
import { COLOR_HEX, COLOR_NAME } from '../data/mats.js'; import { gearDef } from '../core/gear/items.js';
import { hrNeed } from '../core/progress/hr.js';
import { HR_MAX } from '../data/balance.js';
import { PX } from '../art/px.js';
import { NW_V2, stageOpen } from '../core/util/flags.js';
import { forgeHint } from '../core/gear/forge.js';

/** @param {import('../app/ctx.js').NwContext} X */
export function installResult(X) {
  const { escHtml } = X;

  function showResult(res, sum, done) {
    const m = MONSTERS[res.mk], win = sum.win;
    const title = win ? '討伐成功！' : res.result === 'escape' ? '魔物逃走了' : (res.result === 'retreat' ? '撤退了' : '狩獵失敗');
    const slot = (inner, extra = '') => `<div class="px-panel in" style="min-width:140px;display:flex;gap:6px;align-items:center;${extra}">${inner}</div>`;
    const drops = sum.drops.map(d => slot(`<span style="font-size:1.4em;color:${COLOR_HEX[d.color]}">■</span><span>${d.name}</span><b style="margin-left:auto">×${d.n}</b>`)).join('');
    const rare = sum.rare.map(d => slot(`<span style="font-size:1.3em">📜</span><span style="color:${COLOR_HEX[d.color]}">${d.name}</span><b class="px-cursor" style="margin-left:auto;color:#ffd98a">新！</b>`, 'outline:3px solid #ffd24a')).join('');
    const lt = sum.loot && gearDef(sum.loot.k), loot = lt ? slot(`<span style="font-size:1.3em;color:${COLOR_HEX[sum.loot.c]}">🛡</span><span style="color:${COLOR_HEX[sum.loot.c]}">${lt.name}（${COLOR_NAME[sum.loot.c]}）Lv ${sum.loot.lv}</span><b class="px-cursor" style="margin-left:auto;color:#ffd98a">${sum.loot.full ? '背包滿了' : '新！'}</b>`, `outline:3px solid ${COLOR_HEX[sum.loot.c]}`) : '';
    const need = hrNeed(sum.hr0 || X.nw.hr), p0 = (sum.exp0 || 0) / need * 100, p1 = X.nw.hr >= HR_MAX ? 100 : Math.min(100, X.nw.hrExp / hrNeed(X.nw.hr) * 100);
    const sheet = document.createElement('div');
    sheet.id = 'nw-result';
    sheet.className = 'nw-sheet fixed inset-0 z-[90] overflow-y-auto';
    sheet.style.background = 'rgba(9,8,18,.94)';
    sheet.innerHTML = `<div class="max-w-2xl mx-auto p-4 py-6">
      <div style="text-align:center;margin-bottom:-14px;position:relative;z-index:2"><span class="px-title" style="display:inline-block;padding:6px 36px;font-size:2em;background:#4a2f16 url(${PX.wood().toDataURL()});background-size:144px;border:5px solid #1c1008;box-shadow:inset 0 0 0 3px #8a6a3a;color:${win ? '#ffd98a' : '#e5705f'}">${title}</span></div>
      <div class="px-panel" style="padding-top:26px">
        <div class="flex gap-4 flex-wrap items-start">
          <div class="px-panel in text-center" style="background:#e8d8b0!important;color:#3a2814;min-width:150px;position:relative">
            <div class="px-img" data-ink style="display:inline-block"></div>
            <div style="font-weight:900">${m.name}</div><div style="font-size:.85em">Lv ${sum.lv}・${'★'.repeat(sum.star)}</div>
            ${win ? '<div style="position:absolute;right:6px;top:36px;transform:rotate(-16deg);border:3px solid #a82a1a;color:#a82a1a;padding:0 6px;font-weight:900;opacity:.85">討伐完成</div>' : ''}
          </div>
          <div class="flex-1 grid gap-2" style="min-width:220px;grid-template-columns:1fr 1fr">
            <div class="px-panel in">用時 <b>${Math.floor(res.secs / 60)}:${String(Math.round(res.secs % 60)).padStart(2, '0')}</b></div>
            <div class="px-panel in">正確率 <b>${Math.round(res.accuracy * 100)}%</b></div>
            <div class="px-panel in">閃避 <b>${res.dodgeOk}/${res.dodgeAll}</b></div>
            <div class="px-panel in">防禦 <b>${res.defOk}/${res.defAll}</b></div>
            <div class="px-panel in" style="grid-column:1/3">最高連擊 <b>${res.maxCombo || 0}</b></div>
          </div>
        </div>
        ${res.valid ? '' : `<p class="mt-3 px-panel in" style="color:#e5705f">${escHtml(res.invalidWhy || '這場不算數')}</p>`}
        ${res.valid && sum.v2 && !win ? `<p class="mt-3 px-panel in px-text" data-ratio>${res.result === 'escape' ? '魔物累得逃走了，' : ''}你打掉了牠 <b>${Math.round((res.frac || 0) * 100)}%</b> 的血，所以拿到 <b>${Math.round(sum.ratio * 100)}%</b> 的獎勵。</p>` : ''}
        ${sum.elite === 'win' ? '<p class="mt-3 px-panel in px-text" data-elite-res style="color:#ffd98a">👑 打倒菁英了！下一次牠會再強一點。</p>' : sum.elite === 'lose' ? '<p class="mt-3 px-panel in px-text" data-elite-res style="color:#ffd98a">差一點點！下一次牠會弱一點。</p>' : ''}
        ${res.valid && sum.boost && sum.boost.text ? `<div class="px-title mt-3 px-cursor" style="font-size:1.1em">${escHtml(sum.boost.text)}</div>` : ''}
        ${res.valid ? `<div class="label mt-4 mb-2">獲得</div>
          <div class="flex gap-2 flex-wrap">${drops}${rare}${loot}</div>
          ${(sum.bonus || []).map(x => `<div class="px-panel in px-text mt-2" data-bonus="${x.kind}" style="color:#ffd98a">${x.kind === 'fast' ? `⚡ 比標準時間快 ${sum.fastBy} 秒！多拿 ` : '🔨 認真打字滿 10 分鐘！多拿 '}<span style="color:${COLOR_HEX[x.color]}">■</span> ${x.name} ×${x.n}</div>`).join('')}
          ${sum.v2 && sum.newStar ? `<p class="px-text mt-2" data-newstar style="color:#ffd98a">${X.nw.day && X.nw.day.st >= NW_V2.starsPerDay ? '今天已經開了新的一星，明天再挑戰下一星！打贏過的星級隨時可以重打。' : ''}</p>` : ''}
          ${sum.v2 && sum.full === false ? `<p class="text-sm mt-2" data-daily style="color:#aab0d8">今天已經打了 ${sum.dayN - 1} 場，材料先變一半（字元和經驗照拿）。明天再拿滿！</p>` : ''}
          <div class="flex gap-5 mt-3 px-text" style="font-size:1.1em"><span>🪙 字元 +<b data-n="${sum.coins}">0</b></span><span>⭐ 獵人經驗 +<b data-n="${sum.exp}">0</b></span></div>
          <div class="flex items-center gap-2 mt-2"><b class="px-text" style="color:#ffd98a">獵人 Lv ${X.nw.hr}</b><div class="px-bar xp flex-1"><i data-hr style="width:${p0}%"></i></div></div>
          ${sum.ups ? `<div class="px-title mt-2 px-cursor" style="font-size:1.2em">獵人等級升到 ${X.nw.hr}！拿到 ${sum.ups} 顆星星（星圖台施工中，先存著）</div>` : ''}
          ${(sum.unlocked || []).length ? `<div class="px-title mt-2 px-cursor" data-unlock-line style="font-size:1.2em;color:#8ec96b">🔓 ${sum.unlocked.map(escHtml).join('、')}開張了！</div>` : ''}
          ${(sum.words || []).length ? `<div class="px-title mt-2 px-cursor" style="font-size:1.1em">${PX.badge(3, 2)} 新的稱號詞條：${sum.words.map(escHtml).join('、')}！到背包點名字下面的稱號，自己拚拚看</div>` : ''}
          ${stageOpen('2b') ? (fh => `<p class="px-text mt-2" data-forge-hint style="color:#ffd98a;font-weight:900">⚒ 鐵匠鋪：${escHtml(fh ? fh.text : '材料和圖紙先存著，打造和強化都在鐵匠鋪')}</p>`)(forgeHint(X.nw)) : '<p class="text-xs mt-2" style="color:#aab0d8">材料和圖紙先幫你存著，鐵匠鋪開張就能用。</p>'}` : ''}
        ${res.team ? X.teamPanel(res) : ''}<div class="mt-5 text-right"><button class="px-btn gold" style="padding:10px 30px;font-size:1.1em" data-close>回公會</button></div>
      </div></div>`;
    sheet.addEventListener('click', e => { if (e.target.closest('[data-close]')) { sheet.remove(); done(); } });
    document.body.appendChild(sheet);
    sheet.querySelector('[data-ink]').replaceChildren(PX.ink('monster', res.mk, 4));
    requestAnimationFrame(() => requestAnimationFrame(() => { const h = sheet.querySelector('[data-hr]'); if (h) { h.style.transition = 'width 1.1s steps(14)'; h.style.width = p1 + '%'; } }));
    sheet.querySelectorAll('[data-n]').forEach(el => { const to = +el.dataset.n, t0 = performance.now(); const tick = now => { const k = Math.min(1, (now - t0) / 800); el.textContent = Math.round(to * k); if (k < 1 && el.isConnected) requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
  }

  Object.assign(X, { showResult });
}
