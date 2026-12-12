/* （rot.js 的前半：實力估計、目標單、角色、填單。拆檔只為了每檔 ≤400 行，對外一律從 rot.js 匯入）
   委託板「一次 4 張、打贏直接撤下、只剩目標單與挑戰單就補滿 4 張」的規則（docs/SPEC-BOARD-ROTATION.md §1～§2，刷新與撤下改版見 docs/SPEC-SHOP-BOARD2.md B）。
   純函式：同樣的 nw、now、seed 一定排出同樣的板子。參考實作與驗算在 tools/nw-sim/board.mjs（nw24.test.js 逐字比對）。
   常數 BOARD 在 data/board.js、旗標 boardRotOn 在 core/util/flags.js、normalizeBoard 在 core/save/normalize.js（normalizeNw 要用，放這裡會循環引用）。 */
import { REGIONS } from '../../data/regions.js';
import { MONSTERS } from '../../data/monsters.js';
import { BOARD } from '../../data/board.js';
import { hash32 } from '../util/hash.js';
import { twDay } from '../util/time.js';
import { stdSecs } from '../combat/monsters.js';
import { MAIN_QUESTS } from '../progress/quests.js';
import { boardQuests } from './quests.js';
/**
 * @typedef {import('../save/types.js').NwSave} NwSave
 * @typedef {import('../save/types.js').BoardSave} BoardSave
 */
export { BOARD, hash32 };

export const ORDER = Object.keys(REGIONS).filter(k => !REGIONS[k].wip);
/**
 * @param {string} rk
 * @param {number} star
 * @returns {number}
 */
export const Eof = (rk, star) => ORDER.indexOf(rk) * 5 + star;
/**
 * @param {any} id
 * @returns {{ id: any, rk: string, mk: string, star: number }}
 */
export const parseId = id => { const [rk, mk, s] = String(id || '').split(':'); return { id, rk, mk, star: +s }; };


/**
 * @param {number} a
 * @returns {() => number}
 */
export function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const Phi = x => { const t = 1 / (1 + 0.2316419 * Math.abs(x)), d = 0.3989423 * Math.exp(-x * x / 2); const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return x > 0 ? 1 - p : p; };
const median = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : NaN; };

/**
 * @param {NwSave} nw
 * @returns {any[]}
 */
export const cands = nw => boardQuests(nw).filter(q => !q.locked && (!(/** @type {any} */ (nw)).boardRk || q.rk === (/** @type {any} */ (nw)).boardRk));   // boardRk＝每區一塊板（core/board/regions.js scopeNw）才有；沒有就是全部區域

/* 進度：Ef＝打過最高的「總星級」（草原 1～5、森林 6～10），En＝下一顆星（還沒打過、已經開放） */
/**
 * @param {NwSave} nw
 * @param {number} [tlim]
 * @returns {any}
 */
export function frontier(nw, tlim = 480) {
  const cs = cands(nw), all = boardQuests(nw).filter(q => !q.locked);   // 進度 Ef 看全部開放的區域；下一顆星 En 與目標只看這塊板的區域
  let Ef = 0;
  for (const rk of ORDER) { const z = (nw.zone && nw.zone[rk]) || 0; if (z >= 1 && all.some(q => q.rk === rk)) Ef = Math.max(Ef, Eof(rk, z)); }
  const En = Ef >= 1 && cs.some(q => Eof(q.rk, q.star) === Ef + 1) ? Ef + 1 : null;
  const F = { Ef, En, cleared: Ef >= 1 && En === null, front: ORDER.find(rk => cs.some(q => q.rk === rk && Eof(rk, q.star) === (En || Ef))) || ORDER[0], hardId: '' };
  /* 全部打完：最後一區 ★4、★5 裡最硬的 3 張中，「還沒打贏過、而且打得贏」的第一張當挑戰單（只有 1 張） */
  if (F.cleared) {
    const phi = phiHat(nw), last = Eof(ORDER[ORDER.length - 1], 4);
    const top3 = cs.filter(q => Eof(q.rk, q.star) >= last).sort((x, y) => stdSecs(y.rk, y.mk, y.star) - stdSecs(x.rk, x.mk, x.star) || (x.id < y.id ? -1 : 1)).slice(0, 3);
    const boss = top3.find(q => !(nw.fastMk || {})[q.mk + ':' + q.star] && pHat(q, phi, tlim) >= BOARD.hardP);
    F.hardId = boss ? boss.id : '';
  }
  return F;
}

/* 速度係數 φ＝自己的打贏秒數 ÷ 標準時間（中位）。fastMk 的鍵沒有區域，同一隻魔物取比較小的標準時間（估得偏慢＝保守） */
/**
 * @param {NwSave} nw
 * @returns {number}
 */
export function phiHat(nw) {
  const rs = [];
  for (const [k, secs] of Object.entries(nw.fastMk || {})) {
    const [mk, s] = k.split(':'), star = +s;
    const stds = ORDER.filter(rk => REGIONS[rk].mons.includes(mk)).map(rk => stdSecs(rk, mk, star)).filter(x => x > 0);
    if (stds.length && secs > 0) rs.push(secs / Math.min(...stds));
  }
  if (!rs.length) for (const [k, secs] of Object.entries(nw.fastest || {})) {
    const [rk, s] = k.split(':'), r = REGIONS[rk];
    if (!r || r.wip || !(secs > 0)) continue;
    const stds = r.mons.map(mk => stdSecs(rk, mk, +s)).filter(x => x > 0);
    if (stds.length) rs.push(secs / Math.min(...stds));
  }
  return rs.length ? Math.max(0.2, Math.min(6, median(rs))) : BOARD.phi0;
}
/**
 * @param {any} q
 * @param {number} phi
 * @param {number} tlim
 * @returns {number}
 */
export const pHat = (q, phi, tlim) => Phi(Math.log(tlim / (stdSecs(q.rk, q.mk, q.star) * phi * BOARD.best2typ)) / BOARD.sig);

/* 單子的角色（畫面上的「🍃 輕鬆／🎯 剛好／🔥 挑戰」）只看進度，不存：存的是欄位該放哪一種 */
/**
 * @param {NwSave} nw
 * @param {any} q
 * @param {any} [F]
 * @returns {string}
 */
export function band(nw, q, F = frontier(nw)) {
  const E = Eof(q.rk, q.star);
  if (F.En && E === F.En) return (/** @type {any} */ (nw)).boardRk && cands(nw).every(c => Eof(c.rk, c.star) >= F.En) ? 'mid' : 'hard';   // 每區一塊板：這一區還沒打過任何一星時，全部都是「下一顆星」，都算剛好（不然板子只剩一張挑戰單）
  if (F.cleared && q.id === F.hardId) return 'hard';
  if (F.Ef <= 1 || E >= F.Ef - 1) return 'mid';
  return 'easy';
}

/* 目標：主線（第一個還沒做完、有 target 的任務）＋活動（有指定魔物的）。回 [{ id, kind, why }]，最多 2 個 */
/**
 * @param {NwSave} nw
 * @param {any[]|undefined} events
 * @param {any} ctx
 * @returns {any[]}
 */
export function goalCards(nw, events, ctx) {
  const out = /** @type {any[]} */ ([]), cs = cands(nw), F = ctx.F, open = id => cs.some(q => q.id === id);
  /* 主線只說「草原 ★3」時挑哪一隻：打得贏的（預估勝率 ≥ 挑戰門檻；都不到就最好打的）裡，先留板上已經有的（不跳來跳去），
     再避開剛打贏的那隻、圖鑑次數少的優先。不用亂數：同一份進度一定挑同一隻 */
  const B = ctx.board || {}, onB = id => Object.values(B.slots || {}).some(x => x && x.id === id), lastMk = B.last ? parseId(B.last).mk : '';
  const best = list => {
    const byP = [...list].sort((x, y) => pHat(y, ctx.phi, ctx.tlim) - pHat(x, ctx.phi, ctx.tlim) || (x.id < y.id ? -1 : 1));
    const ok = byP.filter(q => pHat(q, ctx.phi, ctx.tlim) >= BOARD.hardP);
    // @ts-ignore 布林相減是原本的寫法（true－false＝1），行為不能改
    return (ok.length ? ok : byP.slice(0, 1)).sort((x, y) => (onB(y.id) - onB(x.id)) || ((x.mk === lastMk) - (y.mk === lastMk)) || (((nw.dex || {})[x.mk] || 0) - ((nw.dex || {})[y.mk] || 0)) || (x.id < y.id ? -1 : 1))[0];
  };
  const done = (nw.quest && nw.quest.done) || [];
  /* 跟 newworld.js 的 checkQuests 同一個順序：做完的、暫停的（hold）跳過；soft 而且沒有目標的跳過；
     遇到第一個有目標的就是它；遇到「不是 soft、也沒有目標」的（例如 1-3 閃避防禦各 5 次）就停：那時候主線不需要特定單子 */
  let mq = null;
  for (const q of MAIN_QUESTS) {
    if (done.includes(q.id) || (q.hold && q.hold(nw)) || (q.unlock && q.test(nw))) continue;   // 解鎖任務已經達成（還沒被 checkQuests 記成完成）就不擋後面的目標
    if (q.target || q.targetOf) { mq = q; break; }
    if (!q.soft) break;
  }
  if (mq) {
    /* 解鎖任務（等級不夠）的目標是現算的補經驗目標；其他主線任務的目標是固定的 */
    const t = mq.targetOf ? mq.targetOf(nw) : mq.target;
    for (const rk of t.rk ? [t.rk] : ORDER.filter(r => REGIONS[r].mons.includes(t.mk))) {
      const top = Math.min(5, ((nw.zone || {})[rk] || 0) + 1), star = Math.min(t.star || 1, top);
      const list = (t.mk ? [t.mk] : REGIONS[rk].mons).map(mk => parseId(`${rk}:${mk}:${star}`)).filter(q => open(q.id));
      if (list.length) { out.push({ id: best(list).id, kind: 'quest', why: !t.path && star === t.star ? 'target' : 'path', q: mq.id, t, match: x => x.rk === rk && x.star === star && (!t.mk || x.mk === t.mk) }); break; }
    }
  }
  for (const ev of events || []) {
    if (!ev.mk || out.length >= 2) continue;
    for (const rk of ORDER.filter(r => REGIONS[r].mons.includes(ev.mk)).reverse()) {   // 先找最新的區域：活動單跟著現在的進度走
      const top = Math.min(5, ((nw.zone || {})[rk] || 0) + 1), min = Math.max(1, ev.minStar || 1);
      if (!cs.some(q => q.rk === rk) || min > top) continue;
      let star = Math.min(top, Math.max(min, (nw.zone || {})[rk] || 1));
      const hard = F.En && Eof(rk, star) === F.En;
      /* 主線的路也在同一顆星：合成一張（改成活動指定的魔物），不讓板上出現 2 張挑戰 */
      const qg = out.find(g => g.kind === 'quest' && parseId(g.id).rk === rk && parseId(g.id).star === star);
      if (qg) {
        if (!qg.t.mk) { const m0 = qg.match; qg.id = `${rk}:${ev.mk}:${star}`; qg.ev = ev.id; qg.match = x => m0(x) && x.mk === ev.mk; break; }   // 主線只要「這一區 ★N」：合成一張，用活動的魔物
        if (star - 1 >= min) star--;                                                                                  // 主線指定了別隻：活動退一星
      } else if (hard && out.some(g => band(nw, parseId(g.id), F) === 'hard') && star - 1 >= min) star--;
      const id = `${rk}:${ev.mk}:${star}`;
      const s0 = star;
      if (open(id) && !out.some(g => g.id === id)) out.push({ id, kind: 'event', why: 'event', ev: ev.id, match: x => x.mk === ev.mk && x.rk === rk && x.star === s0 });
      break;
    }
  }
  return out;
}

/* 這塊板子要有哪些角色（依優先順序）。一般是 4 張：目標（沒有就剛好）、挑戰（目標本身是挑戰就改剛好）、剛好、輕鬆；
   主線與活動各有一張而且不是同一張時才有第 5 張 */
/**
 * @param {NwSave} nw
 * @param {any[]} goals
 * @param {any} F
 * @returns {string[]}
 */
export function roleList(nw, goals, F) {
  const hardGoal = goals.some(g => band(nw, parseId(g.id), F) === 'hard');
  const hasHard = cands(nw).some(q => band(nw, q, F) === 'hard');
  const out = [goals[0] ? 'goal0' : 'mid'];
  if (goals[1]) out.push('goal1');
  out.push(hasHard && !hardGoal ? 'hard' : 'mid', 'mid', 'easy');
  return out;
}

function weight(nw, q, ctx, taken) {
  const B = ctx.board, F = ctx.F, E = Eof(q.rk, q.star);
  let w = 1;
  if (taken.some(id => parseId(id).mk === q.mk)) w *= 0.5;                  // 板上已經有這隻
  if ((B.recent || []).includes(q.id)) w *= 0.2;                              // 剛打贏過
  if (B.last && parseId(B.last).mk === q.mk) w *= 0.15;                       // 跟剛打贏的同一隻
  if (!((nw.dex || {})[q.mk] > 0)) w *= 2;                                    // 還沒打倒過的魔物先出現
  if (band(nw, q, F) === 'easy') w *= 1 / (1 + Math.max(0, F.Ef - 2 - E));   // 輕鬆單別太舊
  if (band(nw, q, F) === 'mid' && q.rk === F.front) w *= 1.5;                 // 剛好單多半在現在這一區
  return w;
}
function pick(list, ws, r) { const tot = ws.reduce((a, b) => a + b, 0); let x = r() * tot; for (let i = 0; i < list.length; i++) { x -= ws[i]; if (x < 0) return list[i]; } return list[list.length - 1]; }

/* 同名魔物可以一起出現，只要星級不同；同名又同星才算同一張（跨區域的同名魔物也一樣） */
const sameCard = (a, b) => a.id === b.id || (a.mk === b.mk && a.star === b.star);

/* 一格要放的單子。taken＝其他格已經有的 id（不重複）；回 id 或 ''。
   先避開「剛被刷掉」的單子（out）；候選用光了才放寬：早期只開草原時魔物只有幾隻，不放寬的話刷新兩三次就沒東西可換 */
/**
 * @param {NwSave} nw
 * @param {string} kind
 * @param {any} ctx
 * @param {string[]} taken
 * @param {() => number} r
 * @returns {string}
 */
export function fillOne(nw, kind, ctx, taken, r) { return fillPick(nw, kind, ctx, taken, r, false) || fillPick(nw, kind, ctx, taken, r, true); }
function fillPick(nw, kind, ctx, taken, r, relax) {
  const fillOne = (nw, kind, ctx, taken, r) => fillPick(nw, kind, ctx, taken, r, relax);
  const F = ctx.F, tk = taken.map(parseId), cs = cands(nw).filter(q => !tk.some(t => sameCard(t, q)) && (relax || !(ctx.board.out || []).includes(q.id)));
  if (kind === 'goal0' || kind === 'goal1') {
    const g = ctx.goals[kind === 'goal0' ? 0 : 1];
    return g && !taken.includes(g.id) ? g.id : fillOne(nw, 'mid', ctx, taken, r);
  }
  const byP = (a, b) => pHat(b, ctx.phi, ctx.tlim) - pHat(a, ctx.phi, ctx.tlim) || (a.id < b.id ? -1 : 1);
  const hardOnBoard = taken.some(id => band(nw, parseId(id), F) === 'hard');
  if (kind === 'hard') {
    if (hardOnBoard) return fillOne(nw, 'mid', ctx, taken, r);
    const pool = cs.filter(q => band(nw, q, F) === 'hard');
    if (!pool.length) return fillOne(nw, 'mid', ctx, taken, r);
    const soft = [...pool].sort(byP)[0];
    let ok = pool.filter(q => pHat(q, ctx.phi, ctx.tlim) >= BOARD.hardP);
    if ((ctx.board.lose || 0) >= BOARD.loseSoft || !ok.length) ok = [soft];
    return pick(ok, ok.map(q => weight(nw, q, ctx, taken)), r).id;
  }
  if (kind === 'easy') {
    const all = cs.filter(q => band(nw, q, F) === 'easy'), young = all.filter(q => Eof(q.rk, q.star) >= F.Ef - BOARD.easyAge), pool = young.length ? young : all;
    if (pool.length) return pick(pool, pool.map(q => weight(nw, q, ctx, taken)), r).id;
    return fillOne(nw, 'mid', ctx, taken, r);
  }
  /* mid（也是所有退路的終點）：挑戰單永遠不會被當成剛好單放上去 */
  const pool = cs.filter(q => band(nw, q, F) === 'mid');
  if (!pool.length) { const e = cs.filter(q => band(nw, q, F) === 'easy'); return e.length ? pick(e, e.map(q => weight(nw, q, ctx, taken)), r).id : ''; }
  let ok = pool.filter(q => pHat(q, ctx.phi, ctx.tlim) >= BOARD.midP);
  if (!ok.length) ok = [[...pool].sort(byP)[0]];
  return pick(ok, ok.map(q => weight(nw, q, ctx, taken)), r).id;
}

/* 這張單子適合當這個角色嗎（適合的留著：孩子上次想打的那張，下次還在） */
export function fits(nw, id, role, ctx, others) {
  const q = parseId(id), F = ctx.F, cs = cands(nw);
  if (!cs.some(c => c.id === id) || others.some(o => sameCard(parseId(o), q))) return false;
  const b = band(nw, q, F);
  if (role === 'goal0' || role === 'goal1') { const g = ctx.goals[role === 'goal0' ? 0 : 1]; return !!g && g.match(q); }
  if (role === 'hard') return b === 'hard';
  if (b === 'hard') return false;   // 挑戰單只能占「挑戰」或「目標」：板上永遠最多 1 張
  if (role === 'easy' && b === 'easy' && Eof(q.rk, q.star) < F.Ef - BOARD.easyAge && cs.some(c => band(nw, c, F) === 'easy' && Eof(c.rk, c.star) >= F.Ef - BOARD.easyAge && !others.includes(c.id))) return false;   // 太舊的輕鬆單換掉
  if (role === 'easy') return b === 'easy' || (b === 'mid' && !cs.some(c => band(nw, c, F) === 'easy' && !others.includes(c.id)));
  return b === 'mid' || (b === 'easy' && !cs.some(c => band(nw, c, F) === 'mid' && !others.includes(c.id)));
}
