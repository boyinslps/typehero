/* 刷寶掉裝備的學期模擬報告（docs/research/BALANCE-GEAR-LOOP.md 的數字都從這裡來）。
   用法：node tools/nw-sim/loot-term.mjs <main|variants|std|caps|sens> [--reps 3] [--hp tools/nw-sim/loot-hp.json] [--range ex|all] [--armor lin|mul] [--elite] [--day4] [--caps cut=.35,hp=…] [--seed 100000]
     main      掉落率、品質、等級公式、進度時間表、快慢差距、驗收（SPEC-GEAR-LOOP §10 最後一條）
     variants  對照：一天前 4 場、有／沒有菁英、品質區間兩種、防具公式兩種、保底
     std       標準秒數（STD_SECS）：同一個定義（11 字/分、沒裝備、中位）在新血量下重算，與 ⚡ 比例
     caps      攻擊力與防具上限：理論最大、實際分布、每區「攻擊力 ÷ 該區基礎」、候選上限的影響
   種子：學生 i 第 k 次＝seed + 17i + 7919k（同 bal2b-term.mjs，seed 預設 100000）；戰鬥種子 seed·1009＋節·31＋場。 */
import { readFileSync, existsSync } from 'node:fs';
import { simulate, DEFAULT_ASSUME } from './sim.mjs';
import { v2Rules } from './rules-v2.mjs';
import { runAll, groupOf, GROUPS, quantile as q } from './loot-agent.mjs';
import { applySet } from './loot-cli.mjs';
import * as D from './loot-data.mjs';
import { regionLv, stdSecs as gameStd } from '../../nw-data.js';

const args = process.argv.slice(2), cmd = args[0] || 'main';
const HP_FILE = new URL('./loot-hp.json', import.meta.url);
const base = (extra = {}) => { const o = applySet(args, { ...extra }); if (!o.hpMul && existsSync(HP_FILE)) { const hp = JSON.parse(readFileSync(HP_FILE, 'utf8')).hp; o.hpMul = (rk, mk, star) => hp[rk + star] ?? 1; } return o; };
const mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const f0 = x => Number.isFinite(x) ? Math.round(x) : '--', f1 = x => Number.isFinite(x) ? x.toFixed(1) : '--', f2 = x => Number.isFinite(x) ? x.toFixed(2) : '--', pct = x => Number.isFinite(x) ? Math.round(x * 100) + '%' : '--';
const med = (a, p = .5) => q(a, p);
const iqr = (a, d = f0) => `${d(q(a, .25))}～${d(q(a, .75))}`;
const T = (head, rows) => { console.log('| ' + head.join(' | ') + ' |'); console.log('|' + head.map(() => '---').join('|') + '|'); rows.forEach(r => console.log('| ' + r.join(' | ') + ' |')); console.log(''); };
const byGroup = runs => GROUPS.map((g, gi) => runs.filter(r => groupOf(r.st.wpm) === gi));
const GH = ['', ...GROUPS.map((g, i) => g[0])];
const row = (name, runsG, f) => [name, ...runsG.map(rs => f(rs))];
const QN = D.QN;
const evAt = (rs, k) => { const a = rs.map(r => r.S.ev[k]).filter(v => v !== undefined); return `${pct(a.length / rs.length)}・第 ${f0(med(a))} 節`; };
const evBy = (rs, k, n) => pct(rs.filter(r => r.S.ev[k] !== undefined && r.S.ev[k] <= n).length / rs.length);

function main() {
  const res = runAll(base()), { runs, ITEMS, opts } = res, G = byGroup(runs);
  console.log(`## 設定：${runs.length} 次（${res.students.length} 人 × ${opts.reps} 次）、${opts.sessions} 節、品質區間 ${opts.rangeMode}、防具公式 ${opts.armor}、防具上限 ${JSON.stringify(opts.caps, (k, v) => v === Infinity ? 'none' : v)}、一天掉裝備上限 ${opts.dayDropCap}、菁英 ${opts.elite ? '有' : '沒有'}、掉裝備 ${opts.drop.p0}＋每次沒掉 ${opts.drop.pity}、種子 ${opts.seedBase}\n`);

  console.log('### 1. 一學期打幾場、贏幾場、掉幾件（每人，中位（P25～P75））\n');
  T(GH, [
    row('打幾場', G, rs => `${f0(med(rs.map(r => r.log.hunts)))}（${iqr(rs.map(r => r.log.hunts))}）`),
    row('贏幾場', G, rs => `${f0(med(rs.map(r => r.log.wins)))}（${iqr(rs.map(r => r.log.wins))}）`),
    row('勝率（贏／場）', G, rs => pct(rs.reduce((a, r) => a + r.log.wins, 0) / rs.reduce((a, r) => a + r.log.hunts, 0))),
    row('逃走／倒下 %', G, rs => { const h = rs.reduce((a, r) => a + r.log.hunts, 0); return `${pct(rs.reduce((a, r) => a + r.log.esc, 0) / h)}／${pct(rs.reduce((a, r) => a + r.log.lost, 0) / h)}`; }),
    row('掉幾件（中位）', G, rs => `${f0(med(rs.map(r => r.log.drops)))}（${iqr(rs.map(r => r.log.drops))}）`),
    row('每贏一場掉幾件（有保底）', G, rs => f2(rs.reduce((a, r) => a + r.log.drops, 0) / rs.reduce((a, r) => a + r.log.wins, 0))),
    row('菁英打過／贏（人均）', G, rs => `${f1(mean(rs.map(r => r.log.eliteTry)))}／${f1(mean(rs.map(r => r.log.eliteWin)))}`),
    row('進森林後回草原的場次 %', G, rs => pct(rs.reduce((a, r) => a + r.log.grassAfterForest, 0) / Math.max(1, rs.reduce((a, r) => a + r.log.fightsAfterForest, 0)))),
    row('強化成功次數', G, rs => `${f0(med(rs.map(r => r.log.ups)))}（${iqr(rs.map(r => r.log.ups))}）`),
    row('拆解件數', G, rs => `${f0(med(rs.map(r => r.log.dismN)))}`),
    row('期末剩字元', G, rs => `${f0(med(rs.map(r => r.S.coins)))}（${iqr(rs.map(r => r.S.coins))}）`),
    row('稀有材料掉幾個', G, rs => f1(mean(rs.map(r => r.log.rareGot)))),
  ]);

  console.log('### 2. 各星級的顏色機率：規格表 vs 模擬實際掉出（所有學生的掉落，骰到的品質沒有能出的裝備時要往下降，所以實際會偏低）\n');
  const drops = runs.flatMap(r => r.log.dropList.filter(d => !d.elite));
  const rows2 = [];
  for (const star of [1, 2, 3, 4, 5]) {
    const a = drops.filter(d => d.star === star), n = a.length;
    rows2.push([`★${star}（${n} 件）`, ...[0, 1, 2, 3, 4].map(qq => `${pct(a.filter(d => d.q === qq).length / n)}（表 ${pct(D.QTAB[star][qq])}）`)]);
  }
  T(['星級', ...QN], rows2);
  const dn = drops.filter(d => d.q0 !== d.q).length;
  console.log(`骰到的品質沒有這隻魔物的裝備、被改過的比例：${pct(dn / drops.length)}（往下降 ${drops.filter(d => d.q < d.q0).length} 件、往上補 ${drops.filter(d => d.q > d.q0).length} 件）。\n`);
  console.log('每人一學期掉到各品質幾件（平均）／至少看到 1 件的人%：\n');
  T(GH, [0, 1, 2, 3, 4].map(qq => row(QN[qq], G, rs => `${f1(mean(rs.map(r => r.log.dropQ[qq])))}／${pct(rs.filter(r => r.log.dropQ[qq] > 0).length / rs.length)}`)));

  console.log('### 3. 等級公式的實際分布\n');
  console.log('掉下來的**武器**攻擊力（+0；最小～最大，樣本裡出現過的）：\n');
  const wd = drops.filter(d => d.slot === 'weapon');
  const rows3 = [];
  for (const rk of ['grass', 'forest']) for (const star of [1, 3, 5]) rows3.push([`${rk === 'grass' ? '草原' : '森林'}★${star}（Lv${D.lvOf(rk, star)}）`, ...[0, 1, 2, 3, 4].map(qq => { const a = wd.filter(d => d.rk === rk && d.star === star && d.q === qq).map(d => 100 * D.uOf(d.lv, d.q, d.r, 0)); return a.length ? `${f0(Math.min(...a))}～${f0(Math.max(...a))}（${a.length}）` : '—'; })]);
  T(['地點', ...QN], rows3);
  console.log('期末穿在身上的數字（P10／P50／P90／最大；防具沒套上限、照 `--armor` 公式）：\n');
  const un = base({ caps: { cut: Infinity, hp: Infinity, shield: Infinity, warn: Infinity } });
  void un;
  const eqv = (rs, f) => { const a = rs.map(f); return `${f0(q(a, .1))}／${f0(q(a, .5))}／${f0(q(a, .9))}／${f0(Math.max(...a))}`; };
  const eqs = (rs, f) => { const a = rs.map(f); return `${f2(q(a, .1))}／${f2(q(a, .5))}／${f2(q(a, .9))}／${f2(Math.max(...a))}`; };
  T(GH, [
    row('武器攻擊力', G, rs => eqv(rs, r => r.g.atk)),
    row('頭盔 生命 +', G, rs => eqv(rs, r => r.g.hp)),
    row('盔甲 受傷少', G, rs => eqs(rs, r => r.g.cut)),
    row('護手 舉盾 +秒', G, rs => eqs(rs, r => r.g.shield)),
    row('護腳 紅線早 +秒', G, rs => eqs(rs, r => r.g.warn)),
    row('穿綠以上的格數', G, rs => f1(mean(rs.map(r => Object.values(r.eq).filter(it => it && it.q >= 1).length)))),
    row('武器 +5 以上%／+10%', G, rs => `${pct(rs.filter(r => r.eq.weapon.p >= 5).length / rs.length)}／${pct(rs.filter(r => r.eq.weapon.p >= 10).length / rs.length)}`),
  ]);
  console.log('理論最大（Lv10 森林★5 橙 +10、骰最高）：武器 ' + f0(100 * D.uOf(10, 4, 100, 10)) + '；草原★5 橙 +10：' + f0(100 * D.uOf(5, 4, 100, 10)) + '；現在最強 130。\n');

  console.log('### 4. 進度時間表（做到的人% ・ 做到的人的中位節次）\n');
  const EV = [['dropGreen', '第一件綠（只算掉的）'], ['anyGreen', '第一件綠（含主線送）'], ['q2', '第一件藍'], ['q3', '第一件紫'], ['q4', '第一件橙'], ['ownKind', '自己那一型的主題武器'], ['wearDrop', '穿上掉到的'], ['up1', '強化到 +1'], ['dism', '拆解一件'], ['anySet2', '湊 2 件同套'], ['anySet4', '湊 4 件同套'], ['up5', '任一件強化到 +5'], ['green3', '三格綠以上'], ['up8', '+8'], ['up10', '+10'], ['ownedAll', '36 件（24 件防具＋12 把武器）都拿過'], ['complete', '36 件都拿到最高顏色']];
  T(GH, EV.map(([k, n]) => row(n, G, rs => evAt(rs, k))));

  console.log('### 5. 快慢差距（期末；中位）\n');
  const pw = rs => med(rs.map(r => r.g.atk));
  T(GH, [
    row('武器攻擊力', G, rs => f0(pw(rs))),
    row('拿過幾件（36 件裡）', G, rs => f1(mean(rs.map(r => ITEMS.filter(it => r.S.best[it.key] !== undefined).length)))),
    row('拿到最高顏色幾件', G, rs => f1(mean(rs.map(r => ITEMS.filter(it => (r.S.best[it.key] ?? -1) >= it.range[1]).length)))),
    row('強化總級數（5 格）', G, rs => f0(med(rs.map(r => Object.values(r.eq).reduce((a, it) => a + (it ? it.p : 0), 0))))),
  ]);
  console.log(`快組（≥18）÷ 慢組（5～8）：贏場數 ${f2(med(G[3].map(r => r.log.wins)) / med(G[1].map(r => r.log.wins)))}×、掉裝備 ${f2(med(G[3].map(r => r.log.drops)) / med(G[1].map(r => r.log.drops)))}×、期末攻擊力 ${f2(pw(G[3]) / pw(G[1]))}×；極慢（≤4）掉裝備中位 ${f0(med(G[0].map(r => r.log.drops)))} 件（贏 ${f0(med(G[0].map(r => r.log.wins)))} 場）。\n`);

  console.log('### 6. 驗收（SPEC-GEAR-LOOP §10 最後一條）\n');
  const fast = G[3], slow = [...G[0], ...G[1]], mid = G[2];
  console.log(`**快組第 14 節仍有沒刷齊的**（${fast.length} 次）：36 件都拿過 ${pct(fast.filter(r => r.S.ev.ownedAll !== undefined).length / fast.length)}、36 件都最高顏色 ${pct(fast.filter(r => r.S.ev.complete !== undefined).length / fast.length)}；平均拿過 ${f1(mean(fast.map(r => ITEMS.filter(it => r.S.best[it.key] !== undefined).length)))}／36 件、最高顏色 ${f1(mean(fast.map(r => ITEMS.filter(it => (r.S.best[it.key] ?? -1) >= it.range[1]).length)))}／36 件。\n`);
  console.log(`**慢組第一件綠 ≤ 第 6 節**：\n`);
  T(['', '極慢（≤4）', '慢（5～8）', '兩組合併'], [
    ['只靠掉落，≤6 節', evBy(G[0], 'dropGreen', 6), evBy(G[1], 'dropGreen', 6), evBy(slow, 'dropGreen', 6)],
    ['含主線送（1-7 草原★5 的綠初心武器），≤6 節', evBy(G[0], 'anyGreen', 6), evBy(G[1], 'anyGreen', 6), evBy(slow, 'anyGreen', 6)],
    ['第一件綠（只掉落）中位節', f0(med(G[0].map(r => r.S.ev.dropGreen).filter(v => v !== undefined))), f0(med(G[1].map(r => r.S.ev.dropGreen).filter(v => v !== undefined))), f0(med(slow.map(r => r.S.ev.dropGreen).filter(v => v !== undefined)))],
    ['含主線送 P75 節（做到的人）', f0(med(G[0].map(r => r.S.ev.anyGreen).filter(v => v !== undefined), .75)), f0(med(G[1].map(r => r.S.ev.anyGreen).filter(v => v !== undefined), .75)), f0(med(slow.map(r => r.S.ev.anyGreen).filter(v => v !== undefined), .75))]
  ]);
  console.log('**每一套中組（9～17）湊到 2 件／4 件的比例**（一學期內；X 規格沒定，這裡只報實際值）：\n');
  T(['套', '2 件', '4 件'], D.SETS.map(s => [s.name + `（${s.rk === 'grass' ? '草原' : '森林'}）`, pct(mid.filter(r => r.S.ev['set2:' + s.id] !== undefined).length / mid.length), pct(mid.filter(r => r.S.ev['set4:' + s.id] !== undefined).length / mid.length)]));
  const sorted = runs.map(r => r.st.wpm).sort((a, b) => a - b), p20 = q(sorted, .2), p30 = q(sorted, .3), band = runs.filter(r => r.st.wpm >= p20 && r.st.wpm <= p30);
  console.log(`**獎勵條件，P25 學生（速度 P20～P30＝${f1(p20)}～${f1(p30)} 字/分，${band.length} 次）一學期做得到的比例**：\n`);
  T(['條件', '做到%', '中位節', 'P75 節'], [['wearDrop', '穿上掉到的裝備'], ['up1', '強化到 +1'], ['dism', '拆解一件'], ['anySet2', '湊 2 件同套'], ['q2', '拿到藍色（舊 2-3「做出藍色」）'], ['green3', '三格綠以上（舊 3-3）'], ['up5', '強化到 +5'], ['ownKind', '自己那一型的主題武器'], ['anyGreen', '拿到綠色（含 1-7 的主線送）']].map(([k, n]) => { const a = band.map(r => r.S.ev[k]).filter(v => v !== undefined); return [n, pct(a.length / band.length), f0(med(a)), f0(med(a, .75))]; }));
  console.log('主線送的裝備是第幾節收到的（中位，收到的人）：\n');
  T(GH, ['starters', 'green', 'wolfArmor', 'flameDagger'].map(k => row({ starters: '1-4 草原★3：另外 3 把初心武器', green: '1-7 草原★5：綠初心武器', wolfArmor: '2-2 炎牙狼★2：炎牙盔甲（藍）', flameDagger: '3-2 炎牙狼★5：炎牙刀（藍）' }[k], G, rs => { const a = rs.map(r => r.log.gifts[k]).filter(v => v !== undefined); return `${pct(a.length / rs.length)}・第 ${f0(med(a))} 節`; })));
  console.log('每一型玩家拿到「自己那一型的主題武器」（只掉落；做到的人%・中位節）：\n');
  const KN = { staff: '法杖', bow: '弓', dagger: '雙刀', crossbow: '連弩' };
  T(['武器型', ...GROUPS.map(g => g[0])], D.WEAPON_KINDS.map(k => [KN[k], ...G.map(rs => { const r2 = rs.filter(r => r.st.weapon === k); return r2.length ? evAt(r2, 'ownKind') : '—'; })]));
}

function variants() {
  const sc = [['基準（規格第 4 版：不限場、無菁英、品質區間照例子推、防具線性）', {}], ['一天只有前 4 場有機會掉（舊規則對照）', { dayDropCap: 4 }], ['有打菁英', { elite: true }], ['第一件掉落至少綠（極慢組救濟，試算）', { firstGreen: true }], ['品質區間「全部灰～橙」', { rangeMode: 'all' }], ['防具照規格字面（mul）', { armor: 'mul' }], ['掉裝備 25%（保底 +10%）', { drop: { ...D.DROP, p0: .25 } }], ['掉裝備 35%、沒有保底', { drop: { ...D.DROP, pity: 0 } }], ['一節玩 40 分鐘、不限場（掉裝備不限一天前 4 場的真正差別）', { budget: 40 }], ['一節玩 40 分鐘、只有前 4 場掉', { budget: 40, dayDropCap: 4 }], ['學期延長成 28 節（看刷不刷得齊）', { sessions: 28 }], ['全部學生都用「想要什麼」挑目標（goalP 1）', { goalP: 1 }], ['完全照魔物偏好（goalP 0）', { goalP: 0 }], ['收集欲望 ×4（collectW 0.16、goalP 1）', { goalP: 1, collectW: 0.16 }]];
  console.log('## 變化對照（每組中位／平均；其餘設定同基準）\n');
  const head = ['情境', '組', '贏', '掉', '灰/綠/藍/紫/橙 件', '期末攻擊力 P50', 'P90', '最大', '36 件拿到最高色', '回草原%'];
  const rows = [], rows2 = [];
  for (const [name, over] of sc) {
    const res = runAll(base({ ...over })), G = byGroup(res.runs);
    const mid = G[2], sl = G[1];
    rows2.push([name, ...D.SETS.map(s => `${pct(sl.filter(r => r.S.ev['set2:' + s.id] !== undefined).length / sl.length)}／${pct(mid.filter(r => r.S.ev['set2:' + s.id] !== undefined).length / mid.length)}`)]);
    G.forEach((rs, gi) => { if (gi === 1 || gi === 3 || gi === 0) rows.push([gi === 0 ? name : '', GROUPS[gi][0], f0(med(rs.map(r => r.log.wins))), f0(med(rs.map(r => r.log.drops))), [0, 1, 2, 3, 4].map(k => f1(mean(rs.map(r => r.log.dropQ[k])))).join('/'), f0(med(rs.map(r => r.g.atk))), f0(med(rs.map(r => r.g.atk), .9)), f0(Math.max(...rs.map(r => r.g.atk))), pct(rs.filter(r => r.S.ev.complete !== undefined).length / rs.length), pct(rs.reduce((a, r) => a + r.log.grassAfterForest, 0) / Math.max(1, rs.reduce((a, r) => a + r.log.fightsAfterForest, 0)))]); });
  }
  T(head, rows);
  console.log('各情境「湊到 2 件同套」的比例（慢組／中組）：\n');
  T(['情境', ...D.SETS.map(s => s.name)], rows2);
}

function std() {
  const o = base(), hp = o.hpMul;
  /* 只有 h≠1 的格子會變：用同一份模擬碼、同樣本數（N 大一點壓雜訊）算「新血量 ÷ 舊血量」的比例，再乘在程式裡現在的表上。
     不直接用新跑的絕對值：同碼用 N=200 重跑舊血量能重現程式表（差 ±3%），N=400 就會偏（±5%），是抽樣差不是規則差 */
  const N = args.includes('--n') ? +args[args.indexOf('--n') + 1] : 1600;
  console.log('## 標準秒數（11 字/分、沒裝備、中位）：現在的程式表 → 建議（只有血量倍率 h≠1 的格子乘上「新÷舊」的比例）\n');
  const rec = {};
  const rows = [];
  for (const [rk, mks] of [['grass', ['coo', 'frog', 'shroom']], ['forest', ['shroom', 'coo', 'wolf']]]) for (const mk of mks) {
    const k = rk + ':' + mk; rec[k] = []; const cur = [], ratios = [];
    for (let st = 1; st <= 5; st++) {
      const h = hp ? hp(rk, mk, st) : 1; let ratio = 1;
      if (h !== 1) { const one = (hh) => stdOne(rk, mk, st, hh, N); ratio = one(h) / one(1); }
      ratios.push(ratio); cur.push(gameStd(rk, mk, st)); rec[k].push(Math.round(gameStd(rk, mk, st) * ratio));
    }
    rows.push([k, ...cur.map((c, i) => ratios[i] === 1 ? `${c}（不變）` : `${c}→${rec[k][i]}（×${ratios[i].toFixed(3)}）`)]);
  }
  T(['魔物', '★1', '★2', '★3', '★4', '★5'], rows);
  console.log('建議的 `STD_SECS`：\n```js\nexport const STD_SECS = {\n' + Object.keys(rec).map(k => `  '${k}': [${rec[k].join(', ')}]`).join(',\n') + '\n};\n```\n');
  const stdNew = (rk, mk, star) => rec[rk + ':' + mk][star - 1];
  const res = runAll({ ...o, stdFn: stdNew }), G = byGroup(res.runs);
  console.log('⚡ 比標準快的場數（每學期、前 4 場內、贏）：用上面建議的表；舊系統是 `bal2b-term` 同旗標的「平均」（loot-baseline.mjs 印的 ⚡ 那一列），所以這裡也用平均\n');
  T(GH, [row('⚡ 場數／學期（平均）', G, rs => f1(mean(rs.map(r => r.log.fast)))), row('⚡ 場數／學期（中位）', G, rs => f0(med(rs.map(r => r.log.fast))))]);
}
function stdOne(rk, mk, st, h, N) {
  const W = D.WEAPON_KINDS, A0 = { ...DEFAULT_ASSUME, attendDodge: 0.11, attendDef: 0.73, cpmFloor: 0.3, sigmaB: 0.2 }, t = [];
  for (const [wi, weapon] of W.entries()) for (let k = 0; k < N / 4; k++) {
    const r = simulate({ wpm: 11, acc: 97, weapon }, mk, rk, st, 0.5, st * 7919 + wi * 104729 + k * 13 + 5, { ...A0, hpMul: h, rules: v2Rules({ over: { cap: 3000, gCap: Infinity } }) }, {}); if (r.result === 'win') t.push(r.secs);
  }
  return med(t);
}

function caps() {
  const o = base({ caps: { cut: Infinity, hp: Infinity, shield: Infinity, warn: Infinity } }), res = runAll(o), G = byGroup(res.runs);
  console.log('## 攻擊力與防具上限\n');
  console.log('### 沒有上限時，每一組期末穿在身上的值（P50／P90／最大）；理論最大＝森林★5 橙 +10 骰最高\n');
  const u = D.uOf(10, 4, 100, 10);
  const vs = (rs, f) => `${f2(q(rs.map(f), .5))}／${f2(q(rs.map(f), .9))}／${f2(Math.max(...rs.map(f)))}`;
  T([...GH, '理論最大'], [
    [...row('武器 g（攻擊力÷100）', G, rs => vs(rs, r => r.g.atk / 100)), f2(u)],
    [...row('頭盔 生命 +', G, rs => vs(rs, r => r.g.hp)), f0(D.armorVal('helm', u, o.armor))],
    [...row('盔甲 受傷少', G, rs => vs(rs, r => r.g.cut)), f2(D.armorVal('armor', u, o.armor))],
    [...row('護手 舉盾 +秒', G, rs => vs(rs, r => r.g.shield)), f2(D.armorVal('gloves', u, o.armor))],
    [...row('護腳 紅線早 +秒', G, rs => vs(rs, r => r.g.warn)), f2(D.armorVal('boots', u, o.armor))]
  ]);
  console.log('### 每區「攻擊力 ÷ 該區基礎」：打那一區時身上武器的 g（贏的場，P50／P90／最大）\n');
  const rows = [];
  for (const rk of ['grass', 'forest']) { const fs = res.runs.flatMap(r => r.log.fights.filter(f => f.rk === rk)), a = fs.map(f => f.atk / 100); rows.push([rk === 'grass' ? '草原' : '森林', fs.length, f2(q(a, .5)), f2(q(a, .9)), f2(Math.max(...a)), f2(D.uOf(D.lvOf(rk, 5), 4, 100, 10)), f2(D.baseW(D.lvOf(rk, 5)) / 100)]); }
  T(['區', '場數', 'g P50', 'g P90', 'g 最大', '該區★5 橙 +10 理論最大', '該區★5 基礎'], rows);
  { const gf = res.runs.flatMap(r => r.log.fights.filter(f => f.rk === 'grass')), cap = D.uOf(5, 4, 100, 10); console.log(`草原的場次裡 g 超過草原自己的理論最大 ${f2(cap)} 的：${pct(gf.filter(f => f.atk / 100 > cap).length / gf.length)}（拿森林的武器回來打；若 GEAR_CAP 每區一個，這些場會被削掉）。\n`); }
  console.log('### 候選上限的影響（快組、森林★5 狼，打 200 場，用期末身上的裝備）：勝率／贏的中位秒數／平均倒下\n');
  const fastRuns = G[3].slice(0, 40), candidates = [['沒有防具加成（布套）', { cut: .05, hp: 10, shield: .2, warn: .1 }], ['無上限', {}], ['受傷少 ≤35%', { cut: .35 }], ['受傷少 ≤30%、生命 ≤+80', { cut: .30, hp: 80 }], ['受傷少 ≤30%、生命 ≤+60、舉盾 ≤1.0、紅線 ≤0.5', { cut: .30, hp: 60, shield: 1.0, warn: .5 }]];
  const A0 = { ...DEFAULT_ASSUME, attendDodge: 0.11, attendDef: 0.73, cpmFloor: 1, sigmaB: 0.2 };
  const rows2 = [];
  for (const [name, c] of candidates) for (const [lab, rs] of [['快', G[3].slice(0, 40)], ['慢', G[1].slice(0, 40)]]) {
    let w = 0, n = 0, downs = 0; const secs = [];
    rs.forEach((r, i) => { const g = { ...r.g }; if (c.cut != null) g.cut = Math.min(g.cut, c.cut); if (c.hp != null) g.hp = Math.min(g.hp, c.hp); if (c.shield != null) g.shield = Math.min(g.shield, c.shield); if (c.warn != null) g.warn = Math.min(g.warn, c.warn); for (let k = 0; k < 5; k++) { const x = simulate(r.st, 'wolf', 'forest', 5, 1, 500000 + i * 31 + k, { ...A0, hpMul: o.hpMul ? o.hpMul('forest', 'wolf', 5) : 1, rules: v2Rules({ flow: 'none', over: { gCap: Infinity } }) }, { gear: g, weapon: r.st.weapon }); n++; downs += x.downs; if (x.result === 'win') { w++; secs.push(x.secs); } } });
    rows2.push([name, lab, pct(w / n), f0(med(secs)), f2(downs / n)]);
  }
  void fastRuns;
  T(['上限', '組', '勝率', '中位秒數', '倒下／場'], rows2);
}

({ main, variants, std, caps })[cmd]?.() ?? console.error('用法：loot-term.mjs <main|variants|std|caps>');
