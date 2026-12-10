/* 榮譽碑（2a）學生端：HR／戰力／主線完成／地圖探索榜，範圍分班級／年級／全校，即時查 mg_scores（不再讀老師端算的 mg_nw_board）。
   前半 node：levelStats 排序欄位、readLevelBoard（假 fb）、fastRecords；後半 browser：假 Firebase，window.__FS 直接塞 mg_scores（含 nwGrade／nwHr…排序欄位）。
   涵蓋：四個分頁、三個範圍、各範圍只有該範圍的人、同分同名次、神秘獵人（mg_bugboard.hideNick）、沒有排序欄位的人不上榜、畫面沒有真名／docId／uid、
   快取 1 分鐘、讀取失敗＋重試、三年級沒有榜、沒開放不開、委託板紀錄保持人（nw.fastMk）。姓名全是假的。
   用法：python3 -m http.server 8765 &；NODE_PATH=$(npm root -g) node tools/browser-test/nw17.test.js /tmp */
const fs = require('fs'), path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const NOW = Date.now();
const ME_NAME = '勇者小明', MY_NICK = ME_NAME;   // 榜上的名字就是登入名字（nwNick＝name），別人的真名用「真名N」

/* mg_scores 一份：排序欄位跟 app/store.js 的 extra 同一套（nwGrade／nwHr／nwPw／nwMain／nwExp），名字用 nwNick */
const stu = (cls, seat, nick, v) => {
  const grade = ({ 四: '4', 五: '5', 六: '6' })[cls[0]] || '';
  return [`mg_scores/${cls}_${seat}號`, { className: cls, seat, name: '真名' + seat, nwNick: nick, nwCls: cls, nwGrade: grade, nwHr: v.hr || 0, nwPw: v.pw || 0, nwMain: v.main || 0, nwExp: v.exp || 0, nw: { hr: v.hr || 0, fastMk: v.fastMk || {} } }];
};
const docsOf = list => Object.fromEntries(list.map(a => stu(...a)));
/* 五年級：3 班（我在裡面）、4 班；四、六年級各幾個，用來驗「年級」「全校」的範圍 */
const PEOPLE = [
  ['五年級3班', 5, MY_NICK, { hr: 12, pw: 10, main: 2, exp: 3, fastMk: { 'coo:1': 44 } }],   // 我：app 登入後會照真的存檔重寫排序欄位，所以數字要跟下面 open() 的存檔對得上（hr 12、主線 2 個、草原 ★3、初心武器戰力 10）
  ['五年級3班', 6, '同班甲', { hr: 20, pw: 150, main: 20, exp: 12, fastMk: { 'coo:1': 41.3 } }],
  ['五年級3班', 7, '同班乙', { hr: 12, pw: 60, main: 5, exp: 2, fastMk: { 'coo:1': 60.1 } }],
  ['五年級4班', 1, '別班甲', { hr: 30, pw: 40, main: 25, exp: 20, fastMk: { 'coo:1': 38.2 } }],
  ['五年級4班', 2, '別班乙', { hr: 8, pw: 200, main: 3, exp: 1 }],
  ['四年級1班', 1, '四年級甲', { hr: 40, pw: 300, main: 30, exp: 25, fastMk: { 'coo:1': 30 } }],
  ['六年級2班', 3, '六年級甲', { hr: 45, pw: 100, main: 33, exp: 30 }],
  ['五年級4班', 9, '沒欄位', {}]   // 全部 0（還沒存過新欄位）：不能上榜
];
const BUGBOARD = { 'mg_bugboard/五年級4班_1號': { hideNick: true } };

(async () => {
  const { levelStats } = await import('../../core/ranking/rank-lv.js');
  const K = await import('../../screens/rank.js');
  const RB = await import('../../art/rankboard.js');
  const LB = await import('../../svc/level-board.js');
  const FR = await import('../../svc/fast-records.js');
  const D = await import('../../data/monsters.js');

  /* ═══ A. 純函式 ═══ */
  ok(same(levelStats({ hr: 7, quest: { done: ['1-0', '1-1', 'zzz'] }, zone: { grass: 5, forest: 9, coast: 2 } }), { nwHr: 7, nwMain: 2, nwExp: 12 }), 'levelStats：主線只算認得的任務、探索＝各區最高星加總（每區最多 5）');
  ok(same(levelStats({}), { nwHr: 0, nwMain: 0, nwExp: 0 }), 'levelStats：空存檔全是 0');
  ok(K.gradeOfClass('五年級3班') === '5' && K.gradeOfClass('三年級2班') === null, 'gradeOfClass：四五六年級才有榜');
  ok(same(K.RANK_TABS.map(x => x[0]), ['hr', 'pw', 'main', 'exp']) && same(K.SCOPE_TABS.map(x => x[0]), ['class', 'grade', 'school']), 'RANK_TABS 四個榜、SCOPE_TABS 三個範圍');

  /* readLevelBoard：用假 fb（跟 mock 同樣語意的簡版）驗查詢條件與整理 */
  const fakeDocs = Object.entries(docsOf(PEOPLE)).map(([p, d]) => ({ id: p.split('/')[1], data: () => d }));
  const calls = [];
  const getF = (d, f) => (f.match(/`[^`]*`|[^.]+/g) || []).map(x => x.replace(/`/g, '')).reduce((o, k) => (o === undefined || o === null ? undefined : o[k]), d);
  const cmp = { '==': (a, v) => a === v, '>': (a, v) => a > v, '<=': (a, v) => a <= v, '>=': (a, v) => a >= v, in: (a, v) => v.includes(a) };
  const fb = {
    where: (f, op, v) => ({ k: 'w', f, op, v }), orderBy: (f, d) => ({ k: 'o', f, d }), limit: n => ({ k: 'l', n }), documentId: () => '__name__',
    list: async (db, col, ...c) => {
      calls.push([col, c.map(x => x.k === 'w' ? `${x.f}${x.op}${x.v}` : x.k === 'o' ? `order ${x.f}` : `limit ${x.n}`).join(',')]);
      let ds = col === 'mg_bugboard' ? Object.entries(BUGBOARD).map(([p, d]) => ({ id: p.split('/')[1], data: () => d })) : fakeDocs;
      ds = ds.filter(d => c.filter(x => x.k === 'w').every(x => cmp[x.op](x.f === '__name__' ? d.id : getF(d.data(), x.f), x.v)));
      const o = c.find(x => x.k === 'o'); if (o) ds = ds.filter(d => getF(d.data(), o.f) !== undefined).sort((a, b) => (getF(b.data(), o.f) - getF(a.data(), o.f)) * (o.d === 'asc' ? -1 : 1));
      const l = c.find(x => x.k === 'l'); if (l) ds = ds.slice(0, l.n);
      return { forEach: f => ds.forEach(f) };
    }
  };
  const env = { fb, db: {}, withTimeout: p => p };
  const g5 = await LB.readLevelBoard(env, { kind: 'grade', grade: '5' });
  ok(same(g5.hr.map(r => [r.c, r.s, r.v, r.r]), [['504', 1, 30, 1], ['503', 6, 20, 2], ['503', 5, 12, 3], ['503', 7, 12, 3], ['504', 2, 8, 5]]), '年級榜 HR：只有五年級、由大到小、同分同名次（3、3、5）、沒有欄位的人不上榜');
  ok(g5.hr[0].n === '神秘獵人' && g5.hr[1].n === '同班甲', '年級榜：mg_bugboard 隱藏暱稱的人顯示神秘獵人');
  ok(g5.pw[0].v === 200 && g5.main[0].v === 25 && g5.exp[0].v === 20, '年級榜：戰力、主線、探索各自照自己的欄位排');
  const c3 = await LB.readLevelBoard(env, { kind: 'class', cls: '五年級3班' });
  ok(same(c3.hr.map(r => r.s), [6, 5, 7]) && c3.hr.every(r => r.c === '503'), '班級榜：只有同班');
  const sc = await LB.readLevelBoard(env, { kind: 'school' });
  ok(sc.hr.length === 7 && sc.hr[0].v === 45 && sc.hr.some(r => r.c === '401') && sc.hr.some(r => r.c === '602'), '全校榜：四五六年級都在、最高的在最前面');
  ok(calls.some(c => c[0] === 'mg_scores' && c[1].startsWith('nwGrade==5,nwHr>0,nwHr<=50,order nwHr')) && calls.some(c => c[1].startsWith('nwCls==五年級3班,')) && calls.some(c => c[1].startsWith('nwHr>0,')), '查詢條件：年級＝nwGrade、班級＝nwCls、全校不加範圍；HR 有合理上限');

  /* fastRecords：同年級前 4 名（第 4 名給破紀錄排除自己用）、人做不到的秒數排除 */
  FR.clearFastRecords();
  const fr = await FR.fastRecords(env, '5', 'coo:1');
  ok(same(fr.map(r => [r.c, r.s, r.v]), [['504', 1, 38.2], ['503', 6, 41.3], ['503', 5, 44], ['503', 7, 60.1]]) && fr[0].n === '神秘獵人', 'fastRecords：同年級（四年級的 30 秒不算）、快到慢、隱藏暱稱顯示神秘獵人');
  const spec = K.levelSpecOf('hr', g5, { className: '五年級3班', seat: 5 }, 12, 'grade');
  const txt = RB.rankBoardHtml(spec).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
  ok(spec.title === '年級獵人等級 前 10 名' && spec.rows.filter(r => r.mine).length === 1 && txt.includes('← 你') && !/真名|_\d+號|uid/.test(txt), 'levelSpecOf：標題帶範圍、認得自己、畫面沒有真名／docId');
  ok(K.levelSpecOf('exp', g5, { className: '五年級3班', seat: 5 }, 0, 'school').title === '全校地圖探索 前 10 名', 'levelSpecOf：全校／地圖探索標題');

  await browserPart();
  console.log(fails ? `\n${fails} 項失敗` : '\n全部通過');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });

/* ═══ B. 瀏覽器：學生端畫面 ═══ */
/* ═══ B. 瀏覽器：學生端畫面 ═══ */
async function browserPart() {
  let chromium;
  try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP 瀏覽器那一半（沒有 playwright）'); return; }
  const M = path.join(__dirname, 'mock') + '/', OUT = process.argv[2] || require('os').tmpdir();
  const css = require('./tw.js')(OUT);
  const SHOT = n => `/tmp/rank2a-${n}.png`;
  /* 跟 nw16 一樣，只在測試裡替換：加 window.__DENY_READ（符合的路徑讀取一律 permission-denied），不改 mock 檔 */
  const fsSrc = fs.readFileSync(M + 'fs.js', 'utf8')
    .replace('function ruleCheck(db, op, path, data, exists) {', 'function ruleCheck(db, op, path, data, exists) { if (window.__DENY_READ && (op === "get" || op === "list") && new RegExp(window.__DENY_READ).test(path)) { const e = new Error("denied (mock)"); e.code = "permission-denied"; throw e; }');
  ok(fsSrc.includes('__DENY_READ'), '（測試用假資料庫：讀取拒絕替換成功）');
  const NOTICE_ID = /export const NOTICES = \[\s*\{ id: '([^']+)'/.exec(fs.readFileSync(path.join(__dirname, '../../data/notices.js'), 'utf8'))[1];
  const browser = await chromium.launch();
  const { sha256Hex } = await import('../../nw-access.js');
  const hash = await sha256Hex('Test-Pass_9!x');

  /* o: grade/cls/seat、stages、boards（{ '5': 文件 }）、fastMk、vw、deny、intro */
  async function open(o = {}) {
    const grade = o.grade || '五年級', cls = o.cls || '3班', seat = o.seat || 5, className = grade + cls, id = `${className}_${seat}號`;
    const p = await browser.newPage({ viewport: { width: o.vw || 1200, height: o.vh || 900 } });
    const errs = [], cons = []; p.errs = errs; p.cons = cons; p.on('dialog', d => d.accept());
    p.on('pageerror', e => errs.push('pageerror: ' + e.message));
    p.on('console', m => { cons.push(m.type() + ': ' + m.text()); if (m.type() === 'error' && !/Failed to load resource|Missing or insufficient|permission|denied/.test(m.text())) errs.push('console: ' + m.text()); });
    const seed = { ['mg_scores/' + id]: { className, seat, name: ME_NAME, bestLevel: 10, bestScore: 20, scoreVer: 2, plays: 9, tutorialDone: true, talentIntroDone: true, tier: 'B', balanceVer: 3, punctDone: true,
        nw: { v: 1, savedAt: 5, hr: 12, zone: { grass: 3, forest: 0 }, look: { style: 1, hair: 2, skin: 1 }, starter: 'dagger', quest: { done: ['1-0', '1-0a'] }, items: { potion: 3 }, intro: { hub: 1, notice: 1 }, seenNotice: NOTICE_ID, nameSet: 1, nameNote: 1, fastMk: o.fastMk || {} } },
      ['mg_scores/五年級4班_1號']: { className: '五年級4班', seat: 1, name: '真名甲', nw: { hr: 9, hrExp: 1, hunts: 3, fastest: { 'grass:1': 12 } } },
      ['mg_scores/五年級4班_2號']: { className: '五年級4班', seat: 2, name: '真名乙', nw: { hr: 3, hrExp: 1, hunts: 3 } },
      ['mg_nw_board_private/5']: { v: 1, secret: '老師才看得到', students: { 五年級4班_1號: { n: '真名甲' } } },
      ['mg_nw_runs/五年級4班_1號_1']: { id: '五年級4班_1號', uid: 'uid-secret-1', q: [2, 5, 2400, 2] } };
    const mine = seed['mg_scores/' + id], theirs = (o.docs || {})['mg_scores/' + id];   // 我自己那份：存檔用這支測試的，再加上排序欄位與 fastMk
    Object.assign(seed, o.docs || {});
    if (theirs) seed['mg_scores/' + id] = Object.assign({}, theirs, mine, { nw: Object.assign({}, mine.nw, { fastMk: theirs.nw.fastMk }) });
    await p.addInitScript(a => {
      window.__FS = a.s; window.__RULES = true; window.__NW_LVGATE__ = false; localStorage.clear(); localStorage.setItem('mg_nw_fast', '1');
      window.__NW_CODE_HASH__ = a.hash; localStorage.setItem('mg_nw_code', a.hash); window.__NW_NOGIFT__ = true; if (!a.intro) window.__NW_NOINTRO__ = true;
      if (a.stages) window.__NW_STAGES__ = a.stages; if (a.deny) window.__DENY_READ = a.deny;
      window.confetti = () => {}; window.html2canvas = async () => document.createElement('canvas');
    }, { s: seed, hash, stages: o.stages === undefined ? ['1', '2a'] : o.stages, deny: o.deny, intro: !!o.intro });
    await p.route('**/*', rt => {
      const u = rt.request().url();
      if (u.startsWith('http://localhost')) return rt.continue();
      if (u.includes('cdn.tailwindcss.com')) return rt.fulfill({ contentType: 'application/javascript', body: `const s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.appendChild(s);` });
      const m = u.includes('firebase-app') ? 'app.js' : u.includes('firebase-auth') ? 'auth.js' : u.includes('firebase-firestore') ? 'fs.js' : null;
      if (m) return rt.fulfill({ contentType: 'application/javascript', body: m === 'fs.js' ? fsSrc : fs.readFileSync(M + m, 'utf8') });
      return rt.abort();
    });
    await p.goto((process.env.TH_BASE || 'http://localhost:8765') + '/index.html'); await p.waitForFunction(() => window.__NWG, null, { timeout: 15000 }); await p.waitForTimeout(500);
    await p.selectOption('#in-grade', grade); await p.selectOption('#in-class', cls); await p.fill('#in-seat', String(seat)); await p.waitForTimeout(900);
    await p.click('#btn-enter'); await p.waitForTimeout(1000);
    await p.click('#nw-door'); await p.waitForTimeout(1800);
    return p;
  }
  const rankBtn = p => p.click('.vb[data-bld="rank"]');
  const openRank = async (p, o = {}) => { await p.evaluate(() => { window.__READS = []; }); await rankBtn(p); if (!o.nowait) { await p.waitForSelector('#nw-rank', { timeout: 4000 }); await p.waitForFunction(() => { const b = document.querySelector('#nw-rank [data-rankboard]'); return document.querySelector('#nw-rank [data-rk-nograde]') || (b && b.dataset.rbState !== 'loading'); }, null, { timeout: 5000 }); await p.waitForTimeout(150); } };
  const T = (p, sel) => p.textContent(sel).then(t => t.replace(/\s+/g, ' ').trim());
  const sheetT = p => T(p, '#nw-rank');
  const reads = p => p.evaluate(() => (window.__READS || []).map(x => `${x.op} ${x.path}`));
  const listReads = p => reads(p).then(l => l.filter(x => /^list mg_scores/.test(x)));
  const tab = async (p, id) => { await p.click(`#nw-rank [data-rk-tab="${id}"]`); await p.waitForTimeout(200); };
  const noErr = (p, m = '沒有 JS 錯誤') => ok(p.errs.length === 0, m + (p.errs.length ? '：' + p.errs.join(' | ') : ''));
  const hscroll = p => p.evaluate(() => { const s = document.querySelector('#nw-rank'), pn = s && s.firstElementChild; return { page: document.documentElement.scrollWidth - innerWidth, sheet: s ? s.scrollWidth - s.clientWidth : 0, panel: pn ? pn.scrollWidth - pn.clientWidth : 0, cut: s ? [...s.querySelectorAll('button,select')].filter(x => x.getBoundingClientRect().right > innerWidth + 1).length : 0 }; });
  const rowsOf = p => p.$$('#nw-rank [data-rbrow]');
  const REAL = /真名|本名|_\d+號|uid-secret|老師才看得到/;


  const rowsT = p => p.$$eval('#nw-rank [data-rbrow]', els => els.map(e => e.textContent.replace(/\s+/g, ' ').trim()));
  const scope = async (p, id) => { await p.click(`#nw-rank [data-rk-scope="${id}"]`); await p.waitForTimeout(700); };
  const DOCS = Object.assign(docsOf(PEOPLE), BUGBOARD);

  /* ── 1. 主要流程：五年級 3 班的我 ── */
  {
    const p = await open({ docs: DOCS });
    await openRank(p);
    const rd = await reads(p);
    ok(!rd.some(x => /mg_nw_board|mg_nw_runs/.test(x)), `開榜不碰 mg_nw_board／mg_nw_runs（讀取：${rd.join('、')}）`);
    ok((await T(p, '[data-rk-head]')).includes('榮譽碑・五年級'), '標題：榮譽碑・五年級');
    const tabs = await p.$$eval('#nw-rank [data-rk-tab]', els => els.map(e => [e.dataset.rkTab, e.textContent.trim(), e.className.includes('gold')]));
    ok(same(tabs.map(x => x[0]), ['hr', 'pw', 'main', 'exp']) && tabs[0][2] && !tabs[1][2], '四個分頁：獵人等級、戰力、主線、探索；預設「獵人等級」');
    const scopes = await p.$$eval('#nw-rank [data-rk-scope]', els => els.map(e => [e.dataset.rkScope, e.textContent.trim(), e.className.includes('gold')]));
    ok(same(scopes.map(x => x[1]), ['班級', '年級', '全校']) && scopes[1][2] && !scopes[0][2], '三個範圍：班級、年級、全校；預設「年級」');
    ok(!(await sheetT(p)).includes('老師更新'), '說明文字不再說「由老師更新」');
    let rows = await rowsT(p), txt = await sheetT(p);
    ok(rows.length === 5 && rows[0].includes('神秘獵人') && rows[0].includes('HR 30') && rows[1].includes('同班甲') && rows[4].includes('HR 8'), `年級 HR 榜：5 列、第 1 名被隱藏暱稱（${rows.length} 列）`);
    ok(rows.filter(r => r.includes('← 你')).length === 1 && rows.find(r => r.includes('← 你')).includes(MY_NICK), '認得自己（← 你），名字是榜上的暱稱');
    ok(!REAL.test(txt) && !/真名\d|四年級甲|六年級甲/.test(txt), '畫面沒有真名／docId／uid，年級榜沒有別的年級');
    await p.screenshot({ path: SHOT('grade') });
    await tab(p, 'pw'); rows = await rowsT(p);
    ok(rows[0].includes('別班乙') && rows[0].includes('戰力 200'), '戰力榜：照戰力排');
    await tab(p, 'main'); rows = await rowsT(p);
    ok(rows[0].includes('主線 25') && (await T(p, '#nw-rank [data-rb-title], #nw-rank')).includes('年級主線完成'), '主線榜：照主線完成數排、標題寫範圍');
    await tab(p, 'exp'); rows = await rowsT(p);
    ok(rows[0].includes('探索 20') && (await T(p, '#nw-rank')).includes('最多 35'), '探索榜：照探索排、說明寫最多 35');
    /* 範圍 */
    await tab(p, 'hr'); await scope(p, 'class'); rows = await rowsT(p);
    ok(rows.length === 3 && rows.every(r => /勇者小明|同班/.test(r)) && (await sheetT(p)).includes('班級獵人等級'), '班級榜：只有 3 班的 3 人');
    await scope(p, 'school'); rows = await rowsT(p);
    ok(rows.length === 7 && rows[0].includes('HR 45') && (await sheetT(p)).includes('全校獵人等級'), '全校榜：四五六年級都有（7 人），最高的在最前面');
    const before = (await listReads(p)).length;
    await scope(p, 'grade'); await scope(p, 'school');
    ok((await listReads(p)).length === before, '切回看過的範圍：1 分鐘內不重讀（快取）');
    noErr(p); await p.close();
  }

  /* ── 2. 讀取失敗與重試 ── */
  {
    const p = await open({ docs: DOCS });
    await p.evaluate(() => { window.__DENY_READ = '^mg_scores'; });   // 進村之後才擋，榜單的查詢讀不到
    await openRank(p);
    ok(await p.isVisible('#nw-rank [data-rb-error]') && (await T(p, '#nw-rank [data-rb-error]')).includes('榮譽碑現在讀不到') && await p.isVisible('#nw-rank [data-rb-retry]'), '讀取失敗：顯示「榮譽碑現在讀不到」＋「再試一次」');
    await p.evaluate(() => { window.__DENY_READ = null; });
    await p.click('#nw-rank [data-rb-retry]'); await p.waitForTimeout(800);
    ok(!(await p.$('#nw-rank [data-rb-error]')) && (await rowsOf(p)).length === 5, '按「再試一次」：恢復正常');
    await p.close();
  }

  /* ── 3. 三年級沒有榜；沒開放 2a 不開 ── */
  {
    const p = await open({ grade: '三年級', docs: DOCS });
    await openRank(p);
    ok(await p.isVisible('#nw-rank [data-rk-nograde]') && (await listReads(p)).length === 0, '三年級：友善提示、不讀資料');
    await p.close();
    const q = await open({ stages: ['1', '2b', '3s'], docs: DOCS });
    await rankBtn(q).catch(() => {}); await q.waitForTimeout(800);
    ok(!(await q.$('#nw-rank')) && (await listReads(q)).length === 0, '沒開 2a：榮譽碑打不開、不讀榜單');
    await q.close();
  }

  /* ── 4. 手機 390 寬：不橫向捲動 ── */
  {
    const p = await open({ docs: DOCS, vw: 390, vh: 800 });
    await openRank(p);
    const h = await hscroll(p);
    ok(h.page <= 1 && h.sheet <= 1 && h.panel <= 1, `手機 390 寬：不橫向捲動（${JSON.stringify([h.page, h.sheet, h.panel])}）`);
    await p.screenshot({ path: SHOT('mobile') }); await p.close();
  }

  /* ── 5. 委託板的魔物資訊：同年級最快前三名（紀錄保持人） ── */
  {
    const p = await open({ docs: DOCS });
    await p.click('.vb[data-bld="board"]'); await p.waitForSelector('#nwbd-info', { timeout: 6000 }); await p.waitForTimeout(1500);
    const info = await T(p, '#nwbd-info');
    ok(info.includes('🏆 紀錄保持人') && info.includes('打贏擠進前三名，有字元獎勵'), '委託板：魔物資訊有「紀錄保持人」與獎勵提示（' + info.slice(-80) + '）');
    ok((await p.$$eval('#nwbd-info [data-rec] span', e => e.length)) <= 3 && !REAL.test(info), '委託板：最多 3 位，沒有真名／docId／uid');
    ok(!(await reads(p)).some(x => /mg_nw_board/.test(x)), '委託板不再讀 mg_nw_board');
    noErr(p, '委託板紀錄保持人沒有 JS 錯誤'); await p.close();
    const q = await open({ stages: ['1', '2b', '3s'], docs: DOCS });
    await q.click('.vb[data-bld="board"]'); await q.waitForSelector('#nwbd-info', { timeout: 6000 }); await q.waitForTimeout(1200);
    ok(!(await T(q, '#nwbd-info')).includes('紀錄保持人') && (await listReads(q)).length === 0, '沒開 2a：委託板不顯示紀錄保持人、也不讀榜單');
    await q.close();
  }
  await browser.close();
}
