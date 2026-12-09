/* 每場紀錄 mg_nw_runs 的組裝、排隊與補寫。 */
import { v2On, NW_V2 } from '../core/util/flags.js';
import * as P from '../svc/paths.js';

/** @param {import('../app/ctx.js').NwContext} X */
export function installRuns(X) {
  const { C, ME } = X;
  let runBusy = false;

  /* ── 每場紀錄 mg_nw_runs（2b-9，docs/SPEC-STAGE2.md §2.6）──
     2b 上線就開始寫，學生看不到差別；2a 榮譽碑開放前沒人讀。文件 ID＝文件ID_毫秒，同一場重送不會變兩筆。
     寫不進去（離線、逾時）就留在 NW.runQ（最多 5 筆，多的丟最舊的），下次進村或下一場結束時補寫；
     補寫的 ts 是補寫當下的伺服器時間，所以那場算進「補寫的那一週」，這是故意的（改電腦時間塞不了舊紀錄）。
     學生不能 update：同一個 ID 再寫會被規則擋（permission-denied），當成已經寫進去了。 */
  const round = (x, k) => Math.round((+x || 0) * 10 ** k) / 10 ** k;
  function queueRun(res, sum) {
    const t = Date.now(), rid = `${ME.docId}_${t}`;
    const run = JSON.parse(JSON.stringify({
      id: ME.docId, cls: ME.className, seat: Number(ME.seat) || 0, uid: (C.uid && C.uid()) || '', t, v: 1, app: C.appVersion || '',
      mk: res.mk, rk: res.rk, star: res.star, lv: res.lv, qb: res.qb, res: res.result === 'win' ? 'win' : res.result === 'fail' ? 'fail' : res.result === 'escape' ? 'escape' : 'retreat',
      secs: round(res.secs, 1), acc: round(res.accuracy, 3), ans: res.ans, cor: res.cor, typ: res.typ, keys: res.keys, nokey: res.nokey, act: res.act, cpm: res.cpm,
      fl: { fast: (res.flags || {}).fast || 0, paste: (res.flags || {}).paste || 0, wrong: (res.flags || {}).wrong || 0 },
      sus: sum.sus || [], w: res.wk || res.weapon, atk: res.atk, pw: res.pw, tier: res.tier, q: [].concat(...res.q)   // 平的數字陣列、每 4 個一題；Firestore 不能存「陣列裡的陣列」（NW.runQ 也會存進 mg_scores）
    }));
    /* V2 遙測（SPEC-BALANCE-V2 §5、§7 第 4 步）：校準 k、狼 ×0.7、流派、40 秒用。V2 沒開就不寫，規則白名單的欄位全部可省略。
       frac＝打掉的血比例（逃走／倒下的場次看這個）；flow＝流派代號（normal／guard／vine）；guards／vines／dodgeReal＝次數；idle＝沒在打字的秒數；
       react＝每次出招「預警→第一次按換線／舉盾鍵」的毫秒（-1＝沒按），平的數字陣列；t0＝這場開始的時間（本機＋校正，毫秒） */
    if (v2On()) {
      const n = (x, max) => Math.max(0, Math.min(max, Math.round(+x || 0)));
      Object.assign(run, {
        frac: round(Math.max(0, Math.min(1, +res.frac || 0)), 3), flow: String(res.flow || 'normal').slice(0, 12),
        guards: n(res.guards, 999), vines: n(res.vines, 999), dodgeReal: n(res.dodgeReal, 999), idle: round(Math.max(0, Math.min(NW_V2.cap + 10, +res.idle || 0)), 1),
        react: (Array.isArray(res.react) ? res.react : []).slice(0, 40).map(x => Math.max(-1, Math.min(60000, Math.round(+x || 0)))), t0: Math.max(0, Math.round(+res.t0 || 0))
      });
    }
    const flag = (sum.sus || []).some(c => c === 'fast' || c === 'sum') ? { type: 'run', status: 'pending', docId: ME.docId, cls: ME.className, seat: ME.seat, name: ME.name, runId: rid, why: sum.sus, mk: res.mk, star: res.star, t } : null;
    X.nw.runQ.push({ rid, run, flag });
    while (X.nw.runQ.length > 5) X.nw.runQ.shift();
  }
  async function flushRuns() {
    if (runBusy || !X.nw || !X.nw.runQ || !X.nw.runQ.length || !C.online()) return;
    runBusy = true;
    try {
      for (const it of X.nw.runQ.slice()) {
        if (!it.ran) {
          try { await C.withTimeout(C.fb.set(C.db, P.nwRun(it.rid), Object.assign({}, it.run, { ts: C.fb.serverTs() })), 6000, 'nw-run'); it.ran = 1; }
          catch (e) { if (e && e.code === 'permission-denied') it.ran = 1; else { console.warn('寫場次紀錄失敗，之後再補', e); break; } }
        }
        let flagOk = !it.flag;
        if (it.ran && it.flag) {
          try { await C.withTimeout(C.fb.set(C.db, P.nwFlag('run_' + it.rid), it.flag), 6000, 'nw-runflag'); flagOk = true; }
          catch (e) { if (e && e.code === 'permission-denied') flagOk = true; else { console.warn('寫可疑標記失敗，之後再補', e); break; } }
        }
        if (it.ran && flagOk) X.nw.runQ = X.nw.runQ.filter(x => x.rid !== it.rid);
        X.saveNw();
      }
    } finally { runBusy = false; }
  }

  Object.assign(X, { queueRun, flushRuns });
}
