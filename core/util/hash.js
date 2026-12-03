/* 小雜湊：每週任務、菁英「同一天選同一隻」要全校一致，所以不用亂數 */
/**
 * @param {any} s
 * @returns {number}
 */
export function hash32(s) { let h = 0x811c9dc5; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; }
