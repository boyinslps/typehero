/* 舊世界的共享狀態。會被重新指派的變數放在 S（ES 模組的 import 是唯讀的）。
   內建題庫 banks.js（57KB）不在這裡 import：首屏用不到，assets.js 讀不到外部題庫時才 dynamic import 補上。 */

/* ── 全域狀態 ───────────────────────────────────────── */
export const CFG = {
  duration: 180, difficulty: 1, mode: 'hanzi', rankLimit: 10,
  grades: ['三年級', '四年級', '五年級', '六年級'],
  classes: ['1班', '2班', '3班', '4班', '5班', '6班']
};


export const ME = { className: '', seat: '', name: '', docId: '', practice: false };

/* 題庫：一般攻擊三把武器共用，特殊攻擊各武器獨立
   （每幾題插入一次特殊攻擊、連環斬最長幾字、弓箭爆擊條參數都在 BALANCE 裡） */
export const BANK = {};
export const POOL_KEYS = ['common_normal', 'common_fine', 'common_epic', 'common_legend', 'special_staff'];

/* 先空著：boot 的 loadBanks() 會填外部題庫，缺的池才補內建（special_staff 只有法杖需要，多標點的長句） */
export const DEFAULT_BANK = { common_normal: [], common_fine: [], common_epic: [], common_legend: [], special_staff: [] };
POOL_KEYS.forEach(k => BANK[k] = DEFAULT_BANK[k].slice());

/* 會被重新指派、又跨模組使用的變數。ES 模組的 import 是唯讀的，所以集中放在 S，一律寫 S.名稱。
   括號內是原本宣告它的模組。 */
export const S = {
  MY_HIST: null,   // profile
  ONLINE: false,   // boot
  ROUND: { state: 'lobby', startAtMs: 0, duration: 180, roundId: '' },   // state
  G: null,   // game
  BF: undefined,   // combat
  NAME_AUTOFILLED: false,   // auth：姓名是自動帶出來的，還是學生自己打的
  NWG: null,   // main
  IME_COMPOSING: false,   // questions：正在組字
  IME_COMMITTED: '',   // questions：組字開始前，輸入框裡已經確定的字
  _bannerBusyUntil: 0,   // game
  SKIP_ANIM: false,   // endbattle
  LOOKUP_CLOUD_NAME: null,   // auth：雲端那筆的姓名（null = 雲端沒有這筆）
  _wmKey: null,   // loadout
  scoreCache: [],   // adminscores
  OFFLINE_REASON: '',   // boot
  BANK_SOURCE: '內建',   // assets
};
