/* 冒險者圖鑑的入口（wiki.html）：把各區塊組成分頁，加上跨分頁搜尋。
   為什麼是獨立頁：圖鑑只讀 data/ 與 core/，不登入、不讀存檔，放在遊戲外面學生隨時能開，也不用載入 Firebase。 */
import { injectUi } from '../art/ui.js';
import { buildingsSection, monstersSection, regionsSection } from '../screens/wiki-mons.js';
import { guideSection } from '../screens/wiki-guide.js';
import { gearSection, itemsSection, matsSection, titlesSection, weaponsSection } from '../screens/wiki-items.js';
import { WIKI_CSS } from '../screens/wiki-ui.js';

const TABS = [
  ['guide', '📖 新手指南', guideSection], ['weapon', '⚔ 武器', weaponsSection], ['gear', '🛡 裝備', gearSection],
  ['mon', '👾 魔物', monstersSection], ['region', '🗺 區域', regionsSection], ['mat', '💎 材料與圖紙', matsSection],
  ['item', '🧪 道具', itemsSection], ['title', '🏅 稱號', titlesSection], ['bld', '🏠 村莊建築', buildingsSection]
];

function boot() {
  injectUi();
  const st = document.createElement('style'); st.textContent = WIKI_CSS; document.head.appendChild(st);
  const root = document.getElementById('wiki');
  root.innerHTML = `<div class="wk-wrap"><div class="wk-head"><h1 class="px-title">📖 冒險者圖鑑</h1>
    <input class="wk-search" id="wk-q" type="search" placeholder="搜尋名字或 uid（例：咕咕、w:staff）" autocomplete="off"></div>
    <nav class="wk-tabs" id="wk-tabs"></nav><main id="wk-main"></main></div>`;
  const tabsEl = root.querySelector('#wk-tabs'), main = root.querySelector('#wk-main'), q = root.querySelector('#wk-q');
  const secs = {}, btns = {};
  let cur = (location.hash || '').slice(1);
  if (!TABS.some(t => t[0] === cur)) cur = 'guide';
  for (const [k, label, build] of TABS) {
    const sec = document.createElement('section'); sec.className = 'wk-sec'; sec.dataset.tab = k;
    try { sec.appendChild(build()); } catch (e) { console.error(k, e); sec.textContent = '這一頁暫時打不開'; }
    main.appendChild(sec); secs[k] = sec;
    const b = document.createElement('button'); b.className = 'px-btn'; b.textContent = label;
    b.addEventListener('click', () => { q.value = ''; show(k); });
    tabsEl.appendChild(b); btns[k] = b;
  }
  const empty = document.createElement('p'); empty.className = 'wk-empty'; empty.textContent = '找不到。換個名字試試看？'; empty.hidden = true; main.appendChild(empty);

  function show(k) {
    cur = k; history.replaceState(null, '', '#' + k);
    for (const t of TABS) { secs[t[0]].classList.toggle('on', t[0] === k); btns[t[0]].setAttribute('aria-pressed', String(t[0] === k)); btns[t[0]].classList.toggle('gold', t[0] === k); }
    secs[k].querySelectorAll('[data-search],h3,.wk-grid').forEach(e => { e.hidden = false; });
    empty.hidden = true;
  }
  /* 搜尋時所有分頁一起找：只留符合的卡片，沒有符合卡片的分頁整段收起來 */
  function search(text) {
    const t = text.trim().toLowerCase();
    if (!t) { show(cur); return; }
    let hits = 0;
    for (const [k] of TABS) {
      const sec = secs[k]; let n = 0;
      sec.querySelectorAll('[data-search]').forEach(c => { const ok = c.dataset.search.includes(t); c.hidden = !ok; if (ok) n++; });
      sec.querySelectorAll('h3').forEach(h => { h.hidden = true; });
      sec.classList.toggle('on', n > 0); hits += n;
      sec.querySelectorAll('.wk-grid').forEach(g => { g.hidden = !g.querySelector('[data-search]:not([hidden])'); });
    }
    /* 新手指南沒有卡片，搜尋時不顯示 */
    empty.hidden = hits > 0;
  }
  q.addEventListener('input', () => search(q.value));
  show(cur);
}
boot();
