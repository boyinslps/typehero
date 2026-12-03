/* 委託板的排板、整理、打完一場、補滿、刷新、畫面資料（前半在 rot-goal.js：實力估計、目標單、填單）。
   對外匯出名單與拆檔前的 rot.js 完全一樣，舊的 import 路徑不用改。 */
import { REGIONS } from '../../data/regions.js';
import { MONSTERS } from '../../data/monsters.js';
import { BOARD, hash32, ORDER, Eof, parseId, mulberry, cands, frontier, phiHat, pHat, band, goalCards, roleList, fillOne, fits } from './rot-goal.js';
import { twDay } from '../util/time.js';
import { boardQuests } from './quests.js';
/**
 * @typedef {import('../save/types.js').NwSave} NwSave
 * @typedef {import('../save/types.js').BoardSave} BoardSave
 */
export { BOARD, hash32, Eof, parseId, mulberry, cands, frontier, phiHat, pHat, band, goalCards, roleList, fillOne };

const emptySlot = () => ({ id: '', k: '', at: 0, m: 0 });
/**
 * @param {NwSave} nw
 * @param {any} board
 * @param {number} now
 * @param {any[]|undefined} events
 * @param {number|undefined} tlim
 * @returns {any}
 */
export const ctxOf = (nw, board, now, events, tlim) => { const F = frontier(nw, tlim), phi = phiHat(nw); const c = { F, phi, tlim, board }; c.goals = goalCards(nw, events, c); return c; };
/**
 * @param {number} ms
 * @returns {number}
 */
export const dayOf = twDay;   // 台灣時間的日曆日，電腦時區設錯也一樣

/* 從頭排一塊板子（新存檔、舊存檔第一次打開、格式壞掉）。純函式：同樣的 nw、now、seed 一定排出同樣的板子 */
/**
 * @param {NwSave} nw
 * @param {number} now
 * @param {number} seed
 * @param {any[]} [events]
 * @param {number} [tlim]
 * @returns {BoardSave}
 */
export function pickBoard(nw, now, seed, events = [], tlim = 480) {
  const board = { v: 1, seed: seed >>> 0, day: dayOf(now), n: 0, done: 0, swap: 0, swapN: 0, swapCoin: 0, lose: 0, last: '', recent: [], out: [], slots: {} };
  BOARD.keys.forEach(k => { board.slots[k] = emptySlot(); });
  return repair(nw, board, now, events, tlim, Infinity).board;
}

/* 整理板子。force＝一定要清掉重補的格子（剛打贏的、按了換一張的）；max＝另外最多再換幾張不適合的。
   ①現有的單子照角色優先順序認領角色（在哪一格都可以，格子不動）②空出來的角色補進空格（先補 force 的格子，新單子貼回原位）
   ③空格不夠才拿不適合的單子來換（算進 max）④單子比角色多（例如活動結束）就撕掉不適合的（也算進 max） */
/**
 * @param {NwSave} nw
 * @param {any} board0
 * @param {number} now
 * @param {any[]|undefined} events
 * @param {number|undefined} tlim
 * @param {number} max
 * @param {string[]} [force]
 * @returns {any}
 */
export function repair(nw, board0, now, events, tlim, max, force = []) {
  const board = JSON.parse(JSON.stringify(board0)), ctx = ctxOf(nw, board, now, events, tlim), roles = roleList(nw, ctx.goals, ctx.F);
  board.n = (board.n || 0) + 1;
  const K = BOARD.keys, ids = () => K.map(k => board.slots[k].id).filter(Boolean), changed = [];
  force.forEach(k => { if (board.slots[k].id) changed.push(k); board.slots[k] = emptySlot(); });
  const own = {}, free = [];
  let total = roles.length;
  for (const role of roles) {
    const k = K.find(k => board.slots[k].id && !own[k] && fits(nw, board.slots[k].id, role, ctx, ids().filter(x => x !== board.slots[k].id)));
    if (k) { own[k] = role; board.slots[k].k = role; } else free.push(role);
  }
  const misfit = K.filter(k => board.slots[k].id && !own[k]);
  let budget = max;
  for (const role of free) {
    let k;
    if (ids().length < total) k = [...force, ...K].find(x => !board.slots[x].id);
    else if (budget > 0 && misfit.length) { k = misfit.shift(); budget--; }
    if (!k) continue;
    const r = mulberry(hash32(`${board.seed}|${board.n}|${k}`));
    const old = board.slots[k].id;
    board.slots[k] = emptySlot();
    const id = fillOne(nw, role, ctx, ids(), r);
    if (id) { board.slots[k] = { id, k: role, at: dayOf(now), m: 0 }; own[k] = role; }
    if (id !== old && !changed.includes(k)) changed.push(k);
  }
  for (const k of misfit) if (budget > 0 && ids().length > total) { board.slots[k] = emptySlot(); budget--; changed.push(k); }
  return { board, changed, ctx };
}

/* 進看板時呼叫：沒有板子就排一塊；換日（twDay）就整理（只換不適合的） */
/**
 * @param {NwSave} nw
 * @param {number} now
 * @param {any[]|undefined} events
 * @param {number|undefined} tlim
 * @param {number} seedIfNew
 * @returns {any}
 */
export function ensureBoard(nw, now, events, tlim, seedIfNew) {
  if (!nw.board || nw.board.v !== 1) return { board: pickBoard(nw, now, seedIfNew, events, tlim), changed: BOARD.keys, why: 'new' };
  const newDay = nw.board.day !== dayOf(now), b0 = newDay ? Object.assign({}, nw.board, { day: dayOf(now), out: [], swapN: 0 }) : nw.board;
  /* 只剩目標單與挑戰單（兩個分頁互撤、或打完那場沒存到）：補滿到 4 張。補不出東西就不動，免得每次進來都白白重排 */
  if (allDone(nw, b0, events, tlim)) { const r = refillAll(nw, b0, now, events, tlim, 'all'); if (r.changed.length) return { board: r.board, changed: r.changed, why: 'refill' }; }
  if (newDay) { const r = repair(nw, b0, now, events, tlim, Infinity); return { board: r.board, changed: r.changed, why: 'day' }; }
  /* 同一天：只修壞掉的格子（重複、已經不開放；例如兩個分頁互蓋），其他一張都不動 */
  const cs = cands(nw).map(q => q.id), seen = [], bad = BOARD.keys.filter(k => { const id = nw.board.slots[k].id; if (!id) return false; const b = !cs.includes(id) || seen.includes(id); seen.push(id); return b; });
  /* 板子本來就會越打越少：空格不補，只修壞掉的格子 */
  if (!bad.length) return { board: nw.board, changed: [], why: 'same' };
  const r = repair(nw, nw.board, now, events, tlim, 0, bad);
  if (!r.changed.length) return { board: nw.board, changed: [], why: 'same' };
  return { board: r.board, changed: r.changed, why: 'fix' };
}

/* 一場打完（finishHunt 更新 zone、dex、fastMk、任務之後才呼叫）。只有「有效而且打贏」才把那張單子撤下；撤下以後不補單張。
   撤下後新的主線目標先貼進空格（postGoal），再看板上是不是只剩目標單與挑戰單：是就補滿 4 張 */
/**
 * @param {NwSave} nw
 * @param {any} board
 * @param {any} run
 * @param {number} now
 * @param {any[]|undefined} events
 * @param {number|undefined} tlim
 * @returns {any}
 */
export function afterRun(nw, board, run, now, events, tlim) {
  if (!run.valid) return { board, changed: [] };
  const key = BOARD.keys.find(k => board.slots[k].id === run.id);
  if (!key) return { board, changed: [] };
  const b = JSON.parse(JSON.stringify(board));
  if (run.win) {
    b.done++; b.last = run.id; b.recent = [run.id, ...(b.recent || []).filter(x => x !== run.id)].slice(0, BOARD.recentN);
    if (run.wasHard) b.lose = 0;
    b.slots[key] = emptySlot();
    const g = postGoal(nw, b, now, events, tlim);
    if (allDone(nw, g.board, events, tlim)) {
      const r = refillAll(nw, g.board, now, events, tlim, 'all');
      if (r.changed.length) return { board: r.board, changed: [...new Set([...g.changed, ...r.changed])], all: true };
    }
    return g;
  }
  b.slots[key].m = (b.slots[key].m || 0) + 1;
  if (run.wasHard) {
    b.lose = (b.lose || 0) + 1;
    if (b.lose >= BOARD.loseSoft) {
      const ctx = ctxOf(nw, b, now, events, tlim), hardIds = cands(nw).filter(q => band(nw, q, ctx.F) === 'hard');
      const soft = hardIds.sort((x, y) => pHat(y, ctx.phi, tlim) - pHat(x, ctx.phi, tlim) || (x.id < y.id ? -1 : 1))[0];
      if (soft && soft.id !== run.id && !(ctx.goals.some(g => g.id === run.id))) { b.slots[key] = emptySlot(); return repair(nw, b, now, events, tlim, 0, [key]); }
    }
  }
  return { board: b, changed: [] };
}

/* 板上還要打的單子：不含 📌 目標單與 🔥 挑戰單（老師 2026-11-27 決定：全部打完不含挑戰單；目標單也不算，不然板子永遠空不了）。
   角色現算（band）而不是看存的 k：目標單也可能剛好是挑戰單 */
/**
 * @param {NwSave} nw
 * @param {any} board
 * @param {any} ctx
 * @returns {any[]}
 */
export function leftCards(nw, board, ctx) {
  return BOARD.keys.map(k => board.slots[k]).filter(s => s && s.id && !ctx.goals.some(g => g.match(parseId(s.id))) && band(nw, parseId(s.id), ctx.F) !== 'hard');
}
/**
 * @param {NwSave} nw
 * @param {any} board
 * @param {any[]|undefined} events
 * @param {number} [tlim]
 * @returns {boolean}
 */
export function allDone(nw, board, events, tlim = 480) { return !leftCards(nw, board, ctxOf(nw, board, 0, events, tlim)).length; }

/* 打贏後主線（或活動）的新目標如果不在板上，直接貼進空格，不用等整批換新、也不算刷新。
   沒有空格：目標單是挑戰、板上另有一張挑戰，就換掉那一張（板上挑戰最多 1 張）；再沒有就等補滿 */
export function postGoal(nw, board, now, events, tlim) {
  const b = JSON.parse(JSON.stringify(board)), ctx = ctxOf(nw, b, now, events, tlim), K = BOARD.keys, changed = [];
  const live = k => b.slots[k].id;
  ctx.goals.forEach((g, gi) => {
    if (K.some(k => b.slots[k].id === g.id || (live(k) && g.match(parseId(b.slots[k].id))))) return;
    let k = K.find(x => !b.slots[x].id);
    if (!k && band(nw, parseId(g.id), ctx.F) === 'hard') k = K.find(x => live(x) && band(nw, parseId(b.slots[x].id), ctx.F) === 'hard' && !ctx.goals.some(h => h.match(parseId(b.slots[x].id))));
    if (!k) return;
    b.slots[k] = { id: g.id, k: 'goal' + gi, at: dayOf(now), m: 0 }; changed.push(k);
  });
  return { board: b, changed };
}

/* 這塊板子上「刷新會換掉」的格子：有單子、而且現在不是目標單（目標用現算的，舊的 goal 標籤不算） */
function swappable(nw, board, ctx) {
  return BOARD.keys.filter(k => { const s = board.slots[k]; return s.id && !ctx.goals.some(g => g.match(parseId(s.id))); });
}

/* 整批換新。why＝'all'（只剩目標單與挑戰單：目標單留著，其餘（含挑戰單）換一批、補滿 4 張）或 'swap'（手動刷新：不是目標的全換、補滿 4 張）。
   不碰 nw.coins：扣字元由呼叫端（newworld.js）做，這裡只回 cost */
/**
 * @param {NwSave} nw
 * @param {any} board
 * @param {number} now
 * @param {any[]|undefined} events
 * @param {number|undefined} tlim
 * @param {string} why
 * @returns {any}
 */
export function refillAll(nw, board, now, events, tlim, why) {
  const b = JSON.parse(JSON.stringify(board));
  if (why === 'all') {
    const r = repair(nw, b, now, events, tlim, Infinity, swappable(nw, b, ctxOf(nw, b, now, events, tlim)));
    return { board: r.board, changed: r.changed, cost: 0, all: true };
  }
  const today = dayOf(now), n = b.swap === today ? b.swapN : 0, none = refused => ({ board, changed: [], refused, cost: 0 });
  if (n >= BOARD.swapCost.length) return none('used');
  const ctx = ctxOf(nw, b, now, events, tlim), force = swappable(nw, b, ctx);
  if (!force.length) return none('none');
  const olds = {}, hardOld = {};
  force.forEach(k => { olds[k] = b.slots[k]; hardOld[k] = band(nw, parseId(b.slots[k].id), ctx.F) === 'hard'; });
  b.out = [...(b.out || []), ...force.map(k => b.slots[k].id)].slice(-BOARD.outN);
  const r = repair(nw, b, now, events, tlim, 0, force);
  /* 換不到別張（沒有別的可放）：那一格留原樣。挑戰單換完要還是挑戰（位置可以不同）；沒有挑戰了就把原本那張放回去，不讓刷新變成逃避難關 */
  const restore = k => { r.board.slots[k] = olds[k]; r.board.out = r.board.out.filter(x => x !== olds[k].id); };
  const hardLive = except => BOARD.keys.some(x => { const t = r.board.slots[x]; return x !== except && t.id && band(nw, parseId(t.id), ctx.F) === 'hard'; });
  force.forEach(k => { if (!r.board.slots[k].id && !(hardOld[k] && hardLive(k))) restore(k); });
  const hOld = force.find(k => hardOld[k]);
  if (hOld && !hardLive(hOld) && !(r.board.slots[hOld].id && band(nw, parseId(r.board.slots[hOld].id), ctx.F) === 'hard')) restore(hOld);
  const moved = force.filter(k => r.board.slots[k].id !== olds[k].id);
  if (!moved.length) return none('none');
  const cost = BOARD.swapCost[n];
  r.board.swap = today; r.board.swapN = n + 1; r.board.swapCoin = (r.board.swapCoin || 0) + cost;
  /* 板上本來就有空格（打贏撤下的）也一起補滿，所以空格補上的也算新貼的 */
  return { board: r.board, changed: r.changed.filter(k => moved.includes(k) || !b.slots[k].id), cost };
}

/* 刷新按鈕用：{ ok, cost, left, why }。why＝''、'used'（今天 3 次用完）、'none'（沒有可以換的）；字元夠不夠由呼叫端比 */
/**
 * @param {NwSave} nw
 * @param {any} board
 * @param {number} now
 * @param {any[]} [events]
 * @param {number} [tlim]
 * @returns {any}
 */
export function swapState(nw, board, now, events = [], tlim = 480) {
  const n = board.swap === dayOf(now) ? board.swapN : 0, left = Math.max(0, BOARD.swapCost.length - n);
  if (!left) return { ok: false, cost: 0, left: 0, why: 'used' };
  const ctx = ctxOf(nw, board, now, events, tlim);
  if (!swappable(nw, board, ctx).length) return { ok: false, cost: BOARD.swapCost[n], left, why: 'none' };
  /* 真的試換一次：有格子但換不出別張，按下去只會被拒絕，那就先把按鈕灰掉 */
  if (refillAll(nw, board, now, events, tlim, 'swap').refused) return { ok: false, cost: BOARD.swapCost[n], left, why: 'none' };
  return { ok: true, cost: BOARD.swapCost[n], left, why: '' };
}

/* Firestore 不收：undefined、陣列裡的陣列（測試與開發時檢查用） */
/**
 * @param {any} x
 * @param {boolean} [inArr]
 * @returns {boolean}
 */
export function firestoreOk(x, inArr = false) {
  if (x === undefined) return false;
  if (Array.isArray(x)) return !inArr && x.every(v => firestoreOk(v, true));
  if (x && typeof x === 'object') return Object.values(x).every(v => firestoreOk(v, false));
  return typeof x !== 'number' || Number.isFinite(x);
}

/* 畫面要的東西（nw-board.js 用）：每格的單子（沿用 boardQuests 的物件格式，另外加 key／role／tag）、鎖住的區域（只放下緣小紙條）、
   活動說明。角色（role）每次現算、不存：進度變了，同一張單子的角色跟著變。
   tag：quest＝📌 任務目標、path＝📌 往任務前進、event＝🎪 活動（任務與活動合成一張時 both＝true） */
/**
 * @param {NwSave} nw
 * @param {any} board
 * @param {any[]|undefined} events
 * @param {number|undefined} tlim
 * @param {number} today
 * @returns {any}
 */
export function boardView(nw, board, events, tlim, today) {
  const ctx = ctxOf(nw, board, 0, events, tlim), F = ctx.F;
  const all = boardQuests(nw, today), byId = {};
  all.forEach(q => { if (!q.locked) byId[q.id] = q; });
  const cards = [];
  BOARD.keys.forEach(key => {
    const s = board.slots[key], q = s && s.id && byId[s.id];
    if (!q) return;
    const gi = s.k === 'goal0' ? 0 : s.k === 'goal1' ? 1 : -1, g = gi >= 0 ? ctx.goals[gi] : null, hit = g && g.match(q);
    cards.push(Object.assign({}, q, { key, role: band(nw, q, F), tag: hit ? (g.kind === 'event' ? 'event' : g.why === 'path' ? 'path' : 'quest') : '', both: !!(hit && g.kind === 'quest' && g.ev) }));
  });
  const locks = all.filter(q => q.locked).map(q => ({ rk: q.rk, needs: REGIONS[q.rk].needs }));
  const notes = [], cs = all.filter(q => !q.locked);
  (events || []).forEach(ev => {
    if (!ev.mk || ctx.goals.some(g => g.ev === ev.id || (g.kind === 'event' && parseId(g.id).mk === ev.mk))) return;
    const rks = ORDER.filter(r => REGIONS[r].mons.includes(ev.mk)), open = rks.filter(r => cs.some(q => q.rk === r)), name = (MONSTERS[ev.mk] || {}).name || '魔物';
    if (!open.length) { const r = REGIONS[rks[0]]; if (r && r.needs) notes.push(`🎪 活動「${ev.title || '活動'}」要打${name}，先打倒${REGIONS[r.needs].name} ★5 喔`); return; }
    const rk = open[open.length - 1], min = Math.max(1, ev.minStar || 1), top = Math.min(5, ((nw.zone || {})[rk] || 0) + 1);
    if (min > top) notes.push(`🎪 活動「${ev.title || '活動'}」要打 ★${min} 的${name}，先把${REGIONS[rk].name}打到 ★${min - 1} 喔`);
  });
  return { cards, locks, notes, cleared: F.cleared, goals: ctx.goals, left: leftCards(nw, board, ctx).length };
}
