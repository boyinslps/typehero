/* 委託板「每個區域一塊」（老師 2026-12-12，docs/SPEC-BOARD-ROTATION.md §11）。
   做法：不改 rot.js／rot-goal.js 的排板規則，只把「候選單子」限制在這一區——scopeNw 做一份淺拷貝，放上 boardRk（區域）與這一區的 board，
   cands() 看到 boardRk 就只留那一區的單子，ensureBoard／afterRun／boardView／refillAll 照原樣呼叫。沒有 boardRk 時（舊的一塊板）行為跟以前逐字相同。
   進度 Ef（打過最高的星）仍看全部區域，所以進了森林以後，草原那塊板上的單子都算「輕鬆」，森林第一顆沒打過的星才是「挑戰」。
   存檔：nw.boards = { 區域: 板子 }（core/save/boards.js）；nw.board 是舊的一塊，這裡不讀不寫。
   scopeNw 做出來的拷貝只在這個檔案的函式裡用，不能拿去存檔。 */
import { REGIONS } from '../../data/regions.js';
import { zoneOpen } from '../progress/zones.js';
import { hash32, ensureBoard, afterRun, boardView, swapState, refillAll, dayOf } from './rot.js';
/**
 * @typedef {import('../save/types.js').NwSave} NwSave
 */

/**
 * 開放中的區域（有單子可以放的），照 REGIONS 的順序。
 * @param {NwSave} nw
 * @returns {string[]}
 */
export const boardRegions = nw => Object.keys(REGIONS).filter(rk => !REGIONS[rk].wip && zoneOpen(nw, rk));
/**
 * 預設打開哪一區：最高的開放區域。
 * @param {NwSave} nw
 * @returns {string}
 */
export const topBoardRegion = nw => boardRegions(nw).pop() || Object.keys(REGIONS)[0];
/**
 * 這一區的板子加上區域限制的拷貝（只給 rot.js 的純函式讀）。
 * @param {NwSave} nw
 * @param {string} rk
 * @returns {any}
 */
export const scopeNw = (nw, rk) => Object.assign({}, nw, { board: ((/** @type {any} */ (nw)).boards || {})[rk] || null, boardRk: rk });
/**
 * 把整理好的板子放回存檔（沒有 boards 就補一個）。
 * @param {NwSave} nw
 * @param {string} rk
 * @param {any} board
 * @returns {void}
 */
export function setRegionBoard(nw, rk, board) { const n = /** @type {any} */ (nw); n.boards = n.boards || {}; n.boards[rk] = board; }

/* 進這一區的看板：沒有就排一塊、換日就整理。回 ensureBoard 的 { board, changed, why }，呼叫端 why !== 'same' 時用 setRegionBoard 存起來。
   種子每區不同（同一個人的兩塊板不會排出一樣的順序） */
/**
 * @param {NwSave} nw
 * @param {string} rk
 * @param {number} now
 * @param {any[]|undefined} events
 * @param {number|undefined} tlim
 * @param {number} seed
 * @returns {any}
 */
export const ensureRegionBoard = (nw, rk, now, events, tlim, seed) => ensureBoard(scopeNw(nw, rk), now, events, tlim, hash32(`${seed}|${rk}`));
/**
 * 打完一場（run.id 的區域就是那塊板）。
 * @param {NwSave} nw
 * @param {string} rk
 * @param {any} run
 * @param {number} now
 * @param {any[]|undefined} events
 * @param {number|undefined} tlim
 * @returns {any}
 */
export const afterRegionRun = (nw, rk, run, now, events, tlim) => { const s = scopeNw(nw, rk); return afterRun(s, s.board, run, now, events, tlim); };
/* 畫面資料。cleared＝這一區的 ★5 都打贏了（rot.js 的 cleared 是「全部區域都打完」，在草原那塊板上會說錯話） */
/**
 * @param {NwSave} nw
 * @param {string} rk
 * @param {any[]|undefined} events
 * @param {number|undefined} tlim
 * @param {number} today
 * @returns {any}
 */
export function regionBoardView(nw, rk, events, tlim, today) {
  const s = scopeNw(nw, rk), v = boardView(s, s.board, events, tlim, today);
  return Object.assign(v, { rk, cleared: (nw.zone[rk] || 0) >= 5 });
}

/* 刷新次數：每天全部的板子合起來算（不然有幾區就多幾次免費刷新，等於偷偷改了字元的帳）。
   每塊板子存自己刷了幾次（swapN），這裡把今天各塊的加起來當作 n 餵給 swapState／refillAll */
/**
 * @param {NwSave} nw
 * @param {number} now
 * @returns {number}
 */
export const swapUsedToday = (nw, now) => Object.values((/** @type {any} */ (nw)).boards || {}).reduce((a, b) => a + (b && b.swap === dayOf(now) ? b.swapN : 0), 0);
const shared = (/** @type {NwSave} */ nw, /** @type {string} */ rk, /** @type {number} */ now) => { const s = scopeNw(nw, rk); return { s, b: Object.assign({}, s.board, { swap: dayOf(now), swapN: swapUsedToday(nw, now) }) }; };
/**
 * @param {NwSave} nw
 * @param {string} rk
 * @param {number} now
 * @param {any[]} [events]
 * @param {number} [tlim]
 * @returns {any}
 */
export function regionSwapState(nw, rk, now, events = [], tlim = 480) { const { s, b } = shared(nw, rk, now); return swapState(s, b, now, events, tlim); }
/* 手動刷新這一區。不碰 nw.coins（呼叫端扣）。回 refillAll 的結果；成功時板子的 swapN＝這塊自己的次數＋1，所有板子加起來才會剛好多 1 */
/**
 * @param {NwSave} nw
 * @param {string} rk
 * @param {number} now
 * @param {any[]|undefined} events
 * @param {number|undefined} tlim
 * @returns {any}
 */
export function regionRefill(nw, rk, now, events, tlim) {
  const { s, b } = shared(nw, rk, now), own = s.board && s.board.swap === dayOf(now) ? s.board.swapN : 0;
  const r = refillAll(s, b, now, events, tlim, 'swap');
  if (!r.refused) r.board.swapN = own + 1;
  return r;
}
