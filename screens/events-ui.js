/* 佈告欄裡的「活動」分頁與詳情頁、抓蟲大作戰頁（卡片、榜單、規則說明）。資料與領獎在 svc/events-io.js。 */
import { BUG_MILESTONES } from './notice.js';
import { wordById } from '../core/progress/words.js';
import { PX } from '../art/px.js';
import { mountRankBoard, rankBoardHtml } from '../art/rankboard.js';
import {
  BOARD_SIZE, METRIC_UNIT, METRIC_NAME, dateText, ruleLines, runsNeed, finalRows, awardList
} from '../core/ranking/events.js';

/** @param {import('../app/ctx.js').NwContext} X */
export function installEventsUi(X) {
  const { C, escHtml, ME } = X;

  /* ── 活動卡片與詳情頁 ──
     卡片只放「我的成績」和一行「看榜單 ▶」，榜單全部在詳情頁（用 nw-rankboard.js 的模板畫），卡片才不會太長。
     詳情頁是佈告欄視窗裡的子畫面，不另開一層視窗（多一層視窗會擋住按鍵）：◀ 返回回到分頁，Esc 先返回再關視窗。
     抓蟲大作戰是常駐活動，沒有 mg_events 文件，所以用保留的代號 '@bug'（活動 ID 不允許 @，不會撞到老師開的活動）。 */
  const EV_ICON = { boost: '⚡', hunt: '🗡', classwar: '🏫', ranking: '🏆' };
  const EV_NAME = { boost: '限時加倍', hunt: '限時討伐', classwar: '班級挑戰', ranking: '活動排行榜' };
  const RANK_LABEL = { improve: '進步幅度', kills: '打倒隻數', fastest: '最快秒數', acc: '平均正確率' };
  const BUG_ID = '@bug';
  const openAttr = id => `data-evopen="${escHtml(id)}" role="button" tabindex="0"`;
  const moreLine = t => `<div class="px-text text-sm mt-2" data-evmore style="color:#ffd98a;font-weight:900">${t} ▶</div>`;
  const cwLine = v => `<div class="px-text text-sm">我們班：${v.count} / ${v.size} 人達標（${v.pct}%）　目標 ${v.goalPct}%</div><div class="mt-1">${X.bar(v.pct, v.reached ? 'ok' : 'mp')}</div>${v.reached ? '<div class="px-text text-sm mt-1" style="color:#8ec96b">🎉 全班達標了！</div>' : ''}`;

  function activeCard(e) {
    const p = X.EV.eventProgress(e), t = X.EV.timeText(e);
    let mine = '', more = '看說明';
    if (e.type === 'boost') mine = `<div class="px-text text-sm mt-2" style="color:#8ec96b">${e.what === 'coins' ? '字元' : '獵人經驗'} ×${e.mul}：打贏魔物就會自動加倍。</div>`;
    else if (e.type === 'hunt') { mine = `<div class="mt-2">${X.bar(p.done ? 100 : p.n / e.goal * 100, p.done ? 'ok' : 'xp')}<div class="px-text text-sm mt-1">${p.text}</div></div>`; more = '看規則和獎勵'; }
    else if (e.type === 'classwar') { mine = `<div class="mt-2">${X.bar(p.n / e.per * 100, p.mineReached ? 'ok' : 'xp')}<div class="px-text text-sm mt-1">${p.text}${p.mineReached ? '　✓ 你達標了！' : ''}</div></div><div data-cwx="${escHtml(e.id)}" class="mt-2" style="color:#aab0d8"><span class="px-text text-sm">讀全班進度中…</span></div>`; more = '看榜單'; }
    else if (e.type === 'ranking') { mine = `<div class="px-text text-sm mt-2">我的成績：<b style="color:#ffd98a">${escHtml(p.text)}</b></div>`; more = '看榜單'; }
    return `<div class="px-panel in mt-3" data-evcard="${escHtml(e.id)}" data-evphase="active" ${openAttr(e.id)} style="padding:12px 14px;border-color:#e8b64c;cursor:pointer">
      <div class="flex items-center gap-2 flex-wrap"><span style="font-size:24px">${EV_ICON[e.type]}</span><b class="px-text" style="color:#ffd98a;font-size:1.15em;flex:1;min-width:0;overflow-wrap:anywhere">${escHtml(e.title)}</b><span class="px-chip" style="color:#8ec96b">${t}</span></div>
      <div class="px-text text-xs mt-1" style="color:#aab0d8">${EV_NAME[e.type]}</div>
      ${e.desc ? `<div class="px-text mt-1" style="line-height:1.6;overflow-wrap:anywhere">${X.nlines(e.desc)}</div>` : ''}${mine}${moreLine(more)}</div>`;
  }
  const soonCard = e => `<div class="px-panel in mt-2" data-evcard="${escHtml(e.id)}" data-evphase="soon" ${openAttr(e.id)} style="padding:10px 14px;opacity:.6;filter:grayscale(.7);cursor:pointer">
    <div class="flex items-center gap-2 flex-wrap"><span style="font-size:20px">${EV_ICON[e.type]}</span><b class="px-text" style="flex:1;min-width:0;overflow-wrap:anywhere">${escHtml(e.title)}</b><span class="px-chip" style="color:#aab0d8">${X.EV.timeText(e)}</span></div>
    ${e.desc ? `<div class="px-text text-sm mt-1" style="color:#aab0d8;overflow-wrap:anywhere">${X.nlines(e.desc)}</div>` : ''}${moreLine('看說明')}</div>`;
  const endedCard = e => `<div class="px-panel in mt-2" data-evcard="${escHtml(e.id)}" data-evphase="ended" ${openAttr(e.id)} style="padding:10px 14px;opacity:.85;cursor:pointer">
    <div class="flex items-center gap-2 flex-wrap"><span style="font-size:20px">${EV_ICON[e.type]}</span><b class="px-text" style="flex:1;min-width:0;overflow-wrap:anywhere">${escHtml(e.title)}</b><span class="px-chip" style="color:#aab0d8">已結束</span></div>
    <div class="px-text text-sm mt-1" style="color:#ffd98a">老師可能會寄獎品到信箱喔</div>${moreLine(e.type === 'ranking' ? '看最後的榜單' : '看說明')}</div>`;
  /* 常駐的抓蟲大作戰：永遠排在最上面，不會結束，也不是老師開的 */
  const bugCard = () => {
    const sc = Math.max(0, X.nw.bugScore || 0);
    return `<div class="px-panel in mt-3" data-bugcard ${openAttr(BUG_ID)} style="padding:12px 14px;border-color:#8ec96b;cursor:pointer">
      <div class="flex items-center gap-2 flex-wrap"><span style="font-size:24px">🐛</span><b class="px-text" style="color:#ffd98a;font-size:1.15em;flex:1;min-width:0">抓蟲大作戰</b>${X.nflags.bug ? '<span class="px-chip" style="color:#ffd98a">分數有變</span> ' : ''}<span class="px-chip" style="color:#8ec96b">常駐</span></div>
      <div class="px-text text-xs mt-1" style="color:#aab0d8">抓蟲榜</div>
      <div class="px-text mt-1" style="line-height:1.6">發現哪裡怪怪的，回報給老師。老師確認了就有分數，還能拿徽章！</div>
      <div class="px-text text-sm mt-2">我的抓蟲分：<b style="color:#8ec96b">${sc} 分</b></div>${moreLine('看榜單')}</div>`;
  };

  const secHead = t => `<div class="px-text mt-4" style="color:#ffd98a;font-weight:900;font-size:1.05em">${t}</div>`;
  const backBtn = '<button class="px-btn mt-3" data-nback>◀ 返回</button>';
  const bullets = lines => `<ul class="px-text mt-1" style="list-style:none;padding:0;font-size:.98em;line-height:1.65">${lines.map(l => `<li style="margin-top:4px;overflow-wrap:anywhere">・${escHtml(l)}</li>`).join('')}</ul>`;
  const noRead = '<div class="px-panel in px-text text-center mt-3" style="padding:18px">現在連不上網路，讀不到資料。</div>';

  /* 抓蟲大作戰：「🐛 抓蟲榜」分頁與活動詳情頁是同一份內容（withBack 只決定要不要放返回鍵），兩個入口才會一致 */
  function bugView(body, alive, withBack) {
    const MS = BUG_MILESTONES, tier = [1, 2, 3, 3];
    const mineHtml = score => {
      const next = MS.find(m => score < m), nm = next ? (wordById('bug' + next) || { w: '抓蟲徽章' }).w : '';
      return `<div class="mt-2">${X.bar(next ? score / next * 100 : 100, next ? 'xp' : 'ok')}<div class="px-text text-sm mt-1" data-bugmine>${next ? `你的抓蟲分：<b style="color:#8ec96b">${score} 分</b>。再拿 ${next - score} 分，就有「${escHtml(nm)}」！` : `你的抓蟲分：<b style="color:#8ec96b">${score} 分</b>。四個徽章都拿到了！`}</div></div>
        <div class="mt-3" style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px">${MS.map((m, i) => {
          const got = score >= m;
          return `<div data-bugbadge="${m}" data-got="${got ? 1 : 0}" style="text-align:center;min-width:0;opacity:${got ? 1 : .4};${got ? '' : 'filter:grayscale(1)'}">${PX.badge(tier[i], 3)}<div class="px-text" style="font-size:.82em;margin-top:2px;overflow-wrap:anywhere">${escHtml((wordById('bug' + m) || { w: '徽章' }).w)}</div><div style="color:#aab0d8;font-size:.82em">${m} 分</div></div>`;
        }).join('')}</div>`;
    };
    body.innerHTML = `${withBack ? backBtn : ''}<div class="px-title mt-3" data-bugview style="font-size:1.25em">🐛 抓蟲大作戰　<span class="px-chip" style="color:#8ec96b;font-size:.5em;vertical-align:middle">常駐</span></div>
      <p class="px-text text-sm mt-1" style="line-height:1.6">發現遊戲怪怪的地方，到「回報問題」寫下來；老師確認後就會上榜！</p>
      ${secHead('📖 規則與怎麼算分')}${bullets(['發現遊戲怪怪的地方，按上面的「🐛 回報問題」寫下來。', '寫清楚做了什麼事、看到什麼狀況，老師比較好確認。', '老師確認以後，依問題的嚴重程度，給你 1～3 分。', '分數會加起來，排進抓蟲榜。到 1、3、5、10 分，各有一個抓蟲徽章。'])}
      ${secHead('🏅 我的進度與徽章')}<div data-bugmine-box>${mineHtml(Math.max(0, X.nw.bugScore || 0))}</div>
      ${secHead('🏆 抓蟲榜')}<div data-rbmount="bug"></div>`;
    const box = body.querySelector('[data-bugmine-box]');
    mountRankBoard(body.querySelector('[data-rbmount]'), {
      alive,
      /* 重新整理要連自己的分數也重讀（force），不然老師剛確認的回報看不到 */
      load: async force => { if (!C.online()) throw new Error('offline'); await X.syncBoard(!!force); return X.NT.loadBugBoard(!!force); },
      shell: () => ({ id: 'bug', title: '前 10 名', unit: '分', scoreLabel: '抓蟲分', errorText: C.online() ? '榜單現在讀不到，等一下再試試看。' : '現在連不上網路，榜單讀不到。' }),
      toSpec: v => ({
        id: 'bug', title: '前 10 名', unit: '分', scoreLabel: '抓蟲分',
        rows: v.rows.map(r => ({ id: r.id, rank: r.rank, label: r.label, nick: r.nick, score: r.score, extra: `確認 ${r.n} 件`, mine: r.mine })),
        mine: v.mine.score > 0 ? { label: '我的抓蟲分', score: v.mine.score, status: `老師確認 ${v.mine.n} 件` } : null,
        outText: v.text, emptyText: '還沒有人上榜，快去找找看吧！'
      }),
      onData: v => { if (!v) return; X.markSeen('bug'); box.innerHTML = mineHtml(Math.max(0, v.mine.score)); }
    }).run(false);
  }
  const bugTab = (body, alive) => bugView(body, alive, false);

  const rankSpec = (e, v, ph) => ({
    id: e.id, title: `前 ${v.rows.length || BOARD_SIZE} 名`, unit: METRIC_UNIT[e.metric], scoreLabel: RANK_LABEL[e.metric],
    rows: v.rows.map((r, i) => ({ id: r.id, rank: i + 1, label: `${r.cls}・${r.seat}號`, nick: r.nick, score: r.text, mine: r.mine })),
    mine: { score: v.mine.s !== null ? X.EV.eventProgress(e).text : null, status: v.mine.s !== null ? (v.inTop ? '你在榜上喔！' : '') : X.EV.eventProgress(e).text },
    /* 自己的分數超出合理範圍：只對自己說明。結束以後「再快幾秒就上榜」沒有意義，不說 */
    outText: v.outOfRange ? '你的成績很特別，老師看過以後才會放上榜單喔。' : ph === 'ended' ? '' : v.text,
    emptyText: ph === 'ended' ? '這次沒有人上榜。' : '還沒有人上榜，你可以當第一個！'
  });

  async function evDetail(body, alive, id) {
    if (id === BUG_ID) { bugView(body, alive, true); return; }
    body.innerHTML = `${backBtn}<div class="px-panel in px-text text-center mt-3" data-msg style="padding:18px">讀活動中…</div>`;
    await X.EV.load();
    if (!alive()) return;
    const e = X.EV.visible().find(x => x.id === id);
    if (!e) { body.innerHTML = `${backBtn}<div class="px-panel in px-text text-center mt-3" data-noev style="padding:18px">找不到這個活動了，可能已經收起來囉。</div>`; return; }
    const ph = X.EV.phase(e), p = X.EV.eventProgress(e), myId = ME.docId;
    const items = e.items.map(X.itemLabel).filter(Boolean);
    const kind = e.type === 'ranking' ? `${EV_NAME[e.type]}・${METRIC_NAME[e.metric]}` : EV_NAME[e.type];
    let h = `${backBtn}<div class="px-panel in mt-3" data-evdetail="${escHtml(e.id)}" data-evphase="${ph}" style="padding:12px 14px;border-color:#e8b64c">
      <div class="flex items-center gap-2 flex-wrap"><span style="font-size:26px">${EV_ICON[e.type]}</span><b class="px-title" style="font-size:1.25em;flex:1;min-width:0;overflow-wrap:anywhere">${escHtml(e.title)}</b><span class="px-chip" style="color:${ph === 'ended' ? '#aab0d8' : '#8ec96b'}">${X.EV.timeText(e)}</span></div>
      <div class="px-text text-xs mt-1" style="color:#aab0d8">${escHtml(kind)}</div>
      ${e.desc ? `<div class="px-text mt-2" style="line-height:1.6;overflow-wrap:anywhere">${X.nlines(e.desc)}</div>` : ''}
      <div class="px-text text-xs mt-2" style="color:#aab0d8">${dateText(e.startAt)} ～ ${dateText(e.endAt - 1)}</div></div>
      ${secHead('📖 規則與怎麼算分')}${bullets(ruleLines(e))}`;
    if (items.length) h += `${secHead('🎁 獎勵')}<div class="flex gap-2 flex-wrap mt-1">${items.map(t => `<span class="px-chip" style="color:#ffd98a;font-size:.9em">${escHtml(t)}</span>`).join('')}</div>`;
    if (ph === 'soon') {
      body.innerHTML = h + `<div class="px-panel in px-text text-center mt-4" data-soonmsg style="padding:12px;color:#ffd98a">${escHtml(X.EV.timeText(e))}（${dateText(e.startAt)}）。先去委託板練功，等它開始吧！</div>`;
      return;
    }
    const ended = ph === 'ended';
    if (e.type === 'boost') {
      h += `${secHead('⚡ 說明')}<div class="px-text text-sm mt-1" style="line-height:1.65">${ended ? '這次的加倍已經結束了。' : `現在打贏魔物，${e.what === 'coins' ? '字元' : '獵人經驗'}就是 ×${e.mul}。結算畫面會寫「🎪 活動加倍」。`}</div>`;
      body.innerHTML = h; return;
    }
    if (e.type === 'hunt') {
      h += `${secHead('📈 我的進度')}<div class="mt-1">${X.bar(p.done ? 100 : p.n / e.goal * 100, p.done ? 'ok' : 'xp')}<div class="px-text text-sm mt-1">${p.text}</div></div>
        <div class="px-text text-sm mt-3" data-nornk style="color:#aab0d8;line-height:1.6">這個活動不比名次，自己打到就算達標。${ended ? (p.done ? '你達標了，獎勵已經領到囉。' : '這次沒有達標，下次再加油！') : ''}</div>`;
      body.innerHTML = h; return;
    }
    if (e.type === 'classwar') {
      h += `${secHead('📈 我的進度')}<div class="mt-1">${X.bar(p.n / e.per * 100, p.mineReached ? 'ok' : 'xp')}<div class="px-text text-sm mt-1">${p.text}${p.mineReached ? '　✓ 你達標了！' : ''}</div></div>
        ${secHead('🏫 我們班')}<div class="px-panel in mt-1" data-cwbox style="padding:8px 10px"><span class="px-text text-sm" style="color:#aab0d8">讀全班進度中…</span></div>
        ${secHead('🏆 同年級排行')}<div data-rbmount="cw"></div>`;
      body.innerHTML = h;
      const box = body.querySelector('[data-cwbox]');
      mountRankBoard(body.querySelector('[data-rbmount]'), {
        alive,
        load: async force => { if (!C.online()) throw new Error('offline'); return X.EV.classProgress(e, !!force); },
        shell: () => ({ id: 'cw-' + e.id, title: '同年級前 3 名', unit: '%', scoreLabel: '達標率', errorText: C.online() ? '全班進度現在讀不到，等一下再試試看。' : '現在連不上網路，讀不到全班進度。' }),
        toSpec: v => ({
          id: 'cw-' + e.id, title: `同年級前 ${v.top.length || 3} 名`, subtitle: '只列前 3 名的班級，不列最後一名。', unit: '%', scoreLabel: '達標率', mineMark: '← 我們班',
          rows: v.top.map((x, i) => ({ rank: i + 1, label: `${x.cls} 班`, score: x.pct, mine: x.mine })), emptyText: '還沒有班級的資料。'
        }),
        onData: v => {
          if (!v) { box.innerHTML = '<span class="px-text text-sm" style="color:#aab0d8">全班進度現在讀不到，等一下再試試看。</span>'; return; }
          box.innerHTML = cwLine(v) + (v.reached ? '' : `<div class="px-text text-sm mt-1" style="color:#aab0d8">${ended ? '這次全班沒有達標，下次再一起加油！' : `全班有 ${v.goalPct}% 的人達標，大家就有獎勵。一起加油！`}</div>`)
            + (ended && v.reached ? `<div class="px-text text-sm mt-1" style="color:#ffd98a">${p.cw ? '全班獎你已經領過了。' : p.n >= 1 ? '獎勵會在你進村或打開佈告欄時，自動送到你手上。' : '你這次沒有打倒魔物，沒有領到獎勵。'}</div>` : '');
        }
      }).run(false);
      return;
    }
    /* ranking */
    const need = runsNeed(e), nn = Math.min(p.n, need);
    h += `${secHead('📈 我的進度')}<div class="mt-1">${X.bar(nn / need * 100, p.s !== null ? 'ok' : 'xp')}<div class="px-text text-sm mt-1" data-rkprog>${need > 1 ? `有效場次 ${nn} / ${need}${p.s !== null ? '，已經有分數了' : '，打滿才有分數'}` : p.n ? `有效場次 ${p.n}` : '還沒參加，打倒一隻就有分數'}</div></div>
      ${secHead(ended ? '🏁 最後的榜單' : '🏆 目前排名')}`;
    const snapRows = ended ? finalRows(e, myId) : null;
    const award = ended ? awardList(e, myId) : null;
    if (snapRows) {
      /* 老師已經存了名次（發獎用的快照）：最後的榜單以那份為準，之後分數怎麼變都不影響 */
      h += rankBoardHtml({ id: e.id, title: `前 ${snapRows.length || BOARD_SIZE} 名`, unit: METRIC_UNIT[e.metric], scoreLabel: RANK_LABEL[e.metric], rows: snapRows, refresh: false, emptyText: '這次沒有人上榜。',
        mine: p.s !== null ? { score: p.text, status: snapRows.some(r => r.mine) ? '你在榜上喔！' : '' } : { score: null, status: p.text } });
    } else h += '<div data-rbmount="rk"></div>';
    if (ended && !award) h += `<div class="px-panel in px-text text-center mt-3" data-notawarded style="padding:10px;color:#ffd98a">老師可能會寄獎品到信箱喔</div>`;
    if (award) {
      const mineWin = award.winners.find(w => w.mine);
      const partLabels = award.part.map(X.itemLabel).filter(Boolean).join('、');
      h += `${secHead('🎁 得獎名單')}${rankBoardHtml({ id: 'award-' + e.id, title: '拿到獎品的人', subtitle: partLabels ? `有參加的人都有參加獎：${partLabels}${award.partCount ? `（${award.partCount} 人）` : ''}` : '', rows: award.winners.map(w => ({ id: w.id, rank: w.rank, label: w.label, nick: w.nick, score: w.score, extra: w.items.map(X.itemLabel).filter(Boolean).join('、'), mine: w.mine })), refresh: false, emptyText: '這次沒有名次獎。',
        mine: { label: '我的獎品', score: mineWin ? mineWin.items.map(X.itemLabel).filter(Boolean).join('、') : null, status: mineWin ? '已經寄到信箱囉。' : award.myPart ? '你拿到參加獎了，已經寄到信箱囉。' : '這次沒有拿到獎品，下次再加油！' } })}`;
    }
    body.innerHTML = h;
    const mount = body.querySelector('[data-rbmount]');
    if (mount) mountRankBoard(mount, {
      alive,
      load: async force => { if (!C.online()) throw new Error('offline'); return X.EV.eventBoard(e, !!force); },
      shell: () => ({ id: e.id, title: '前 10 名', unit: METRIC_UNIT[e.metric], scoreLabel: RANK_LABEL[e.metric], mine: { score: p.s !== null ? p.text : null, status: p.s !== null ? '' : p.text }, errorText: C.online() ? '榜單現在讀不到，等一下再試試看。' : '現在連不上網路，榜單讀不到。' }),
      toSpec: v => rankSpec(e, v, ph)
    }).run(false);
  }

  async function eventsTab(body, alive) {
    if (!C.online()) { body.innerHTML = bugCard() + '<div class="px-panel in px-text text-center mt-3" style="padding:18px">現在連不上網路，活動讀不到。</div>'; return; }
    body.innerHTML = bugCard() + '<div class="px-panel in px-text text-center mt-3" data-msg style="padding:18px">讀活動中…</div>';
    await X.EV.load();
    if (!alive()) return;
    const g = X.EV.groups();
    let html = bugCard();
    if (!g.active.length) html += `<div class="px-panel in px-text text-center mt-3" data-noev style="padding:18px">現在沒有活動，先去委託板打怪吧！</div>`;
    if (g.active.length) html += g.active.map(activeCard).join('');
    if (g.soon.length) html += `<div class="px-text text-sm mt-4" style="color:#aab0d8;font-weight:900">快開始</div>${g.soon.map(soonCard).join('')}`;
    if (g.ended.length) html += `<div class="px-text text-sm mt-4" style="color:#aab0d8;font-weight:900">剛結束</div>${g.ended.map(endedCard).join('')}`;
    body.innerHTML = html;
    X.markSeen('ev');
    /* 班級挑戰卡片只補一行全班進度（榜單在詳情頁）；讀的是同一份 60 秒快取，點進去就不用再等 */
    g.active.filter(e => e.type === 'classwar').forEach(async e => {
      const el = [...body.querySelectorAll('[data-cwx]')].find(x => x.getAttribute('data-cwx') === e.id);
      if (!el) return;
      try { const v = await X.EV.classProgress(e); if (alive()) el.innerHTML = cwLine(v); } catch (er) { console.warn('讀全班進度失敗', er); if (alive()) el.textContent = '全班進度現在讀不到，等一下再試試看。'; }
    });
    X.eventsCheck();
  }

  Object.assign(X, { bugTab, evDetail, eventsTab });
}
