/* 裝備手冊（screens/gear-manual.js、teacher/manual-mail.js）：背包／鐵匠鋪／信箱都能打開手冊、翻頁與關閉、手機寬度不爆版、
   旗標關時不露出；教師頁一鍵寄信（固定 ID，只寄一次、有確認、重複按不會重寄）、學生信箱收得到。 */
const { chromium } = require('playwright'); const fs = require('fs');
const path = require('path'); const M = path.join(__dirname, 'mock') + '/'; const OUT = process.argv[2] || require('os').tmpdir();
const css = require('./tw.js')(OUT);
const NOTICE_ID = /export const NOTICES = \[\s*\{ id: '([^']+)'/.exec(fs.readFileSync(path.join(__dirname, '../../data/notices.js'), 'utf8'))[1];
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const ID = '五年級3班_5號', CLS = '五年級3班';

async function open(browser, o = {}) {
  const p = await browser.newPage({ viewport: o.vp || { width: 1200, height: 900 }, deviceScaleFactor: o.dsf || 1 });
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

const SHOT = process.env.SHOT_DIR || ''; const shot = (p, name) => SHOT ? p.screenshot({ path: path.join(SHOT, name + '.png') }) : null;
const NOW = Date.now();
const MAIL_ID = 'manual_gear_v1';
const MAIL = { aud: ['all'], title: '📖 裝備手冊來了', body: '手冊在背包與鐵匠鋪。', items: [], from: '老師', sendAt: NOW - 1000, expireAt: 0, t: NOW - 1000, src: 'manual' };
const noXScroll = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return e.scrollWidth <= e.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1; }, sel);
const manualPages = async (p, tag) => {   // 從第 1 頁翻到最後一頁，檢查每頁標題、插圖、沒有橫向捲動
  const n = await p.evaluate(() => +document.querySelector('[data-man-no]').textContent.split('／')[1]);
  const titles = [];
  for (let i = 0; i < n; i++) {
    const t = await p.textContent('[data-man-title]'); titles.push(t);
    ok(await p.evaluate(() => { const c = document.querySelector('[data-man-art] canvas'); return !!c && c.width >= 400 && c.getBoundingClientRect().width <= innerWidth; }), `${tag} 第 ${i + 1} 頁「${t}」有插圖、不超出螢幕`);
    ok(await noXScroll(p, '#nw-manual'), `${tag} 第 ${i + 1} 頁沒有橫向捲動`);
    await shot(p, `${tag}-${String(i + 1).padStart(2, '0')}`);
    if (i < n - 1) await p.click('[data-man-next]');
  }
  return titles;
};
const dismiss = async p => { for (let i = 0; i < 6 && await p.$('#nw-unlock, #nw-gift, #nw-intro'); i++) { await p.evaluate(() => { const bt = document.querySelector('#nw-unlock button, #nw-gift [data-ok], #nw-intro button'); if (bt) bt.click(); }); await p.waitForTimeout(250); } };
const openForge = async p => { await p.keyboard.press('Escape').catch(() => {}); await dismiss(p); await p.evaluate(() => window.__NWV.teleport('forge')); await p.waitForTimeout(300); await p.click('.vb[data-bld="forge"]'); await p.waitForTimeout(600); for (let i = 0; i < 8 && !(await p.$('#nw-forge')); i++) { await dismiss(p); await p.waitForTimeout(200); } await p.waitForSelector('#nw-forge', { timeout: 8000 }); };

(async () => {
  const b = await chromium.launch();
  /* ── 學生：旗標開，背包、手冊 ── */
  let p = await open(b, { loot: true, dsf: 2, docs: { ['mg_mail/' + MAIL_ID]: MAIL } });
  await p.keyboard.press('b'); await p.waitForSelector('#nw-bag');
  ok(!!(await p.$('#nw-bag [data-open-manual]')), '旗標開：背包有「📖 裝備手冊」鈕');
  await p.click('#nw-bag [data-open-manual]'); await p.waitForSelector('#nw-manual');
  ok((await p.textContent('[data-man-no]')).trim().startsWith('1 ／'), '打開在第 1 頁'); ok(await p.$eval('[data-man-prev]', e => e.disabled), '第 1 頁「上一頁」按不了');
  const z = await p.evaluate(() => [+document.getElementById('nw-manual').style.zIndex, +getComputedStyle(document.getElementById('nw-bag')).zIndex]);
  ok(z[0] > z[1], `手冊疊在背包上面（${z}）`);
  await p.keyboard.press('ArrowRight'); ok((await p.textContent('[data-man-no]')).trim().startsWith('2 ／'), '→ 鍵翻到第 2 頁');
  await p.click('[data-man-prev]'); ok((await p.textContent('[data-man-no]')).trim().startsWith('1 ／'), '點「上一頁」回第 1 頁');
  const titles = await manualPages(p, 'desktop');
  ok(titles.length >= 10 && new Set(titles).size === titles.length, `手冊有 ${titles.length} 頁、標題都不一樣：${titles.join('／')}`);
  ok(await p.$eval('[data-man-next]', e => e.disabled), '最後一頁「下一頁」按不了');
  await p.keyboard.press('b'); ok(!!(await p.$('#nw-manual')) && !!(await p.$('#nw-bag')), '手冊開著按 B：手冊與背包都還在');
  await p.keyboard.press('Escape'); await p.waitForTimeout(150);
  ok(!(await p.$('#nw-manual')) && !!(await p.$('#nw-bag')), 'Esc 只關手冊，背包還在');
  await p.click('#nw-bag [data-open-manual]'); await p.waitForSelector('#nw-manual'); await p.click('[data-man-close]');
  ok(!(await p.$('#nw-manual')), '按「關閉」關掉手冊');
  await p.click('#nw-bag [data-open-manual]'); await p.waitForSelector('#nw-manual'); await p.keyboard.press('ArrowRight');
  ok((await p.textContent('[data-man-no]')).trim().startsWith('2 ／'), '關掉再打開：方向鍵還是能翻頁（舊的監聽器不會搶走）');
  await p.click('[data-man-close]');
  /* 背包的信箱頁：手冊信有「打開手冊」鈕，領取不受影響 */
  await p.click('#nw-bag [data-bag-tab="mail"]'); await p.waitForSelector('#nw-mail [data-mail]', { timeout: 6000 });
  ok(!!(await p.$(`#nw-mail [data-mail="${MAIL_ID}"] [data-open-manual]`)), '信箱裡手冊那封信有「📖 打開手冊」鈕');
  await shot(p, 'mail-student');
  await p.click(`#nw-mail [data-mail="${MAIL_ID}"] [data-open-manual]`); await p.waitForSelector('#nw-manual');
  ok(await p.evaluate(() => +document.getElementById('nw-manual').style.zIndex > +document.getElementById('nw-mail').style.zIndex), '手冊疊在信箱上面');
  await p.click('[data-man-close]'); ok(!!(await p.$('#nw-mail')), '關手冊後信箱還在');
  await p.click(`#nw-mail [data-claim="${MAIL_ID}"]`); await p.waitForTimeout(800); await dismiss(p);
  ok(await p.evaluate(id => !!window.__NWG.nw.mail[id], MAIL_ID), '沒有禮物的手冊信也能領（標成已領）');
  await p.keyboard.press('Escape');
  /* 鐵匠鋪 */
  await openForge(p);
  ok(!!(await p.$('#nw-forge [data-open-manual]')), '旗標開：鐵匠鋪有「📖 裝備手冊」鈕');
  await shot(p, 'forge-student');
  await p.click('#nw-forge [data-open-manual]'); await p.waitForSelector('#nw-manual'); await p.click('[data-man-next]');
  await p.click('[data-man-close]'); ok(!(await p.$('#nw-manual')) && !!(await p.$('#nw-forge')), '鐵匠鋪開手冊、關掉後回到鐵匠鋪');
  ok(p.errs.length === 0, '學生端沒有 JS 錯誤 ' + p.errs.join('|')); await p.close();

  /* ── 手機寬度 390：背包、鐵匠鋪的按鈕、手冊每頁都不爆版 ── */
  p = await open(b, { loot: true, dsf: 2, vp: { width: 390, height: 800 }, docs: { ['mg_mail/' + MAIL_ID]: MAIL } });
  await p.keyboard.press('b').catch(() => {}); await p.evaluate(() => window.__NWG && 0);
  if (!(await p.$('#nw-bag'))) { await p.click('[data-act="bagopen"]'); await p.waitForSelector('#nw-bag'); }
  ok(await p.$eval('#nw-bag [data-open-manual]', e => { const r = e.getBoundingClientRect(); return r.right <= innerWidth && r.left >= 0; }), '390 寬：背包的手冊鈕在畫面內');
  await p.click('#nw-bag [data-open-manual]'); await p.waitForSelector('#nw-manual');
  await manualPages(p, 'phone'); await p.click('[data-man-close]');
  await p.click('#nw-bag [data-bag-tab="mail"]'); await p.waitForSelector('#nw-mail [data-mail]', { timeout: 6000 });
  ok(await noXScroll(p, '#nw-mail'), '390 寬：信箱有手冊信也不橫向捲動'); await shot(p, 'mail-student-phone');
  await p.keyboard.press('Escape');
  await openForge(p);
  ok(await p.$eval('#nw-forge [data-open-manual]', e => { const r = e.getBoundingClientRect(); return r.right <= innerWidth && r.left >= 0; }), '390 寬：鐵匠鋪的手冊鈕在畫面內'); await shot(p, 'forge-phone');
  ok(p.errs.length === 0, '手機寬度沒有 JS 錯誤 ' + p.errs.join('|')); await p.close();

  /* ── 旗標關：背包、鐵匠鋪、信箱都沒有手冊鈕（說明跟畫面對不上就先不露出） ── */
  p = await open(b, { loot: false, docs: { ['mg_mail/' + MAIL_ID]: MAIL } });
  await p.keyboard.press('b'); await p.waitForSelector('#nw-bag');
  ok(!(await p.$('#nw-bag [data-open-manual]')), '旗標關：背包沒有手冊鈕');
  await p.click('#nw-bag [data-bag-tab="mail"]'); await p.waitForSelector('#nw-mail [data-mail]', { timeout: 6000 });
  ok(!(await p.$('#nw-mail [data-open-manual]')), '旗標關：信箱的手冊信沒有「打開手冊」鈕'); await p.close();

  /* ── 教師頁：寄出一次、重複寄、已寄過 ── */
  const route = pg => pg.route('**/*', r => {
    const u = r.request().url();
    if (u.startsWith('http://localhost')) return r.continue();
    if (u.includes('cdn.tailwindcss.com')) return r.fulfill({ contentType: 'application/javascript', body: `const s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.appendChild(s);` });
    const m = u.includes('firebase-app') ? 'app.js' : u.includes('firebase-auth') ? 'auth.js' : u.includes('firebase-firestore') ? 'fs.js' : null;
    if (m) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(M + m, 'utf8') });
    return r.abort();
  });
  const teacher = async (seed, loot) => {
    const tp = await b.newPage({ viewport: { width: 1280, height: 900 } }); const errs = []; tp.errs = errs;
    tp.on('pageerror', e => errs.push('pageerror: ' + e.message)); tp.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|Missing or insufficient|permission/.test(m.text())) errs.push('console: ' + m.text()); });
    await tp.addInitScript(a => { window.__FS = a.s; window.__RULES = true; localStorage.clear(); window.__ADMIN_PRESIGNED = { uid: 'T1', email: 'teacher@example.test' }; window.__NW_LOOT__ = !!a.loot;   /* 掉落預設開（2026-12-14）：旗標關的情境要明寫 false，不寫會變成開 */ }, { s: seed, loot });
    await route(tp); await tp.goto((process.env.TH_BASE || 'http://localhost:8765') + '/teacher.html');
    await tp.waitForSelector('#app:not(.hidden)', { timeout: 8000 }); await tp.click('#nav [data-tab="mail"]'); await tp.waitForSelector('[data-manual-box]', { timeout: 8000 }); await tp.waitForTimeout(200);
    return tp;
  };
  const tseed = () => ({ ['mg_admins/T1']: { ok: true }, ['mg_scores/' + ID]: { className: CLS, seat: 5, name: '小明', nwCls: CLS, bestLevel: 10, bestScore: 20, scoreVer: 2, plays: 9, tutorialDone: true, tier: 'B', balanceVer: 3, punctDone: true, lastPlayedAt: { __ts: NOW }, nw: { v: 1, savedAt: NOW, starter: 'dagger' } } });
  const keys = (tp, pre) => tp.evaluate(pre => Object.keys(window.__FS).filter(k => k.startsWith(pre)), pre);
  const modalBtn = (tp, id) => tp.evaluate(id => { const ms = document.querySelectorAll('[data-modal]'); ms[ms.length - 1].querySelector(`[data-btn="${id}"]`).click(); }, id);
  let t = await teacher(tseed(), true);
  const btnState = () => t.$eval('[data-send-manual]', e => ({ dis: e.disabled, txt: e.textContent.trim() }));
  let st = await btnState(); ok(!st.dis && st.txt.includes('寄出裝備手冊給全班'), '還沒寄：按鈕可按「📖 寄出裝備手冊給全班」');
  await t.click('[data-send-manual]'); await t.waitForSelector('[data-modal]'); ok((await t.textContent('[data-modal]')).includes('只能寄一次'), '按下去先跳確認視窗');
  await modalBtn(t, 'no'); await t.waitForTimeout(300);
  ok((await keys(t, 'mg_mail/')).length === 0, '按「先不要」：沒有寄出任何信');
  await t.click('[data-send-manual]'); await t.waitForSelector('[data-modal]'); await modalBtn(t, 'ok'); await t.waitForTimeout(700);
  const sent = await t.evaluate(id => JSON.parse(JSON.stringify(window.__FS['mg_mail/' + id] || null)), MAIL_ID);
  ok(!!sent && JSON.stringify(sent.aud) === '["all"]' && Array.isArray(sent.items) && sent.items.length === 0 && sent.title.includes('裝備手冊') && sent.src === 'manual', '確認後寫入固定 ID 的信：aud 全校、沒有禮物、src manual');
  ok(JSON.stringify(Object.keys(sent).sort()) === JSON.stringify(['aud', 'body', 'expireAt', 'from', 'items', 'sendAt', 'src', 't', 'title']), '信只有一般手動信的欄位，沒有新欄位 ' + Object.keys(sent));
  ok((await keys(t, 'mg_mail/')).length === 1 && (await keys(t, 'mg_admin_log/')).length === 1, '只寫 1 封信＋1 筆操作紀錄');
  st = await btnState(); ok(st.dis && st.txt.includes('已寄出'), '寄完：按鈕灰掉、顯示「已寄出」');
  await t.evaluate(() => document.querySelector('[data-send-manual]').click()); await t.waitForTimeout(300);
  ok(!(await t.$('[data-modal]')) && (await keys(t, 'mg_mail/')).length === 1, '硬按灰掉的按鈕：沒有跳視窗、沒有第二封');
  const rows = await t.$$eval('[data-mailtable] tbody tr', r => r.map(x => x.textContent));
  ok(rows.some(x => x.includes('裝備手冊來了')), '寄出紀錄看得到這封'); await shot(t, 'teacher-mail-sent');
  await t.click('#nav [data-tab="overview"]').catch(() => {}); await t.click('#nav [data-tab="mail"]'); await t.waitForSelector('[data-manual-box]'); await t.waitForTimeout(300);
  st = await btnState(); ok(st.dis && st.txt.includes('已寄出'), '換分頁再回來：還是「已寄出」');
  ok(t.errs.length === 0, '教師頁沒有 JS 錯誤 ' + t.errs.join('|'));
  /* 學生端收到這封（用老師頁寫出的文件當學生的信箱資料） */
  const written = await t.evaluate(id => JSON.parse(JSON.stringify(window.__FS['mg_mail/' + id])), MAIL_ID); await t.close();
  p = await open(b, { loot: true, docs: { ['mg_mail/' + MAIL_ID]: written } });
  await p.keyboard.press('b'); await p.waitForSelector('#nw-bag');
  ok(await p.evaluate(() => { const d = document.querySelector('#nw-bag [data-bagdot]'); return !!d; }), '學生背包有信箱小紅點元件');
  await p.click('#nw-bag [data-bag-tab="mail"]'); await p.waitForSelector('#nw-mail [data-mail]', { timeout: 6000 });
  ok((await p.textContent('#nw-mail')).includes('裝備手冊來了'), '學生信箱收到老師寄的手冊信'); await p.close();

  /* 已經寄過（另一台電腦寄的）：頁面一打開就是「已寄出」，按不了 */
  t = await teacher(Object.assign(tseed(), { ['mg_mail/' + MAIL_ID]: MAIL }), true);
  st = await btnState(); ok(st.dis && st.txt.includes('已寄出'), '雲端已有這封：一進來就顯示「已寄出」'); await t.close();
  /* 打開頁面後才被別台寄出：按下去先重讀，發現寄過就不再寫 */
  t = await teacher(tseed(), true);
  await t.evaluate(([id, m]) => { window.__FS['mg_mail/' + id] = m; }, [MAIL_ID, MAIL]);
  await t.click('[data-send-manual]'); await t.waitForTimeout(500);
  ok(!(await t.$('[data-modal]')) && (await btnState()).dis && (await keys(t, 'mg_admin_log/')).length === 0, '別台先寄了：按下去不跳確認、不重寫、改顯示「已寄出」'); await t.close();
  /* 旗標關：不能寄 */
  t = await teacher(tseed(), false);
  st = await btnState(); ok(st.dis && (await t.textContent('[data-manual-box]')).includes('先不要寄'), '裝備掉落還沒開放：按鈕灰著並說明原因'); await t.close();

  await b.close(); console.log(fails ? `\n${fails} 項失敗` : '\n全部通過'); process.exit(fails ? 1 : 0);
})();
