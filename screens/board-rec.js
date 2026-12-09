/* 委託板魔物資訊的「紀錄保持人」：同年級前三名。榜單是老師端算好的快取（讀自榮譽碑的 mg_nw_board），讀不到就不顯示、不擋選單。 */
import { loadBoard, meKey } from './rank.js';
import { stageOpen } from '../core/util/flags.js';

/** 沒開 2a、不是 4～6 年級、讀不到都回 null */
export async function loadRecords(C, ME) {
  const me = meKey(ME);
  return stageOpen('2a') && me.grade ? { fast: (await loadBoard(C, me.grade)).fast, me } : null;
}

/** @param {HTMLElement} info  @param {{mk:string,star:number}} q  @param {any} env  @param {() => boolean} still 還是同一張單子 */
export function fillRecords(info, q, env, still) {
  const box = info.querySelector('[data-rec]');
  if (!box || !env.loadRecords) return;
  env.loadRecords().then(rec => {
    if (!rec || !still() || !box.isConnected) return;
    const list = (rec.fast[q.mk + ':' + q.star] || []).slice(0, 3);
    box.innerHTML = '🏆 紀錄保持人：' + (list.length ? list.map((r, i) => `<span style="${r.c === rec.me.c && r.s === rec.me.s ? 'color:#ffd98a;font-weight:700' : ''}">${['🥇', '🥈', '🥉'][i]}${r.c}・${r.s}號 ${r.n} ${r.v.toFixed(1)}秒</span>`).join('　') : '還沒有人，你可以當第一個！') + '<br><span style="color:#aab0d8">打贏擠進前三名，有字元獎勵！</span>';
  }).catch(() => {});
}
