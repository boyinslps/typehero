/* 稱號特效（抓蟲系 glitch＋職業除錯師代碼雨）：背包人物卡與編輯器預覽、舊世界大廳與排行榜、教師頁人物卡。
   驗：抓蟲新手沒有特效；隊長／達人／大師／職業除錯師各有自己的 class 且動畫真的在跑（CSS 有載入）；
   取最高階的詞條；文字內容不被特效多加字；減少動態時動畫關掉。開 __RULES，資料都是假名。
   截圖：$OUT/nw44-*.png（動畫先凍在固定的一格，好比對）。 */
const { chromium } = require('playwright'); const fs = require('fs');
const path = require('path'); const M = path.join(__dirname, 'mock') + '/'; const OUT = process.argv[2] || require('os').tmpdir();
const css = require('./tw.js')(OUT);
let CODE_H = ''; let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const NOTICE_ID = /export const NOTICES = \[\s*\{ id: '([^']+)'/.exec(fs.readFileSync(path.join(__dirname, '../../data/notices.js'), 'utf8'))[1];
const C = '五年級3班';
const TIERS = [[5, '抓蟲新手', 'bug1', 0], [6, '抓蟲隊長', 'bug3', 1], [7, '抓蟲達人', 'bug5', 2], [8, '抓蟲大師', 'bug10', 3], [9, '職業除錯師', 'bugking', 4]];
const WORDS = ['novice', 'bug1', 'bug3', 'bug5', 'bug10', 'bugking'];
const stu = (seat, title, ids) => ({ className: C, seat, name: '學生' + seat, nwCls: C, bestLevel: 10, bestScore: 30 - seat, scoreVer: 2, bestKills: 40, plays: 9, tutorialDone: true, talentIntroDone: true, tier: 'B', balanceVer: 3, nwTitle: title, nwTitleN: ids.length,
  nw: { v: 1, savedAt: Date.now(), look: { style: 1, hair: 2, skin: 1 }, starter: 'staff', quest: { done: ['1-0'] }, items: {}, intro: { hub: 1, mail: 1, notice: 1 }, seenNotice: NOTICE_ID, hr: 5, words: WORDS, title, titleParts: ids } });
const seed = () => Object.fromEntries([['mg_admins/T1', { ok: true }]].concat(TIERS.map(([seat, w, id]) => [`mg_scores/${C}_${seat}號`, stu(seat, w, [id])]),
  [[`mg_scores/${C}_10號`, stu(10, '新手抓蟲達人', ['novice', 'bug5'])], [`mg_scores/${C}_11號`, stu(11, '見習鐵匠見習鐵匠', ['rookie', 'smith5', 'smith1'])]]));
const route = p => p.route('**/*', r => {
  const u = r.request().url();
  if (u.startsWith('http://localhost')) return r.continue();
  if (u.includes('cdn.tailwindcss.com')) return r.fulfill({ contentType: 'application/javascript', body: `const s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.appendChild(s);` });
  const m = u.includes('firebase-app') ? 'app.js' : u.includes('firebase-auth') ? 'auth.js' : u.includes('firebase-firestore') ? 'fs.js' : null;
  if (m) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(M + m, 'utf8') });
  return r.abort();
});
const page = async (b, vp, init) => {
  const p = await b.newPage({ viewport: vp, deviceScaleFactor: 2 }); p.errs = []; p.on('dialog', d => d.accept());
  p.on('pageerror', e => p.errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|permission|Missing or insufficient/.test(m.text())) p.errs.push('console: ' + m.text()); });
  await p.addInitScript(init, { s: seed(), h: CODE_H }); await route(p); return p;
};
const freeze = (p, ms) => p.evaluate(ms => document.getAnimations().forEach(a => { a.pause(); a.currentTime = ms; }), ms);
/* 某個選取範圍裡的特效 span：階級、動畫名（沒載到 CSS 時是 none）、文字 */
const fx = (p, scope) => p.$$eval(`${scope} .tfx`, els => els.map(e => ({ r: +e.dataset.fx, cls: e.className, text: e.querySelector('.tfx-t').textContent, anim: [getComputedStyle(e), getComputedStyle(e, '::before'), getComputedStyle(e, '::after'), ...[...e.querySelectorAll('.tfx-r')].map(i => getComputedStyle(i))].map(s => s.animationName).filter(n => n !== 'none') })));
const login = async (p, seat) => {
  await p.goto((process.env.TH_BASE || 'http://localhost:8765') + '/index.html');
  await p.waitForFunction(() => window.__NWG, null, { timeout: 15000 }); await p.waitForTimeout(500);
  await p.selectOption('#in-grade', '五年級'); await p.selectOption('#in-class', '3班');
  await p.fill('#in-seat', String(seat)); await p.waitForTimeout(900); await p.click('#btn-enter'); await p.waitForTimeout(1300);
};
const student = (b, w, h = 900) => page(b, { width: w, height: h }, a => { window.__NW_STAGES__ = ['1']; window.__BOARD_ROT__ = false; window.__NW_NOGIFT__ = true; window.__NW_NOINTRO__ = true; window.__NW_LVGATE__ = false; window.__RULES = true; window.__FS = a.s; localStorage.clear(); window.__NW_CODE_HASH__ = a.h; localStorage.setItem('mg_nw_code', a.h); window.confetti = () => {}; window.html2canvas = async () => document.createElement('canvas'); });

(async () => {
  const { sha256Hex } = await import('../../nw-access.js'); CODE_H = await sha256Hex('Test-Pass_9!x');
  const b = await chromium.launch();

  /* ── 舊世界大廳與排行榜（只有字串＋詞條數） ── */
  {
    const p = await student(b, 1200);
    await login(p, 8);
    let f = await fx(p, '#lobby-who');
    ok(f.length === 1 && f[0].r === 3 && f[0].text === '抓蟲大師' && f[0].anim.length > 0, '大廳：抓蟲大師有階級 3 的特效且動畫在跑 ' + JSON.stringify(f));
    ok((await p.textContent('#lobby-who')).includes('抓蟲大師'), '大廳的稱號字沒有被特效多加字');
    await p.click('#btn-rank'); await p.waitForTimeout(900);
    const rows = await p.$$eval('#rank-list .rank-row', rs => rs.map(r => ({ name: r.querySelector('.rank-name').textContent, fx: [...r.querySelectorAll('.tfx')].map(e => +e.dataset.fx) })));
    const rk = n => (rows.find(r => r.name.includes(n)) || { fx: ['找不到'] }).fx.join();
    ok(rk('學生5') === '' && rk('學生6') === '1' && rk('學生7') === '2' && rk('學生8') === '3' && rk('學生9') === '4', '排行榜：抓蟲新手無特效，隊長／達人／大師／職業除錯師＝1／2／3／4 ' + JSON.stringify(rows.map(r => [r.name.slice(0, 6), r.fx])));
    ok(rk('學生10') === '2', '排行榜：新手抓蟲達人（2 個詞條）拆得出來，取最高階 2');
    ok(rk('學生11') === '', '排行榜：拆法不只一種的稱號（見習鐵匠見習鐵匠）不亂亮');
    ok((await fx(p, '#rank-list')).every(x => x.anim.length > 0), '排行榜上每個特效的動畫都在跑（CSS 有載到）');
    await freeze(p, 160); await p.screenshot({ path: OUT + '/nw44-rank.png', clip: await p.$eval('#rank-list', e => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: Math.min(r.height, 420) }; }) });
    await p.emulateMedia({ reducedMotion: 'reduce' }); await p.waitForTimeout(100);
    ok((await fx(p, '#rank-list')).every(x => x.anim.length === 0), '減少動態：排行榜上的動畫全關');
    const st = await p.$$eval('#rank-list .tfx', els => els.map(e => ({ r: +e.dataset.fx, sh: getComputedStyle(e.querySelector('.tfx-t')).textShadow, bg: getComputedStyle(e).backgroundColor })));
    ok(st.filter(x => x.r >= 1 && x.r <= 3).every(x => x.sh !== 'none') && st.filter(x => x.r === 4).every(x => x.bg !== 'rgba(0, 0, 0, 0)'), '減少動態：階級 1～3 仍有色差、階級 4 仍是黑底（只留靜態樣式） ' + JSON.stringify(st));
    await p.screenshot({ path: OUT + '/nw44-rank-reduced.png', clip: await p.$eval('#rank-list', e => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: Math.min(r.height, 420) }; }) });
    ok(p.errs.length === 0, '舊世界：沒有 JS 錯誤 ' + p.errs.join(' | ')); await p.close();
  }

  /* ── 新世界背包：人物卡與編輯器預覽，各階各開一次 ── */
  for (const [seat, w, id, rank] of TIERS) {
    const p = await student(b, 1200);
    await login(p, seat); await p.click('#nw-door'); await p.waitForTimeout(900);
    await p.keyboard.press('b'); await p.waitForTimeout(300);
    const f = await fx(p, '[data-card]');
    if (!rank) ok(f.length === 0 && (await p.textContent('[data-card]')).includes(w), `背包：${w}（階級 0）沒有特效`);
    else {
      ok(f.length === 1 && f[0].r === rank && f[0].text === w && f[0].anim.length > 0, `背包：${w}＝階級 ${rank}，動畫在跑 ` + JSON.stringify(f));
      ok(await p.$eval('.tfx', e => e.dataset.t) === w, `背包：${w}的 data-t 是純文字`);
    }
    if (rank === 3 || rank === 4) { await freeze(p, rank === 3 ? 160 : 700); await p.screenshot({ path: `${OUT}/nw44-bag-${id}.png`, clip: await p.$eval('[data-title-edit]', e => { const r = e.getBoundingClientRect(); return { x: r.x - 20, y: r.y - 20, width: r.width + 40, height: r.height + 40 }; }) }); }
    if (rank === 4) {
      await p.click('[data-title-edit]'); await p.waitForSelector('#nw-title');
      await p.click('#nw-title [data-rm="0"]').catch(() => {});
      await p.click('#nw-title [data-add="bug1"]'); await p.waitForTimeout(100);
      ok((await fx(p, '#nw-title')).length === 0, '編輯器預覽：只選抓蟲新手＝沒特效');
      await p.click('#nw-title [data-add="bug3"]'); await p.waitForTimeout(100);
      ok((await fx(p, '#nw-title')).map(x => x.r).join() === '1', '編輯器預覽：加上抓蟲隊長＝階級 1');
      await p.click('#nw-title [data-add="bug10"]'); await p.waitForTimeout(100);
      const e = await fx(p, '#nw-title');
      ok(e.map(x => x.r).join() === '3' && e[0].text === '抓蟲新手抓蟲隊長抓蟲大師' && e[0].anim.length > 0, '編輯器預覽：3 個詞條取最高階（大師＝3），文字是整串稱號');
      await p.click('#nw-title [data-ok]'); await p.waitForTimeout(1300);
      ok((await fx(p, '[data-card]')).map(x => x.r).join() === '3', '編輯完回到人物卡：特效跟著新稱號換成階級 3');
    }
    ok(p.errs.length === 0, `背包 ${w}：沒有 JS 錯誤 ` + p.errs.join(' | ')); await p.close();
  }

  /* ── 教師頁人物卡 ── */
  {
    const p = await page(b, { width: 1280, height: 900 }, a => { window.__FS = a.s; window.__RULES = true; localStorage.clear(); window.__ADMIN_PRESIGNED = { uid: 'T1', email: 'teacher@example.test' }; });
    await p.goto((process.env.TH_BASE || 'http://localhost:8765') + '/teacher.html');
    await p.waitForSelector('#app:not(.hidden)', { timeout: 8000 });
    await p.waitForFunction(() => { const m = document.querySelector('#main'); return m && m.textContent && !m.textContent.includes('讀取中…') && m.children.length > 0; }, null, { timeout: 8000 });
    await p.click('#nav [data-tab="students"]'); await p.waitForTimeout(500);
    for (const [seat, w, , rank] of TIERS) {
      await p.click(`tr[data-id="${C}_${seat}號"] [data-pc]`); await p.waitForSelector('[data-pc-card]'); await p.waitForTimeout(200);
      const f = await fx(p, '[data-pc-title]');
      ok(rank ? f.length === 1 && f[0].r === rank && f[0].anim.length > 0 : f.length === 0, `教師頁：${w}＝階級 ${rank}`);
      if (rank === 4) { await freeze(p, 700); await p.screenshot({ path: OUT + '/nw44-teacher-card.png', clip: await p.$eval('[data-pc-card]', e => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: Math.min(r.height, 700) }; }) }); }
      ok(await p.$$eval('[data-pc-card] *', els => { const r = document.querySelector('[data-pc-card]').getBoundingClientRect(); return els.every(e => e.closest('.dkp') || e.getBoundingClientRect().right <= r.right + 1); }), `教師頁：${w}的特效沒有撐出卡片右邊`);
      await p.keyboard.press('Escape'); await p.waitForTimeout(150);
      if (await p.$('[data-pc-card]')) await p.evaluate(() => { const ms = document.querySelectorAll('[data-modal]'); const m = ms[ms.length - 1]; const x = m && (m.querySelector('[data-btn="close"]') || m.querySelector('[data-close]')); if (x) x.click(); });
      await p.waitForTimeout(150);
    }
    ok(p.errs.length === 0, '教師頁：沒有 JS 錯誤 ' + p.errs.join(' | ')); await p.close();
  }
  await b.close();
  console.log(fails ? `FAIL ${fails}` : 'FAIL 0'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL crash ' + (e.stack || e)); process.exit(1); });
