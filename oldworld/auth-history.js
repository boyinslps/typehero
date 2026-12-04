/* 登入畫面裡「舊世界紀錄」那一小塊（#lh-*）的繪製。從 auth.js 拆出來：auth.js 只剩登入邏輯，
   舊世界之後要整塊移除時，這個檔連同畫面上的 #login-history 一起刪就好。 */
import { rankOf, nextRankOf } from './rank.js';
import { QUALITY_ORDER, qualityUnlocked, QUALITIES } from './profile.js';
import { BALANCE } from './tuning.js';
import { $, show, setTxt, fmt } from './ui.js';

export function paintLoginHistory(h) {
  if (!h || (!h.bestDamage && !h.plays)) { show('login-history', false); return; }
  const score = h.bestScore || 0;
  const r = rankOf(score), nx = nextRankOf(score);
  const lv = h.bestLevel || (h.bestKills || 0) * 2;   // 舊紀錄沒有等級，粗略換算
  $('lh-badge').innerHTML = r.svg || '';
  setTxt('lh-title', r.title);
  setTxt('lh-best',  fmt(h.bestDamage));
  /* v3.3：速度與正確率顯示「戰績分最高的那一場」的數字（同一場），
     不再是兩場不同比賽各取最高——那樣會出現「85 字、100%」這種從沒發生過的組合。 */
  const newScore = (h.scoreVer || 0) >= BALANCE.rank.scoreVer && h.bestScoreWpm;
  setTxt('lh-wpm',   newScore ? h.bestScoreWpm : (h.bestWpm || 0));
  setTxt('lh-bestgame', newScore
    ? `最佳一場：每分鐘 ${h.bestScoreWpm} 字・正確率 ${h.bestScoreAcc}%・戰績分 ${(Math.round(h.bestScore * 10) / 10).toFixed(1)}`
    : '戰績分改版了：再打一場（正確率 85% 以上），就會換成新的紀錄');
  setTxt('lh-kills', lv);
  setTxt('lh-plays', h.plays || 0);
  setTxt('lh-next', nx
    ? `再加油一點就升上「${nx.title}」`
    : '已經是最高階級了');
  const open = QUALITY_ORDER.filter(k => qualityUnlocked(k, lv));
  setTxt('lh-unlock', '已解鎖難度：' + open.map(k => QUALITIES[k].name).join('、'));
  setTxt('lh-last', h.lastPlayedMs
    ? '上次挑戰：' + new Date(h.lastPlayedMs).toLocaleString('zh-TW',
        { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '');
  show('login-history', true);
}
