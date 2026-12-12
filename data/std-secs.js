/* 各區域、各魔物的標準時間與最快討伐下限（秒）。改血量、攻擊表、裝備數值後要用 tools/nw-sim/curves.mjs 重算。 */
/* 標準時間（秒）：中位學生（11 字/分）、沒裝備、一般打法的「打贏時間中位數」（逐場模擬，SPEC-BALANCE-V2 v2.2 §2.2；解析模型低估慢手，所以比 v2.1 的表長 25～35%）。
   「比標準快」才有 ⚡。改了血量、攻擊表、裝備數值要用 tools/nw-sim 的 curves.mjs v2mc 重算。★1～★5 */
import { S3B, STD_SECS_3B, FASTEST_FLOOR_3B } from './stage-3b.js'; export const STD_SECS = {
  'grass:coo': [129, 148, 171, 170, 203], 'grass:frog': [147, 171, 196, 203, 245], 'grass:shroom': [139, 168, 197, 205, 244],
  'forest:shroom': [218, 234, 242, 260, 299], 'forest:coo': [178, 205, 214, 238, 267], 'forest:wolf': [231, 250, 271, 275, 320]
};

/* 最快討伐的「合理下限」（秒）：最快手速（70 字/分、全對、練熟）穿最強裝備（藍色炎牙刀 +5 ×1.32 加綠全身 +5）在 ★1 的最快秒數 ×0.8（2b-1，tools/nw-sim/gear.mjs G7；沒穿裝備算出來是 13／12／13／17，取較小的，才不會把穿裝備的人誤標 ⚠），
   星級越高魔物越硬，所以每個星級都能用。比這還快的分數，教師頁標 ⚠（SPEC §4.2b）。
   進步獎超過 IMPROVE_SANE_MAX（%）也標 ⚠。 */
export const FASTEST_FLOOR = { coo: 9, frog: 12, shroom: 12, wolf: 14 }; if (S3B) { Object.assign(STD_SECS, STD_SECS_3B); Object.assign(FASTEST_FLOOR, FASTEST_FLOOR_3B); }   // 第 3b 段開了才攤進去
