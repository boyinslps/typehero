/* 魔物紀錄保持人（每個「魔物:星級」最快打贏的前三名）與破紀錄獎勵。純函式，學生端用。
   榜單由老師端算好、全校（同年級）讀得到；學生端拿自己這場的秒數比對快取的榜，擠進前三名就發字元。
   學生端驗不了真偽，所以：同一格只在名次變好時補差額、秒數低於 FASTEST_FLOOR（人做不到）不算、總量被「魔物×星級」格數限住。 */
import { FASTEST_FLOOR } from '../../data/std-secs.js';

/* 第 1、2、3 名每一星可以拿的字元：★3 第 1 名 = 180。數字是暫定，老師要調就改這裡 */
export const REC_COINS_PER_STAR = { 1: 60, 2: 40, 3: 25 };
export const recCoins = (rank, star) => (REC_COINS_PER_STAR[rank] || 0) * (Number.isInteger(star) ? star : 0);

/**
 * 這個秒數在榜上排第幾（只看前三名；進不了回 0）。list＝board.fast['魔物:星級']（已由快到慢排好，可能是 undefined）。
 * 同秒數不算贏過對方（要比第 N 名更快才進得去）。
 * @param {any[]|undefined} list
 * @param {number} secs
 * @param {string} mk
 * @returns {0|1|2|3}
 */
export function recordRank(list, secs, mk) {
  if (!(secs > 0) || secs < (FASTEST_FLOOR[mk] || 0)) return 0;
  const faster = (Array.isArray(list) ? list : []).filter(r => r && r.v <= secs).length;
  return faster < 3 ? /** @type {1|2|3} */ (faster + 1) : 0;
}

/**
 * 該補發的字元＝新名次的獎勵 − 以前這一格已經領過的名次的獎勵（沒進步就 0）。
 * @param {number} prevRank  0＝沒領過
 * @param {number} rank
 * @param {number} star
 * @returns {number}
 */
export const recPayout = (prevRank, rank, star) => (rank >= 1 && (!prevRank || rank < prevRank) ? recCoins(rank, star) - recCoins(prevRank, star) : 0);
