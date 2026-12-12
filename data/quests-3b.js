/* 第 4 章「海岸與火山」的主線（SPEC-QUESTS-ELITE §1.2 把原本的第 3 章往後挪成第 4 章；id 4-N 還沒用過）。
   只在第 3b 段開了才加進 MAIN_QUESTS（core/progress/quests.js 照 data/stage-3b.js 的 S3B 判斷），正式站沒開 3b＝一個字都不多。
   文字照 ANNOUNCEMENT-GUIDE：一句不超過 25 字、白話。要讀存檔的判斷（test）寫在 FN_3B，用 id 對上，跟 MAIN_FN 一樣。 */
export const ROWS_3B = [
  { id: '4-1', ch: 4, target: { rk: 'coast', star: 1 }, t: '走進珊瑚海岸', hint: '打倒森林 ★5 之後，委託板會多出珊瑚海岸。選有 📌 的那張', rewardText: '獵人經驗 +60', reward: { hrExp: 60 } },
  { id: '4-2', ch: 4, target: { rk: 'coast', mk: 'ink', star: 3 }, t: '打倒墨鱗龍（海岸 ★3）', hint: '墨鱗龍會噴墨，題目會被蓋住一半。看清楚再打', rewardText: '獵人經驗 +80', reward: { hrExp: 80 } },
  { id: '4-3', ch: 4, target: { rk: 'coast', star: 5 }, t: '打倒海岸任何 ★5 的魔物', hint: '海岸的星要一顆一顆往上打', rewardText: '字元 ×150', reward: { coins: 150 } },
  { id: '4-4', ch: 4, target: { rk: 'volcano', star: 1 }, t: '走進熔岩火山', hint: '打倒森林 ★5 之後，委託板也會多出熔岩火山。選有 📌 的那張', rewardText: '獵人經驗 +80', reward: { hrExp: 80 } },
  { id: '4-5', ch: 4, target: { rk: 'volcano', star: 5 }, t: '打倒火山任何 ★5 的魔物', hint: '火山很熱，先把裝備強化好再去', rewardText: '獵人經驗 +120', reward: { hrExp: 120 } }
];
export const FN_3B = {
  '4-1': { test: nw => (nw.zone.coast || 0) >= 1 },
  '4-2': { test: nw => [3, 4, 5].some(k => (nw.fastMk || {})['ink:' + k] > 0) },
  '4-3': { test: nw => (nw.zone.coast || 0) >= 5 },
  '4-4': { test: nw => (nw.zone.volcano || 0) >= 1 },
  '4-5': { test: nw => (nw.zone.volcano || 0) >= 5 }
};
