/* 破紀錄獎勵：打贏、擠進同年級榜單前三名就發字元。榜是即時查 mg_scores（svc/fast-records.js），學生端驗不了真偽，
   所以只在名次變好時補差額（core/ranking/records.js）；老師端的待審（fast／sum）一樣不給。 */
import { MONSTERS } from '../data/monsters.js';
import { stageOpen } from '../core/util/flags.js';
import { recordRank, recPayout } from '../core/ranking/records.js';
import { RANK_MIN_ACC } from '../data/rank.js';
import { meKey } from './rank.js';
import { fastRecords } from '../svc/fast-records.js';
import { regionLv } from '../core/combat/monsters.js';
import { huntCoins } from '../core/economy/rewards.js';

/** @param {import('../app/ctx.js').NwContext} X */
export async function recordReward(X, res, sum) {
  if (!sum.win || res.elite || res.party || !res.valid || !stageOpen('2a') || !(+res.accuracy >= RANK_MIN_ACC) || (sum.sus || []).some(c => c === 'fast' || c === 'sum')) return;
  const me = meKey(X.ME), key = res.mk + ':' + res.star;
  if (!me.grade) return;
  let list; try { list = await fastRecords(X.C, me.grade, key); } catch (e) { return; }
  const rank = recordRank(list.filter(r => !(r.c === me.c && r.s === me.s)), res.secs, res.mk);   // 自己舊的那筆不算「別人比我快」
  const pay = recPayout(X.nw.rec[key] || 0, rank, huntCoins(regionLv(res.rk, res.star), true));
  if (!pay) return;
  X.nw.rec[key] = rank; X.nw.coins += pay;
  /* 破紀錄的證據：只有這一場才寫 mg_nw_runs；res／sum 要跟 finishHunt 算的同一份。測試用的假結果沒有每題摘要（q）就略過 */
  if (Array.isArray(res.q) && stageOpen('2b')) X.queueRun(res, sum);
  X.saveNw(); X.flushRuns();
  X.toast(`🏆 破紀錄！${MONSTERS[res.mk].name} ★${res.star} 現在是第 ${rank} 名，字元 +${pay}`, 4200);
}
