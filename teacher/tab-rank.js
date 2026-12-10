/* 🏆 榮譽碑：獵人等級、戰力、主線完成、地圖探索四個榜，學生看到的就是這裡的即時榜單（不用按更新）。
   資料是即時查 mg_scores（svc/level-board.js；教師頁與學生端共用），範圍只列年級與全校（班級榜學生才看得到）。
   榜上的名字是登入名字；想讓某位同學的暱稱不顯示，到「回報與抓蟲榜」把他的暱稱隱藏，榜上會變成「神秘獵人」。 */
import { $, helpBox } from './util.js';
import { createLevels } from './rank-levels.js';

const SCOPES = [['4', '四年級'], ['5', '五年級'], ['6', '六年級'], ['all', '全校']];
const SUBS = [['hr', '⭐ 獵人等級'], ['pw', '⚒ 戰力'], ['main', '📌 主線完成'], ['exp', '🗺 地圖探索']];

export default async function mount(el) {
  let gsel = '5', tsel = 'hr';
  el.innerHTML = `<h2>🏆 榮譽碑</h2>
    ${helpBox([
      '榜單是<b>即時</b>的，學生打完、存檔後就會更新，不用按任何按鈕。',
      '同學要在更新後的版本再存檔（打一場、領個東西都算）一次，才會有排序用的欄位而上榜。',
      '地圖探索＝各區打贏過的最高星數加總（草原到深淵最多 35）；主線完成＝完成的主線任務數。',
      '第一次用要在 Firebase 建索引：讀不到的時候，錯誤訊息裡有一鍵建立的連結。'
    ])}
    <div class="row" data-rk-grades></div><div class="row" style="margin-top:6px" data-rk-subs></div><div data-rk-rows style="margin-top:6px"></div>`;
  const levels = createLevels(() => paint());
  function paint() {
    $('[data-rk-grades]', el).innerHTML = SCOPES.map(([k, n]) => `<button class="px-btn ${gsel === k ? 'gold' : ''}" data-rk-grade="${k}">${n}</button>`).join('');
    $('[data-rk-subs]', el).innerHTML = SUBS.map(([k, n]) => `<button class="px-btn sm ${tsel === k ? 'gold' : ''}" data-rk-sub="${k}">${n}</button>`).join('');
    $('[data-rk-rows]', el).innerHTML = levels.html(gsel, tsel);
  }
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-rk-grade],[data-rk-sub],[data-rk-levelreload]');
    if (!b) return;
    if (b.dataset.rkGrade) gsel = b.dataset.rkGrade;
    else if (b.dataset.rkSub) tsel = b.dataset.rkSub;
    else levels.reset(gsel);
    paint();
  });
  paint();
}
