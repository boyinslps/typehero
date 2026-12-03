/* 轉接檔：榮譽碑老師端彙總的純計算已搬到 core/ranking/rank-calc.js（檔頭的完整說明在那裡）。 */
export { GRADES, RANK, gradeOf, normalizeRun, splitQ, tsMs, twWeek } from '../core/ranking/rank-run.js';
export { checkDoc, cursorOf, ingest, isBlocked, publish, safeDoc, setBlocked, updateBoards } from '../core/ranking/rank-calc.js';
