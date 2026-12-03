/* 活動的 Firestore 接口（學生端）。為什麼不在 core/：要讀 mg_events／mg_scores、用 Date.now 當快取時鐘、對存檔 delete 鍵。
   純函式（normalizeEvent、applyRun、composeBoard…）都在 core/ranking/events.js；欄位與規則說明見那個檔的檔頭。 */
import * as P from './paths.js';
import { IMPROVE_SANE_MAX } from '../data/events.js';
import { NICK_EMPTY, clsShort, displayName } from '../core/util/name.js';
import { BOARD_SIZE, CACHE_MS, KEEP_MS, WINDOW_MS, applyRun, boostFor, classReached, clsMatch, composeBoard, gradeTop, normalizeEvent, pctOf, phaseOf, runCounts, saneFloor, saneScore, scoreText, sortDir, timeText } from '../core/ranking/events.js';

const gradeOf = cls => { const m = /^(.+?年級)/.exec(cls || ''); return m ? m[1] : ''; };

/* ── 接 Firestore ──
   fb 由合約物件 C.fb 注入（svc/fb.js 的介面），不在這裡 import：舊檔名轉接檔 nw-events.js 會 re-export 這支，
   node 單元測試與教師頁載入轉接檔時不能被拖進 Firebase 的 https import。
   h = { now(), me(), nw(), save(), saveNow(), myName(), grant(items) → gift 陣列或 null（有不認得的東西）}；
   C 要有 classNames() → ['1班',…]（同年級各班的名單，活動沒指定班級時用） */
export function createEvents(C, h) {
  let cache = { at: 0, list: [], ok: false };
  let boards = {}, classes = {};
  const mine = () => h.me();
  const ev$ = () => { const nw = h.nw(); return nw.ev || (nw.ev = {}); };
  const sameClass = e => clsMatch(e, mine().className);

  async function load(force) {
    if (!C.online()) return cache.list;
    if (!force && cache.at && Date.now() - cache.at < CACHE_MS) return cache.list;
    try {
      const snap = await C.withTimeout(C.fb.list(C.db, P.eventsCol(), C.fb.where('endAt', '>=', h.now() - WINDOW_MS)), 6000, 'nw-events');
      const list = [];
      snap.forEach(d => { const e = normalizeEvent(d.id, d.data()); if (e) list.push(e); });
      cache = { at: Date.now(), list, ok: true };
    } catch (err) { console.warn('讀活動失敗', err); cache.ok = false; }
    return cache.list;
  }
  /* 自己班看得到的活動 */
  const visible = () => cache.list.filter(sameClass);
  const groups = () => {
    const t = h.now(), v = visible();
    return { active: v.filter(e => phaseOf(e, t) === 'active'), soon: v.filter(e => phaseOf(e, t) === 'soon'), ended: v.filter(e => phaseOf(e, t) === 'ended') };
  };
  const activeEvents = () => groups().active;
  const byId = id => cache.list.find(e => e.id === id) || null;

  /* 清 30 天前的紀錄；活動文件被刪了（讀成功、但自己有紀錄、而且紀錄的結束時間還在 7 天窗口內）→ 取消。
     讀失敗（斷線）時不能判斷取消。回傳這次剛發現取消的活動標題。 */
  function sweep() {
    const t = h.now(), E = ev$(), cancelled = [];
    let ch = false;
    Object.keys(E).forEach(id => {
      const st = E[id] || {};
      if (st.e && t - st.e > KEEP_MS) {
        delete E[id]; ch = true;
        h.nw().evDone = (h.nw().evDone || []).filter(x => !x.startsWith(id + '|'));
        return;
      }
      if (cache.ok && !byId(id) && st.e && st.e >= t - WINDOW_MS && !st.gone) { st.gone = 1; cancelled.push(st.t || '活動'); ch = true; }
    });
    if (ch) h.save();
    return cancelled;
  }

  /* 每場打完（只在 res.valid 時呼叫）。回傳 { boost, gifts }：boost 乘到這場經驗／字元，gifts 是剛達標領到的獎勵 */
  function onRun(res, prevBest, t0, t1) {
    const t = t1 || h.now(), s = t0 || t, cls = mine().className, E = ev$(), gifts = [];
    const evs = cache.list.filter(e => clsMatch(e, cls) && runCounts(e, s, t));
    const win = res.result === 'win';
    const boost = win ? boostFor(evs, cls, s, t) : { exp: 1, coins: 1, text: '' };
    if (win) evs.forEach(e => {
      if (e.type === 'boost' || E[e.id] && E[e.id].gone) return;
      const r = applyRun(e, E[e.id], res, prevBest);
      if (!r.hit) return;
      E[e.id] = r.st;
      if (!r.reached) return;
      if (e.type === 'classwar') {
        const key = e.id + '|' + cls, nw = h.nw();
        if (!nw.evDone.includes(key)) nw.evDone.push(key);
      } else if (e.type === 'hunt') {
        const g = h.grant(e.items);
        if (g) { E[e.id].done = 1; g.forEach(x => gifts.push(Object.assign({}, x, { note: `「${e.title}」達標！${x.note || ''}` }))); }
      }
    });
    return { boost, gifts };
  }

  /* 學生自己的進度，給佈告欄顯示 */
  function eventProgress(e) {
    const st = ev$()[e.id] || {};
    const n = st.n || 0;
    const out = { n, done: !!st.done, cw: !!st.cw, s: Number.isFinite(st.s) ? st.s : null, joined: n > 0 };
    if (e.type === 'hunt') { out.goal = e.goal; out.text = st.done ? '已達標' : `${Math.min(n, e.goal)} / ${e.goal} 隻`; }
    else if (e.type === 'classwar') { out.goal = e.per; out.mineReached = n >= e.per; out.text = `你打倒了 ${Math.min(n, e.per)} / ${e.per} 隻`; }
    else if (e.type === 'ranking') out.text = out.s !== null ? scoreText(e, out.s) : (n ? '還沒有分數' : '還沒參加');
    else out.text = '';
    return out;
  }

  /* 老師在教師頁「設定」填的班級人數（mg_config/class_sizes：{ sizes: {班級: 人數} }），全校共用，
     不用每個活動各填一次。順序：活動自己的 clsSize > 這份 > 進過新世界的人數（count 查詢）。讀不到就當沒填。 */
  let sizesCache = { at: 0, v: {} };
  async function classSizes() {
    if (sizesCache.at && Date.now() - sizesCache.at < CACHE_MS) return sizesCache.v;
    try {
      const s = await C.withTimeout(C.fb.get(C.db, P.classSizesDoc()), 5000, 'nw-ev-sizes');
      const z = s.exists() ? (s.data() || {}).sizes : null;
      sizesCache = { at: Date.now(), v: (z && typeof z === 'object') ? z : {} };
    } catch (err) { console.warn('讀班級人數失敗', err); }
    return sizesCache.v;
  }

  /* 班級進度：自己班的達標率＋同年級前 3（不列最後一名、自己不在前 3 就不給名次）。60 秒快取 */
  async function classProgress(e, force) {
    const c = classes[e.id];
    if (!force && c && Date.now() - c.at < CACHE_MS) return c.v;
    const cls = mine().className, grade = gradeOf(cls);
    const count = async cn => (await C.withTimeout(C.fb.count(C.db, P.scoresCol(), C.fb.where('nwEvDone', 'array-contains', e.id + '|' + cn)), 6000, 'nw-ev-n')).data().count;
    const cfg = await classSizes();
    const size = async cn => e.clsSize[cn] > 0 ? +e.clsSize[cn] : cfg[cn] > 0 ? +cfg[cn] : (await C.withTimeout(C.fb.count(C.db, P.scoresCol(), C.fb.where('nwCls', '==', cn)), 6000, 'nw-ev-d')).data().count;
    const names = new Set([cls]);
    const pool = e.cls.length ? e.cls.filter(x => gradeOf(x) === grade) : (C.classNames ? C.classNames() : []).map(x => grade + x);
    pool.forEach(x => names.add(x));
    const per = {};
    await Promise.all([...names].map(async cn => { const [a, b] = await Promise.all([count(cn), size(cn)]); per[cn] = { count: a, size: b }; }));
    const me = per[cls];
    const list = [...names].filter(cn => per[cn].size > 0).map(cn => ({ cls: cn, pct: pctOf(per[cn].count, per[cn].size) }));
    const v = { at: Date.now(), count: me.count, size: me.size, pct: pctOf(me.count, me.size), goalPct: e.goalPct, reached: classReached(e, me.count, me.size), top: gradeTop(list, cls) };
    classes[e.id] = { at: Date.now(), v };
    return v;
  }

  /* 全班獎：進村、開佈告欄時檢查。達標率到了、自己至少打倒過 1 隻、還沒領 → 領（固定鍵 cw，只領一次）。
     不在乎活動結束了沒：結束後 7 天內進來也領得到。回傳要顯示的 gift。 */
  async function claimClassWar() {
    const gifts = [], E = ev$();
    for (const e of visible().filter(x => x.type === 'classwar' && phaseOf(x, h.now()) !== 'soon')) {
      const st = E[e.id];
      if (!st || st.cw || !(st.n >= 1) || st.gone) continue;
      let p; try { p = await classProgress(e); } catch (err) { console.warn('讀班級進度失敗', err); continue; }
      if (!p.reached) continue;
      const g = h.grant(e.items);
      if (!g) continue;
      st.cw = 1;
      g.forEach(x => gifts.push(Object.assign({}, x, { note: `「${e.title}」全班達標！${x.note || ''}` })));
      await h.saveNow();
    }
    return gifts;
  }

  /* 活動排行榜：前 10 名＋自己。顯示「班級短碼・座號・暱稱」，不帶真名；被老師隱藏暱稱的顯示「神秘獵人」。
     暱稱隱藏要讀 mg_bugboard：一次用 in 查這 10 個人，不用一個一個讀。 */
  async function eventBoard(e, force) {
    const c = boards[e.id];
    if (!force && c && Date.now() - c.at < CACHE_MS) return c.v;
    const field = `nw.ev.${e.id}.s`;
    /* 範圍條件跟排序同一個欄位，不用建索引；不合理的分數在查詢就排除，才不會佔掉前 10 名的位子 */
    const range = e.metric === 'improve' ? [C.fb.where(field, '<=', IMPROVE_SANE_MAX)] : e.metric === 'fastest' ? [C.fb.where(field, '>=', saneFloor(e))] : [];
    const snap = await C.withTimeout(C.fb.list(C.db, P.scoresCol(), ...range, C.fb.orderBy(field, sortDir(e)), C.fb.limit(BOARD_SIZE)), 6000, 'nw-ev-board');
    const raw = [];
    snap.forEach(d => { const x = d.data() || {}; const st = x.nw && x.nw.ev && x.nw.ev[e.id]; if (st && saneScore(e, st.s)) raw.push({ id: d.id, className: x.className || '', seat: x.seat, nick: x.nwNick || '', s: st.s }); });
    const hidden = new Set();
    if (raw.length) {
      try {
        const bs = await C.withTimeout(C.fb.list(C.db, P.bugboardCol(), C.fb.where(C.fb.documentId(), 'in', raw.map(r => r.id))), 6000, 'nw-ev-hide');
        bs.forEach(d => { if ((d.data() || {}).hideNick) hidden.add(d.id); });
      } catch (err) { console.warn('讀暱稱隱藏失敗，先一律顯示神秘獵人', err); raw.forEach(r => hidden.add(r.id)); }
    }
    const myId = mine().docId, nw = h.nw();
    const rows = raw.map(r => ({ id: r.id, cls: clsShort(r.className), seat: r.seat, nick: (hidden.has(r.id) || !r.nick) ? NICK_EMPTY : r.nick, s: r.s }));
    const st = ev$()[e.id] || null;
    const comp = composeBoard(e, rows, st, myId);
    comp.rows.forEach(r => {
      if (r._me) { r.cls = clsShort(mine().className); r.seat = mine().seat; r.nick = hidden.has(myId) ? NICK_EMPTY : (displayName(h.myName())); delete r._me; }
      r.text = scoreText(e, r.s);
      r.label = `${r.cls}・${r.seat}號・${r.nick}`;
    });
    const v = { at: Date.now(), ev: e, rows: comp.rows, inTop: comp.inTop, text: comp.text, outOfRange: comp.outOfRange, mine: st ? { s: Number.isFinite(st.s) ? st.s : null, n: st.n || 0 } : { s: null, n: 0 } };
    boards[e.id] = { at: Date.now(), v };
    return v;
  }

  return { load, visible, groups, activeEvents, byId, phase: e => phaseOf(e, h.now()), sweep, onRun, eventProgress, classProgress, claimClassWar, eventBoard, timeText: e => timeText(e, h.now()), list: () => cache.list, ok: () => cache.ok };
}
