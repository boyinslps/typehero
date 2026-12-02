/* 主線第 2、3 章的時間估計（docs/SPEC-QUESTS-ELITE.md §1.4、§6.2）：用 bal2b-term.mjs 的代理人（284 個真實速度）＋「照主線做」的策略（--route：
   目標單跟著主線、先存藍裝、流派與四種武器輪著用、商店買一次、菁英照 elite.mjs 的勝率），印每個任務「第幾節完成」。
   一節＝新世界 15 分鐘（--budget 15），所以「第 N 節」＝累計 ≤ 15N 分鐘。
   用法：node tools/nw-sim/quest-route.mjs [--reps 3] [--sessions 14]（其餘參數原樣交給 bal2b-term.mjs）
   速度組對照規格：極慢≤4、慢 5～8（≈P25 的 7）、中 9～17（≈P50 的 11）、快 ≥18（≈P90 的 25.7）。 */
const extra = process.argv.slice(2);
const base = ['--route', '--rules', 'v2', '--budget', '15', '--floor', '1', '--flow', 'pick', '--progress', '--stars-per-day', '2', '--reward', 'v23', '--spend', 'craft', '--policy', 'goal'];
process.argv = [process.argv[0], process.argv[1], ...base.filter((x, i) => !(x.startsWith('--') && extra.includes(x)) && !(i > 0 && base[i - 1].startsWith('--') && extra.includes(base[i - 1]))), ...extra];
await import('./bal2b-term.mjs');
