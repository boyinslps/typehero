/* 佈告欄視窗（公告｜活動｜抓蟲榜三分頁）與進村時自動跳出的公告、各分頁的紅點旗標。 */
import { createNotice, newsLatest } from './notice.js';
import { NOTICES } from '../data/notices.js';
import { LS } from '../svc/paths.js';

/** @param {import('../app/ctx.js').NwContext} X */
export function installNoticeUi(X) {
  const { C, escHtml, ME } = X;

  /* 改版公告：新的公告才跳一次；第一次來的人剛看完介紹，不用再看「改了什麼」，直接記成已讀 */

  /* ── 佈告欄（SPEC §9.1）：建築與上方按鈕打開同一個視窗，三個分頁 📢 公告｜🎪 活動｜🐛 抓蟲榜 ──
     「看過了」分頁各自記：公告 NW.seenNews／seenNotice、活動 NW.seenEv、抓蟲榜 NW.seenBug。
     沒看過的東西讓木板上方彈跳「！」、上方按鈕與分頁加小紅點。 */
  const NT = createNotice(C, { me: () => ME, nw: () => X.nw, ownBoard: () => X.board, myName: () => ME.name });
  const NOTICE_TAB_KEY = LS.nwNoticeTab;
  const NTABS = [['news', '📢', '公告'], ['ev', '🎪', '活動'], ['bug', '🐛', '抓蟲榜']];
  const readTab = () => { try { const t = localStorage.getItem(NOTICE_TAB_KEY); return NTABS.some(x => x[0] === t) ? t : 'news'; } catch (e) { return 'news'; } };
  const saveTab = t => { try { localStorage.setItem(NOTICE_TAB_KEY, t); } catch (e) { /* 私密視窗等寫不進去就算了，只是下次不記得 */ } };
  function noticeFlags() {
    const seenEv = X.nw.seenEv || {};
    const f = {
      news: newsLatest(NT.news()) > (X.nw.seenNews || 0) || X.nw.seenNotice !== NOTICES[0].id,
      ev: X.EV.groups().active.some(e => !seenEv[e.id]),
      bug: (X.nw.bugScore || 0) > (X.nw.seenBug || 0)
    };
    f.any = f.news || f.ev || f.bug;
    return f;
  }
  function noticeRefresh() {
    if (!X.nw) return;
    X.nflags = noticeFlags();
    document.querySelectorAll('[data-noticedot]').forEach(el => { el.style.display = X.nflags.any ? 'block' : 'none'; });
    document.querySelectorAll('[data-ntabdot]').forEach(el => { el.style.display = X.nflags[el.dataset.ntabdot] ? 'block' : 'none'; });
  }
  function markSeen(tab) {
    let ch = false;
    if (tab === 'news') {
      const m = newsLatest(NT.news());
      if (m > (X.nw.seenNews || 0)) { X.nw.seenNews = m; ch = true; }
      if (X.nw.seenNotice !== NOTICES[0].id) { X.nw.seenNotice = NOTICES[0].id; ch = true; }
    } else if (tab === 'ev') {
      const E = X.nw.seenEv || (X.nw.seenEv = {}), ids = new Set(X.EV.list().map(e => e.id));
      X.EV.groups().active.forEach(e => { if (!E[e.id]) { E[e.id] = 1; ch = true; } });
      /* 活動檔早就過期被清掉的 ID 不用再記（讀得到活動時才清，斷線時不動） */
      if (X.EV.ok()) Object.keys(E).forEach(id => { if (!ids.has(id)) { delete E[id]; ch = true; } });
    } else if (tab === 'bug') {
      if ((X.nw.bugScore || 0) !== (X.nw.seenBug || 0)) { X.nw.seenBug = X.nw.bugScore || 0; ch = true; }
    }
    if (ch) X.saveNw();
    noticeRefresh();
  }

  const nlines = t => escHtml(t).replace(/\n/g, '<br>');
  const bar = (pct, cls) => `<div class="px-bar ${cls || 'xp'}"><i style="width:${Math.max(0, Math.min(100, pct))}%"></i></div>`;

  function newsCard(n, isNew) {
    return `<div class="px-panel in mt-3" data-news="${escHtml(n.id)}" style="padding:10px 12px;${n.pin ? 'border-color:#e8b64c' : ''}">
      <div class="px-text" style="color:#ffd98a;font-weight:900;font-size:1.1em">${n.pin ? '<span class="px-chip" style="color:#e8b64c">📌 置頂</span> ' : ''}${escHtml(n.title)}${isNew ? ' <span class="px-chip" style="color:#ff8a6a">新</span>' : ''}　<span class="text-xs" style="color:#aab0d8;font-weight:400">${n.t ? new Date(n.t).toLocaleDateString('zh-TW') : ''}</span></div>
      ${n.body ? `<div class="px-text mt-1" style="font-size:.98em;line-height:1.65">${nlines(n.body)}</div>` : ''}</div>`;
  }
  const noticeCard = n => `<div class="px-panel in mt-3" style="padding:10px 12px"><div class="px-text" style="color:#ffd98a;font-weight:900;font-size:1.1em">${n.title}　<span class="text-xs" style="color:#aab0d8;font-weight:400">${n.date}</span></div>
    <ul class="px-text mt-1" style="font-size:.98em;line-height:1.65;list-style:none;padding:0">${n.items.map(t => `<li style="margin-top:4px">${t}</li>`).join('')}</ul></div>`;

  function openNotice(auto, a) {
    if (!auto) { X.EV.load().then(X.eventsCheck); NT.loadNews().then(() => { noticeRefresh(); const s = document.getElementById('nw-notice'); if (s && s._reshow && s._tab === 'news') s._reshow(); }); }
    return new Promise(res => {
      const sheet = document.createElement('div');
      sheet.id = 'nw-notice'; sheet.className = 'nw-sheet fixed inset-0 overflow-y-auto p-3'; sheet.style.zIndex = 98; sheet.style.background = 'rgba(9,8,18,.9)';
      const shut = () => { markSeen('news'); sheet.remove(); res(); };
      if (auto) {
        /* 自動跳出來：只放「新的」老師公告和最新一則改版公告，只跳一次 */
        const ns = (a && a.news) || [];
        sheet.innerHTML = `<div class="px-panel" style="max-width:520px;width:100%;padding:18px;margin:0 auto">
          <div class="px-title" style="font-size:1.5em">📢 佈告欄</div>
          ${ns.map(n => newsCard(n, true)).join('')}${!a || a.notice ? noticeCard(NOTICES[0]) : ''}
          <p class="text-xs mt-3" style="color:#aab0d8">這個只會跳一次。想再看，按上面的「📢 佈告欄」。</p>
          <div class="text-right mt-3"><button class="px-btn gold" data-close style="padding:8px 26px">知道了 ✓</button></div></div>`;
        sheet.addEventListener('click', e => { if (e.target === sheet || e.target.closest('[data-close]')) shut(); });
        sheet._esc = shut;
        document.body.appendChild(sheet);
        return;
      }
      /* 這次打開之前的「已讀」位置：標「新」要用它比，不能用已經更新過的 */
      const seen0 = { news: X.nw.seenNews || 0, notice: X.nw.seenNotice };
      let tok = 0, scroll0 = 0;
      sheet.innerHTML = `<div class="px-panel" style="max-width:560px;width:100%;padding:18px;margin:0 auto">
        <div class="px-title" style="font-size:1.5em">📢 佈告欄</div>
        <div class="flex gap-2 flex-wrap mt-3">${NTABS.map(([k, i, n]) => `<button class="px-btn" data-ntab="${k}" style="position:relative">${i} ${n}<i data-ntabdot="${k}" style="display:${X.nflags[k] ? 'block' : 'none'};position:absolute;top:-5px;right:-5px;width:14px;height:14px;background:#d83a3a;border:2px solid #0a0714"></i></button>`).join('')}</div>
        <div data-nbody></div>
        <div class="text-right mt-3"><button class="px-btn gold" data-close style="padding:8px 26px">知道了 ✓</button></div></div>`;
      const body = sheet.querySelector('[data-nbody]');
      const showTab = (t, restore) => {
        const my = ++tok, alive = () => my === tok && sheet.isConnected;
        sheet._tab = t; sheet._detail = null; saveTab(t);
        sheet.querySelectorAll('[data-ntab]').forEach(b => b.classList.toggle('gold', b.dataset.ntab === t));
        if (t === 'news') {
          const ns = NT.news();
          body.innerHTML = `${ns.map(n => newsCard(n, n.t > seen0.news)).join('')}
            ${ns.length ? '<div class="px-text text-sm mt-4" style="color:#aab0d8;font-weight:900">改版公告</div>' : ''}${NOTICES.map(noticeCard).join('')}
            <p class="text-xs mt-3" style="color:#aab0d8">舊的公告也都留在這裡。</p>`;
          markSeen('news');
        } else if (t === 'ev') X.eventsTab(body, alive).then(() => { if (restore && alive()) sheet.scrollTop = scroll0; });
        else X.bugTab(body, alive);
      };
      /* 活動詳情是視窗裡的子畫面：進去記住捲到哪，返回時回到同一個位置 */
      const showDetail = id => {
        const my = ++tok, alive = () => my === tok && sheet.isConnected;
        scroll0 = sheet.scrollTop; sheet._detail = id; sheet.scrollTop = 0;
        X.evDetail(body, alive, id);
      };
      const back = () => showTab(sheet._tab, true);
      const close = () => { tok++; sheet.remove(); res(); };
      sheet._esc = () => { if (sheet._detail) back(); else close(); };
      sheet._reshow = () => showTab('news');
      sheet.addEventListener('click', e => {
        const tb = e.target.closest('[data-ntab]');
        if (tb) { showTab(tb.dataset.ntab); return; }
        if (e.target.closest('[data-nback]')) { back(); return; }
        const op = e.target.closest('[data-evopen]');
        if (op) { showDetail(op.dataset.evopen); return; }
        if (e.target === sheet || e.target.closest('[data-close]')) close();
      });
      sheet.addEventListener('keydown', e => {
        const op = e.target.closest && e.target.closest('[data-evopen]');
        if (op && e.target === op && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); showDetail(op.dataset.evopen); }
      });
      document.body.appendChild(sheet);
      showTab(readTab());
    });
  }
  /* 進村：先讀老師公告與活動（為了「！」），再決定要不要自動跳出來。
     自動跳出：新的老師公告（t 比 NW.seenNews 新）、最新的改版公告；第一次來的人什麼都不跳，直接記成已讀。 */
  async function noticeOnce(fresh) {
    await Promise.all([NT.loadNews(), X.EV.load()]);
    if (window.__NW_NOINTRO__) { noticeRefresh(); return; }
    const latest = newsLatest(NT.news());
    if (fresh) { X.nw.seenNotice = NOTICES[0].id; X.nw.seenNews = latest; X.saveNw(); noticeRefresh(); return; }
    const news = NT.news().filter(n => n.t > (X.nw.seenNews || 0)), notice = X.nw.seenNotice !== NOTICES[0].id;
    noticeRefresh();
    if (!news.length && !notice) return;
    await openNotice(true, { news, notice });
  }

  Object.assign(X, { NT, noticeRefresh, markSeen, nlines, bar, openNotice, noticeOnce });
}
