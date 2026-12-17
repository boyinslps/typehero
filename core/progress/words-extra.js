/* batch-2 F 新增稱號的解鎖條件（資料列在 data/words-extra.js）：全部看既有存檔欄位，
   老玩家進遊戲下一次 checkWords 就會補發，不用新欄位、不用遷移。 */
/** @type {Record<string, { test: (n: any) => boolean }>} */
export const WORD_FN_EXTRA = {
  expert: { test: n => n.hr >= 15 },
  master: { test: n => n.hr >= 40 },
  wins100: { test: n => n.stat.wins >= 100 },
  dodge100: { test: n => n.stat.dodgeOk >= 100 },
  def100: { test: n => n.stat.defOk >= 100 },
  dex10: { test: n => Object.values(n.dex || {}).some(v => v >= 10) },
  dex50: { test: n => Object.values(n.dex || {}).some(v => v >= 50) },
  perfect10: { test: n => (n.perfect || 0) >= 10 },
  forgeup10: { test: n => ((n.forge && n.forge.ups) || 0) >= 10 },
  elite10: { test: n => ((n.elite && n.elite.won) || 0) >= 10 },
  spend1000: { test: n => ((n.shop && n.shop.spent) || 0) >= 1000 }
};
