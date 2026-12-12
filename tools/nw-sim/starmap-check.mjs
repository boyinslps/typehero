/* 星圖台點亮效果對勝率與秒數的影響（SPEC-STARMAP §3.3「接戰鬥前要先模擬」）。報告：docs/research/STARMAP-BALANCE.md
   用法：node tools/nw-sim/starmap-check.mjs [--n 40] [--gear 綠全身+5|無] [--flow none|guard|vine] [--md]
   做法：不改 sim.mjs（它被 golden 比對守著）。執行時讀 sim.mjs 的文字，在三個地方加掛鉤（連擊倍率、打字傷害、躲開／擋下結果），
   寫成同資料夾的暫存檔 import 完就刪；沒給 A.SEH 時掛鉤是空的，行為跟 sim.mjs 一樣（檢查 0：沒點亮的結果要逐場相同）。
   模擬到的效果：dmgPct、accDmgPct、comboPct、comboMul、perfectPct、angryDmgPct、dodgeNextPct、dodgeCombo、guardHeal（前三項用遊戲真正的
   core/combat/star-fx.js）。coinPct／expPct／matChancePct 不影響戰鬥（只算獎勵）。其餘效果模擬器沒有對應機制，不評估（報告裡逐項說明）。
   學生：data-public/ 的匿名匯出檔，依最高速度分四組（同 v2-real.mjs）；每人每格 n 場，同一個人同一格在各條件用同一組亂數種子（成對比較）。 */
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { toProfiles } from './load-real.mjs';
import { PRESETS, NOGEAR, applyGearV2 } from './curves.mjs';
import { DEFAULT_ASSUME } from './sim.mjs';
import { v2Rules } from './rules-v2.mjs';
import { STARS } from '../../data/starmap.js';
import { starEffects } from '../../core/progress/starmap.js';
import { starComboMul, starDmgMul } from '../../core/combat/star-fx.js';

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args[i + 1]; };
const N = +opt('--n', 40), GEAR = opt('--gear', '綠全身+5'), FLOW = opt('--flow', 'none'), MD = args.includes('--md');

/* 加掛鉤版 sim：每一處替換都要剛好命中一次，sim.mjs 改了寫法就會在這裡大聲失敗，不會默默變成沒掛鉤 */
const SIM_URL = new URL('./sim.mjs', import.meta.url), TMP_URL = new URL('./.starmap-sim.gen.mjs', import.meta.url);
let src = readFileSync(SIM_URL, 'utf8');
const swap = (a, b) => { if (src.split(a).length !== 2) throw new Error('sim.mjs 找不到掛鉤位置：' + a); src = src.replace(a, () => b); };
swap('const comboMul = A.fixCombo != null ? A.fixCombo : 1 + Math.min(20, S.combo) * .02;', 'const comboMul = A.fixCombo != null ? A.fixCombo : A.SEH ? A.SEH.combo(S.combo) : 1 + Math.min(20, S.combo) * .02;');
swap('dmgOnMon(Math.round(BAL.perChar * correct * mul * comboMul * angryMul()));', 'dmgOnMon(Math.round(BAL.perChar * correct * mul * comboMul * angryMul() * (A.SEH ? A.SEH.dmg(S, perfect, mon.angry) : 1)));');
swap('if (resp.guard) { S.guards++;', 'if (A.SEH) A.SEH.after(S, me, hpMax, c.kind === \'slam\', resp); if (resp.guard) { S.guards++;');
swap("from './", "from './");   // 每個相對 import 都在同一個資料夾，暫存檔放同處就解析得到
writeFileSync(TMP_URL, src);
const { simulate } = await import(TMP_URL.href).finally(() => unlinkSync(TMP_URL));

/* 每一場一份：躲開後的「下一題更痛」要記在這一場裡 */
function makeSEH(SE) {
  let next = 0;
  return {
    combo: c => (starComboMul(c, SE.comboPct) - 1) * (SE.comboMul || 1) + 1,
    dmg: (S, perfect, angry) => {
      const acc = S.chars ? S.correctChars / S.chars : 0;
      const m = starDmgMul(SE, acc) * (perfect ? 1 + (SE.perfectPct || 0) / 100 : 1) * (angry ? 1 + (SE.angryDmgPct || 0) / 100 : 1) * (1 + next);
      next = 0; return m;
    },
    after: (S, me, hpMax, slam, resp) => {
      if (!resp.ok && !resp.guard) return;
      if (!slam) { next = (SE.dodgeNextPct || 0) / 100; if (SE.dodgeCombo) S.combo += SE.dodgeCombo; }
      if (slam || resp.guard) { if (SE.guardHeal && !me.down) me.hp = Math.min(hpMax, me.hp + SE.guardHeal); }
    }
  };
}

const ZONES = [['power', '力量'], ['status', '狀態'], ['dodge', '閃避'], ['loot', '寶藏'], ['guard', '防禦'], ['focus', '專注']];
const noCrown = STARS.filter(s => s.k !== 'crown' && s.id !== 'c');
const CONDS = [['沒點亮', []], ...ZONES.map(([z, n]) => [`${n}區 7 顆`, noCrown.filter(s => s.zone === z).map(s => s.id)]), ['接上戰鬥的小星（力量 5＋專注 5）', ['power1', 'power2', 'power4', 'power5', 'power7', 'focus1', 'focus2', 'focus4', 'focus5', 'focus7']], ['全部 42 顆', noCrown.map(s => s.id)]];
const GROUPS = [['極慢（≤4）', 0, 4], ['慢（5～8）', 5, 8], ['中（9～17）', 9, 17], ['快（≥18）', 18, 999]];
const CELLS = [['coo', 'grass', 2, '咕咕鳥★2'], ['shroom', 'grass', 4, '跳跳菇★4'], ['wolf', 'forest', 5, '炎牙狼★5']];
const W = ['staff', 'bow', 'dagger', 'crossbow'];
const profiles = toProfiles(JSON.parse(readFileSync(new URL('../../data-public/typehero-speed-20261120.json', import.meta.url), 'utf8')));
applyGearV2();
const gear = GEAR === '無' ? NOGEAR : PRESETS[GEAR];
if (!gear) throw new Error('沒有這套裝備：' + GEAR);
const A0 = { ...DEFAULT_ASSUME, attendDodge: 0.11, attendDef: 0.73, cpmFloor: 4, sigmaB: 0.2, rules: v2Rules({ flow: FLOW }) };
const med = a => { if (!a.length) return NaN; const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

/* 檢查 0：SEH 沒點亮時，每一場結果要跟「完全不掛 SEH」逐位元相同（秒數、剩血、倒下次數） */
{
  let bad = 0, runs = 0;
  for (const [mk, rk, star] of CELLS) for (let i = 0; i < 60; i++) {
    const p = { ...profiles[(i * 7) % profiles.length], weapon: W[i % 4] }, seed = 424242 + i * 31;
    const a = simulate(p, mk, rk, star, 0.5, seed, A0, { gear }), b = simulate(p, mk, rk, star, 0.5, seed, { ...A0, SEH: makeSEH(starEffects([], 'staff')) }, { gear });
    runs++; if (a.result !== b.result || !Object.is(a.secs, b.secs) || !Object.is(a.monLeft, b.monLeft) || a.downs !== b.downs) bad++;
  }
  console.log(`檢查 0（沒點亮＝逐場相同）：${runs - bad}／${runs} 場相同${bad ? '　<<< 不相同，掛鉤有問題' : ''}`);
  if (bad) process.exit(1);
}

const out = [];
const head = `裝備「${GEAR}」，打法「${FLOW}」，每人每格 ${N} 場；格內：勝率％（相對沒點亮的差）／打贏中位秒數（相對差）`;
out.push(`## 星圖點亮對勝率與秒數的影響\n\n${head}\n`);
for (const [gi, [gname, lo, hi]] of GROUPS.entries()) {
  const ps = profiles.filter(p => p.wpm >= lo && p.wpm <= hi);
  out.push(`\n### ${gname}：${ps.length} 人\n`);
  out.push('| 條件 | ' + CELLS.map(c => c[3]).join(' | ') + ' |', '|---|' + CELLS.map(() => '---').join('|') + '|');
  const base = [];
  for (const [ci, [cname, ids]] of CONDS.entries()) {
    const SE = starEffects(ids, 'staff'), cells = [];
    for (const [k, [mk, rk, star]] of CELLS.entries()) {
      let wins = 0, tot = 0; const secs = [];
      ps.forEach((p, pi) => { for (let i = 0; i < N; i++) {
        const seed = (gi * 1000 + pi) * 100003 + star * 9973 + i * 7 + 11;
        const r = simulate({ ...p, weapon: W[i % 4] }, mk, rk, star, 0.5, seed, ids.length ? { ...A0, SEH: makeSEH(SE) } : A0, { gear });
        tot++; if (r.result === 'win') { wins++; secs.push(r.secs); }
      } });
      const wr = wins / tot * 100, ms = med(secs);
      if (ci === 0) base[k] = [wr, ms];
      const dw = wr - base[k][0], ds = ms - base[k][1];
      cells.push(ci === 0 ? `${wr.toFixed(0)}％／${ms.toFixed(0)} 秒` : `${wr.toFixed(0)}％（${dw >= 0 ? '+' : ''}${dw.toFixed(1)}）／${ms.toFixed(0)} 秒（${ds >= 0 ? '+' : ''}${ds.toFixed(0)}）`);
    }
    out.push(`| ${cname} | ${cells.join(' | ')} |`);
  }
}
console.log(out.join('\n'));
