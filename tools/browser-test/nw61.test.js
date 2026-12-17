/* 背包裝備格的 Lv（nw61）：老師 2026-12-17「背包和鐵匠鋪都標出 Lv，等級約等於怪物等級」；
   裝備存的 lv 是 1～10，畫出來換算成掉它的魔物等級（草原 ★3＝Lv7、森林 ★3＝Lv16）。
   也驗背包裝備頁下方不再有「現在的武器」與裝備說明框。PORT 環境變數可換伺服器埠（預設 8765）。 */
const { chromium } = require('playwright'); const fs = require('fs');
const path = require('path'); const M = path.join(__dirname, 'mock') + '/'; const OUT = process.argv[2] || require('os').tmpdir();
const PORT = process.env.PORT || process.env.TH_PORT || 8765;
const css = require('./tw.js')(OUT);
const NOTICE_ID = /export const NOTICES = \[\s*\{ id: '([^']+)'/.exec(fs.readFileSync(path.join(__dirname, '../../data/notices.js'), 'utf8'))[1];
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const ID = '五年級3班_5號', CLS = '五年級3班';
const PRE = ['1-0', '1-0a', '1-1', '1-1u', '1-5', '1-2', '1-2u'];   // 1-3 前面的主線都做完了

async function open(browser, o = {}) {
  const p = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  const errs = []; p.on('dialog', d => d.accept());
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  const { sha256Hex } = await import('../../nw-access.js');
  const hash = await sha256Hex('Test-Pass_9!x');
  const seed = { ['mg_scores/' + ID]: { className: CLS, seat: 5, name: '小明', bestLevel: 10, bestScore: 20, scoreVer: 2, plays: 9, tutorialDone: true, talentIntroDone: true, tier: 'B', balanceVer: 3, punctDone: true,
    nw: Object.assign({ v: 1, savedAt: 5, look: { style: 1, hair: 2, skin: 1 }, starter: 'dagger', hunts: 5, hr: 4, quest: { done: PRE.slice() }, zone: { grass: 5 }, dex: { coo: 1, frog: 1, shroom: 1 }, fb: { coo: 'skip', frog: 'skip', shroom: 'skip' }, tm: { m_dodge: 1, m_defend: 1, m_attack: 1 }, intro: { hub: 1, notice: 1 }, seenNotice: NOTICE_ID, nameSet: 1, nameNote: 1 }, o.nw || {}) } };
  await p.addInitScript(a => {
    window.__FS = a.s; window.__RULES = true; window.__NW_LVGATE__ = a.lv; localStorage.clear(); localStorage.setItem('mg_nw_fast', '1');
    window.__NW_CODE_HASH__ = a.hash; localStorage.setItem('mg_nw_code', a.hash); window.__NW_NOGIFT__ = true; window.__NW_NOINTRO__ = true;
    window.confetti = () => {}; window.html2canvas = async () => document.createElement('canvas');
    window.__NW_STAGES__ = ['1', '2b', '3s']; window.__NW_ELITE__ = false; window.__BOARD_ROT__ = false;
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

(async () => {
  const b = await chromium.launch();
  const p = await open(b);
  await p.evaluate(() => { const n = window.__NWG.nw; n.gear.push({ id: 'g_lv3', k: 'cloth_hat', c: 'gray', p: 0, t: 1, lv: 3, r: 50 }, { id: 'g_lv8', k: 'cloth_hat', c: 'gray', p: 0, t: 2, lv: 8, r: 50 }); });
  await p.click('[data-act="bagopen"]'); await p.waitForSelector('#nw-bag'); await p.waitForTimeout(300);
  const lvs = await p.$$eval('#nw-bag [data-gear-cells] .fg-lv', els => els.map(e => e.textContent));
  ok(lvs.includes('Lv7') && lvs.includes('Lv16'), `背包裝備格標出 Lv（草原 ★3＝Lv7、森林 ★3＝Lv16）：${lvs.join(',')}`);
  const txt = await p.textContent('#nw-bag [data-body]');
  ok(!txt.includes('現在的武器'), '背包裝備頁沒有「現在的武器」');
  ok((await p.$$('#nw-bag [data-body] .px-panel.in')).length === 0, '背包裝備頁沒有下方的裝備說明框');
  await p.screenshot({ path: path.join(OUT, 'nw61-bag.png') });
  /* 材料頁用專屬圖（2026-12-17）：每種有畫的材料一格圖，點開詳細也有圖 */
  await p.evaluate(() => { Object.assign(window.__NWG.nw.mats, { coo_feather: 2, wolf_fang: 1, ust_gray: 1, shroom_cap: 3 }); });
  await p.click('#nw-bag [data-bag-tab="mats"]'); await p.waitForTimeout(300);
  ok((await p.$$('#nw-bag .fg-mat canvas')).length === 4, '背包材料頁：4 種材料都畫專屬圖，不是顏色方塊');
  await p.click('#nw-bag [data-mat="wolf_fang"]'); await p.waitForTimeout(200);
  ok((await p.$$('#nw-bag [data-body] .px-title canvas')).length === 1, '點開材料詳細：標題也有圖');
  await p.screenshot({ path: path.join(OUT, 'nw61-mats.png') });
  ok(p.errs.length === 0, '沒有 JS 錯誤 ' + p.errs.join('|'));
  await p.close(); await b.close();
  console.log(fails ? `\n${fails} 個失敗` : '\n全部通過'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
