/* 支線、每週任務的資料欄位，與菁英魔物參數（docs/SPEC-QUESTS-ELITE.md）。判斷函式（test／on／prog）留在 nw-data.js 的 SIDE_FN／WEEKLY_FN。 */
export const SIDE_KINDS = { collect: '📦 收集', hunt: '⚔ 討伐', challenge: '🎯 挑戰', econ: '🪙 經濟', explore: '🧭 探索' };

/* ── 菁英魔物的參數與名字（docs/SPEC-QUESTS-ELITE.md §4）。數字用 tools/nw-sim/elite.mjs 驗過：不要憑感覺改 ──
   tt＝快的人打一場約幾秒（血量倍率 hm＝clamp(tt／預估秒數, 1, hmMax)）；tmax＝挑底時預估秒數的上限；
   s0＝第一次的攻擊階（加 floor(防具戰力／40)），每階攻擊 +step、贏 +up、輸 −dn（不低於 sm）、最高 smax；
   uMin＝輸了要有在打字（u≥0.6）才算；tries／perDay／perWeek＝一天試幾次、一天、一週最多拿幾次獎勵；pAppear＝每天第一次開板出現的機率 */
export const ELITE = {
  names: { coo: '暴風咕咕鳥', frog: '巨浪泡泡蛙', shroom: '毒霧跳跳菇', wolf: '烈焰炎牙狼' },
  tt: 300, tmax: 450, hmMax: 3, s0: 2, step: 0.5, up: 1, dn: 2, smax: 6, uMin: 0.6, tries: 3, perDay: 1, perWeek: 3, pAppear: 0.6, expMul: 2, matMul: 1.5
};

export const SIDE_QUEST_ROWS = [
  { id: 'sc1', kind: 'collect', stage: '2b', t: '倉庫裡湊滿 6 個「柔軟絨毛」', hint: '咕咕鳥身上有。湊到 6 個就算，之後用掉也沒關係', need: 6, rewardText: '字元 ×40', reward: { coins: 40 } },
  { id: 'sc2', kind: 'collect', stage: '2b', zone: 'forest', t: '倉庫裡湊滿 4 個「炎牙」', hint: '炎牙是藍色的材料，很稀有', need: 4, rewardText: '獵人經驗 +50', reward: { hrExp: 50 } },
  { id: 'sc3', kind: 'collect', stage: '2b', t: '學會 3 張魔物掉的圖紙', hint: '打贏魔物，有機會掉出圖紙。學會就不會用掉', need: 3, rewardText: '稱號詞條「收藏家」', reward: { word: 'collector' } },
  { id: 'sh1', kind: 'hunt', stage: '2b', t: '4 種魔物都打倒過', hint: '圖鑑裡的魔物，每一種都要打倒一次', need: 4, rewardText: '稱號詞條「小小圖鑑家」', reward: { word: 'dex4' } },
  { id: 'sh2', kind: 'hunt', stage: '2b', zone: 'forest', t: '打倒 10 隻炎牙狼', hint: '炎牙狼住在迷霧森林', need: 10, rewardText: '狼毛 ×3', reward: { mats: { wolf_fur: 3 } } },
  { id: 'sh3', kind: 'hunt', stage: '2b', zone: 'forest', t: '在森林打倒 3 種不同的魔物', hint: '迷霧森林裡住著好幾種魔物', need: 3, bits: true, rewardText: '獵人經驗 +40', reward: { hrExp: 40 } },
  { id: 'sx1', kind: 'challenge', stage: '2b', t: '一下都沒被打到，打贏 ★3 以上', hint: '看準紅線，閃開或擋住每一下', need: 1, rewardText: '稱號詞條「無傷」', reward: { word: 'ghost' } },
  { id: 'sx2', kind: 'challenge', stage: '2b', t: '打贏時比自己的最快紀錄還快', hint: '打過的魔物，這次要比以前更快打倒牠', need: 1, rewardText: '獵人經驗 +40', reward: { hrExp: 40 } },
  { id: 'sx3', kind: 'challenge', stage: '2b', t: '一個字都沒打錯，打贏 ★3 以上', hint: '慢一點沒關係，每個字都要打對', need: 1, rewardText: '字元 ×60', reward: { coins: 60 } },
  { id: 'sx4', kind: 'challenge', stage: '2b', t: '用 🛡 守護流、🌿 藤蔓流各打贏一場 ★3 以上', hint: '穿上有打法效果的裝備（還在準備中）。兩種都要試試', need: 2, bits: true, rewardText: '獵人經驗 +40', reward: { hrExp: 40 } },
  { id: 'se1', kind: 'econ', stage: '3s', t: '在商店買 3 次灰色材料', hint: '商店在市集。灰色材料比較便宜', need: 3, rewardText: '獵人經驗 +30', reward: { hrExp: 30 } },
  { id: 'se2', kind: 'econ', stage: '3s', t: '在商店買 1 個綠色材料', hint: '綠色材料比較貴，一天只能買 1 個', need: 1, rewardText: '稱號詞條「精打細算」', reward: { word: 'thrift' } },
  { id: 'se3', kind: 'econ', stage: '2b', t: '做出 3 個不同部位的裝備', hint: '頭盔、盔甲、護手、護腳、武器，是不同的部位', need: 3, rewardText: '字元 ×50', reward: { coins: 50 } },
  { id: 'se4', kind: 'econ', stage: '2b', t: '把一件裝備強化到 +3', hint: '鐵匠鋪的「強化」分頁', need: 3, rewardText: '字元 ×50', reward: { coins: 50 } },
  { id: 'sv1', kind: 'explore', stage: '2b', t: '走進村裡每一棟開張的房子', hint: '門口的名牌亮起來，就可以進去', need: 1, rewardText: '字元 ×30', reward: { coins: 30 } },
  { id: 'sv2', kind: 'explore', stage: '2b', t: '用小地圖傳送一次', hint: '村莊右下角有小地圖，點一棟房子', need: 1, rewardText: '獵人經驗 +20', reward: { hrExp: 20 } },
  { id: 'sv3', kind: 'explore', stage: '2b', t: '打開圖鑑，看看哪隻魔物怕什麼', hint: '背包裡的圖鑑，點一隻魔物', need: 1, rewardText: '獵人經驗 +20', reward: { hrExp: 20 } }
];

export const SIDE_WEEKLY_ROWS = [
  { id: 'w1' },
  { id: 'w2', need: 1 },
  { id: 'w3', need: 2, bits: true },
  { id: 'w4', need: 2, mon: true },
  { id: 'w5', stage: '3s', need: 1 },
  { id: 'w6', stage: '2b', need: 1 },
  { id: 'w7', need: 1 },
  { id: 'w8', elite: true, need: 1 }
];
