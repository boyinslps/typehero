/* 為什麼有這個檔：委託板的「紀錄保持人」與破紀錄獎勵改成即時查 mg_scores 的 nw.fastMk（每隻「魔物:星級」自己最快的秒數），
   不再靠老師端算好的榮譽碑快取。同年級前三名：先查全校最快的 30 人（範圍條件跟排序同一個欄位，不用建索引），
   再留下同年級的；比 FASTEST_FLOOR 還快（人做不到）的在查詢就排除。暱稱被老師隱藏的人顯示「神秘獵人」，不帶真名。
   env = { fb, db, withTimeout }。快取 1 分鐘。 */
import * as P from './paths.js';
import { NICK_EMPTY, displayName, clsShort } from '../core/util/name.js';
import { gradeOf } from '../core/ranking/rank-run.js';
import { FASTEST_FLOOR } from '../data/std-secs.js';

const POOL = 30, CACHE_MS = 60 * 1000;
const cache = new Map();
export const clearFastRecords = () => cache.clear();

/** @param {any} env  @param {string} grade '4'｜'5'｜'6'  @param {string} key 'wolf:3'
 *  @returns {Promise<{ id: string, c: string, s: number, n: string, v: number }[]>} 同年級前 4 名，快到慢（第 4 名是留給破紀錄獎勵排除自己用，畫面只列前 3） */
export async function fastRecords(env, grade, key) {
  const ck = grade + '|' + key, hit = cache.get(ck);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.v;
  const { fb, db, withTimeout } = env, field = 'nw.fastMk.`' + key + '`', floor = FASTEST_FLOOR[key.split(':')[0]] || 0;
  const snap = await withTimeout(fb.list(db, P.scoresCol(), fb.where(field, '>=', floor || 1), fb.orderBy(field, 'asc'), fb.limit(POOL)), 6000, 'nw-fast-rec');
  const raw = [];
  snap.forEach(d => {
    const x = d.data() || {}, v = x.nw && x.nw.fastMk && x.nw.fastMk[key];
    if (gradeOf(x.className) === grade && Number.isInteger(Number(x.seat)) && typeof v === 'number' && v > 0) raw.push({ id: d.id, className: x.className, seat: Number(x.seat), nick: x.nwNick || x.name || '', v });
  });
  const top = raw.slice(0, 4), hidden = new Set();
  if (top.length) {
    try {
      const bs = await withTimeout(fb.list(db, P.bugboardCol(), fb.where(fb.documentId(), 'in', top.map(r => r.id))), 6000, 'nw-fast-hide');
      bs.forEach(d => { if ((d.data() || {}).hideNick) hidden.add(d.id); });
    } catch (e) { console.warn('讀暱稱隱藏失敗，先一律顯示神秘獵人', e); top.forEach(r => hidden.add(r.id)); }
  }
  const v = top.map(r => ({ id: r.id, c: clsShort(r.className), s: r.seat, n: hidden.has(r.id) ? NICK_EMPTY : displayName([...displayName(r.nick)].slice(0, 20).join('')), v: r.v }));
  cache.set(ck, { at: Date.now(), v });
  return v;
}
