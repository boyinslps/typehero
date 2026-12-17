/* 困難模式（batch-1 A，旗標 DIFFICULTY_ON 預設關）：數值只放這裡，程式不寫死倍率。
   調參依據（nw-sim lanes 基準：一般模式同星同級擊殺時間約 stdSecs）：血量 ×1.5 約拉長戰鬥一半，
   傷害 ×1.3 讓失誤更有感但不至於一擊倒地，獎勵 ×1.5 跟血量同比例、不讓困難變成刷經驗捷徑。
   解鎖＝一般模式主線全通關（MAIN_QUESTS 全部 done）；名稱暫代，等老師定稿。 */
export const DIFFICULTIES = {
  normal: { id: 'normal', name: '一般', hpMul: 1, dmgMul: 1, rewardMul: 1 },
  hard: { id: 'hard', name: '困難（暫代）', hpMul: 1.5, dmgMul: 1.3, rewardMul: 1.5 },
};
export const difficultyOf = id => DIFFICULTIES[id] || DIFFICULTIES.normal;
/** @param {string[]} done @param {string[]} mainIds */
export const hardUnlocked = (done, mainIds) => mainIds.length > 0 && mainIds.every(id => (done || []).includes(id));
