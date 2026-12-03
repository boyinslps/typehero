/* 台灣時間的日與週（固定 +8 小時，不看瀏覽器時區）。 */
import { TW_OFFSET_MS } from '../../config/time.js';

/**
 * @param {number} ms
 * @returns {number}
 */
export const twDay = ms => Math.floor((ms + TW_OFFSET_MS) / 86400000);
/* 台灣時間的「週」：週一 00:00 換週（twDay 0＝1970-01-01 是週四，所以 +3） */
export const twWeek = ms => Math.floor((twDay(ms) + 3) / 7);
