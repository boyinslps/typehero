/* 魔物血量重算（docs/research/BALANCE-GEAR-LOOP.md §5）。
   目標（老師要的是「同一個難度曲線，裝備換成新的」）：每一組學生**第一次**打某區某星時，贏的中位秒數跟「現在的系統」一樣（同一組旗標跑 loot-baseline.mjs）。
   做法：每個（區域、星級）一個血量倍率 h（乘在 sim 的 A.hpMul，所以魔物各自的 hpMul 照舊），用中組（9～17 字/分）的目標秒數去調 h，迭代到收斂；再印四組的勝率與秒數對照。
   用法：node tools/nw-sim/loot-calib.mjs [--base base.json] [--out loot-hp.json] [--iter 6] [--set key=value,…] [--range ex|all] [--armor lin|mul] [--elite]
   baseline 沒給 --base 就自己跑 loot-baseline.mjs（種子與旗標寫在 README、報告附錄）。 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { runAll, groupOf, GROUPS, quantile as q } from './loot-agent.mjs';
import { applySet, BASE_FILE } from './loot-cli.mjs';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args[i + 1]; };
const BASE = opt('--base', BASE_FILE);
const TGT = opt('--target', 'first'), OUT = opt('--out', null), ITER = +opt('--iter', 6), REPS = +opt('--reps', 3);
if (!existsSync(BASE)) execFileSync('node', [new URL('./loot-baseline.mjs', import.meta.url).pathname, '--rules', 'v2', '--budget', '15', '--floor', '1', '--flow', 'pick', '--progress', '--stars-per-day', '2', '--reward', 'v23', '--reps', '3', '--dump', BASE], { stdio: 'ignore' });
const base = JSON.parse(readFileSync(BASE, 'utf8'));

/* 第一次打某（區域，星級）的那一場：每個學生每個節點只算第一場 */
function firstVisits(fights, idOf) {
  const seen = new Set(), out = [];
  for (const f of fights) { const k = idOf(f) + f.rk + f.star; if (seen.has(k)) continue; seen.add(k); out.push(f); }
  return out;
}
/* --target first＝第一次打（卡關那一刻的難度）；all＝整學期所有場；late＝第 8 節以後（刷寶的後期，裝備最強的時候） */
const pickF = (fs, idOf) => TGT === 'first' ? firstVisits(fs, idOf) : TGT === 'late' ? fs.filter(f => f.s >= 8) : fs;
const baseFirst = pickF(base, f => f.id);
const NODES = []; for (const rk of ['grass', 'forest']) for (let s = 1; s <= 5; s++) NODES.push([rk, s]);
const stat = (fs, gi, rk, star) => { const a = fs.filter(f => groupOf(f.wpm) === gi && f.rk === rk && f.star === star), w = a.filter(f => f.win); return { n: a.length, win: a.length ? w.length / a.length : NaN, secs: w.length >= 3 ? q(w.map(f => f.secs), .5) : NaN }; };
const TARGET = {}; for (const [rk, s] of NODES) TARGET[rk + s] = stat(baseFirst, 2, rk, s);

const HP = {}; for (const [rk, s] of NODES) HP[rk + s] = 1;
if (opt('--init', null)) Object.assign(HP, JSON.parse(readFileSync(opt('--init'), 'utf8')).hp);   // --init 檔 --iter 0＝只驗證一張現成的表
let last;
const over = applySet(args, { reps: REPS });
for (let it = 0; it <= ITER; it++) {
  over.hpMul = (rk, mk, star) => HP[rk + star];
  const res = runAll(over);
  const fs = []; res.runs.forEach((r, i) => r.log.fights.forEach(f => fs.push({ ...f, id: i, wpm: r.st.wpm })));
  const nf = pickF(fs, f => f.id);
  last = { res, nf };
  let maxErr = 0;
  for (const [rk, s] of NODES) {
    const k = rk + s, t = TARGET[k].secs, c = stat(nf, 2, rk, s).secs;
    if (Number.isFinite(t) && Number.isFinite(c)) { maxErr = Math.max(maxErr, Math.abs(c / t - 1)); if (it < ITER) HP[k] *= Math.pow(t / c, 0.8); }
  }
  console.error(`iter ${it}: 最大誤差 ${(maxErr * 100).toFixed(1)}%`);
  if (maxErr < 0.04) break;
}
console.log(`## 血量倍率 h（乘在現在的 (440+20Lv)·hpMul·0.4 上）；對照＝${{ first: '第一次打', all: '整學期所有場', late: '第 8 節以後' }[TGT]}（中組秒數／四組勝率）\n`);
console.log('| 節點 | h | 目標秒數（中組，現在） | 新（中組） | ' + GROUPS.map(g => `勝率 現在→新 ${g[0]}`).join(' | ') + ' |');
console.log('|---|---|---|---|' + GROUPS.map(() => '---').join('|') + '|');
for (const [rk, s] of NODES) {
  const k = rk + s, t = TARGET[k], c = stat(last.nf, 2, rk, s);
  console.log(`| ${rk === 'grass' ? '草原' : '森林'}★${s} | ${HP[k].toFixed(2)} | ${Number.isFinite(t.secs) ? t.secs.toFixed(0) : '--'} | ${Number.isFinite(c.secs) ? c.secs.toFixed(0) : '--'} | ` + GROUPS.map((g, gi) => { const a = stat(baseFirst, gi, rk, s), b = stat(last.nf, gi, rk, s); const p = x => Number.isFinite(x.win) ? Math.round(x.win * 100) + '%' : '--'; return `${p(a)}→${p(b)}（n ${a.n}/${b.n}）`; }).join(' | ') + ' |');
}
if (OUT) writeFileSync(OUT, JSON.stringify({ hp: HP, note: '乘在 sim 的 A.hpMul；key＝區域＋星級' }, null, 1));
