/* 轉接檔：活動的純函式在 core/ranking/events.js，接 Firestore 的 createEvents 在 svc/events-io.js。 */
export { BOARD_SIZE, CACHE_MS, EV_TYPES, GRACE_MS, KEEP_MS, METRIC_NAME, METRIC_UNIT, RANK_METRICS, TIER_LABEL, WINDOW_MS, applyRun, awardList, awardTierOf, boostFor, classReached, clsMatch, composeBoard, dateText, finalRows, gapText, gradeTop, idLabel, normalizeEvent, pctOf, phaseOf, ruleLines, runCounts, runMatches, runsNeed, saneFloor, saneScore, scoreText, sortDir, timeText, toMs } from './core/ranking/events.js';
export { createEvents } from './svc/events-io.js';
