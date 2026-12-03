const { chromium } = require('playwright'); const fs = require('fs');
const path = require('path'); const M = path.join(__dirname, 'mock') + '/'; const OUT = process.argv[2] || require('os').tmpdir();
const css = require('./tw.js')(OUT);
const PASS = 'Test-Pass_9!x';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const seed = {
  'mg_scores/五年級3班_5號': { className: '五年級3班', seat: 5, name: '小明', bestLevel: 10, bestScore: 20, scoreVer: 2, plays: 9, tutorialDone: true, talentIntroDone: true, tier: 'B', balanceVer: 3 },
  'mg_scores/五年級3班_6號': { className: '五年級3班', seat: 6, name: '新手', bestLevel: 3, plays: 2, tutorialDone: true, talentIntroDone: true, tier: 'B', balanceVer: 3 }
};
(async () => {
  const { sha256Hex } = await import('../../nw-access.js');
  const HASH = await sha256Hex(PASS);
  const b = await chromium.launch();
  const run = async (cfg, seat, width, opt = {}) => {
    const p = await b.newPage({ viewport: { width, height: width < 500 ? 800 : 900 } });
    p.errs = []; p.on('dialog', d => d.accept());
    p.on('pageerror', e => p.errs.push('pageerror: ' + e.message));
    const s = Object.assign({}, seed, { 'mg_config/settings': cfg });
    await p.addInitScript(a => { window.__NW_STAGES__ = ['1']; window.__BOARD_ROT__ = false; window.__NW_CODE_HASH__ = a.hash; window.__NW_NOGIFT__ = true; window.__NW_NOINTRO__ = true; window.__RULES = true; window.__NW_LVGATE__ = false; window.__FS = a.s; localStorage.clear(); if (a.code) localStorage.setItem('mg_nw_code', a.hash); localStorage.setItem('mg_nw_fast', '1'); window.confetti = () => {}; window.html2canvas = async () => document.createElement('canvas'); }, { s, hash: HASH, code: !!opt.code });
    await p.route('**/*', r => {
      const u = r.request().url();
      if (u.startsWith('http://localhost')) return r.continue();
      if (u.includes('cdn.tailwindcss.com')) return r.fulfill({ contentType: 'application/javascript', body: `const s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.appendChild(s);` });
      const m = u.includes('firebase-app') ? 'app.js' : u.includes('firebase-auth') ? 'auth.js' : u.includes('firebase-firestore') ? 'fs.js' : null;
      if (m) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(M + m, 'utf8') });
      return r.abort();
    });
    await p.goto((process.env.TH_BASE || 'http://localhost:8765') + '/index.html'); await p.waitForTimeout(1500);
    await p.selectOption('#in-grade', '五年級'); await p.selectOption('#in-class', '3班');
    await p.fill('#in-seat', String(seat)); await p.waitForTimeout(900); await p.click('#btn-enter'); await p.waitForTimeout(1500);
    return p;
  };
  const vis = p => p.isVisible('#nw-door');

  { const p = await run({}, 6, 1200);
    ok(await vis(p), '預設（沒設定）：LV3、沒打標點挑戰的同學看得到新世界入口');
    ok(await p.evaluate(() => !window.__FS['mg_scores/五年級3班_6號'].punctDone), '這位同學沒打完標點挑戰');
    ok((await p.textContent('#nw-door-sub')).includes('獵人村開張'), '入口有一行白話說明');
    ok(await p.$$eval('[data-battle]', e => e.length) > 0 && await p.isVisible('#btn-relogin'), '舊世界的戰場按鈕還在');
    await p.screenshot({ path: OUT + '/nw33-lobby-desktop.png' });
    await p.click('#nw-door'); await p.waitForTimeout(800);
    ok(await p.isVisible('#nw-root') && (await p.textContent('#nw-root')).includes('歡迎來到新世界'), '點進去：第一次先走造型流程');
    await p.click('[data-save]'); await p.waitForTimeout(500);
    ok((await p.textContent('#nw-root')).includes('選擇你的第一把武器'), '接著選初心武器');
    ok(p.errs.length === 0, '沒有 JS 錯誤 ' + p.errs.join('|')); await p.close(); }

  { const p = await run({ nwMode: 'off' }, 6, 1200);
    ok(await vis(p), '舊設定存過「off」（當時的一般）：視為預設全開'); await p.close(); }

  { const p = await run({ nwMode: 'closed' }, 5, 1200);
    ok(!(await vis(p)), '老師明確關閉：入口不顯示（連 LV10 的同學也一樣）');
    ok(await p.$$eval('[data-battle]', e => e.length) > 0, '舊世界入口照常');
    ok(await p.evaluate(() => window.__NWG.gate().closed === true), 'gate 回報關閉'); await p.close(); }

  { const p = await run({ nwMode: 'closed' }, 6, 1200, { code: true });
    ok(await vis(p), '關閉時，已有通關密語的搶先體驗同學不受影響'); await p.close(); }

  { const p = await run({ nwMode: 'epic' }, 6, 1200);
    ok(!(await vis(p)), '只開 LV8 以上：LV3 看不到入口'); await p.close(); }
  { const p = await run({ nwMode: 'epic' }, 5, 1200);
    ok(await vis(p), '只開 LV8 以上：LV10 看得到入口'); await p.close(); }

  { const p = await run({}, 6, 390);
    ok(await vis(p), '手機寬度：入口看得到');
    const m = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, r: document.querySelector('#nw-door').getBoundingClientRect() }));
    ok(m.sw <= m.iw && m.r.left >= 0 && m.r.right <= m.iw, '390 寬不橫向捲動、入口在畫面內（' + m.sw + '/' + m.iw + '）');
    await p.evaluate(() => document.querySelector('#nw-door').scrollIntoView());
    await p.screenshot({ path: OUT + '/nw33-lobby-390.png' });
    await p.click('#nw-door'); await p.waitForTimeout(800);
    const m2 = await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    ok(await p.isVisible('#nw-root') && m2, '手機點進去：第一次造型畫面不爆版');
    ok(p.errs.length === 0, '沒有 JS 錯誤 ' + p.errs.join('|')); await p.close(); }

  await b.close();
  console.log(fails ? 'FAIL ' + fails : 'FAIL 0（全部通過）'); process.exit(fails ? 1 : 0);
})();
