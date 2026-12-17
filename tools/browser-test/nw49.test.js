/* 掉裝備（步驟 D 的第一塊，旗標 window.__NW_LOOT__）：旗標關＝完全不掉、不動保底；旗標開＝打贏才骰、掉的裝備有 lv／r 並寫進存檔、沒贏不累進保底。
   Math.random 固定種子（見 open 的 addInitScript）：掉落、材料數量每次骰一樣，這支不再偶爾失敗。 */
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
    let _seed = 20261217; Math.random = () => { _seed |= 0; _seed = _seed + 0x6D2B79F5 | 0; let t = Math.imul(_seed ^ _seed >>> 15, 1 | _seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };   // mulberry32 固定種子
    window.__NW_CODE_HASH__ = a.hash; localStorage.setItem('mg_nw_code', a.hash); window.__NW_NOGIFT__ = true; window.__NW_NOINTRO__ = true;
    window.confetti = () => {}; window.html2canvas = async () => document.createElement('canvas');
    window.__NW_STAGES__ = ['1', '2b']; window.__NW_ELITE__ = false; if (typeof a.v2 === 'boolean') window.__NW_V2__ = a.v2; window.__BOARD_ROT__ = a.rot;
    if (a.pattern) window.__NW_PATTERN__ = a.pattern;
    window.__NW_ATTACKS__ = []; if (a.loot !== undefined) window.__NW_LOOT__ = a.loot; window.__tOff = 0; const _n = performance.now.bind(performance); performance.now = () => _n() + window.__tOff;
  }, { s: Object.assign(seed, o.docs || {}), hash, v2: o.v2, pattern: o.pattern || null, rot: !!o.rot, loot: o.loot });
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
(async () => {
  const b = await chromium.launch();
  const gear = p => p.evaluate(() => JSON.parse(JSON.stringify({ gear: window.__NWG.nw.gear, dry: window.__NWG.nw.bpDry })));
  let p = await open(b, { rot: true, loot: false, nw: { zone: { grass: 2 } } });   // 旗標明確關（2026-12-14 起預設開）
  const before = (await gear(p)).gear.length;
  for (let i = 0; i < 8; i++) await hunt(p, 'grass:coo:1');
  let g = await gear(p);
  ok(g.gear.length === before, '旗標關：打贏 8 場裝備沒有增加'); ok(!Object.keys(g.dry).some(k => k.startsWith('g:')), '旗標關：沒有動保底 g:coo'); await p.close();

  p = await open(b, { rot: true, nw: { zone: { grass: 2 }, bpDry: { 'g:coo': 7 } } });   // 沒設覆寫＝正式站的預設（開）
  { const n = (await gear(p)).gear.length; await hunt(p, 'grass:coo:1'); ok((await gear(p)).gear.length === n + 1, '旗標預設開（沒設覆寫）：打贏掉 1 件'); }
  p = await open(b, { rot: true, loot: true, nw: { zone: { grass: 2 }, bpDry: { 'g:coo': 7 } } });   // 保底 7 次＝機率 100%
  const n0 = (await gear(p)).gear.length;
  const s = await hunt(p, 'grass:coo:1');
  g = await gear(p);
  ok(g.gear.length === n0 + 1, '旗標開、保底滿：打贏掉 1 件'); const it = g.gear[g.gear.length - 1];
  ok(Number.isInteger(it.lv) && it.lv >= 1 && it.lv <= 5 && Number.isInteger(it.r) && it.r >= 0 && it.r <= 100 && it.p === 0, `掉的裝備有 lv／r（${JSON.stringify(it)}）`);
  ok(!(s.rare && s.rare.length), '旗標開：不再掉圖紙');
  ok(g.dry['g:coo'] === 0, '掉了保底歸 0'); ok(s.loot && s.loot.k === it.k, '結算摘要 sum.loot 有這件');
  const lost = await hunt(p, 'grass:coo:1', { result: 'escape' });
  g = await gear(p); ok(g.dry['g:coo'] === 0 && g.gear.length === n0 + 1, '逃走：不掉、不累進保底');
  ok(await p.evaluate(() => { const d = window.__FS['mg_scores/五年級3班_5號']; return !d || !d.nw || !d.nw.gear || d.nw.gear.every(x => Number.isInteger(x.lv)); }), '存檔裡每件裝備都有 lv');
  /* 旗標開：武器走新公式、屬性克制沒了，背包與人物卡照常畫、沒有錯誤 */
  const atk = await p.evaluate(async () => { const m = await import('./core/gear/stats.js'); return m.gearStats(window.__NWG.nw).atk; });
  ok(atk >= 96 && atk <= 100, `旗標開：灰色初心武器（Lv1、r=50）新公式攻擊力 ${atk}（96～100）`);
  await p.keyboard.press('b'); await p.waitForTimeout(500);
  ok(await p.evaluate(() => !!document.querySelector('#nw-bag [data-equip]')), '旗標開：背包畫得出裝備格');
  /* 委託板「會掉」（旗標開）：材料＋裝備都有圖案與品質範圍；小螢幕「狩獵」鈕不被擠出畫面（v3.18.15） */
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  await p.click('.vb[data-bld="board"]'); await p.waitForSelector('#nwbd-board'); await p.click('.qs'); await p.waitForTimeout(300);
  for (const [w, h] of [[1200, 900], [1024, 640]]) {
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(300);
    const d = await p.$$eval('#nwbd-info [data-drop]', c => c.map(x => ({ kind: x.dataset.kind, art: !!x.querySelector('img,canvas,span'), range: x.querySelector('[data-range]').textContent })));
    ok(d.some(x => x.kind === 'mat') && d.some(x => x.kind === 'gear') && d.every(x => x.art && /^[灰綠藍紫橙金]/.test(x.range)), `${w}×${h} 委託板：旗標開，材料與裝備都有圖案與品質範圍（${d.length} 項）`);
    if (w < 1200) { await p.screenshot({ path: path.join(OUT, `nw49-board-${w}.png`) }); continue; }   // 小螢幕本來就要捲動，只看圖案
    const go = await p.$eval('[data-go]', e => { const r = e.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, vh: innerHeight }; });
    ok(go.top >= 0 && go.bottom <= go.vh, `${w}×${h} 委託板：「狩獵」鈕在畫面內，不用捲動（${Math.round(go.top)}～${Math.round(go.bottom)} / ${go.vh}）`);
    await p.screenshot({ path: path.join(OUT, `nw49-board-${w}.png`) });
  }
  await p.setViewportSize({ width: 1200, height: 900 }); await p.click('text=回獵人村'); await p.waitForSelector('.vb[data-bld="forge"]'); await p.waitForTimeout(300);
  /* 拆解分頁（旗標開才有）：勾掉到的那件、拆掉、字元增加、背包少一件 */
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  for (let i = 0; i < 6 && await p.$('#nw-unlock, #nw-gift, #nw-intro'); i++) { await p.evaluate(() => { const bt = document.querySelector('#nw-unlock button, #nw-gift [data-ok], #nw-intro button'); if (bt) bt.click(); }); await p.waitForTimeout(250); }
  await p.evaluate(() => window.__NWV.teleport('forge')); await p.waitForTimeout(300); await p.click('.vb[data-bld="forge"]'); await p.waitForTimeout(700);
  for (let i = 0; i < 8 && !(await p.$('#nw-forge')); i++) { await p.evaluate(() => { const bt = document.querySelector('#nw-unlock button, #nw-gift [data-ok], #nw-intro button, #nw-tour button'); if (bt) bt.click(); }); await p.waitForTimeout(300); }
  await p.waitForSelector('#nw-forge', { timeout: 8000 });
  ok(!(await p.$('[data-tab="make"]')) && !!(await p.$('[data-tab="up"]')), '旗標開：鐵匠鋪沒有「打造」分頁、預設在強化');
  ok(!!(await p.$('[data-tab="salvage"]')), '旗標開：鐵匠鋪有「拆解」分頁'); await p.click('[data-tab="salvage"]'); await p.waitForTimeout(300);
  const nBefore = (await gear(p)).gear.length, c0 = await p.evaluate(() => window.__NWG.nw.coins);
  const cell = await p.$('[data-salv-pick]'); ok(!!cell, '有可以拆的裝備（掉到的那件）');
  if (cell) { await cell.click(); await p.waitForTimeout(200); ok(await p.$eval('[data-do-salv]', e => !e.disabled), '勾了之後「拆掉」鈕才亮'); await p.click('[data-do-salv]'); await p.waitForTimeout(600);
    ok((await gear(p)).gear.length === nBefore - 1 && (await p.evaluate(() => window.__NWG.nw.coins)) > c0, '拆掉 1 件：背包少一件、字元增加'); }
  ok(p.errs.length === 0, '沒有 JS 錯誤 ' + p.errs.join('|'));
  await b.close(); console.log(fails ? `\n${fails} 項失敗` : '\n全部通過'); process.exit(fails ? 1 : 0);
})();
