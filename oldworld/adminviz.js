/* 舊控制台：班級數據圖。 */
import { loadScores } from './adminscores.js';
import { S } from './state.js';
import { setTxt, show, $ } from './ui.js';

/* ══════════════════════════════════════════════════════════════
   班級數據圖（教師控制台 → 班級數據圖）

   老師要看的不是誰第一名（那是「成績管理」那張表的事），而是「這個班
   的程度散在哪裡」，所以這裡畫的是分布：
     上面一張區間人數直條圖 → 看形狀（全班擠在低分區？還是兩極化？）
     下面一張一人一點的點圖 → 看個體（最左邊那幾點是誰，要找誰補）
   兩張圖共用同一條 X 軸範圍，上下對得起來。

   資料來源是 mg_scores（一人一筆，文件 ID＝班級_座號）：
     歷史最佳 → bestWpm / bestAcc / bestKills
     最近一場 → lastWpm / lastAcc / lastKills
                （舊資料回退到正式比賽那場的 wpm / accuracy / kills）

   配色：一個指標一個固定色（藍＝打字速度、橘＝正確率、綠＝擊倒數），
   同一張圖裡每根長條同色——長短已經在講大小，不需要再用深淺講一次。
   三個顏色都對面板底色 #221d16 驗算過色盲辨識度與對比。
   ══════════════════════════════════════════════════════════════ */
export const VIZ = { metric: 'wpm', scope: 'best' };
const vizNum  = v => (typeof v === 'number' && isFinite(v)) ? v : undefined;
const vizPick = (...vs) => { for (const v of vs) { const n = vizNum(v); if (n !== undefined) return n; } };
const vizEsc  = s => String(s ?? '').replace(/[&<>"]/g,
  c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const vizRound = v => Math.round(v * 10) / 10;

const VIZ_METRICS = {
  wpm:   { label: '打字速度', unit: ' 字/分', axis: '每分鐘正確字數', color: 'var(--viz-wpm)',
           best: r => vizPick(r.bestWpm),   last: r => vizPick(r.lastWpm, r.wpm) },
  acc:   { label: '正確率',   unit: '%',     axis: '正確率（%）',    color: 'var(--viz-acc)', cap: 100,
           best: r => vizPick(r.bestAcc),   last: r => vizPick(r.lastAcc, r.accuracy) },
  kills: { label: '擊倒數量', unit: ' 隻',   axis: '一場打倒幾隻',   color: 'var(--viz-kills)',
           best: r => vizPick(r.bestKills), last: r => vizPick(r.lastKills, r.kills) }
};
const VIZ_SCOPE = { best: '歷史最佳', last: '最近一場' };

export async function buildViz() {
  if (!S.scoreCache.length) {
    setTxt('viz-empty', '載入中…');
    show('viz-empty', true); show('viz-body', false);
    await loadScores();
  }
  const classes = [...new Set(S.scoreCache.map(r => r.className).filter(Boolean))].sort();
  const cur = $('viz-class').value;
  $('viz-class').innerHTML = '<option value="">全部班級</option>' +
    classes.map(c => `<option${c === cur ? ' selected' : ''}>${vizEsc(c)}</option>`).join('');
  renderViz();
}

/* 等寬區間，目標 8 格左右，寬度只從 1/2/5/10… 這種好讀的數字裡挑
   （寬窄不一的區間會讓長條高度不能互相比較）。三個指標都是整數，
   所以一格 [a, a+w) 標成「a–(a+w-1)」，邊界不會有兩種讀法。 */
function vizBin(values, cap) {
  const min = Math.min(...values), max = Math.max(...values);
  const w  = [1, 2, 5, 10, 20, 25, 50, 100].find(s => (max - min) / s <= 8) || 200;
  let lo = Math.floor(min / w) * w;
  let n  = Math.floor((max - lo) / w) + 1;
  // 全班數值很接近時只會算出一兩格，一根孤零零的長條看不出「分布」，
  // 補到至少 4 格（正確率有 100 的上限，撐不上去就往下撐）
  while (n < 4) {
    if (cap === undefined || lo + n * w - 1 < cap) { n++; continue; }
    if (lo - w >= 0) { lo -= w; n++; continue; }
    break;
  }
  const bins = Array.from({ length: n }, (_, i) => {
    const a = lo + i * w;
    const b = cap === undefined ? a + w - 1 : Math.min(a + w - 1, cap);
    return { a, b, c: 0, label: w === 1 ? String(a) : `${a}–${b}` };
  });
  values.forEach(v => bins[Math.min(n - 1, Math.floor((v - lo) / w))].c++);
  return { bins, lo, w, n, span: n * w };
}
function vizStats(vs) {
  const s = [...vs].sort((a, b) => a - b), n = s.length;
  return {
    n, min: s[0], max: s[n - 1],
    med: n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2,
    avg: s.reduce((a, b) => a + b, 0) / n
  };
}
/* 圓角只給資料的那一端（頂端），貼齊基線的那一端不圓 */
function vizBarPath(x, yTop, w, yBase, r = 4) {
  const rr = Math.max(0, Math.min(r, w / 2, yBase - yTop));
  return `M${x},${yBase} L${x},${yTop + rr} Q${x},${yTop} ${x + rr},${yTop} ` +
         `L${x + w - rr},${yTop} Q${x + w},${yTop} ${x + w},${yTop + rr} L${x + w},${yBase} Z`;
}
function vizSetSvg(plotId, svg) {
  const plot = $(plotId);
  // 換圖的時候滑鼠可能正停在某根長條上：那個元素直接被刪掉，mouseleave
  // 不會觸發，tooltip 跟「其他根變淡」的狀態就會卡住不還原
  plot.classList.remove('hot');
  const tip = plot.querySelector('.viz-tip');
  if (tip) tip.classList.remove('on');
  const old = plot.querySelector('svg');
  if (old) old.remove();
  plot.insertAdjacentHTML('afterbegin', svg);
}
/* tooltip 只是加分，不是唯一讀到數字的路徑——每一格的人數在「表格」
   那顆按鈕底下都列得出來，鍵盤 focus 看到的跟滑鼠一樣。 */
function vizHover(plotId, tipId, markId, htmlOf) {
  const plot = $(plotId), tip = $(tipId);
  plot.querySelectorAll('[data-i]').forEach(hit => {
    const i = +hit.dataset.i;
    const mark = plot.querySelector('#' + markId + i);
    const on = () => {
      tip.innerHTML = htmlOf(i);
      const pr = plot.getBoundingClientRect();
      const tr = (mark || hit).getBoundingClientRect();
      tip.style.left = (tr.left - pr.left + tr.width / 2) + 'px';
      tip.style.top  = (tr.top - pr.top) + 'px';
      tip.classList.add('on');
      plot.classList.add('hot');
      if (mark) mark.classList.add('on');
    };
    const off = () => {
      tip.classList.remove('on');
      plot.classList.remove('hot');
      if (mark) mark.classList.remove('on');
    };
    hit.addEventListener('mouseenter', on);
    hit.addEventListener('mouseleave', off);
    hit.addEventListener('focus', on);
    hit.addEventListener('blur', off);
  });
}

export function renderViz() {
  const m = VIZ_METRICS[VIZ.metric];
  const f = $('viz-class').value;
  const rows = f ? S.scoreCache.filter(r => r.className === f) : S.scoreCache;
  const people = rows
    .map(r => ({ cls: r.className || '', seat: r.seat || '', name: r.name || '', v: m[VIZ.scope](r) }))
    .filter(p => p.v !== undefined)
    .sort((a, b) => b.v - a.v);

  if (people.length < 2) {
    show('viz-body', false); show('viz-empty', true);
    const why = VIZ.scope === 'last'
      ? '<br>「最近一場」是這一版才開始記錄的——改版前只有正式比賽才寫當場成績，' +
        '學生自己練習完全不寫，所以舊紀錄沒有這個欄位。等學生再打過幾場就會長出來，' +
        '現在請先看「歷史最佳」。'
      : VIZ.metric === 'acc'
        ? '<br>正確率在改版前只有正式比賽會寫進雲端（練習不寫），所以舊紀錄幾乎是空的。' +
          '這一版起練習也會記錄，之後每打一場都會累積。'
        : '';
    $('viz-empty').innerHTML = rows.length
      ? `「${m.label}・${VIZ_SCOPE[VIZ.scope]}」在${f || '全部班級'}只有 ${people.length} 筆資料，畫不出分布。` + why
      : `${f || '雲端'}還沒有任何成績紀錄。`;
    return;
  }
  show('viz-empty', false); show('viz-body', true);

  const st = vizStats(people.map(p => p.v));
  const B  = vizBin(people.map(p => p.v), m.cap);
  const clsTxt = f || '全部班級';
  const unit = u => `<span style="font-size:13px;font-weight:600;color:var(--viz-dim)">${u}</span>`;

  $('viz-tiles').innerHTML = [
    ['有資料人數', `${st.n}${unit(' / ' + rows.length + ' 人')}`],
    ['中位數',     `${vizRound(st.med)}${unit(m.unit)}`],
    ['平均',       `${vizRound(st.avg)}${unit(m.unit)}`],
    ['最高',       `${st.max}${unit(m.unit)}`],
    ['最低',       `${st.min}${unit(m.unit)}`]
  ].map(([k, v]) => `<div class="viz-tile"><div class="k">${k}</div><div class="v">${v}</div></div>`).join('');

  setTxt('viz-hist-title',  `${clsTxt}・${m.label}分布（${VIZ_SCOPE[VIZ.scope]}）`);
  setTxt('viz-hist-sub',    `橫軸＝${m.axis}，直軸＝人數`);
  setTxt('viz-strip-title', `${clsTxt}・${m.label}個人落點`);

  drawVizHist(B, m, st);
  drawVizStrip(people, B, m, st);
  drawVizTables(B, people, m, st);
}

function drawVizHist(B, m, st) {
  const W = 760, H = 240, padL = 44, padR = 16, padT = 18, padB = 42;
  const pw = W - padL - padR, ph = H - padT - padB;
  const maxC = Math.max(...B.bins.map(b => b.c));
  const tick = [1, 2, 5, 10, 20, 50].find(s => maxC / s <= 4) || 100;
  // 最高那根剛好頂到天花板時再加一格，不然它上面的「N 人」會跑到圖外
  let yMax = Math.ceil(maxC / tick) * tick;
  if (yMax === maxC) yMax += tick;
  const y = c => padT + ph - (c / yMax) * ph;
  // 長條之間留底色的空隙（至少 2px），不靠框線分隔；格子少的時候
  // 不要把整格塞滿，太粗的色塊在投影機上很吵
  const band = pw / B.n, bw = Math.max(6, Math.min(band - 2, band * 0.8));
  const p = [];

  for (let v = 0; v <= yMax; v += tick) {
    p.push(`<line class="${v === 0 ? 'viz-axis-line' : 'viz-grid-line'}" x1="${padL}" y1="${y(v)}" x2="${W - padR}" y2="${y(v)}"/>`);
    p.push(`<text class="viz-tick" x="${padL - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`);
  }
  B.bins.forEach((b, i) => {
    const x = padL + i * band + (band - bw) / 2;
    if (b.c > 0) {
      p.push(`<path class="viz-bar" id="vzb${i}" d="${vizBarPath(x, y(b.c), bw, y(0))}" fill="${m.color}"/>`);
      // 只標最多人的那一格：每根都標數字反而沒人看，其餘交給直軸與 tooltip
      if (b.c === maxC) p.push(`<text x="${x + bw / 2}" y="${y(b.c) - 7}" text-anchor="middle" style="fill:var(--viz-ink);font-size:12px;font-weight:700">${b.c} 人</text>`);
    }
    p.push(`<text class="viz-tick" x="${padL + i * band + band / 2}" y="${padT + ph + 17}" text-anchor="middle">${b.label}</text>`);
    p.push(`<rect class="viz-hit" data-i="${i}" tabindex="0" x="${padL + i * band}" y="${padT}" width="${band}" height="${ph}"/>`);
  });

  // 中位數參考線：實線細髮絲＋軸下標註（虛線在圖表裡會被讀成「門檻／預測」）
  const mx = padL + ((st.med + 0.5 - B.lo) / B.span) * pw;
  p.push(`<line x1="${mx}" y1="${padT}" x2="${mx}" y2="${padT + ph + 3}" stroke="var(--viz-dim)" stroke-width="1"/>`);
  p.push(`<path d="M${mx},${padT + ph + 3} l-4,7 l8,0 z" fill="var(--viz-dim)"/>`);
  const anchor = mx > W - padR - 60 ? 'end' : mx < padL + 60 ? 'start' : 'middle';
  p.push(`<text class="viz-tick" x="${mx + (anchor === 'end' ? 6 : anchor === 'start' ? -6 : 0)}" y="${padT + ph + 34}" text-anchor="${anchor}">中位數 ${vizRound(st.med)}</text>`);

  vizSetSvg('viz-hist', `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${m.label}區間人數分布圖">${p.join('')}</svg>`);
  vizHover('viz-hist', 'viz-hist-tip', 'vzb', i => {
    const b = B.bins[i];
    return `<b>${b.label}</b>${m.unit}<br><b>${b.c}</b> 人（${Math.round(b.c / st.n * 100)}%）`;
  });
}

function drawVizStrip(people, B, m, st) {
  const W = 760, H = 126, padL = 44, padR = 16, padT = 12, padB = 34;
  const pw = W - padL - padR, ph = H - padT - padB;
  const X = v => padL + ((v + 0.5 - B.lo) / B.span) * pw;
  const p = [`<line class="viz-axis-line" x1="${padL}" y1="${padT + ph}" x2="${W - padR}" y2="${padT + ph}"/>`];

  B.bins.forEach((b, i) => p.push(
    `<text class="viz-tick" x="${padL + (i + .5) * pw / B.n}" y="${padT + ph + 17}" text-anchor="middle">${b.label}</text>`));

  // 同一個數值的人往上疊成一柱：數值相同的有幾個人一眼看得出來
  const cols = new Map();
  people.forEach((p0, idx) => {
    if (!cols.has(p0.v)) cols.set(p0.v, []);
    cols.get(p0.v).push(idx);
  });
  const tallest = Math.max(...[...cols.values()].map(a => a.length));
  const step = Math.min(12, Math.max(5, (ph - 14) / tallest));
  people.forEach((p0, idx) => {
    const col = cols.get(p0.v), k = col.indexOf(idx);
    const cx = X(p0.v), cy = padT + ph - 7 - k * step;
    p.push(`<circle class="viz-dot" id="vzd${idx}" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="5" fill="${m.color}"/>`);
    p.push(`<circle class="viz-hit" data-i="${idx}" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="12"/>`);
  });
  const mx = X(st.med);
  p.push(`<line x1="${mx}" y1="${padT}" x2="${mx}" y2="${padT + ph}" stroke="var(--viz-dim)" stroke-width="1"/>`);

  vizSetSvg('viz-strip', `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${m.label}個人落點圖">${p.join('')}</svg>`);
  vizHover('viz-strip', 'viz-strip-tip', 'vzd', i => {
    const q = people[i];
    return `<b>${vizEsc(q.name) || '（無姓名）'}</b>　${vizEsc(q.cls)} ${vizEsc(q.seat)} 號<br>` +
           `${m.label} <b>${q.v}</b>${m.unit}`;
  });
}

function drawVizTables(B, people, m, st) {
  $('viz-bin-table').innerHTML = `<table class="viz-table">
    <thead><tr><th>${m.axis}</th><th>人數</th><th>佔比</th></tr></thead><tbody>` +
    B.bins.map(b => `<tr><td>${b.label}</td><td>${b.c}</td>
      <td>${b.c ? Math.round(b.c / st.n * 100) + '%' : '—'}</td></tr>`).join('') +
    `</tbody></table>`;
  $('viz-person-table').innerHTML = `<table class="viz-table">
    <thead><tr><th>班級</th><th>座號</th><th class="l">姓名</th><th>${m.label}</th></tr></thead><tbody>` +
    people.map(q => `<tr><td>${vizEsc(q.cls)}</td><td>${vizEsc(q.seat)}</td>
      <td class="l">${vizEsc(q.name)}</td><td>${q.v}</td></tr>`).join('') +
    `</tbody></table>`;
}
