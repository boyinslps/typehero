/* 萬用強化石（老師 2026-12-16：商店買得到、分解高一階的多掉一顆低一階的；強化還是要刷同一隻）要不要做、數字怎麼定的對照表。
   用法：node tools/nw-sim/loot-ust.mjs [--reps 3]。每一列是一組設定，對照「沒有石頭」那一列：+1／+5 第幾節做到、強化總級數、花掉的字元、石頭佔強化材料幾成。
   石頭的規則（跟遊戲 core/gear/up-mat.js 一樣）：同色以上的石頭；那隻魔物的裝備最多補一半（無條件捨去），+5 那一級（稀有一點的材料）不能補；沒有魔物的裝備整份都能用。 */
import { readFileSync, existsSync } from 'node:fs';
import { runAll, groupOf, GROUPS, quantile as q } from './loot-agent.mjs';
import { applySet } from './loot-cli.mjs';

const args = process.argv.slice(2);
const HP_FILE = new URL('./loot-hp.json', import.meta.url);
const base = (extra = {}) => { const o = applySet(args, { ...extra }); if (!o.hpMul && existsSync(HP_FILE)) { const hp = JSON.parse(readFileSync(HP_FILE, 'utf8')).hp; o.hpMul = (rk, mk, star) => hp[rk + star] ?? 1; } return o; };
const f0 = x => Number.isFinite(x) ? Math.round(x) : '--', pct = x => Number.isFinite(x) ? Math.round(x * 100) + '%' : '--';
const evAt = (rs, k) => { const a = rs.map(r => r.S.ev[k]).filter(v => v !== undefined); return `${pct(a.length / rs.length)}・${f0(q(a, .5))}`; };
const lv = r => Object.values(r.eq || r.S.eq).reduce((a, it) => a + (it ? it.p : 0), 0);

const VARIANTS = [
  ['沒有石頭（現在）', null],
  ['只有分解（每件 1 顆）', { cap: 0.5, dism: 1 }],
  ['分解＋商店 灰 60×1', { cap: 0.5, dism: 1, shop: [[60, 1]], keep: 60 }],
  ['分解＋商店 灰 60×1、綠 250×1', { cap: 0.5, dism: 1, shop: [[60, 1], [250, 1]], keep: 60 }],
  ['分解＋商店 灰 40×2（太便宜？）', { cap: 0.5, dism: 1, shop: [[40, 2]], keep: 40 }],
  ['補滿（不限一半，對照）', { cap: 1, dism: 1, shop: [[60, 1]], keep: 60 }]
];
console.log('| 設定 | 組 | +1（做到%・中位節） | +5 | 強化總級數（中位） | 字元花掉（中位） | 石頭用掉／買（人均） | 石頭佔強化材料 |');
console.log('|---|---|---|---|---|---|---|---|');
for (const [name, ust] of VARIANTS) {
  const { runs } = runAll(base({ ust }));
  GROUPS.forEach((g, gi) => {
    const rs = runs.filter(r => groupOf(r.st.wpm) === gi); if (!rs.length) return;
    const used = rs.reduce((a, r) => a + r.S.ustUsed, 0), mats = rs.reduce((a, r) => a + r.log.matsOut, 0);
    console.log(`| ${name} | ${g[0]} | ${evAt(rs, 'up1')} | ${evAt(rs, 'up5')} | ${f0(q(rs.map(lv), .5))} | ${f0(q(rs.map(r => r.log.coinsOut), .5))} | ${(used / rs.length).toFixed(1)}／${(rs.reduce((a, r) => a + r.S.ustBought, 0) / rs.length).toFixed(1)} | ${pct(used / Math.max(1, mats))} |`);
  });
}
