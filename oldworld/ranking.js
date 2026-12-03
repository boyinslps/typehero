/* 學生自己看得到的排行榜。 */
import { db } from './fb.js';
import { fb } from '../svc/fb.js';
import * as P from '../svc/paths.js';
import { nwTitleChip } from './profile.js';
import { rankOf } from './rank.js';
import { ME } from './state.js';
import { BALANCE } from './tuning.js';
import { show, $, withTimeout, escHtml } from './ui.js';

/* ══════════════════════════════════════════════════════════════
   排行榜（學生自己看得到的那個）

   排序一律用「戰績分」當預設：每分鐘正確字數 × 品質加成 × 正確率。
   不用總傷害的理由跟徽章一樣——總傷害會被「打了幾分鐘」跟「選什麼品質」
   帶偏，戰績分才是跨版本、跨難度都能比的尺（docs/BALANCE.md §8.1）。
   另外兩個切面（最高等級、總擊倒）是給不同取向的孩子看的：
   手速慢但很努力的，總擊倒常常排得比戰績分前面。
   ══════════════════════════════════════════════════════════════ */
export const RANKVIEW = { scope: 'class', metric: 'score', rows: null, loading: false, includeOld: false };
const isNewScore = r => (r.scoreVer || 0) >= BALANCE.rank.scoreVer;
const RANK_METRICS = {
  score: { label: '戰績分', get: r => r.bestScore, fmt: v => (Math.round(v * 10) / 10).toFixed(1), unit: '' },
  level: { label: '最高等級', get: r => r.bestLevel, fmt: v => 'LV ' + Math.round(v), unit: '' },
  kills: { label: '總擊倒', get: r => (r.totalKills || r.bestKills), fmt: v => Math.round(v), unit: ' 隻' }
};

export async function openRankBoard() {
  show('rank-modal', true);
  if (!RANKVIEW.rows) await loadRankRows();
  else renderRankBoard();
}
export async function loadRankRows() {
  if (RANKVIEW.loading) return;
  RANKVIEW.loading = true;
  $('rank-list').innerHTML = '<p class="text-sm text-center" style="color:var(--dim)">載入中…</p>';
  try {
    const snap = await withTimeout(fb.list(db, P.scoresCol()), 8000, '讀取逾時');
    RANKVIEW.rows = [];
    snap.forEach(d => RANKVIEW.rows.push({ id: d.id, ...d.data() }));
  } catch (e) {
    console.error('排行榜讀取失敗', e);
    $('rank-list').innerHTML =
      '<p class="text-sm text-center" style="color:#ff8a9c">讀不到排行榜，等一下再試試看</p>';
    RANKVIEW.loading = false;
    return;
  }
  RANKVIEW.loading = false;
  renderRankBoard();
}
export function renderRankBoard() {
  const m = RANK_METRICS[RANKVIEW.metric];
  const all = RANKVIEW.rows || [];
  const pool = RANKVIEW.scope === 'class'
    ? all.filter(r => r.className === ME.className)
    : all;
  /* v3.3：戰績分預設只排新公式的紀錄，舊紀錄要勾選才列入（並標「舊版」） */
  const scoreTab = RANKVIEW.metric === 'score';
  show('rank-old-wrap', scoreTab);
  const rows = pool
    .filter(r => !scoreTab || RANKVIEW.includeOld || isNewScore(r))
    .map(r => ({ r, v: m.get(r) }))
    .filter(x => typeof x.v === 'number' && isFinite(x.v) && x.v > 0)
    .sort((a, b) => b.v - a.v);

  if (!rows.length) {
    $('rank-list').innerHTML =
      `<p class="text-sm text-center" style="color:var(--dim)">${
        RANKVIEW.scope === 'class' ? '這個班還沒有人上榜' : '還沒有人上榜'}</p>`;
    return;
  }
  const myIdx = rows.findIndex(x => x.r.id === ME.docId);
  const top = rows.slice(0, 20);
  // 自己排在 20 名之外時，把自己那一列單獨接在後面，不然學生找不到自己
  const extra = (myIdx >= 20) ? [{ ...rows[myIdx], _rank: myIdx + 1 }] : [];

  const line = (x, i) => {
    const rank = x._rank || (i + 1);
    const me = x.r.id === ME.docId;
    const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : '';
    const badge = RANKVIEW.metric === 'score'
      ? `<span style="display:inline-block;width:26px;height:26px;vertical-align:-7px"
               title="${rankOf(x.v).title}">${rankOf(x.v).svg}</span>` : '';
    return `<div class="rank-row${me ? ' me' : ''}">
      <span class="rank-no">${medal || rank}</span>
      ${badge}
      <span class="rank-name">${escHtml(x.r.name || '')}${nwTitleChip(x.r.nwTitle, x.r.nwTitleN)}${scoreTab && !isNewScore(x.r)
        ? ' <span class="text-[11px] px-1.5 rounded" style="border:1px solid var(--line2);color:var(--dim2)">舊版</span>' : ''}</span>
      <span class="rank-cls">${escHtml(x.r.className || '')} ${escHtml(String(x.r.seat || ''))}</span>
      <span class="rank-val mono">${m.fmt(x.v)}${m.unit}</span>
    </div>`;
  };
  $('rank-list').innerHTML =
    top.map(line).join('') +
    (extra.length ? '<div class="rank-gap">⋯</div>' + extra.map(line).join('') : '');
}
