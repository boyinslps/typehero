/* 委託板魔物資訊的「紀錄保持人」：同年級前三名。即時查 mg_scores 的 nw.fastMk（svc/fast-records.js），讀不到就不顯示、不擋選單。 */
import { meKey } from './rank.js';
import { fastRecords } from '../svc/fast-records.js';
import { stageOpen } from '../core/util/flags.js';

/** 沒開 2a、不是 4～6 年級、讀不到都回 null */
export async function loadRecords(C, ME) {
  const me = meKey(ME);
  return stageOpen('2a') && me.grade ? { get: key => fastRecords(C, me.grade, key), me } : null;
}

/** @param {HTMLElement} info  @param {{mk:string,star:number}} q  @param {any} env  @param {() => boolean} still 還是同一張單子 */
export function fillRecords(info, q, env, still) {
  const box = info.querySelector('[data-rec]');
  if (!box || !env.loadRecords) return;
  env.loadRecords().then(rec => {
    if (!rec || !still() || !box.isConnected) return;
    return rec.get(q.mk + ':' + q.star).then(all => {
    const list = all.slice(0, 3);
    if (!still() || !box.isConnected) return;
    box.innerHTML = '🏆 紀錄保持人：' + (list.length ? list.map((r, i) => `<span style="${r.c === rec.me.c && r.s === rec.me.s ? 'color:#ffd98a;font-weight:700' : ''}">${['🥇', '🥈', '🥉'][i]}${r.c}・${r.s}號 ${r.n} ${r.v.toFixed(1)}秒</span>`).join('　') : '還沒有人，你可以當第一個！') + '<br><span style="color:#aab0d8">打贏擠進前三名，有字元獎勵！</span>';
    });
  }).catch(() => {});
}
