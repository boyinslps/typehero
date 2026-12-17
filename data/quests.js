/* 主線任務的資料欄位（文字、獎勵、目標）。要讀存檔的判斷（test／hold／prog）留在 nw-data.js 的 MAIN_FN，以 id 對上；
   解鎖任務（unlock）由 nw-data.js 的 unlockQuest 依這一列產生。 */
/* 章名：第 4 章（海岸與火山）還沒做，3-0u 的 ch 先指到它（已存在的任務 id 一律不改） */
export const CHAPTERS = { 1: '新芽草原', 2: '迷霧森林', 3: '獵人的試煉', 4: '海岸與火山' };

/* 教學大樓三堂課（NW.tut 的 key） */
export const TUT_LESSONS = [['dodge', '閃避'], ['defend', '防禦'], ['attack', '打字']];

export const MAIN_QUEST_ROWS = [
  { id: '1-0', ch: 1, t: '選擇你的初心武器', hint: '在「裝備與造型」選一把武器', reward: { items: { potion: 3 } }, rewardText: '回復藥 ×3' },
  { id: '1-0a', ch: 1, soft: true, building: 'academy', t: '到教學大樓學會三堂課', hint: '村莊西邊的教學大樓：閃避、防禦、打字各一堂，跟著黃色箭頭走', rewardText: '字元 ×100', reward: { coins: 100 } },
  { id: '1-1', ch: 1, target: { mk: 'frog', star: 1 }, t: '討伐泡泡蛙（草原 ★1）', hint: '到委託板，選草原的泡泡蛙', rewardText: '獵人經驗 +30', reward: { hrExp: 30 } },
  { id: '1-1u', unlock: 'forge', lv: 3, stage: '2b', ch: 1 },
  /* 2b 鐵匠鋪開張才會出現（hold）。soft：不擋 1-7，想先打 ★5 也行。獎勵字元不給強化石（2b 沒有強化石，SPEC §3.11） */
  { id: '1-5', ch: 1, soft: true, building: 'forge', t: '打造任何一件裝備', hint: '市集的鐵匠鋪：選一張圖紙、材料夠就能做。跟著黃色箭頭走', rewardText: '字元 ×60', reward: { coins: 60 } },
  { id: '1-2', ch: 1, target: { mk: 'coo', star: 1 }, t: '討伐咕咕鳥（草原 ★1）', hint: '到委託板，選草原的咕咕鳥', rewardText: '獵人經驗 +30', reward: { hrExp: 30 } },
  { id: '1-2u', unlock: 'shop', lv: 4, stage: '3s', ch: 1 },
  /* early：它前面有「讓鐵匠鋪（Lv3）／商店（Lv4）開張」這種要等級的任務。以前 1-3 排在它們後面又不是 soft，
   等級沒到時計數滿了也不算（checkQuests 在擋路任務就 break）、畫面也看不到進度（mainBody 只列到第一個擋路的任務）。不用 soft：委託板挑目標（nw-board-rot.js goalCards）也看 soft，會讓目標跳過 1-3，學生就覺得「閃避、防禦做完了沒稱號、主線卡住」 */
  { id: '1-3', ch: 1, early: true, t: '閃避 5 次、防禦 5 次', hint: '魔物出招的時候，左右 Ctrl 換線閃避、Alt 舉盾防禦，各試 5 次就好，不用一定成功', rewardText: '稱號詞條「見習」', reward: {} },
  {
    id: '1-4',
    ch: 1,
    target: { rk: 'grass', star: 3 },
    t: '討伐草原任何 ★3 的魔物',
    hint: '先打過 ★1、★2 才會開放 ★3',
    rewardText: '另外三把初心武器的圖紙',
    reward: { bp: ['bp_staff', 'bp_bow', 'bp_dagger', 'bp_crossbow'], gear: [{ starter: 'others', c: 'gray' }] }
  },
  { id: '1-6', ch: 1, soft: true, building: 'forge', t: '把一件裝備強化到 +1', hint: '鐵匠鋪的「強化」分頁：選一件裝備，按強化。一定會成功', rewardText: '字元 ×100', reward: { coins: 100 } },
  { id: '1-7', ch: 1, target: { rk: 'grass', star: 5 }, t: '討伐草原任何 ★5 的魔物', hint: '打倒 ★5 就會開放迷霧森林', rewardText: '開放迷霧森林', reward: { gear: [{ starter: 'self', c: 'green' }] } },
  /* 第 2、3 章（docs/SPEC-QUESTS-ELITE.md §1.2）。解鎖任務對應的段沒開就 hold；新增的任務用「森林、藍裝、強化、菁英」等已開放的內容。
   ELITE_ON 關著時，需要菁英的 2-6、3-4 也 hold（不然 3-4 是章末、會永遠擋住）。 */
  { id: '2-0u', unlock: 'rank', lv: 7, stage: '2a', ch: 2 },
  { id: '2-1', ch: 2, target: { rk: 'forest', star: 1 }, t: '走進迷霧森林', hint: '打倒草原 ★5 之後，委託板會多出迷霧森林的單子。選有 📌 的那張', rewardText: '獵人經驗 +40', reward: { hrExp: 40 } },
  {
    id: '2-2',
    ch: 2,
    target: { rk: 'forest', mk: 'wolf', star: 2 },
    t: '打倒炎牙狼（森林 ★2）',
    hint: '炎牙狼住在迷霧森林，生氣以後會變得很快。選有 📌 的那張',
    rewardText: '炎狼皮甲圖紙',
    reward: { bp: ['bp_wolf_mail'], dupCoins: true, gear: [{ k: 'wolf_mail', c: 'blue' }] }
  },
  { id: '2-1u', unlock: 'rooms', lv: 1, stage: '3a', ch: 2 },   // 老師 2026-12-16：酒館不鎖等級，這條一到就完成
  { id: '2-3', ch: 2, soft: true, building: 'forge', t: '做出一件藍色裝備', hint: '藍色裝備要用炎牙和狼毛，到鐵匠鋪看看哪張圖紙做得出來。跟著黃色箭頭走', rewardText: '炎牙 ×2', reward: { mats: { wolf_fang: 2 } } },
  { id: '2-5', ch: 2, soft: true, building: 'shop', t: '到商店買一次材料', hint: '市集的商店，用字元買材料。跟著黃色箭頭走', rewardText: '獵人經驗 +20', reward: { hrExp: 20 } },
  { id: '2-6', ch: 2, soft: true, building: 'board', t: '打倒一隻 👑 菁英魔物', hint: '菁英魔物有時候會出現在委託板上。沒看到的話，打贏幾場看看！', rewardText: '稱號詞條「菁英獵人」', reward: { word: 'elite1' } },
  { id: '2-3u', unlock: 'armor', lv: 10, stage: '3b', ch: 2 },
  { id: '2-8', ch: 2, target: { rk: 'forest', star: 5 }, t: '打倒森林任何 ★5 的魔物', hint: '森林的星要一顆一顆往上打，每天最多開 2 顆新的星', rewardText: '獵人經驗 +60、稱號詞條「迷霧行者」', reward: { hrExp: 60, word: 'mist' } },
  { id: '3-1', ch: 3, soft: true, building: 'forge', t: '把一件裝備強化到 +5', hint: '鐵匠鋪的「強化」分頁，一次加 1。強化一定會成功', rewardText: '字元 ×100', reward: { coins: 100 } },
  {
    id: '3-2',
    ch: 3,
    target: { rk: 'forest', mk: 'wolf', star: 5 },
    t: '打倒最強的炎牙狼（森林 ★5）',
    hint: '要先打過森林 ★4。裝備穿好、強化過再去',
    rewardText: '炎牙刀圖紙',
    reward: { bp: ['bp_flame_dagger'], dupCoins: true, gear: [{ k: 'flame_dagger', c: 'blue' }] }
  },
  /* 規格原本是五格全綠。quest-route.mjs 重算：到第 14 節只有 0～14% 的人做得到（綠色圖紙要靠掉落，收不齊），所以改成三格 */
  { id: '3-3', ch: 3, soft: true, t: '三格穿上綠色以上的裝備', hint: '武器、頭盔、盔甲、護手、護腳裡，有三格是綠色或藍色就算', rewardText: '獵人經驗 +60', reward: { hrExp: 60 } },
  { id: '3-5', ch: 3, soft: true, t: '4 種初心武器各打贏一場', hint: '法杖、長弓、雙刀、連弩都用過。要換武器的話，到背包的裝備格點一下', rewardText: '獵人經驗 +40', reward: { hrExp: 40 } },
  { id: '3-4', ch: 3, t: '打倒 3 隻 👑 菁英魔物', hint: '菁英魔物每週最多拿 3 次獎勵。打贏的越多，牠們會越強', rewardText: '稱號詞條「菁英剋星」、綠色材料 ×1（自己選）', reward: { word: 'elite3', pickGreen: 1 } },
  { id: '3-0u', unlock: 'star', lv: 12, stage: '5', ch: 4 }
];

export const TESTER_MISSION_ROWS = [
  { id: 'm_dodge', icon: '💨', t: '閃避測試員', how: '打贏咕咕鳥', coins: 20 },
  { id: 'm_defend', icon: '🛡', t: '防禦測試員', how: '打贏泡泡蛙', coins: 20 },
  { id: 'm_attack', icon: '⌨', t: '攻擊測試員', how: '打贏跳跳菇', coins: 20 },
  { id: 'm_school', icon: '🏫', t: '教學大樓畢業', how: '完成教學大樓的三堂課', coins: 30 },
  { id: 'm_fb', icon: '📝', t: '評論家', how: '寫 3 份測試回饋', coins: 40 },
  { id: 'm_bug1', icon: '🐛', t: '除蟲員', how: '回報 1 個問題（老師確認才算）', coins: 20 },
  { id: 'm_bug5', icon: '🐞', t: '蟲蟲剋星', how: '回報 5 個問題（老師確認才算）', coins: 60 }
];
