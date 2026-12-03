/* 背包「道具」頁（nw41）：道具跟商店沒關係。商店沒開、獵人等級 1 時，道具頁照樣是方格（跟裝備背包同一套 fg-cell），
   數量在格子右下角，點改名卡直接開改名、點武器兌換券直接開四選一，不能用的道具點了顯示白話說明。
   PORT 環境變數可換伺服器埠（預設 8765）；截圖存 OUT/items.png（deviceScaleFactor 2）。 */
const { chromium } = require('playwright'); const fs = require('fs');
const path = require('path'); const M = path.join(__dirname, 'mock') + '/'; const OUT = process.argv[2] || require('os').tmpdir();
const PORT = process.env.PORT || process.env.TH_PORT || 8765;
const css = require('./tw.js')(OUT);
const NOTICE_ID = /export const NOTICES = \[\s*\{ id: '([^']+)'/.exec(fs.readFileSync(path.join(__dirname, '../../data/notices.js'), 'utf8'))[1];
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const ID = '五年級3班_5號', CLS = '五年級3班';
const PRE = ['1-0', '1-0a', '1-1', '1-1u', '1-5', '1-2', '1-2u'];   // 1-3 前面的主線都做完了

async function open(browser, o = {}) {
  const p = await browser.newPage({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 2 });
  const errs = []; p.on('dialog', d => d.accept());
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  const { sha256Hex } = await import('../../nw-access.js');
  const hash = await sha256Hex('Test-Pass_9!x');
  const seed = { ['mg_scores/' + ID]: { className: CLS, seat: 5, name: '小明', bestLevel: 10, bestScore: 20, scoreVer: 2, plays: 9, tutorialDone: true, talentIntroDone: true, tier: 'B', balanceVer: 3, punctDone: true,
    nw: Object.assign({ v: 1, savedAt: 5, look: { style: 1, hair: 2, skin: 1 }, starter: 'dagger', hunts: 5, hr: 1, items: { renameCard: 1, weaponVoucher: 2, potion: 3 }, quest: { done: PRE.slice() }, zone: { grass: 5 }, dex: { coo: 1, frog: 1, shroom: 1 }, fb: { coo: 'skip', frog: 'skip', shroom: 'skip' }, tm: { m_dodge: 1, m_defend: 1, m_attack: 1 }, intro: { hub: 1, notice: 1 }, seenNotice: NOTICE_ID, nameSet: 1, nameNote: 1 }, o.nw || {}) } };
  await p.addInitScript(a => {
    window.__FS = a.s; window.__RULES = true; window.__NW_LVGATE__ = a.lv; localStorage.clear(); localStorage.setItem('mg_nw_fast', '1');
    window.__NW_CODE_HASH__ = a.hash; localStorage.setItem('mg_nw_code', a.hash); window.__NW_NOGIFT__ = true; window.__NW_NOINTRO__ = true;
    window.confetti = () => {}; window.html2canvas = async () => document.createElement('canvas');
    window.__NW_STAGES__ = ['1']; window.__NW_ELITE__ = false; window.__BOARD_ROT__ = false;
    window.__tOff = 0; const _n = performance.now.bind(performance); performance.now = () => _n() + window.__tOff;
  }, { s: seed, hash, lv: !!o.lvgate });
  await p.route('**/*', r => {
    const u = r.request().url();
    if (u.startsWith('http://localhost')) return r.continue();
    if (u.includes('cdn.tailwindcss.com')) return r.fulfill({ contentType: 'application/javascript', body: `const s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.appendChild(s);` });
    const m = u.includes('firebase-app') ? 'app.js' : u.includes('firebase-auth') ? 'auth.js' : u.includes('firebase-firestore') ? 'fs.js' : null;
    if (m) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(M + m, 'utf8') });
    return r.abort();
  });
  await p.goto((process.env.TH_BASE || `http://localhost:${PORT}`) + "/index.html"); await p.waitForFunction(() => window.__NWG, null, { timeout: 15000 }); await p.waitForTimeout(500);
  await p.selectOption('#in-grade', '五年級'); await p.selectOption('#in-class', '3班'); await p.fill('#in-seat', '5'); await p.waitForTimeout(900);
  await p.click('#btn-enter'); await p.waitForTimeout(1000);
  p.errs = errs;
  await p.click('#nw-door'); await p.waitForFunction(() => window.__NWV, null, { timeout: 12000 }); await p.waitForTimeout(500);
  return p;
}

const nw = (p, f) => p.evaluate(`(() => { const nw = window.__NWG.nw; return (${f})(nw); })()`);
const openItems = async p => { await p.click('[data-act="bagopen"]'); await p.waitForSelector('#nw-bag'); await p.click('[data-bag-tab="items"]'); await p.waitForSelector('[data-item-cells]'); };
(async () => {
  const b = await chromium.launch();
  const p = await open(b, { lvgate: true });
  ok(await nw(p, 'nw => nw.hr === 1'), '獵人等級 1、商店沒開（只開第 1 段，商店在 3s）');
  await openItems(p);
  const info = await p.evaluate(() => {
    const g = document.querySelector('[data-item-cells]'), c0 = g.querySelector('button.fg-cell').getBoundingClientRect();
    return { cls: g.className, disp: getComputedStyle(g).display, empty: g.querySelectorAll('.fg-empty').length, w: c0.width, h: c0.height,
      cells: [...g.querySelectorAll('button.fg-cell')].map(c => ({ id: c.dataset.item, qty: c.querySelector('.fg-up').textContent, cv: !!c.querySelector('canvas') })) };
  });
  ok(info.cls === 'fg-grid' && info.disp === 'grid', '道具頁是方格（fg-grid，跟裝備背包同一套）');
  ok(info.cells.length === 3 && info.empty === 17, `三種道具各一格，其餘補空格（${info.cells.length} 格、${info.empty} 空格）`);
  ok(Math.abs(info.w - info.h) < 2, `格子是正方形（${info.w.toFixed(0)}×${info.h.toFixed(0)}）`);
  const q = Object.fromEntries(info.cells.map(c => [c.id, c.qty]));
  ok(q.renameCard === '×1' && q.weaponVoucher === '×2' && q.potion === '×3', '數量顯示在格子右下角：' + JSON.stringify(q));
  ok(info.cells.filter(c => c.id !== 'potion').every(c => c.cv), '改名卡、兌換券用 PX 的道具圖（canvas）');
  await p.screenshot({ path: path.join(OUT, 'items.png') });
  ok(!(await p.$('button.px-btn[data-voucher]')), '沒有舊的長條「兌換」按鈕');

  await p.click('[data-item="potion"]'); await p.waitForTimeout(150);
  const t1 = await p.textContent('[data-item-info]'), t2 = await p.textContent('[data-body]');
  ok(t1.includes('回復藥') && t1.includes('還不能用') && !t2.includes('商店'), '回復藥：顯示「現在還不能用」、畫面沒提商店：' + t1);
  ok(!(await p.$('#nw-rename')) && !(await p.$('#nw-voucher')), '點回復藥不會開視窗');

  await p.click('[data-item="renameCard"]'); await p.waitForSelector('#nw-rename');
  ok(true, '點改名卡：直接開改名視窗（商店沒開、Lv1）');
  await p.fill('[data-rn]', '新名字小明'); await p.click('#nw-rename [data-ok]'); await p.waitForTimeout(600);
  ok(await nw(p, 'nw => (nw.items.renameCard || 0) === 0'), '改名後改名卡 −1');
  ok(!(await p.$('[data-item="renameCard"]')), '改名卡用完：格子消失');

  await p.click('[data-item="weaponVoucher"]'); await p.waitForSelector('#nw-voucher');
  ok((await p.$$('#nw-voucher [data-v]')).length === 4, '點兌換券：直接開四選一兌換視窗');
  await p.click('#nw-voucher [data-v="bow"]'); await p.click('#nw-voucher [data-ok]'); await p.waitForTimeout(1500);
  ok(await nw(p, 'nw => nw.items.weaponVoucher === 1 && nw.gear.some(g => g.k === "w_bow")'), '兌換：券 −1、背包多一把長弓');
  ok((await p.textContent('[data-item="weaponVoucher"] .fg-up')) === '×1', '格子上的數量跟著變成 ×1');
  ok(!(await p.$('#nw-voucher')), '兌換視窗關掉');

  /* 背包直接開在道具頁（沒先逛過裝備頁）也要有格子樣式 */
  await p.click('[data-bag-close]');
  await p.evaluate(() => { document.getElementById('nw-forge-css').remove(); });
  await openItems(p);
  ok(await p.evaluate(() => !!document.getElementById('nw-forge-css')), '道具頁自己補上格子樣式');
  ok(p.errs.length === 0, '沒有 JS 錯誤 ' + p.errs.join('|'));
  await b.close();
  console.log(fails ? `\n${fails} 個失敗` : '\n全部通過'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
