/* 比對轉接前後：舊檔出口名單必須完全相同；函式用 toString() 逐字比對，值用 JSON 比對。
   用法：node tools/unit/_export-compare.mjs <before.json> <after.json>
   before／after 由「import 每個舊檔、記下 Object.keys 與每個值」產生（見 docs 或 D 包回報）。
   預期有差異的函式（只加了 now／clock 預設參數，輸出不變）列在 EXPECT_DIFF，其他有差就失敗。 */
import fs from 'node:fs';
/* 函式本體裡只多了 `// @ts-ignore` 註解行（讓 tsc 放行原本就有的寫法）不算差異 */
const noTs = s => s.split('\n').filter(l => !/^\s*\/\/ @ts-ignore/.test(l)).join('\n');
const [a, b] = process.argv.slice(2).map(f => JSON.parse(fs.readFileSync(f, 'utf8')));
const EXPECT_DIFF = new Set(['nw-data.js:newGearId', 'nw-data.js:doCraft', 'nw-data.js:giveGear', 'nw-data.js:unlockTarget', 'teacher/rank-calc.js:updateBoards']);
let bad = 0, total = 0, same = 0, exp = 0;
for (const m of Object.keys(a)) {
  const ka = Object.keys(a[m]), kb = Object.keys(b[m] || {});
  if (ka.join() !== kb.join()) { console.log('名單不同', m, ka.filter(k => !kb.includes(k)), kb.filter(k => !ka.includes(k))); bad++; }
  for (const k of ka) {
    total++;
    const x = a[m][k], y = (b[m] || {})[k];
    if (!y) { bad++; continue; }
    const eq = x.t === y.t && (x.t === 'fn' ? noTs(x.s) === noTs(y.s) && x.len === y.len : x.j === y.j);
    if (eq) same++;
    else if (EXPECT_DIFF.has(m + ':' + k)) { exp++; console.log('預期差異（加了預設參數）：', m, k); }
    else { bad++; console.log('不同：', m, k); }
  }
}
console.log(`出口共 ${total} 個：逐字相同 ${same}、預期差異 ${exp}、非預期 ${bad}`);
process.exit(bad ? 1 : 0);
