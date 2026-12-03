/* 魔物一個招式打到玩家的傷害：重壓沒擋住只扣一次但 ×1.5（以前三條線各扣一次＝×3，沒有時限後倒下變成唯一的輸法，太痛）；
   盔甲「無條件進位」地減（低星的招式每下至少少 1 點）；-1e-9 擋浮點誤差：0.14 × 50 會算成 7.000000000000001 而進位成 8。
   純函式，nw-battle.js 的 resolveStrike 用它，測試也直接測它 */
/**
 * @param {number} base
 * @param {number} mul
 * @param {boolean|undefined} slam
 * @param {number|undefined} cut
 * @returns {number}
 */
export function strikeDamage(base, mul, slam, cut) {
  let dmg = Math.max(1, Math.round(base * mul * (slam ? 1.5 : 1)));
  if (cut) dmg = Math.max(1, dmg - Math.ceil(dmg * cut - 1e-9));
  return dmg;
}
