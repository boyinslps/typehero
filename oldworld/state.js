/* 舊世界的共享狀態。會被重新指派的變數放在 S（ES 模組的 import 是唯讀的）。 */
import { BANK_COMMON_NORMAL, BANK_COMMON_FINE, BANK_COMMON_EPIC, BANK_COMMON_LEGEND, BANK_SPECIAL_STAFF } from './banks.js';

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

export const DEFAULT_BANK = {
  common_normal: BANK_COMMON_NORMAL,
  common_fine:   BANK_COMMON_FINE,
  common_epic:   BANK_COMMON_EPIC,
  common_legend: BANK_COMMON_LEGEND,
  special_staff: BANK_SPECIAL_STAFF     // 只有法杖需要自己的題庫（多標點的長句）
};
POOL_KEYS.forEach(k => BANK[k] = DEFAULT_BANK[k].slice()); BANK.nw_idiom = []; BANK.nw_punct = []; BANK.nw_english = [];   // 新世界成語題、標點短句題、英文題（3b 墨鱗龍、熔岩龜、機械蟹與章魚用）；沒內建後備，讀不到就空的，戰鬥退回詞語池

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
