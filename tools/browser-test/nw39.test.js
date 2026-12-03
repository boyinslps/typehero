/* 登入頁「直接進新世界」、新手禮包、背包不再有「換武器」（nw5 的開頁法：假 Firebase＋正式規則）
   新手禮包測試要開 __NW_PACKPROMPT__（其他測試預設關掉，才不會被視窗擋住）。 */
const { chromium } = require('playwright'); const fs = require('fs');
const path = require('path'); const M = path.join(__dirname, 'mock') + '/'; const OUT = process.argv[2] || require('os').tmpdir();
const css = require('./tw.js')(OUT);
const NOTICE_ID = /export const NOTICES = \[\s*\{ id: '([^']+)'/.exec(fs.readFileSync(path.join(__dirname, '../../nw-data.js'), 'utf8'))[1];
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const ID = '五年級3班_5號';
const SCR = '/tmp/claude-0/-home-user-typehero/4a26663e-2b4e-5d34-ae7d-3ca2e25dea4b/scratchpad'; fs.mkdirSync(SCR, { recursive: true });

async function open(browser, o = {}) {
  const p = await browser.newPage({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 2 });
  const errs = []; p.on('dialog', d => d.accept());
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  const { sha256Hex } = await import('../../nw-access.js');
  const hash = await sha256Hex('Test-Pass_9!x');
  const seed = Object.assign({
    ['mg_scores/' + ID]: { className: '五年級3班', seat: 5, name: '小明', bestLevel: o.level == null ? 10 : o.level, bestScore: 20, scoreVer: 2, plays: 9, tutorialDone: true, talentIntroDone: true, tier: 'B', balanceVer: 3,
      nw: o.noNw ? undefined : Object.assign({ v: 1, savedAt: 5, look: { style: 1, hair: 2, skin: 1 }, starter: o.starter || 'dagger', quest: { done: ['1-0', '1-0a'] }, items: {}, intro: { hub: 1 }, seenNotice: NOTICE_ID, name0: '小明', nameNote: 1 }, o.nw || {}) }
  }, o.seed || {});
  if (o.cfg) seed['mg_config/settings'] = Object.assign({}, seed['mg_config/settings'], o.cfg);
  await p.addInitScript(a => {
    if (!window.__FS || a.fresh) { window.__FS = a.s; }
    window.__RULES = true; localStorage.setItem('mg_nw_fast', '1');
    if (a.fresh) localStorage.clear();
    window.__NW_NOINTRO__ = true; window.__NW_NOGIFT__ = true; if (a.pack) window.__NW_PACKPROMPT__ = true;
    window.confetti = () => {}; window.html2canvas = async () => document.createElement('canvas');
  }, { s: seed, fresh: !o.keep, pack: !!o.pack });
  await p.route('**/*', r => {
    const u = r.request().url();
    if (u.startsWith('http://localhost')) return r.continue();
    if (u.includes('cdn.tailwindcss.com')) return r.fulfill({ contentType: 'application/javascript', body: `const s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.appendChild(s);` });
    const m = u.includes('firebase-app') ? 'app.js' : u.includes('firebase-auth') ? 'auth.js' : u.includes('firebase-firestore') ? 'fs.js' : null;
    if (m) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(M + m, 'utf8') });
    return r.abort();
  });
  await p.goto('http://localhost:8765/index.html'); await p.waitForFunction(() => window.__NWG, null, { timeout: 15000 }); await p.waitForTimeout(500);
  p.errs = errs;
  return p;
}
const fill = async p => {
  await p.selectOption('#in-grade', '五年級'); await p.selectOption('#in-class', '3班'); await p.fill('#in-seat', '5'); await p.waitForTimeout(900);
};
const login = async (p, sel = '#btn-enter') => { await fill(p); await p.click(sel); await p.waitForTimeout(1500); };
const FS = (p, k) => p.evaluate(k => window.__FS[k], k);
const noErr = (p, m = '沒有 JS 錯誤') => ok(p.errs.length === 0, m + ' ' + p.errs.join(' | '));
const inNw = p => p.evaluate(() => !document.getElementById('nw-root').classList.contains('hidden'));
const visible = (p, s) => p.evaluate(s => { const e = document.querySelector(s); return !!e && !e.closest('.hidden') && e.offsetParent !== null; }, s);

(async () => {
  const b = await chromium.launch();

  /* ── C：背包沒有「換武器」 ── */
  {
    const p = await open(b); await login(p, '#btn-enter'); await p.click('#nw-door'); await p.waitForTimeout(1500);
    await p.click('[data-act="bagopen"]'); await p.waitForSelector('#nw-bag');
    const t = await p.textContent('#nw-bag');
    ok(!(await p.$('[data-bag-act="starter"]')) && !t.includes('換武器') && !t.includes('免費換'), '背包裝備頁：沒有「換武器」按鈕、沒有「免費換」的字');
    ok(t.includes('第一把武器選了就不能再換'), '背包裝備頁：寫明第一把武器不能再換');
    noErr(p); await p.close();
  }

  /* ── A：登入頁「直接進新世界」 ── */
  {
    const p = await open(b);
    await fill(p);
    ok(await visible(p, '#btn-nw-enter') && (await p.textContent('#btn-nw-enter')).includes('新世界'), '登入頁有「直接進新世界」按鈕（預設全開）');
    await p.screenshot({ path: SCR + '/login.png' });
    await p.click('#btn-enter'); await p.waitForTimeout(1500);
    ok(!(await inNw(p)) && await visible(p, '#screen-lobby'), '一般登入：照舊到主畫面，沒有直接進新世界');
    await p.close();
    const q = await open(b); await fill(q); await q.click('#btn-nw-enter'); await q.waitForTimeout(2500);
    ok(await inNw(q), '按「直接進新世界」：登入後直接進新世界');
    /* 只開 LV8 以上：LV 不夠登入後回主畫面並說明；夠的人直接進 */
    const lo = await open(b, { level: 3, cfg: { nwMode: 'epic' } }); await fill(lo); await lo.click('#btn-nw-enter'); await lo.waitForTimeout(2500);
    ok(!(await inNw(lo)) && await visible(lo, '#screen-lobby'), 'nwMode=只開 LV8 以上、等級不夠：回主畫面');
    ok(/LV/.test(await lo.evaluate(() => document.body.innerText)) , '有白話說明（要練到幾級）'); await lo.close();
    const hi = await open(b, { level: 10, cfg: { nwMode: 'epic' } }); await fill(hi); await hi.click('#btn-nw-enter'); await hi.waitForTimeout(2500);
    ok(await inNw(hi), 'nwMode=只開 LV8 以上、等級夠：直接進'); await hi.close();
    /* 關閉：按鈕不顯示；就算被觸發也進不去 */
    const cl = await open(b, { cfg: { nwMode: 'closed' } }); await fill(cl);
    ok(!(await visible(cl, '#btn-nw-enter')), 'nwMode=關閉：登入頁不顯示按鈕');
    await cl.evaluate(() => document.getElementById('btn-nw-enter').click()); await cl.waitForTimeout(2500);
    ok(!(await inNw(cl)) && await visible(cl, '#screen-lobby'), 'nwMode=關閉：硬點也進不去，回主畫面'); noErr(cl); await cl.close();
  }
  console.log(fails ? `FAIL ${fails}` : 'FAIL 0'); await b.close(); process.exit(fails ? 1 : 0);
})();
