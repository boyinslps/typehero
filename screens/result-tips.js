/* 結算畫面「打輸了」的下一步提示。打輸的孩子原本只看到「狩獵失敗」，不知道接下來可以做什麼，常常一直重打同一星；
   給一行看得懂的建議（怎麼躲、先打低一星、去強化）。獨立一檔：result.js 是行數只准降不准升的舊大檔。純字串，不碰 DOM。 */

/**
 * @param {{ valid?: boolean, result?: string }} res  戰鬥結果（result：'fail' 倒下、'escape' 魔物逃走、'retreat' 自己撤退）
 * @param {{ win?: boolean, star?: number, elite?: string }} sum  結算
 * @param {boolean} forgeOpen  鐵匠鋪開了沒（沒開就不叫孩子去）
 * @returns {string}
 */
export function loseTip(res, sum, forgeOpen) {
  /* 撤退是自己選的、菁英另有一行「下一次牠會弱一點」，都不再多講 */
  if (!res.valid || sum.win || sum.elite || (res.result !== 'fail' && res.result !== 'escape')) return '';
  const lower = (sum.star || 1) > 1 ? '先打低一星的魔物練習，打贏過的星級隨時可以重打' : '多打幾場，手會越來越快';
  const forge = forgeOpen ? '，或到鐵匠鋪把武器強化再來' : '';
  const first = res.result === 'fail' ? '倒下了沒關係！線變紅就按 Ctrl 換線躲開，整排變藍色就按 Alt 舉盾。' : '魔物逃走了，下次再快一點就追得上！';
  return `<p class="mt-3 px-panel in px-text" data-lose-tip style="color:#ffd98a">💡 ${first}可以${lower}${forge}。</p>`;
}
