/* 委託板存檔的整理：normalizeBoard（一塊板子）、normalizeBoards（每區一塊：nw.boards）。
   為什麼獨立成檔：normalize.js 行數只准降不准升；原本在那裡的 normalizeBoard 搬來這裡，normalize.js 再出口，舊的 import 路徑不用改。
   為什麼新增 nw.boards 而不改 nw.board：還開著舊頁面的分頁會把不認得的 board 重整後存回來，兩邊會打架；新欄位舊頁面看不到、merge 寫入也不會洗掉，
   退版時舊的 board 原封不動。nw.board 這一版起沒有人寫，只在第一次整理時搬進最高的區域。 */
import { BOARD } from '../../data/board.js';
import { REGIONS } from '../../data/regions.js';
import { zoneOpen } from '../progress/zones.js';

const BOARD_ID_RE = /^[a-z]+:[a-z]+:[1-5]$/;
/* 格式不對就丟掉（下次打開看板重排）；五個鍵一定都在：存檔是 merge 寫入，本機刪掉的鍵雲端刪不掉；重複的第二張清空 */
/**
 * @param {any} d
 * @returns {any}
 */
export function normalizeBoard(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d) || d.v !== 1) return null;
  const int = x => (Number.isFinite(+x) ? Math.max(0, Math.floor(+x)) : 0);
  const empty = () => ({ id: '', k: '', at: 0, m: 0 });
  /* 舊存檔的 out 是字串（只換一張的年代）、沒有 swapN：今天換過＝已經用掉 1 次 */
  const out = BOARD_ID_RE.test(d.out) ? [d.out] : Array.isArray(d.out) ? d.out.filter((x, i, a) => BOARD_ID_RE.test(x) && a.indexOf(x) === i).slice(0, BOARD.outN) : [];
  const o = { v: 1, seed: int(d.seed) >>> 0, day: int(d.day), n: int(d.n), done: int(d.done), swap: int(d.swap),
    swapN: 'swapN' in d ? Math.min(BOARD.swapCost.length, int(d.swapN)) : (int(d.swap) > 0 && int(d.swap) === int(d.day) ? 1 : 0), swapCoin: int(d.swapCoin),
    lose: Math.min(9, int(d.lose)),
    last: BOARD_ID_RE.test(d.last) ? d.last : '', recent: Array.isArray(d.recent) ? d.recent.filter(x => BOARD_ID_RE.test(x)).slice(0, BOARD.recentN) : [],
    out, slots: {} };
  const seen = [];
  BOARD.keys.forEach(k => {
    /* 舊版「蓋完成章」的單子（ok＝1）現在視為已經打贏撤下，不留在板上 */
    const s = d.slots && d.slots[k], id = s && !int(s.ok) && BOARD_ID_RE.test(s.id) && !seen.includes(s.id) ? s.id : '';
    if (id) seen.push(id);
    o.slots[k] = id ? { id, k: typeof s.k === 'string' ? s.k.slice(0, 8) : '', at: int(s.at), m: Math.min(99, int(s.m)) } : empty();
  });
  return o;
}


/* 每區一塊：{ 區域鍵: 板子 }。只收認得的區域、格式對的板子（不對就丟掉，下次打開那一區重排）。
   舊存檔只有 board 的：整塊（種子、刷新次數、最近打過的都帶著）放進最高的開放區域，只做一次——
   判斷「做過了」用 boards 裡有沒有任何一塊，不另外存旗標（舊分頁可能把旗標洗掉）。
   舊板子裡別的區域的單子不在這裡清：進看板時 ensureBoard 會把「不屬於這一區」的格子當壞掉的換掉 */
/**
 * @param {any} d  存檔的 boards
 * @param {any} legacy  整理過的 board（可以是 null）
 * @param {any} nw  整理到一半的存檔（要看 zone 才知道哪一區開了）
 * @returns {Record<string, any>}
 */
export function normalizeBoards(d, legacy, nw) {
  const o = /** @type {Record<string, any>} */ ({});
  if (d && typeof d === 'object' && !Array.isArray(d))
    for (const rk of Object.keys(REGIONS)) { if (REGIONS[rk].wip) continue; const b = normalizeBoard(d[rk]); if (b) o[rk] = b; }
  if (!Object.keys(o).length && legacy) {
    const top = Object.keys(REGIONS).filter(rk => !REGIONS[rk].wip && zoneOpen(nw, rk)).pop();
    if (top) o[top] = JSON.parse(JSON.stringify(legacy));
  }
  return o;
}
