/* 第 3b 段（珊瑚海岸、熔岩火山）的數字：標準秒數、最快下限、各手速勝率。
   為什麼另外一支：新區域只在「3b 開了」才攤進 MONSTERS／REGIONS（data/stage-3b.js 的 S3B），
   所以要先在載入前假裝 localhost 開了 3b，再 import 遊戲資料；其他模擬器不受影響、黃金輸出不變。
     node tools/nw-sim/stage-3b.mjs            全部（約 1 分鐘）
     node tools/nw-sim/stage-3b.mjs --n 80     少一點場次（快，數字會抖）
   定義照舊：STD＝v2McStd（11 字/分、97%、沒裝備、四種武器、中位）；下限＝gear.mjs G7（70 字/分全對、最強裝備、★1 最快 ×0.8）。 */
globalThis.location = { hostname: 'localhost' }; globalThis.window = globalThis;
const { OPEN_STAGES } = await import('../../config/flags.js');
globalThis.__NW_STAGES__ = [...OPEN_STAGES, '3b'];
const { simulate, DEFAULT_ASSUME } = await import('./sim.mjs');
const { v2Rules } = await import('./rules-v2.mjs');
const { REGIONS, STD_SECS, slotValue } = await import('../../nw-data.js');

const args = process.argv.slice(2), N = +(args[args.indexOf('--n') + 1] || 200) || 200;
const W = ['staff', 'bow', 'dagger', 'crossbow'], A0 = { ...DEFAULT_ASSUME, attendDodge: 0.11, attendDef: 0.73, cpmFloor: 0.3, sigmaB: 0.2 };
const CN = ['gray', 'green', 'blue'];
const gearOf = (c, p, w) => ({ atk: slotValue('weapon', CN[w ? w.c : c], w ? w.p : p), elem: (w && w.elem) || null, hp: slotValue('helm', CN[c], p), cut: slotValue('armor', CN[c], p), shield: slotValue('gloves', CN[c], p), warn: slotValue('boots', CN[c], p) });
const G = { none: {}, green5: gearOf(1, 5), max: gearOf(1, 5, { c: 2, p: 5, elem: 'fire' }) };
const run = (p, mk, rk, st, seed, gear, cap) => simulate(p, mk, rk, st, 0.5, seed, { ...A0, rules: v2Rules({ over: cap ? { cap } : {} }) }, gear && gear.atk ? { gear } : {});
const pairs = ['coast', 'volcano'].flatMap(rk => REGIONS[rk].mons.map(mk => [rk, mk]));

/* 標準秒數 */
const std = {};
for (const [rk, mk] of pairs) std[rk + ':' + mk] = [1, 2, 3, 4, 5].map(st => { const t = [];
  for (const [wi, weapon] of W.entries()) for (let k = 0; k < N / 4; k++) { const r = run({ wpm: 11, acc: 97, weapon }, mk, rk, st, st * 7919 + wi * 104729 + k * 13 + 5, null, 3000); if (r.result === 'win') t.push(r.secs); }
  t.sort((a, b) => a - b); return Math.round(t[Math.floor(t.length / 2)] || 0); });

/* 最快下限：最強裝備（藍火 +5 武器＋綠 +5 全身）或綠 +5 全身，取對這隻比較強的；★1 最快 ×0.8 */
const floor = {};
for (const [rk, mk] of pairs) { if (floor[mk] !== undefined && !['ink', 'octo', 'lava', 'crab'].includes(mk)) continue; let min = 1e9;
  for (const g of [G.max, G.green5]) for (const tier of ['A', 'B', 'C', 'D']) for (let k = 0; k < 75; k++) { const r = simulate({ wpm: 70, acc: 100, tier, weapon: 'bow' }, mk, rk, 1, 1, 5000 + k, { ...DEFAULT_ASSUME }, { gear: g }); if (r.result === 'win') min = Math.min(min, r.secs); }
  floor[mk] = Math.min(floor[mk] ?? 1e9, Math.floor(min * 0.8)); }

/* 勝率（600 秒逃走；倒下 3 次輸）：慢 6、中 11、快 19 字/分 × 沒裝備／綠 +5 全身；跟森林炎牙狼 ★5 比 */
const P = [['慢', 6, 95], ['中', 11, 97], ['快', 19, 98]];
const winRate = (rk, mk, st, wpm, acc, gear) => { let w = 0, s = []; for (let k = 0; k < N; k++) { const r = run({ wpm, acc, weapon: W[k % 4] }, mk, rk, st, 900 + k * 31 + st, gear); if (r.result === 'win') { w++; s.push(r.secs); } }
  s.sort((a, b) => a - b); return `${Math.round(w / N * 100)}%/${Math.round(s[Math.floor(s.length / 2)] || 0)}s`; };
console.log(`# 第 3b 段數字（N=${N}）\n`);
console.log('## 標準秒數 STD_SECS_3B（★1～★5）'); for (const k in std) console.log(`  '${k}': [${std[k].join(', ')}],`);
console.log(`  （對照）森林：${JSON.stringify(STD_SECS['forest:wolf'])}（炎牙狼）`);
console.log('\n## 最快下限 FASTEST_FLOOR_3B'); console.log('  ' + JSON.stringify(Object.fromEntries(Object.entries(floor).filter(([k]) => ['ink', 'octo', 'lava', 'crab'].includes(k)))));
console.log('\n## 勝率／打贏秒數中位（600 秒逃走）');
const rows = [['forest', 'wolf', 5], ...pairs.flatMap(([rk, mk]) => [[rk, mk, 1], [rk, mk, 3], [rk, mk, 5]])];
console.log('| 魔物 | ' + P.flatMap(([n]) => [`${n}・沒裝備`, `${n}・綠+5`]).join(' | ') + ' |'); console.log('|---|' + P.flatMap(() => ['---', '---']).join('|') + '|');
for (const [rk, mk, st] of rows) console.log(`| ${rk}:${mk} ★${st} | ` + P.flatMap(([, wpm, acc]) => [winRate(rk, mk, st, wpm, acc, null), winRate(rk, mk, st, wpm, acc, G.green5)]).join(' | ') + ' |');
