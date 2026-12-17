/* 委託板區域分頁（整合試玩後補做，docs/research/INTEGRATION-PLAYTEST.md §4-1）：開放兩區以上才出現分頁、預設最高區、切換各看各的板、刷新次數三塊合算、在別區打贏不動這一區的板。 */
const { chromium } = require('playwright'); const fs = require('fs');
const path = require('path'); const M = path.join(__dirname, 'mock') + '/'; const OUT = process.argv[2] || require('os').tmpdir();
const css = require('./tw.js')(OUT);
const NOTICE_ID = /export const NOTICES = \[\s*\{ id: '([^']+)'/.exec(fs.readFileSync(path.join(__dirname, '../../data/notices.js'), 'utf8'))[1];
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const ID = '五年級3班_5號', CLS = '五年級3班';

async function open(browser, o = {}) {
  const p = await browser.newPage({ viewport: o.vp || { width: 1200, height: 900 } });
  const errs = []; p.on('dialog', d => d.accept());
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  const { sha256Hex } = await import('../../nw-access.js');
  const hash = await sha256Hex('Test-Pass_9!x');
  const seed = { ['mg_scores/' + ID]: { className: CLS, seat: 5, name: '小明', bestLevel: 10, bestScore: 20, scoreVer: 2, plays: 9, tutorialDone: true, talentIntroDone: true, tier: o.tier || 'B', balanceVer: 3, punctDone: true,
    nw: Object.assign({ v: 1, savedAt: 5, look: { style: 1, hair: 2, skin: 1 }, starter: 'dagger', hunts: 5, hr: 9, unl: { rooms: 2 }, quest: { done: ['1-0', '1-0a'] }, zone: { grass: 5 }, dex: { coo: 1, frog: 1, shroom: 1 }, tm: { m_dodge: 1, m_defend: 1, m_attack: 1 }, intro: { hub: 1, notice: 1 }, seenNotice: NOTICE_ID, nameSet: 1, nameNote: 1 }, o.nw || {}) } };
  await p.addInitScript(a => {
    window.__FS = a.s; window.__RULES = true; localStorage.clear(); localStorage.setItem('mg_nw_fast', '1');
    window.__NW_CODE_HASH__ = a.hash; localStorage.setItem('mg_nw_code', a.hash); window.__NW_NOGIFT__ = true; window.__NW_NOINTRO__ = true;
    window.confetti = () => {}; window.html2canvas = async () => document.createElement('canvas');
    window.__NW_STAGES__ = ['1', '2b']; window.__NW_ELITE__ = false; if (typeof a.v2 === 'boolean') window.__NW_V2__ = a.v2; window.__BOARD_ROT__ = a.rot;
    if (a.pattern) window.__NW_PATTERN__ = a.pattern;
    window.__NW_ATTACKS__ = []; window.__tOff = 0; const _n = performance.now.bind(performance); performance.now = () => _n() + window.__tOff;
  }, { s: Object.assign(seed, o.docs || {}), hash, v2: o.v2, pattern: o.pattern || null, rot: !!o.rot });
  await p.route('**/*', r => {
    const u = r.request().url();
    if (u.startsWith('http://localhost')) return r.continue();
    if (u.includes('cdn.tailwindcss.com')) return r.fulfill({ contentType: 'application/javascript', body: `const s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.appendChild(s);` });
    const m = u.includes('firebase-app') ? 'app.js' : u.includes('firebase-auth') ? 'auth.js' : u.includes('firebase-firestore') ? 'fs.js' : null;
    if (m) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(M + m, 'utf8') });
    return r.abort();
  });
  await p.goto((process.env.TH_BASE || 'http://localhost:8765') + '/index.html'); await p.waitForFunction(() => window.__NWG, null, { timeout: 15000 }); await p.waitForTimeout(500);
  await p.selectOption('#in-grade', '五年級'); await p.selectOption('#in-class', '3班'); await p.fill('#in-seat', '5'); await p.waitForTimeout(900);
  await p.click('#btn-enter'); await p.waitForTimeout(1000);
  p.errs = errs;
  await p.click('#nw-door'); await p.waitForFunction(() => window.__NWV, null, { timeout: 12000 }); await p.waitForTimeout(500);
  return p;
}


const fakeRes = (o = {}) => {
  const q = o.q || Array.from({ length: 12 }, () => [2, 5, 2400, 2]);
  const cor = q.reduce((a, x) => a + x[3], 0), act = Math.round(q.reduce((a, x) => a + x[2], 0)) / 1000;
  return Object.assign({ rk: 'grass', mk: 'coo', star: 1, lv: 1, qb: '6:0', result: 'win', secs: 80, accuracy: 0.96, answered: q.length, ans: q.length, cor, typ: cor + 1, keys: q.reduce((a, x) => a + x[1], 0), nokey: 0, act, cpm: Math.round(cor / act * 600) / 10,
    dodgeOk: 0, dodgeAll: 0, defOk: 0, defAll: 0, maxCombo: 5, flags: { fast: 0, paste: 0, wrong: 1 }, tier: 'B', weapon: 'dagger', wk: 'dagger', atk: 105, pw: 40, valid: true, lvAcc: true, q,
    live: 70, idle: 10, frac: 1, fEff: 1, flow: 'normal', guards: 0, vines: 0, dodgeReal: 0, react: [] }, o.over || {});
};
const hunt = (p, id, over) => { const [rk, mk, star] = id.split(':'); return p.evaluate(r => { r.t0 = Date.now(); return JSON.parse(JSON.stringify(window.__NWG.finishHunt(r))); }, fakeRes({ over: Object.assign({ rk, mk, star: +star }, over || {}) })); };
const toBoard = async p => {
  if (await p.$('#nwbd-board')) await p.click('[data-act="hub"]');
  await p.waitForSelector('.vb[data-bld="board"]'); await p.click('.vb[data-bld="board"]'); await p.waitForSelector('#nwbd-board'); await p.waitForTimeout(150);
};
const cardsOf = p => p.$$eval('.qs[data-q]:not(.lock)', els => els.map(e => ({ id: e.dataset.q, role: (e.querySelector('.qs-role') || {}).textContent || '', tag: ((e.parentElement.querySelector('.qs-goal') || {}).textContent || ''), isNew: e.parentElement.classList.contains('new'), tagNew: ((e.parentElement.querySelector('.qs-newtag') || {}).textContent || '') })));
const sumB = bs => Object.fromEntries(Object.entries(bs || {}).map(([k, v]) => [k, ['a', 'b', 'c', 'd', 'e'].map(x => v.slots[x].id).filter(Boolean)]));
(async () => {
  const b = await chromium.launch();
  let p = await open(b, { rot: true, nw: { zone: { grass: 2 } } }); await toBoard(p);
  ok((await p.$$('[data-rgn]')).length === 0, '只開草原：沒有分頁'); ok(p.errs.length === 0, '沒有錯誤 ' + p.errs.join('|')); await p.close();

  p = await open(b, { rot: true, nw: { zone: { grass: 5 }, quest: { done: ['1-0', '1-0a', '1-1', '1-1u', '1-2', '1-2u'] } } }); await toBoard(p);
  ok(await p.$$eval('[data-rgn]', e => e.map(x => x.dataset.rgn).join()) === 'grass,forest', '開了森林：兩個分頁，草原在前');
  ok(await p.$eval('[data-rgn="forest"]', e => e.getAttribute('aria-pressed')) === 'true', '預設停在最高的區（森林）');
  ok((await cardsOf(p)).every(c => c.id.startsWith('forest:')), '森林的板子只有森林的單子');
  const f0 = JSON.stringify(sumB(await p.evaluate(() => JSON.parse(JSON.stringify(window.__NWG.nw.boards)))).forest);
  await p.click('[data-rgn="grass"]'); await p.waitForTimeout(400);
  ok((await cardsOf(p)).length > 0 && (await cardsOf(p)).every(c => c.id.startsWith('grass:')), '切到草原：草原的單子');
  for (let i = 0; i < 2; i++) { await p.click('[data-swap]'); await p.waitForTimeout(450); }
  await p.click('[data-rgn="forest"]'); await p.waitForTimeout(400);
  ok(/40/.test(await p.textContent('[data-swap]')), '草原刷完 2 次免費後，森林也沒有免費（次數三塊合算）：' + (await p.textContent('[data-swap]')).trim());
  ok(f0 === JSON.stringify(sumB(await p.evaluate(() => JSON.parse(JSON.stringify(window.__NWG.nw.boards)))).forest), '在草原刷新不動森林的板');
  const gid = await p.evaluate(() => Object.values(window.__NWG.nw.boards.grass.slots).map(s => s.id).filter(Boolean)[0]);
  const g0 = JSON.stringify(sumB(await p.evaluate(() => JSON.parse(JSON.stringify(window.__NWG.nw.boards)))).forest);
  await hunt(p, gid);
  ok(g0 === JSON.stringify(sumB(await p.evaluate(() => JSON.parse(JSON.stringify(window.__NWG.nw.boards)))).forest), '在草原打贏：森林的板不動');
  await p.click('[data-act="hub"]'); await toBoard(p);
  ok(await p.$eval('[data-rgn="forest"]', e => e.getAttribute('aria-pressed')) === 'true' || await p.$eval('[data-rgn="grass"]', e => e.getAttribute('aria-pressed')) === 'true', '重新進看板仍有一個分頁被選中');
  /* 點地圖選區域（老師 2026-12-17）：點地圖篩單子、點單子不切地圖、刷新只補目前這一區 */
  const mapClick = async rk => { const [sx, sy] = [{ grass: [60, 128], forest: [108, 96] }[rk]][0], bb = await p.$eval('#nwbd-cv', c => { const r = c.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }); await p.mouse.click(bb.x + sx / 240 * bb.w, bb.y + sy / 180 * bb.h); await p.waitForTimeout(400); };
  const regionNow = () => p.$eval('[data-rgn][aria-pressed="true"]', e => e.dataset.rgn);
  await mapClick('grass');
  ok(await regionNow() === 'grass' && (await cardsOf(p)).length > 0 && (await cardsOf(p)).every(c => c.id.startsWith('grass:')), '點地圖上的草原：單子只剩草原魔物');
  await mapClick('forest'); await p.screenshot({ path: path.join(OUT, 'nw48-map-region.png') });
  ok(await regionNow() === 'forest' && (await cardsOf(p)).length > 0 && (await cardsOf(p)).every(c => c.id.startsWith('forest:')), '點地圖上的森林：單子只剩森林魔物');
  const cs = await cardsOf(p); await p.click(`.qs[data-q="${cs[cs.length - 1].id}"]`); await p.waitForTimeout(500);
  ok(await regionNow() === 'forest' && (await cardsOf(p)).every(c => c.id.startsWith('forest:')), '點單子不切地圖／不換區域');
  ok(await p.$eval('#nwbd-cv', c => c.width > 0), '地圖仍在（選中的區域用金色框標出）');
  const before = await p.evaluate(() => JSON.parse(JSON.stringify(window.__NWG.nw.boards)));
  await mapClick('grass');
  const swapTxt = await p.textContent('[data-swap]');
  if (!await p.$eval('[data-swap]', e => e.disabled)) {
    await p.click('[data-swap]'); await p.waitForTimeout(500); if (await p.$('[data-ask-yes]')) { await p.click('[data-ask-yes]'); await p.waitForTimeout(500); }
    const after = await p.evaluate(() => JSON.parse(JSON.stringify(window.__NWG.nw.boards))), gc = await cardsOf(p);
    ok(gc.length === 4 && gc.every(c => c.id.startsWith('grass:')), '在草原按刷新：補滿 4 張而且都是草原 ' + gc.length);
    ok(JSON.stringify(sumB(before).forest) === JSON.stringify(sumB(after).forest), '刷新沒有動森林的板');
  } else ok(/今天刷新完了|沒有可以換|字元/.test(swapTxt), '沒得刷新時有說明：' + swapTxt.trim());
  ok(p.errs.length === 0, '沒有錯誤 ' + p.errs.join('|'));
  await b.close();
  console.log(fails ? `\n${fails} 項失敗` : '\n全部通過'); process.exit(fails ? 1 : 0);
})();
