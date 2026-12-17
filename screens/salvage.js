/* 鐵匠鋪的「拆解」分頁（SPEC-GEAR-LOOP §5）：勾幾件不要的裝備，換成那隻魔物的材料加字元，騰出背包位子。
   只有旗標 __NW_LOOT__ 開了才出現（forge.js 的分頁鈕）。穿著的、初心武器不能勾；不自動拆，一定要學生自己勾、再按一次確認（按鈕就是確認，不能反悔所以先列出會拿到什麼）。
   獨立一檔：forge.js 是行數只准降不准升的舊大檔。 */
import { doSalvage, salvageGain } from '../core/gear/salvage.js';
import { itemName, itemText } from '../core/gear/items.js'; import { lvTag } from '../core/gear/show-lv.js';
import { COLOR_HEX, COLOR_NAME, MAT_INFO } from '../data/mats.js';
import { mountSprites } from '../art/card.js';

/**
 * @param {{ host: HTMLElement, head: () => string, ctx: any, st: any, spriteOf: (k: string, n?: number) => string }} o  st.salv＝已勾的 id 陣列；spriteOf 由 forge.js 傳進來（反過來 import 會循環）
 * @returns {void}
 */
export function renderSalvage(o) {
  const { host, head, ctx, st, spriteOf } = o;
  const nw = ctx.NW(), esc = ctx.esc, worn = new Set(Object.values(nw.eq || {}).filter(Boolean));
  const list = nw.gear.filter(g => !worn.has(g.id) && !g.s);
  st.salv = (st.salv || []).filter(id => list.some(g => g.id === id));
  const pick = new Set(st.salv);
  const cells = list.map(g => `<button class="fg-cell ${pick.has(g.id) ? 'on' : ''}" data-salv-pick="${g.id}" aria-pressed="${pick.has(g.id)}" title="${esc(itemName(g))}：${esc(itemText(g))}" style="border-color:${COLOR_HEX[g.c]}"><span class="px-img" data-sprite="${spriteOf(g.k, 3)}"></span><i class="fg-lv">${lvTag(g)}</i></button>`).join('');
  const sum = { mats: /** @type {Record<string, number>} */ ({}), coins: 0 };
  list.filter(g => pick.has(g.id)).forEach(g => { const r = salvageGain(g); sum.coins += r.coins; for (const [k, n] of Object.entries(r.mats)) sum.mats[k] = (sum.mats[k] || 0) + n; });
  const gain = pick.size ? `會拿到：🪙 ${sum.coins} 字元${Object.entries(sum.mats).map(([k, n]) => `、${sq(k)}${esc((MAT_INFO[k] || [k])[0])} ×${n}`).join('')}` : '點選要分解的裝備。身上穿著的、初心武器不能分解。';
  host.innerHTML = head() + `<div class="fg-body"><div><div class="label mb-1 px-text">選要分解的裝備</div><div class="fg-cells" data-list>${cells || '<p class="px-text">沒有可以分解的裝備。</p>'}</div></div>
    <div><div class="px-panel in text-center"><div class="px-title" style="font-size:1.3em">♻ 分解</div><p class="px-text mt-2" data-salv-gain>${gain}</p>
    <div style="margin-top:8px"><button class="px-btn gold" data-do-salv style="padding:12px 28px;font-size:1.1em" ${pick.size ? '' : 'disabled'}>${pick.size ? `♻ 分解 ${pick.size} 件` : '先選裝備'}</button></div>
    <p class="text-xs mt-2" style="color:#aab0d8">分解了就拿不回來，要想清楚。</p>${st.msg ? `<p class="text-sm mt-2" style="color:#ffb0a0">${esc(st.msg)}</p>` : ''}</div></div></div>`;
  mountSprites(ctx.PX, host);
  function sq(/** @type {string} */ k) { const c = (MAT_INFO[k] || [k, 'gray'])[1]; return `<span style="color:${COLOR_HEX[c]}" title="${COLOR_NAME[c] || ''}">■</span>`; }
  if (!host.dataset.salv) {
    host.dataset.salv = '1';
    host.addEventListener('click', async e => {
      if (st.tab !== 'salvage' || !(e.target instanceof Element)) return;
      const p = e.target.closest('[data-salv-pick]');
      if (p) { const id = /** @type {HTMLElement} */ (p).dataset.salvPick || ''; st.salv = st.salv.includes(id) ? st.salv.filter(x => x !== id) : [...st.salv, id]; st.msg = ''; renderSalvage(o); return; }
      if (!e.target.closest('[data-do-salv]') || st.busy || !st.salv.length) return;
      st.busy = true;
      try {
        await ctx.sync();
        const r = doSalvage(ctx.NW(), st.salv); st.salv = [];
        if (!r.done.length) { st.msg = '那些裝備已經不在了，再看一下。'; } else { st.msg = ''; ctx.save(); ctx.saveNow(); if (ctx.after) ctx.after(); ctx.toast(`分解了 ${r.done.length} 件，拿到 ${r.coins} 字元${Object.keys(r.mats).length ? '和材料' : ''}！`, 2800); }
        renderSalvage(o);
      } finally { st.busy = false; }
    });
  }
}
