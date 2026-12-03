/* 結算畫面與成績卡存圖。 */
import { fireConfetti, loadHtml2canvas } from '../svc/lazy.js';
import { fbReason } from './boot.js';
import { applyDamage, makeBossRun } from './combat.js';
import { ico } from './icons.js';
import { tierOf } from './monsters.js';
import { QUALITIES } from './profile.js';
import { battleScore, rankOf, battleGrade } from './rank.js';
import { ME, CFG, S } from './state.js';
import { BALANCE, WEAPONS } from './tuning.js';
import { $, fmt, show, setTxt, toast } from './ui.js';

/* ══════════════ 結算畫面 ══════════════ */
export function showResult(data, killed) {
  const score = battleScore(S.G.finalWpm, S.G.finalAcc / 100, S.G.quality);
  const rank = rankOf(score);
  const grade = battleGrade({
    kills: S.G.kills, acc: S.G.finalAcc, maxCombo: S.G.maxCombo, lv: S.G.lv,
    improved: S.G.lv > (S.G.prevBestLevel || 0)
  });
  $('r-class').textContent    = `${ME.className}${ME.seat ? '　' + ME.seat + '號' : ''}`;
  $('r-name').textContent     = ME.name;
  $('r-rank-art').innerHTML = rank.svg || '';
  $('r-title').textContent    = rank.title;
  $('r-quote').textContent    = rank.quote;
  $('r-damage').textContent   = fmt(S.G.damage);
  show('r-balance-note', !!S.G.oldBalance);
  /* v3.3 防作弊：正確率不到門檻，這場不算進歷史最高戰績分（跟孩子講清楚為什麼） */
  show('r-lowacc', !!S.G.scoreLowAcc);
  if (S.G.scoreLowAcc) setTxt('r-lowacc',
    `這場正確率 ${S.G.finalAcc}%，要 ${BALANCE.rank.minAcc}% 以上才會算進最高戰績分喔，慢慢打、打對比較重要！`);

  /* 成長點數：只有真的有存檔（G.growthGained 是 saveScore 填的）才顯示 */
  const gg = S.G.growthGained;
  show('r-growth', !!gg);
  if (gg) {
    setTxt('r-growth-num', '+' + gg.total);
    $('r-growth-break').textContent =
      `保底 ${gg.base}｜擊倒 ${gg.kills} 隻＋到 LV${gg.lv}，乘上` +
      `${tierOf(S.G.tier).name} ${gg.tierK}× 與品質 ${gg.qMult}×＝${gg.core}｜速度 ${gg.wpm}` +
      (gg.capped ? `　（已達單場上限 ${gg.cap}）` : '');
  }
  setTxt('r-grade-letter', grade.letter);
  setTxt('r-grade-tip', grade.tip);
  $('r-words').textContent    = Math.floor(S.G.words);
  $('r-acc').textContent      = S.G.finalAcc;
  $('r-wpm').textContent      = S.G.finalWpm;
  $('r-combo').textContent    = S.G.maxCombo;
  $('r-perfect').textContent  = S.G.perfect;
  $('r-kills').textContent    = S.G.kills;
  setTxt('r-level', S.G.lv);

  const w = WEAPONS[S.G.weapon], q = QUALITIES[S.G.quality];
  $('r-weapon-breakdown').innerHTML = `
    <div class="panel-flat p-3 flex items-center gap-3">
      <span class="weapon-ico" style="color:${w.raw};width:36px;height:36px">${ico(w.icon, 21)}</span>
      <span class="text-left">
        <span class="font-black text-sm" style="color:${w.raw}">${w.name}</span>
        <span class="font-black text-sm ml-1" style="color:${q.color}">${q.name}</span>
        <div class="label mt-0.5">本場裝備・出手 ${S.G.attacks} 次</div>
      </span>
    </div>`;

  /* 突破個人歷史最高分才亮這一塊；沒突破就只在下面輕輕提一句還差多少 */
  const note = $('r-note');
  note.className = 'text-base font-bold hidden';
  if (S.G.isRecord) {
    show('r-record', true);
    if (S.G.prevBest <= 0) {
      setTxt('r-record-title', '個人首戰紀錄');
      setTxt('r-record-num',   fmt(S.G.damage));
      setTxt('r-record-sub',   '這是你的第一筆成績，之後要超越的就是自己了');
    } else {
      setTxt('r-record-title', '突破個人最高分！');
      setTxt('r-record-num',   '+' + fmt(S.G.damage - S.G.prevBest));
      setTxt('r-record-sub',   `原本最高 ${fmt(S.G.prevBest)} → 這場 ${fmt(S.G.damage)}`);
    }
    fireConfetti({ particleCount: 130, spread: 90, origin: { y: .5 } });
  } else {
    show('r-record', false);
    if (S.G.prevBest > 0) {
      note.textContent = `離個人最高 ${fmt(S.G.prevBest)} 還差 ${fmt(S.G.prevBest - S.G.damage)} 傷害`;
      note.style.color = 'var(--dim)';
      note.classList.remove('hidden');
    }
  }
  /* 上傳出事最重要，蓋掉上面那句。練習只是雲端沒同步到，
     歷史最高分本機已經存好了，不用紅字嚇人。 */
  if (S.G.uploadErr) {
    note.textContent = ME.practice
      ? '目前連不上伺服器，這次的紀錄先存在這台電腦'
      : '成績上傳失敗：' + fbReason(S.G.uploadErr);
    note.style.color = ME.practice ? 'var(--dim)' : '#ff8a9c';
    note.classList.remove('hidden');
  }

  /* 全班戰果條 */
  const run = data.run;
  $('c-total').textContent   = fmt(data.total);
  $('c-kills').textContent   = killed;
  $('c-players').textContent = data.mine.length;
  $('c-verdict').textContent = data.err
    ? '目前只顯示你自己的成績'          // 技術原因留給教師控制台，學生不用看
    : killed === 0
      ? `全班合力打掉了 ${run[0] ? Math.round((run[0].max - run[0].hp) / run[0].max * 100) : 0}% 的 ${run[0].name}`
      : killed >= run.length
        ? '把七隻怪獸全部清光了！'
        : `正在挑戰第 ${killed + 1} 隻「${run[killed].name}」`;

  /* 自己練習不跟別人比：班內排行與跨班排行整塊收起來，成績卡置中。
     上面那條全班戰果留著，因為它就是剛剛那段討伐動畫的結果。 */
  $('res-mid').classList.toggle('solo', !!ME.practice);
  show('res-ranks', !ME.practice);
  if (ME.practice) { show('screen-result', true); return; }

  /* 班內前 10（自己若在 10 名外，補一列） */
  const mine = [...data.mine].sort((a, b) => (b.damage || 0) - (a.damage || 0));
  const myIdx = mine.findIndex(r => r.id === ME.docId);
  const rowHtml = (row, i) => {
    const me = row.id === ME.docId;
    return '<div class="rank-row' + (me ? ' me' : '') + '">' +
      '<span class="flex items-center gap-2 truncate">' +
        '<span class="rank-no">' + (i + 1) + '</span>' +
        '<span class="truncate text-base">' + (row.name || '') +
          (me ? ' <small style="color:var(--gold)">(你)</small>' : '') + '</span></span>' +
      '<span class="mono font-black flex-none ml-2" style="color:var(--gold)">' +
        fmt(row.damage || 0) + '</span></div>';
  };
  let html = mine.slice(0, 10).map(rowHtml).join('');
  if (myIdx >= 10) {
    html += '<div class="text-center text-xs py-1" style="color:var(--dim2)">⋯</div>'
          + rowHtml(mine[myIdx], myIdx);
  }
  $('c-rank').innerHTML = html || '<p class="text-xs" style="color:var(--dim)">還沒有紀錄</p>';

  /* 跨班 */
  const byClass = {};
  data.rows.forEach(r => {
    const c = r.className || '未分班';
    byClass[c] = byClass[c] || { total: 0, n: 0 };
    byClass[c].total += r.damage || 0; byClass[c].n++;
  });
  $('c-classrank').innerHTML = Object.entries(byClass)
    .sort((x, y) => y[1].total - x[1].total)
    .slice(0, 5)
    .map(([name, v], i) => {
      const me = name === ME.className;
      const k = applyDamage(makeBossRun(CFG.difficulty, S.ROUND.duration || CFG.duration), v.total).kills;
      return '<div class="rank-row' + (me ? ' me' : '') + '">' +
        '<span class="flex items-center gap-2 truncate">' +
          '<span class="rank-no">' + (i + 1) + '</span>' +
          '<span class="truncate">' + name + '</span>' +
          '<small style="color:var(--dim2)">' + v.n + '人</small></span>' +
        '<span class="flex-none ml-2"><span class="mono font-black" ' +
          'style="color:var(--gold)">' + fmt(v.total) + '</span>' +
          '<small style="color:var(--dim2)" class="ml-2">擊倒 ' + k + '</small></span></div>';
    }).join('') || '<p class="text-sm" style="color:var(--dim)">還沒有紀錄</p>';

  // 裝飾分隔線
  const dl = $('deco-1');
  if (dl) dl.textContent = '=====<>=========<>=====';
  show('screen-result', true);
}

/* ══════════════ 成績卡存圖 ══════════════ */
export async function saveResultImage() {
  const btn = $('btn-save-img');
  const card = $('result-card');
  const old = btn.innerHTML;
  btn.textContent = '產生中…'; btn.disabled = true;
  btn.style.visibility = 'hidden';
  try {
    const canvas = await (await loadHtml2canvas())(card, { scale: 2, backgroundColor: '#191630', useCORS: true });
    const link = document.createElement('a');
    link.download = `打字勇者_${ME.className}_${ME.name}_${new Date().toLocaleDateString('zh-TW').replace(/\//g, '')}.jpg`;
    link.href = canvas.toDataURL('image/jpeg', .92);
    link.click();
  } catch (e) {
    console.error(e); toast('圖片產生失敗，請稍後再試');
  } finally {
    btn.style.visibility = 'visible';
    btn.innerHTML = old; btn.disabled = false;
  }
}
/* ══════════════════════════════════════════════════════════════
   教師控制台、注音校對台、事件綁定
   ══════════════════════════════════════════════════════════════ */

/* 池名 → 人看得懂的標籤 */
export const POOL_LABEL = k => {
  const [kind, id] = k.split('_');
  return kind === 'common'
    ? `一般題庫 · ${QUALITIES[id].name}`
    : `${WEAPONS[id].name} · 特殊攻擊（${WEAPONS[id].special.name}）`;
};
export const POOL_LABEL_HTML = k => {
  const [kind, id] = k.split('_');
  if (kind === 'common')
    return `<span style="color:var(--dim)">一般題庫</span> · ${QUALITIES[id].name}`;
  const w = WEAPONS[id];
  return `<span style="color:${w.raw};display:inline-flex;vertical-align:-.2em">
            ${ico(w.icon, 14)}</span> ${w.name} · 特殊攻擊（${w.special.name}）`;
};
