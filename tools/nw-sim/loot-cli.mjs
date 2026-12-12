/* loot-*.mjs 共用的命令列選項（把旗標轉成 loot-agent.mjs 的 opts；沒給＝ DEFAULTS） */
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { QMUL } from './loot-data.mjs';
export const BASE_FILE = join(tmpdir(), 'typehero-loot-base.json');
export function applySet(args, o = {}) {
  const opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args[i + 1]; };
  const num = (k, f) => { const v = opt(k, null); if (v !== null) f(+v); };
  if (opt('--range', null)) o.rangeMode = opt('--range');
  if (opt('--armor', null)) o.armor = opt('--armor');
  if (opt('--qo', null)) QMUL[4] = +opt('--qo');   // 橙裝品質倍率（現行預設 1.32，規格原 1.27）；QMUL 是共用陣列，這個行程內全部生效
  if (args.includes('--elite')) o.elite = true;
  if (args.includes('--first-green')) o.firstGreen = true;
  if (args.includes('--day4')) o.dayDropCap = 4;
  num('--budget', v => { o.budget = v; }); num('--sessions', v => { o.sessions = v; });
  num('--collect', v => { o.collectW = v; });
  num('--reps', v => { o.reps = v; }); num('--goalP', v => { o.goalP = v; }); num('--seed', v => { o.seedBase = v; }); num('--gcap', v => { o.gCap = v; });
  num('--p0', v => { o.drop = { ...(o.drop || {}), p0: v }; }); num('--pity', v => { o.drop = { ...(o.drop || {}), pity: v }; });
  if (opt('--caps', null)) { o.caps = {}; for (const t of opt('--caps').split(',')) { const [k, v] = t.split('='); o.caps[k] = +v; } }
  if (opt('--hp', null)) { const hp = JSON.parse(readFileSync(opt('--hp'), 'utf8')).hp; o.hpMul = (rk, mk, star) => hp[rk + star] ?? 1; }
  return o;
}
