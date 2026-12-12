/* 詞條（藍色起）：目錄、數值範圍、預算檢查。數字都是「起點」，等老師看過再定。
   用法：node tools/nw-sim/loot-affix.mjs budget | gear
   乘區規則見 docs/research/FORMULAS-BALANCE.md「乘區」：爆擊、增傷、持續傷害各自一區，區與區相乘 */
import { ttk, hpFor, gRef, zoneMul, ZONES0, hurtRate, surviveSecs, monHp, TSTAR } from './loot-formula.mjs';
import { regionLv, BAL } from '../../nw-data.js';
import { QMUL, ROLL, baseW, armorVal, ARMOR_SLOTS, buildItems, SETS, uOf, CAPS } from './loot-data.mjs';

export const BASE_CRIT_M = 1.5;                       // 爆擊基礎倍率（起點）；「會心傷害」詞條加在這個上面
export const TIER_MUL = { T1: 1, T2: 1.25, T3: 1.5 };  // 草原 T1、森林 T2、第 3 區起 T3（數字範圍 ×，起點）
export const AFFIX_COUNT = { 0: 0, 1: 0, 2: 1, 3: 2, 4: 3 };   // 灰、綠 0；藍 1；紫 2；橙 3（PoE2／Last Epoch 的魔法 1～2、稀有 3～4 的縮小版）

/* kind：off＝進攻乘區；def＝防守；範圍是 T1 的 [最低, 最高]，T2／T3 乘 TIER_MUL。slots＝可以出現的欄位 */
export const AFFIXES = [
  { id: 'critRate', name: '會心',     zone: 'crit.p', unit: '%',   range: [4, 8],    slots: ['weapon', 'gloves'], note: '打出會心一擊的機率' },
  { id: 'critDmg',  name: '會心力道', zone: 'crit.m', unit: '%',   range: [15, 30],  slots: ['weapon', 'helm'],   note: '會心一擊多打幾成（基礎 ×1.5 再加上去）；沒有「會心」就沒用，所以不和會心搶同一件' },
  { id: 'up',       name: '破甲',     zone: 'up',     unit: '%',   range: [3, 5],    slots: ['weapon', 'gloves'], note: '全部攻擊多打幾成（增傷區，加起來再乘）' },
  { id: 'burn',     name: '灼燒',     zone: 'dot',    unit: '%',   range: [2, 4],    slots: ['weapon'],           note: '每秒再多扣「打字傷害速率」的幾成，不吃連擊（持續傷害）' },
  { id: 'hpPct',    name: '強健',     zone: 'hp',     unit: '%',   range: [3, 6],    slots: ['helm', 'armor'],    note: '最大生命多幾成' },
  { id: 'cutPlus',  name: '硬皮',     zone: 'cut',    unit: '%',   range: [1.5, 3],  slots: ['armor'],            note: '受傷再少幾成（和盔甲的受傷少相加，總共不超過上限 35%）' },
  { id: 'regen',    name: '回氣',     zone: 'regen',  unit: '血/秒', range: [0.02, 0.05], slots: ['helm', 'armor'], note: '每秒回血（站著不動也回，連續算，所以要很小；承受速率約 0.5 血/秒）' },
  { id: 'guardT',   name: '穩盾',     zone: 'guard',  unit: '秒',  range: [0.1, 0.2], slots: ['gloves'],           note: '舉盾再多撐幾秒（跟護手本體的數字相加）' },
  { id: 'warnT',    name: '預感',     zone: 'warn',   unit: '秒',  range: [0.1, 0.2], slots: ['boots'],            note: '紅線再早幾秒出現（跟護腳本體的數字相加）' }
];

/* 一組穿搭 → 乘區。picks：[{id, v}]（v 已含 TIER_MUL 的實際值，百分比用 % 數字） */
export function zonesOf(picks, pCrit0 = 0) {
  const z = { crit: null, up: [], vuln: 1, dot: 0 }; let p = pCrit0, m = BASE_CRIT_M, hp = 0, cut = 0, regen = 0, guard = 0, warn = 0;
  for (const { id, v } of picks) {
    if (id === 'critRate') p += v / 100; else if (id === 'critDmg') m += v / 100; else if (id === 'up') z.up.push(v / 100);
    else if (id === 'burn') z.dotPct = (z.dotPct || 0) + v / 100; else if (id === 'hpPct') hp += v / 100; else if (id === 'cutPlus') cut += v / 100;
    else if (id === 'regen') regen += v; else if (id === 'guardT') guard += v; else if (id === 'warnT') warn += v;
  }
  if (p > 0) z.crit = { p: Math.min(p, CRIT_CAP), m };
  return { z, hp, cut, regen, guard, warn };
}
export const CRIT_CAP = 0.5;   // 會心率上限（起點）：不然爆擊變成必定發生，變異會消失、期望值卻很高

/* 進攻詞條對「打贏時間」的影響：用 ttk 算（持續傷害換成「打字速率的幾成」） */
export function offenseEffect(picks, o) {
  const { z } = zonesOf(picks);
  const base = ttk({ ...o, T0: 0 }), r = base ? o.hp / base : 0;   // 先用無詞條的有效速率換算 dot
  const dot = (z.dotPct || 0) * r, zones = { crit: z.crit, up: z.up, vuln: 1, dot };
  const t = ttk({ ...o, zones, T0: 0 });
  return { zoneMul: zoneMul(zones), ttkRatio: t / base, dpsGain: base / t - 1 };
}

const pct = x => (x * 100).toFixed(1) + '%';
function budget() {
  const o = { wpm: 11, hp: monHp(regionLv('forest', 5), 1), g: gRef(10, 5), weapon: 'staff', lv: regionLv('forest', 5), star: 5 };
  const T = TIER_MUL.T2, at = (id, f) => { const a = AFFIXES.find(x => x.id === id); return +(a.range[0] + (a.range[1] - a.range[0]) * f).toFixed(2) * T; };
  const pk = (id, f) => ({ id, v: at(id, f) });
  console.log('## 單一詞條（森林 T2、最高值；11 字/分、森林★5、預期裝備）對打贏時間的影響');
  console.log('| 詞條 | T2 範圍 | 單獨最高值：DPS 增加 |\n|---|---|---|');
  for (const a of AFFIXES.filter(x => ['crit.p', 'crit.m', 'up', 'dot'].includes(x.zone))) {
    const picks = a.id === 'critDmg' ? [pk('critRate', 1), pk('critDmg', 1)] : [pk(a.id, 1)];
    const base = a.id === 'critDmg' ? offenseEffect([pk('critRate', 1)], o).dpsGain : 0;
    const e = offenseEffect(picks, o);
    console.log(`| ${a.name}（${a.id}） | ${(a.range[0] * T).toFixed(2)}～${(a.range[1] * T).toFixed(2)}${a.unit} | ${pct(e.dpsGain - base)}${a.id === 'critDmg' ? '（在已有會心最高值上再加）' : ''} |`);
  }
  console.log('\n## 穿搭情境（全身最多的進攻詞條）');
  console.log('| 情境 | 進攻詞條 | 總乘區 | DPS 增加 | 打贏秒（無詞條 → 有詞條） |\n|---|---|---|---|---|');
  const S = {
    '一般（武器藍 1 條）': [pk('up', .5)],
    '中位（武器紫 2＋護手藍 1，中間值）': [pk('critRate', .5), pk('up', .5), pk('critRate', .5)],
    '用心（武器橙 3＋護手紫 2＋頭盔藍 1，中間值）': [pk('critRate', .5), pk('critDmg', .5), pk('burn', .5), pk('critRate', .5), pk('up', .5), pk('critDmg', .5)],
    '極限（武器橙 3、護手橙 3、頭盔橙 3，全部最高值）': [pk('critRate', 1), pk('critDmg', 1), pk('burn', 1), pk('critRate', 1), pk('up', 1), pk('critDmg', 1), pk('critRate', 1), pk('up', 1)]
  };
  const t0 = ttk({ ...o, T0: 0 });
  for (const [k, picks] of Object.entries(S)) { const e = offenseEffect(picks, o); console.log(`| ${k} | ${picks.length} 條 | ×${e.zoneMul.toFixed(2)} | ${pct(e.dpsGain)} | ${t0.toFixed(0)} → ${(t0 * e.ttkRatio).toFixed(0)} |`); }
  console.log('\n## 防守詞條（森林★5、沒盔甲基底）');
  const lv = regionLv('forest', 5), base = surviveSecs({ lv });
  console.log(`無詞條：撐住 ${base.toFixed(0)} 秒、承受 ${hurtRate(lv).toFixed(2)} 血/秒`);
  const hpMax = 100 * (1 + .06 * T), cutMax = .03 * T, rgMax = .05 * T;
  console.log(`強健最高 +${pct(.06 * T)} 生命 → 撐住 ${surviveSecs({ lv, hpBonus: 100 * .06 * T }).toFixed(0)} 秒；硬皮最高 −${pct(cutMax)} 受傷 → ${surviveSecs({ lv, cut: cutMax }).toFixed(0)} 秒；回氣最高 ${rgMax.toFixed(2)} 血/秒 → ${surviveSecs({ lv, regen: rgMax }).toFixed(0)} 秒`);
  const full = surviveSecs({ lv, hpBonus: 100 * .06 * T * 2, cut: cutMax * 1 + .0, regen: rgMax * 2 });
  console.log(`極限全防守（強健×2、硬皮、回氣×2 全最高）→ 撐住 ${full.toFixed(0)} 秒（+${pct(full / base - 1)}）`);
}

/* 數值表：每個區域×星級×欄位×品質（+0、最低～最高）；防具用 lin 公式與上限 */
function gear() {
  const REG = [['草原', 0, 'grass'], ['森林', 5, 'forest'], ['第3區（設計）', 10, null]];
  const QN = ['灰', '綠', '藍', '紫', '橙'];
  const units = { weapon: '攻擊', helm: '生命＋', armor: '受傷少', gloves: '舉盾＋秒', boots: '紅線早＋秒' };
  const fmt = (slot, u) => { const v = armorVal(slot, u, 'lin'); return slot === 'weapon' ? Math.round(100 * u) : slot === 'helm' ? Math.round(v) : slot === 'armor' ? Math.min(CAPS.cut, v) * 100 : v; };
  const f1 = (slot, u) => { const v = fmt(slot, u); return slot === 'armor' ? v.toFixed(1) + '%' : slot === 'weapon' || slot === 'helm' ? String(v) : v.toFixed(2); };
  for (const [name, gb] of REG) for (const star of [1, 5]) {
    const lv = gb + star;
    console.log(`\n### ${name} ★${star}（裝備等級 ${lv}，基礎 ${baseW(lv)}）　+0，最低～最高`);
    console.log('| 欄位 | ' + QN.join(' | ') + ' |\n|---|' + QN.map(() => '---').join('|') + '|');
    for (const slot of ['weapon', ...ARMOR_SLOTS]) console.log(`| ${units[slot]} | ` + QN.map((_, q) => `${f1(slot, uOf(lv, q, 0))}～${f1(slot, uOf(lv, q, 100))}`).join(' | ') + ' |');
  }
}
if (process.argv[1] && process.argv[1].endsWith('loot-affix.mjs')) { const f = { budget, gear }[process.argv[2]]; if (f) f(); else console.log('用法：budget | gear'); }
