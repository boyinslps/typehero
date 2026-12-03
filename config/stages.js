/* 段號（OPEN_STAGES 的元素、各表的 wip／stage 欄位）的格式。資料檢查與 schema 共用，不放在 nw-data.js 是因為 data/ 不能 import 它。 */
export const STAGE_ID_RE = /^\d[a-z]?$/;
export const isStageId = s => STAGE_ID_RE.test(String(s));
