/* Firestore 集合與文件路徑的唯一出處（欄位與規則見 docs/architecture/FIREBASE-DATA.md）。
   為什麼集中：以前 'mg_…' 字串散在 40 幾個檔，改一個集合名要全專案搜；現在只有這裡，
   而且守門腳本會擋 svc/ 以外出現集合名。路徑都是字串（'集合/文件'），文件 ID 不含 '/'，
   所以可以直接丟給 fb.js 的 get/set/…。
   命名：xxxCol＝集合，其餘＝文件。 */

const at = (col, id) => `${col}/${id}`;

/* ── 學生成績與新世界存檔（mg_scores/{班級_座號}，新世界存在 nw 欄位） ── */
export const scoresCol = () => 'mg_scores';
export const scoreDoc = id => at('mg_scores', id);

/* ── 設定（老師寫、全部登入者讀；nw_vote 學生可寫 v、noms） ── */
export const settingsDoc = () => 'mg_config/settings';
export const giftCodesDoc = () => 'mg_config/gift_codes';
export const classSizesDoc = () => 'mg_config/class_sizes';
export const nwVoteDoc = () => 'mg_config/nw_vote';

/* ── 舊世界同步開戰與房間 ── */
export const roundDoc = () => 'mg_round/current';
export const roomsCol = () => 'mg_rooms';
export const roomDoc = id => at('mg_rooms', id);

/* ── 新世界：每場紀錄、回報、榜單 ── */
export const nwRunsCol = () => 'mg_nw_runs';
export const nwRun = id => at('mg_nw_runs', id);
export const nwFlagsCol = () => 'mg_nw_flags';
export const nwFlag = id => at('mg_nw_flags', id);
export const nwBoardCol = () => 'mg_nw_board';
export const nwBoard = grade => at('mg_nw_board', grade);
export const nwBoardPrivateCol = () => 'mg_nw_board_private';
export const nwBoardPrivate = grade => at('mg_nw_board_private', grade);

/* ── 信、活動、公告、抓蟲榜、序號、伺服器時間 ── */
export const mailCol = () => 'mg_mail';
export const mail = id => at('mg_mail', id);
export const eventsCol = () => 'mg_events';
export const event = id => at('mg_events', id);
export const newsCol = () => 'mg_news';
export const news = id => at('mg_news', id);
export const bugboardCol = () => 'mg_bugboard';
export const bugboard = id => at('mg_bugboard', id);
export const bugboardPrivateCol = () => 'mg_bugboard_private';
export const bugboardPrivate = id => at('mg_bugboard_private', id);
export const giftUsedCol = () => 'mg_gift_used';
export const giftUsed = id => at('mg_gift_used', id);
export const clockDoc = id => at('mg_clock', id);

/* ── 老師身分與操作紀錄 ── */
export const adminDoc = uid => at('mg_admins', uid);
export const adminLogCol = () => 'mg_admin_log';
export const adminLog = id => at('mg_admin_log', id);

/* 所有集合名（守門與單元測試對照用；規則檔 firestore-rules.txt 由老師貼，不在這裡） */
export const COLLECTIONS = Object.freeze([
  'mg_scores', 'mg_config', 'mg_round', 'mg_rooms', 'mg_nw_runs', 'mg_nw_flags', 'mg_nw_board', 'mg_nw_board_private',
  'mg_mail', 'mg_events', 'mg_news', 'mg_bugboard', 'mg_bugboard_private', 'mg_gift_used', 'mg_clock', 'mg_admins', 'mg_admin_log'
]);

/* ── 瀏覽器 localStorage 鍵名（不是 Firestore，但同樣以 mg_ 開頭，放一起才不會又散落各檔） ── */
export const LS = Object.freeze({
  me: 'mg_me',                         // 上次登入的班級座號姓名
  nwCode: 'mg_nw_code',                // 搶先體驗通關密語的雜湊
  loadout: 'mg_loadout',               // 舊世界出戰配置
  hist: id => 'mg_hist_' + id,         // 舊世界本機成績備份
  punctLearned: id => 'mg_pl_' + id,   // 標點挑戰學過的字
  nwSave: id => 'mg_nw_' + id,         // 新世界本機存檔（與雲端 mg_scores.nw 擇新）
  nwFast: 'mg_nw_fast', nwSound: id => 'mg_nw_snd_' + id,   // nwFast＝開發用跳過動畫；nwSound＝戰鬥音效開關（本機設定、預設關、依學生分鍵）
  nwNoticeTab: 'mg_nw_ntab',           // 佈告欄上次停在哪一頁
});
