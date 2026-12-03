/* 活動（學生端，docs/SPEC-TEACHER-ADMIN.md §4）。
   上半是純函式（不碰畫面、不碰 Firebase，可以在 node 直接 import 測）；
   接 Firestore 的 createEvents() 在 svc/events-io.js（它用 Date.now 與 Firestore，不能進 core）。

   mg_events/{ID} 文件欄位（ID 只能用英數、底線、連字號，因為會變成欄位路徑 nw.ev.{ID}.s）：
     type      'boost' | 'hunt' | 'classwar' | 'ranking'
     title、desc、startAt、endAt（毫秒）、cls（班級陣列，空＝全校）
     boost：mul（倍數）、what（'exp' 獵人經驗｜'coins' 字元）
     hunt：mk、minStar、goal、items（獎勵，格式同信箱的 items）
     classwar：per、goalPct、mk、minStar、items、clsSize（{班級: 人數}，教師手動覆寫分母；沒填就讀 mg_config/class_sizes.sizes）
     ranking：metric（improve｜kills｜fastest｜acc）、mk、minStar、minRuns
   學生個人進度：NW.ev[ID] = { e, t, n, done, cw, s, base, best, runs, accSum, gone }
     e＝活動結束時間（活動文件被刪了也能判斷何時清掉）、t＝標題（取消提示用）。 */
import { MONSTERS } from '../../data/monsters.js';
import { EVENT_DEFAULTS, IMPROVE_SANE_MAX } from '../../data/events.js';
import { FASTEST_FLOOR } from '../../data/std-secs.js';
import { clsShort, displayName } from '../util/name.js';
import { twDay } from '../util/time.js';

export const GRACE_MS = 5 * 60 * 1000;        // 結束後 5 分鐘內打完的場次照算（SPEC §1.6）
export const WINDOW_MS = 7 * 86400000;        // 讀活動時多撈「剛結束」7 天
export const KEEP_MS = 30 * 86400000;         // NW.ev 結束超過 30 天就刪
export const CACHE_MS = 60 * 1000;
export const EV_TYPES = ['boost', 'hunt', 'classwar', 'ranking'];
export const RANK_METRICS = ['improve', 'kills', 'fastest', 'acc'];
export const BOARD_SIZE = 10;

/**
 * @param {any} v
 * @returns {number}
 */
export const toMs = v => !v ? 0 : typeof v === 'number' ? v : v.toMillis ? v.toMillis() : (v.seconds ? v.seconds * 1000 : 0);
const num = (v, d) => Number.isFinite(+v) && v !== '' && v !== null ? +v : d;

/* 壞資料（ID 不合法、不認得的 type、沒有結束時間）整份丟掉，不讓一份壞活動弄壞佈告欄 */
/**
 * @param {string} id
 * @param {any} d
 * @returns {any}
 */
export function normalizeEvent(id, d) {
  if (!/^[A-Za-z0-9_-]{1,60}$/.test(id || '') || !d || typeof d !== 'object') return null;
  if (!EV_TYPES.includes(d.type)) return null;
  const endAt = toMs(d.endAt), startAt = toMs(d.startAt);
  if (!endAt) return null;
  const D = EVENT_DEFAULTS;
  const ev = {
    id, type: d.type, title: String(d.title || '活動'), desc: String(d.desc || ''), startAt, endAt,
    cls: Array.isArray(d.cls) ? d.cls.filter(x => typeof x === 'string') : [],
    items: Array.isArray(d.items) ? d.items.filter(x => x && typeof x === 'object') : [],
    mk: typeof d.mk === 'string' && d.mk ? d.mk : '', minStar: Math.max(1, num(d.minStar, 1)),
    result: d.result || null, awarded: !!d.awarded
  };
  if (ev.type === 'boost') { ev.mul = Math.min(5, Math.max(1, num(d.mul, D.boost.mul))); ev.what = d.what === 'coins' ? 'coins' : 'exp'; }
  if (ev.type === 'hunt') { if (!ev.mk) return null; ev.goal = Math.max(1, Math.round(num(d.goal, D.hunt.goal))); }
  if (ev.type === 'classwar') {
    ev.per = Math.max(1, Math.round(num(d.per, D.classwar.per)));
    ev.goalPct = Math.min(100, Math.max(1, num(d.goalPct, D.classwar.goalPct)));
    ev.clsSize = (d.clsSize && typeof d.clsSize === 'object') ? d.clsSize : {};
  }
  if (ev.type === 'ranking') {
    if (!RANK_METRICS.includes(d.metric)) return null;
    ev.metric = d.metric; ev.minRuns = Math.max(1, Math.round(num(d.minRuns, D.ranking.minRuns)));
    if (ev.metric === 'improve' && !ev.mk) return null;   // 進步獎一定要指定魔物，否則「自己的紀錄」沒有意思
  }
  return ev;
}

/**
 * @param {any} ev
 * @param {string} cls
 * @returns {boolean}
 */
export const clsMatch = (ev, cls) => !ev.cls.length || ev.cls.includes(cls);
/* soon 快開始｜active 進行中｜ended 剛結束 */
/**
 * @param {any} ev
 * @param {number} t
 * @returns {string}
 */
export const phaseOf = (ev, t) => t < ev.startAt ? 'soon' : t <= ev.endAt ? 'active' : 'ended';

/* 一場（t0 開打、t1 打完）算不算在活動裡：開打時還沒結束、打完在結束後 5 分鐘內、打完時已經開始 */
/**
 * @param {any} ev
 * @param {number} t0
 * @param {number} t1
 * @returns {boolean}
 */
export const runCounts = (ev, t0, t1) => t1 >= ev.startAt && t0 <= ev.endAt && t1 <= ev.endAt + GRACE_MS;
/* 是哪一種魔物／星級：只算打贏的（呼叫端已確認 valid） */
/**
 * @param {any} ev
 * @param {any} run
 * @returns {boolean}
 */
export const runMatches = (ev, run) => run.result === 'win' && (!ev.mk || run.mk === ev.mk) && run.star >= ev.minStar;

/* 時間文字（SPEC §4.5）：只講「還有幾天」，不倒數秒、不催促。最後一天寫「今天結束」。
   endAt 剛好是 0 點的話算前一天，所以減 1 毫秒。 */
export function timeText(ev, t) {
  const ph = phaseOf(ev, t);
  if (ph === 'ended') return '已結束';
  if (ph === 'soon') { const d = twDay(ev.startAt) - twDay(t); return d <= 0 ? '今天開始' : d === 1 ? '明天開始' : `${d} 天後開始`; }
  const d = twDay(ev.endAt - 1) - twDay(t);
  return d <= 0 ? '今天結束' : `還有 ${d} 天`;
}

/* 加倍活動：同一種獎勵只取最大的倍數，不疊加。回傳 { exp, coins, text } */
/**
 * @param {any[]} events
 * @param {string} cls
 * @param {number} t0
 * @param {number} t1
 * @returns {{ exp: number, coins: number, text: string }}
 */
export function boostFor(events, cls, t0, t1) {
  const out = { exp: 1, coins: 1, text: '' };
  events.forEach(ev => {
    if (ev.type !== 'boost' || !clsMatch(ev, cls) || !runCounts(ev, t0, t1)) return;
    if (ev.mul > out[ev.what]) out[ev.what] = ev.mul;
  });
  const parts = [];
  if (out.exp > 1) parts.push(`×${out.exp}（獵人經驗）`);
  if (out.coins > 1) parts.push(`×${out.coins}（字元）`);
  out.text = parts.length ? `🎪 活動加倍 ${parts.join('、')}` : '';
  return out;
}

/* 一場打贏之後，更新自己在這個活動的進度（不改傳進來的物件）。
   回傳 { st, hit, reached }：reached＝這一場剛好達標（hunt 的 goal、classwar 的 per），只會為真一次。
   prevBest＝這隻魔物這個星級活動前自己的最快秒數（進步獎的 base），沒有就傳 undefined。 */
/**
 * @param {any} ev
 * @param {any} st0
 * @param {any} run
 * @param {number|undefined} prevBest
 * @returns {{ st: any, hit: boolean, reached: boolean }}
 */
export function applyRun(ev, st0, run, prevBest) {
  const st = Object.assign({ n: 0 }, st0, { e: ev.endAt, t: ev.title });
  if (!runMatches(ev, run)) return { st, hit: false, reached: false };
  const n0 = st.n; st.n = n0 + 1;
  let reached = false;
  if (ev.type === 'hunt') { if (!st.done && st.n >= ev.goal) { reached = true; } }
  else if (ev.type === 'classwar') { reached = n0 < ev.per && st.n >= ev.per; }
  else if (ev.type === 'ranking') {
    const secs = Math.round(run.secs * 10) / 10;
    st.runs = st.n;
    if (ev.metric === 'kills') st.s = st.n;
    else if (ev.metric === 'fastest') { st.best = Math.min(num(st.best, Infinity), secs); st.s = st.best; }
    else if (ev.metric === 'improve') {
      if (!(st.base > 0)) st.base = prevBest > 0 ? prevBest : secs;
      st.best = Math.min(num(st.best, Infinity), secs);
      /* 要打 2 場以上才有分數：只打 1 場，進步無從比起 */
      if (st.n >= 2) st.s = Math.max(0, Math.round((st.base - st.best) / st.base * 100));
    } else if (ev.metric === 'acc') {
      st.accSum = num(st.accSum, 0) + run.accuracy * 100;
      if (st.n >= ev.minRuns) st.s = Math.round(st.accSum / st.n);
    }
  }
  return { st, hit: true, reached };
}

/**
 * @param {any} ev
 * @param {any} s
 * @returns {string}
 */
export const scoreText = (ev, s) => !Number.isFinite(s) ? '' : ev.metric === 'improve' ? `進步 ${s}%` : ev.metric === 'kills' ? `${s} 隻` : ev.metric === 'fastest' ? `${s} 秒` : `${s}%`;
/**
 * @param {any} ev
 * @returns {string}
 */
export const sortDir = ev => ev.metric === 'fastest' ? 'asc' : 'desc';
const better = (ev, a, b) => sortDir(ev) === 'asc' ? a < b : a > b;

/* 自己不在榜上時，只說「差多少」，不說第幾名。last＝第 10 名的分數。
   要嚴格比第 10 名好才算上榜（同分的順序不確定，不能保證）。 */
/**
 * @param {any} ev
 * @param {any} st
 * @param {number|null|undefined} last
 * @returns {string}
 */
export function gapText(ev, st, last) {
  const s = st && Number.isFinite(st.s) ? st.s : null;
  if (s === null) {
    const need = ev.metric === 'improve' ? 2 - ((st && st.n) || 0) : ev.metric === 'acc' ? ev.minRuns - ((st && st.n) || 0) : 1;
    if (ev.metric === 'kills' || ev.metric === 'fastest') return '打倒一隻就有分數';
    return `再打 ${Math.max(1, need)} 場就有分數`;
  }
  if (last === null || last === undefined) return '';
  if (ev.metric === 'kills') return `再打 ${Math.max(1, last - s + 1)} 隻就上榜`;
  if (ev.metric === 'acc') return `再準 ${Math.max(1, last - s + 1)}% 就上榜`;
  if (ev.metric === 'fastest') return `再快 ${Math.max(1, Math.ceil(s - last + 0.1 - 1e-9))} 秒就上榜`;
  /* improve：要多進步到「第 10 名 + 0.5%」（進位後才會比第 10 名高），換算成還要再快幾秒 */
  const needBest = st.base * (1 - (last + 0.5) / 100);
  if (!(needBest > 0) || !(st.best > 0)) return '再多練幾場就上榜';
  return `再快 ${Math.max(1, Math.ceil(st.best - needBest - 1e-9))} 秒就上榜`;
}

/* 合理範圍：分數是學生端算好存的，改得動；超出範圍的不放上公開的前 10 名（本人自己的進度照常看得到）。
   進步獎超過 IMPROVE_SANE_MAX %、最快討伐比該魔物的下限還快就是不合理；沒指定魔物的最快討伐用最小的下限。 */
/**
 * @param {any} ev
 * @returns {number}
 */
export const saneFloor = ev => ev.mk && FASTEST_FLOOR[ev.mk] ? FASTEST_FLOOR[ev.mk] : Math.min(...Object.values(FASTEST_FLOOR));
/**
 * @param {any} ev
 * @param {any} s
 * @returns {boolean}
 */
export function saneScore(ev, s) {
  if (!Number.isFinite(s)) return false;
  if (ev.metric === 'improve') return s <= IMPROVE_SANE_MAX;
  if (ev.metric === 'fastest') return s >= saneFloor(ev);
  return true;
}

/* 把雲端前 10 名與自己的本機分數合起來。自己的本機分數可能比雲端新（800ms 後才存），
   所以自己有分數而且夠好，就算在榜上。 */
/**
 * @param {any} ev
 * @param {any[]} cloudRows
 * @param {any} mine
 * @param {string} myId
 * @returns {any}
 */
export function composeBoard(ev, cloudRows, mine, myId) {
  let rows = cloudRows.filter(r => saneScore(ev, r.s)).map(r => Object.assign({}, r, { mine: r.id === myId }));
  const mineAny = mine && Number.isFinite(mine.s);
  /* 自己的分數超出範圍：不上公開榜（連雲端那份舊的也拿掉），也不講「差多少就上榜」；畫面自己看得到進度並說明 */
  const outOfRange = !!(mineAny && !saneScore(ev, mine.s));
  if (outOfRange) rows = rows.filter(r => !r.mine);
  const mineHas = mineAny && !outOfRange;
  const idx = rows.findIndex(r => r.mine);
  if (idx >= 0 && mineHas) rows[idx].s = mine.s;
  const lastRow = rows.length >= BOARD_SIZE ? rows[rows.length - 1] : null;
  if (idx < 0 && mineHas && (!lastRow || better(ev, mine.s, lastRow.s))) rows.push({ id: myId, s: mine.s, mine: true, _me: true });
  if (idx >= 0 || mineHas) rows.sort((a, b) => a.s === b.s ? 0 : (better(ev, a.s, b.s) ? -1 : 1));
  const top = rows.slice(0, BOARD_SIZE);
  const inTop = top.some(r => r.mine);
  const last = top.length >= BOARD_SIZE ? top[top.length - 1].s : null;
  return { rows: top, inTop, last, outOfRange, text: inTop || outOfRange ? '' : gapText(ev, mine, last) };
}

/* 全班獎：分子、分母都來自 count 查詢（或老師填的 clsSize）。全班達標率到 goalPct 才算 */
/**
 * @param {number} count
 * @param {number} size
 * @returns {number}
 */
export const pctOf = (count, size) => size > 0 ? Math.min(100, Math.round(count / size * 100)) : 0;
/**
 * @param {any} ev
 * @param {number} count
 * @param {number} size
 * @returns {boolean}
 */
export const classReached = (ev, count, size) => size > 0 && count / size * 100 >= ev.goalPct;

/* 同年級排名只列前 3、不列最後一名；自己不在前 3 就只回自己的進度（不回名次）。
   list＝[{cls, pct}]（人數為 0 的班不放進來） */
/**
 * @param {any[]} list
 * @param {string} myCls
 * @returns {any[]}
 */
export function gradeTop(list, myCls) {
  const sorted = list.slice().sort((a, b) => b.pct - a.pct || (a.cls < b.cls ? -1 : 1));
  const shown = Math.min(3, Math.max(0, sorted.length - 1));
  const top = sorted.slice(0, shown).map(x => ({ cls: clsShort(x.cls), pct: x.pct, mine: x.cls === myCls }));
  return top;
}

/* ── 活動詳情頁用的純函式（規則白話、日期、最後的榜單、得獎名單）── */
export const METRIC_NAME = { improve: '進步獎', kills: '討伐王', fastest: '最快討伐', acc: '神準手' };
export const METRIC_UNIT = { improve: '%', kills: '隻', fastest: '秒', acc: '%' };
/* 要打幾場有效場次才有分數：進步獎要 2 場（只打 1 場，進步無從比起）、神準手要 minRuns 場，其他 1 場 */
export const runsNeed = ev => ev.metric === 'improve' ? 2 : ev.metric === 'acc' ? ev.minRuns : 1;
/* 名次分三級（跟 teacher/ev-calc.js 的 tierOf 是同一條規則，教師頁從這裡拿）：第 1 名／第 2～3 名／第 4～10 名 */
/**
 * @param {number} rank
 * @returns {string}
 */
export const awardTierOf = rank => rank === 1 ? 't1' : rank >= 2 && rank <= 3 ? 't23' : rank >= 4 && rank <= 10 ? 't410' : '';
export const TIER_LABEL = { t1: '第 1 名', t23: '第 2～3 名', t410: '第 4～10 名' };

/* 「11 月 20 日」。endAt 剛好是 0 點算前一天（跟 timeText 一樣） */
/**
 * @param {number} ms
 * @returns {string}
 */
export const dateText = ms => { const d = new Date(ms + 8 * 3600 * 1000); return `${d.getUTCMonth() + 1} 月 ${d.getUTCDate()} 日`; };

const monText = ev => ev.mk ? `${(MONSTERS[ev.mk] || { name: ev.mk }).name}${ev.minStar > 1 ? `（★${ev.minStar} 以上）` : ''}` : '任何魔物';

/* 規則與怎麼算分，白話（給國小四～六年級看，寫法照 docs/ANNOUNCEMENT-GUIDE.md）。回字串陣列，一句一條 */
/**
 * @param {any} ev
 * @returns {string[]}
 */
export function ruleLines(ev) {
  const mon = monText(ev);
  if (ev.type === 'boost') return [`活動期間打贏魔物，${ev.what === 'coins' ? '字元' : '獵人經驗'}會變成 ${ev.mul} 倍。`, '不用報名，打贏就自動加倍。', '只有打贏的場次有加倍。'];
  if (ev.type === 'hunt') return [`打倒 ${mon} ${ev.goal} 隻就達標。`, '只算打贏的場次。', ...(ev.items.length ? ['達標的時候，獎勵會自動送到你手上。一個人領一次。'] : [])];
  if (ev.type === 'classwar') return [`每個人打倒 ${mon} ${ev.per} 隻，就算「達標」。`, `全班有 ${ev.goalPct}% 的人達標，全班一起拿獎勵。`, '你自己至少要打倒 1 隻，才領得到喔。', '同年級只列出前 3 名的班級，不會列出最後一名。'];
  const by = {
    improve: [`打 ${mon}，比你自己以前的最快紀錄快越多越好。`, '分數是「進步了幾 %」。以前最快 10 秒、現在 8 秒，就是進步 20%。', '以前沒打過也沒關係，從活動中的第一場開始算。', '至少要打 2 場才有分數。'],
    kills: [`打倒 ${mon}，每打倒 1 隻就加 1 隻。`, '打倒越多隻，排得越前面。'],
    fastest: [`打倒 ${mon} 用的時間越短越好。`, '只看你最快的那一場，單位是秒。'],
    acc: [`看打字的平均正確率，越準越好${ev.mk ? `（只算 ${mon}）` : ''}。`, `至少要打 ${ev.minRuns} 場才有分數。`]
  }[ev.metric] || [];
  return [...by, '只算打贏的場次。', '榜上只列前 10 名。你不在榜上的時候，只會告訴你還差多少。', '活動結束後，老師可能會寄獎品到信箱。'];
}

/* 「班級短碼・座號」：快照裡只有文件 ID（五年級4班_5號），不放真名 */
/**
 * @param {string} id
 * @returns {string}
 */
export function idLabel(id) {
  const m = /^(.+)_(\d+)號$/.exec(id || '');
  return m ? `${clsShort(m[1])}・${m[2]}號` : '';
}

/* 老師發獎時存的名次快照（mg_events/{ID}.result）→ 最後的榜單。沒有快照回 null。
   rows＝[{ rank, label, nick, score, mine, id }]；沒名次的（被 ⚠ 擋下、老師沒勾）不列。 */
/**
 * @param {any} ev
 * @param {string} myId
 * @returns {any[]|null}
 */
export function finalRows(ev, myId) {
  const r = ev.result;
  if (!r || !Array.isArray(r.rows) || !r.rows.length) return null;
  const rows = r.rows.filter(x => x && x.rank >= 1 && x.rank <= BOARD_SIZE).sort((a, b) => (a.pos || 0) - (b.pos || 0)).slice(0, BOARD_SIZE)
    .map(x => ({ rank: x.rank, label: idLabel(x.id), nick: displayName(x.nick), score: scoreText({ metric: r.metric || ev.metric }, x.s), mine: x.id === myId, id: x.id }));
  return rows;
}

/* 得獎名單：老師已經發獎（awarded）而且有快照才有。每個人帶他拿到的獎品（items 陣列）；
   另外回參加獎（part）與有參加獎的人數。沒發獎回 null。 */
/**
 * @param {any} ev
 * @param {string} myId
 * @returns {any}
 */
export function awardList(ev, myId) {
  const r = ev.result;
  if (!ev.awarded || !r || !Array.isArray(r.rows)) return null;
  const prizes = r.prizes || {};
  const winners = (r.rows || []).filter(x => x && x.pick && x.pos && awardTierOf(x.rank) && (prizes[awardTierOf(x.rank)] || []).length)
    .sort((a, b) => a.pos - b.pos)
    .map(x => ({ rank: x.rank, label: idLabel(x.id), nick: displayName(x.nick), score: scoreText({ metric: r.metric || ev.metric }, x.s), items: prizes[awardTierOf(x.rank)], mine: x.id === myId, id: x.id }));
  const part = Array.isArray(r.part) ? r.part : [];
  return { winners, part, partCount: part.length ? (r.parts || []).length : 0, myPart: part.length && (r.parts || []).includes(myId) };
}
