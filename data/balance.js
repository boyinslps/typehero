/* 戰鬥與成長的平衡參數（BAL、層級、V2、流派）。公式（monMaxHp、castTime、rewardRatio…）在 nw-data.js；數字要調先用 tools/nw-sim 驗，不憑感覺。 */
export const TIERS = {
  A: { cast: 10, dodge: 2.0, defend: 5.0, castMin: 7, slow: 1.5 },
  B: { cast: 8, dodge: 1.5, defend: 4.0, castMin: 4, slow: 1 },
  C: { cast: 6, dodge: 1.2, defend: 3.5, castMin: 4, slow: 1 },
  D: { cast: 5, dodge: 1.0, defend: 3.0, castMin: 4, slow: 1 }
};

/* 紅線預警秒數（出手前多久出現）。放在這裡：戰鬥與 tools/nw-sim 共用，護腳的預警也是加在這個數字上 */
export const LANE_W = { A: 3.0, B: 2.5, C: 2.2, D: 2.0 };
export const CHANT_MAX = 6;

export const BAL = {
  playerHp: 100,
  perChar: 9,
  hpBase: 440,
  hpPerLv: 20,
  atkBase: 6,
  atkPerLv: 0.9,
  timeLimit: 300,
  castMul: 1.5,
  downRest: 10,
  downMax: 3,
  angryAt: 0.5,
  angryTaken: 1.2,
  minShow: 0.4,
  wrongRatio: 0.5,
  wrongHit: 10,
  quickMul: 0.6,
  chantEvery: 5,
  chantMul: 3,
  sharpShots: 3,
  sharpMul: 2,
  gaugePer: 22,
  flurryMin: 1.2, flurryMax: 3.2, flurrySlope: 0.5,
  magMax: 20,
  arrowMul: 0.5,
  arrowDmg: 7,
  arrowBonusPer: 0.04
};

export const HP_TIER = { A: 0.35, B: 0.5, C: 0.7, D: 1.7 };
export const HP_PLAYERS = { 1: 1, 2: 1.75, 3: 2.4, 4: 3 };

/* ══ 平衡 V2（docs/SPEC-BALANCE-V2.md v2.1）══
   所有 V2 行為都用 v2On() 包起來：沒開的時候（OPEN_STAGES 沒有 '2b' 的時候）戰鬥與結算跟 V2 之前逐項相同——血量依層級、時間到就輸、
   只有咕咕鳥與泡泡蛙會攻擊。這樣第 2～9 步沒做完的分支不會動到已經上線的學生；整個 V2 要同一版一起開（規格 §7「上線順序」：
   拿掉層級讓原 A 層血量 +43%，不能沒有流派就上）。
   開關：2b 開放（stageOpen('2b')）就是 V2 開放；測試在 localhost 用 window.__NW_V2__ = true／false 強制。
   舊世界打字遊戲的 A～D 層級完全沒動，這裡只拿掉「新世界戰鬥」對層級的依賴（newworld.js 的 tier() 現在只負責記錄）。
   數字照規格 §6.2；tools/nw-sim 之後改讀這份。 */
/* 純參數：nw-data.js 的 NW_V2 把它展開，再加上會查旗標的 on（資料檔不能 import 旗標函式） */
export const NW_V2_PARAMS = {
  ver: 2.3,          // 規格版本（tools/nw-sim 用來判斷要不要讀這一組）
  k: 0.4,            // 單一血量倍率（v2.2：逐場模擬的時間比解析長 30～40%，0.4 在逐場裡≈解析 0.5 想要的長度），不看層級
  cap: 600,          // 滿 10 分鐘魔物逃走（不算輸；v2.1 是 8 分鐘）
  warnAt: 540,       // 9:00 跳「魔物累了，再 1 分鐘就會逃走」
  laneW: 3.0,        // 紅線預警一律 3.0 秒（原 A 層的值；倒下是唯一的輸法，預警要給得起）
  dayFull: 4,        // 一天（twDay）前 4 場拿完整材料
  dayHalf: 0.5,      // 第 5 場起材料 ×0.5（經驗、字元不減）
  failBase: 0.3,     // 輸／逃走／撤退的獎勵 ×(0.3u ＋ 0.7·f·min(1, 2u))，u＝有在打字的秒數 ÷ max(這場秒數, uFloor)（rewardRatio）
  uFloor: 300,       // v2.3：u 的分母至少 300 秒（5 分鐘就倒下、下課撤退的人不被罰；打 4 題就站著不動的人 u 還是很小）
  submitWin: 120,    // v2.3：最後一次送出題目超過 120 秒就不算「有在打字」（擋「每 40 秒打 1 個字、從不送出」）
  workEvery: 600,    // 勤勞獎勵：有在打字的戰鬥時間每累積 10 分鐘 +1 綠材料
  workMax: 2,        // 一天最多 2 個
  bonusMat: 1,       // ⚡ 比標準時間快：多 1 個那隻魔物的綠材料
  afkWin: 40,        // 防掛機：最近 40 秒內打對過 1 個字才算「有在打字」（最慢 p5 每字約 31 秒）
  flowCap: 1,        // 一場的流派傷害 ≤ 打字傷害（反擊與藤蔓的能量來自打字，§3.4）
  escFlow: 0.5,      // 輸／逃走算 f 時，流派打掉的血只算一半
  starsPerDay: 2,    // v2.3（v2.2 是 1）：一天最多開 2 個新星級（打贏過的星級可以一直重打；SPEC-BALANCE-V2 §2.6）
};

/* 流派（SPEC-BALANCE-V2 §3，tools/nw-sim/rules-v2.mjs 同名同值）：rho＝魔物最大血量的百分比（再乘攻擊力倍率 g）、typeMul＝打字傷害折扣、
   shield＝舉盾多幾秒、vine 的 n＝最多幾根、every＝每根每幾秒扣一次 rho。穩打流是第二波，這裡不放 */
export const FLOWS = {
  guard: { rho: 0.05, typeMul: 0.85, shield: 0.5 },
  vine: { rho: 0.005, n: 4, every: 10, typeMul: 0.85 }
};
/* 給學生看的名字與一句話（出發前選擇、人物卡、結算提示共用）。不寫「適合打字慢的人」，免得有人覺得被分類（規格 §3.7） */
export const FLOW_INFO = {
  guard: { icon: '🛡', name: '守護流', line: '擋下重壓、舉盾擋下攻擊，就會自動反擊！', who: '適合想練防禦的人' },
  vine: { icon: '🌿', name: '藤蔓流', line: '每題全部打對就種一根藤蔓，藤蔓會自己一直打魔物。', who: '適合不想被打斷的人' }
};

export const HR_MAX = 50;
