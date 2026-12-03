/* 榮譽碑與可疑偵測的門檻。 */
/* ── 每場紀錄與可疑偵測（2b-9，docs/SPEC-STAGE2.md §2.5、§2.6）──
   戰鬥結束時 nw-battle.js 算好每題摘要 q:[[字數, 按鍵, 毫秒, 打對幾字], …]；這裡用同一套函式判斷「可疑」，
   老師端彙總（2a 的 teacher/rank-calc.js）重算也用它，學生改了自己的程式照樣在老師那邊被抓到。
   標記只是請老師看一眼：不扣獎勵、不罰，學生看不到「可疑」這個詞。 */
export const RANK_MIN_ACC = 0.9;            // 合格場次的正確率下限（SPEC §2.4）；結算的 lvAcc 也用它
export const SUS = { keysRatio: 1.5, keysMinCor: 20, qFastCps: 5, qFastMinChars: 3, cpmSane: 130, jumpMul: 3, jumpNeed: 5, qMax: 120 };
export const SUS_WHY = { keys: '按鍵太少', fast: '太快', sum: '數字對不起來', jump: '進步太跳' };
