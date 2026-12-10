/* 2a 榮譽碑・教師頁（編號 nw16）：獵人等級、戰力、主線完成、地圖探索四個即時榜（svc/level-board.js），範圍四／五／六年級與全校。
   不再有「更新榜單」、待審核、進步／最快／神準榜（2026-12 拆掉）。假 Firebase，window.__FS 直接塞 mg_scores（含 nwGrade／nwHr… 排序欄位）。
   用法：python3 -m http.server 8765 &；NODE_PATH=$(npm root -g) node tools/browser-test/nw16.test.js /tmp */
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

const stu = (cls, seat, nick, v) => [`mg_scores/${cls}_${seat}號`, { className: cls, seat, name: '真名' + seat, nwNick: nick, nwCls: cls, nwGrade: ({ 四: '4', 五: '5', 六: '6' })[cls[0]], nwHr: v.hr || 0, nwPw: v.pw || 0, nwMain: v.main || 0, nwExp: v.exp || 0 }];
const SEED = Object.assign({ 'mg_admins/T1': { ok: true }, 'mg_bugboard/五年級4班_1號': { hideNick: true } }, Object.fromEntries([
  stu('五年級3班', 1, '測試甲', { hr: 20, pw: 150, main: 20, exp: 12 }), stu('五年級3班', 2, '測試乙', { hr: 12, pw: 60, main: 5, exp: 2 }),
  stu('五年級4班', 1, '測試丙', { hr: 30, pw: 40, main: 25, exp: 20 }), stu('五年級4班', 2, '測試丁', { hr: 8, pw: 200, main: 3, exp: 1 }),
  stu('四年級1班', 1, '測試戊', { hr: 40, pw: 300, main: 30, exp: 25 }), stu('六年級2班', 3, '測試己', { hr: 45, pw: 100, main: 33, exp: 30 }),
  stu('五年級4班', 9, '沒欄位', {})]));

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP 沒有 playwright'); return; }
  const fs = require('fs'), path = require('path');
  const M = path.join(__dirname, 'mock') + '/', OUT = process.argv[2] || require('os').tmpdir();
  const css = require('./tw.js')(OUT);
  const fsSrc = fs.readFileSync(M + 'fs.js', 'utf8')
    .replace('function ruleCheck(db, op, path, data, exists) {', 'function ruleCheck(db, op, path, data, exists) { if (window.__DENY_READ && (op === "get" || op === "list") && new RegExp(window.__DENY_READ).test(path)) { const e = new Error("denied (mock)"); e.code = "permission-denied"; throw e; }');
  ok(fsSrc.includes('__DENY_READ'), '（測試用假資料庫：讀取拒絕替換成功）');
  const route = p => p.route('**/*', r => {
    const u = r.request().url();
    if (u.startsWith('http://localhost')) return r.continue();
    if (u.includes('cdn.tailwindcss.com')) return r.fulfill({ contentType: 'application/javascript', body: `const s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.appendChild(s);` });
    const m = u.includes('firebase-app') ? 'app.js' : u.includes('firebase-auth') ? 'auth.js' : u.includes('firebase-firestore') ? 'fs.js' : null;
    if (m) return r.fulfill({ contentType: 'application/javascript', body: m === 'fs.js' ? fsSrc : fs.readFileSync(M + m, 'utf8') });
    return r.abort();
  });
  const watch = p => {
    const errs = []; p.errs = errs;
    p.on('pageerror', e => errs.push('pageerror: ' + e.message));
    p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|Missing or insufficient|permission|denied/.test(m.text())) errs.push('console: ' + m.text()); });
    p.on('dialog', d => d.accept());
  };
  const b = await chromium.launch();
  async function teacher() {
    const p = await b.newPage({ viewport: { width: 1280, height: 1000 } });
    watch(p);
    await p.addInitScript(a => { window.__FS = a.s; window.__RULES = true; localStorage.clear(); window.__ADMIN_PRESIGNED = { uid: 'T1', email: 'teacher@example.test' }; window.__NW_STAGES__ = ['1', '2a', '2b']; }, { s: SEED });
    await route(p);
    await p.goto((process.env.TH_BASE || 'http://localhost:8765') + '/teacher.html');
    await p.waitForSelector('#app:not(.hidden)', { timeout: 8000 });
    await p.click('#nav [data-tab="rank"]'); await p.waitForTimeout(1200);
    return p;
  }
  const T = (p, sel) => p.textContent(sel).then(t => t.replace(/\s+/g, ' ').trim());
  const rows = p => p.$$eval('[data-rk-row]', els => els.map(e => e.textContent.replace(/\s+/g, ' ').trim()));
  const noErr = (p, m = '沒有 JS 錯誤') => ok(p.errs.length === 0, m + (p.errs.length ? '：' + p.errs.join(' | ') : ''));
  const pick = async (p, sel) => { await p.click(sel); await p.waitForTimeout(700); return rows(p); };

  {
    const p = await teacher();
    ok(!(await p.$('[data-rk-update]')) && !(await p.$('[data-rk-zones]')) && !(await p.$('[data-rk-rebuild]')), '沒有「更新榜單」、待審核、從頭重算');
    ok((await p.$$('[data-rk-grade]')).length === 4 && (await p.$$('[data-rk-sub]')).length === 4, '四個範圍（四五六年級、全校）、四個榜（HR、戰力、主線、探索）');
    let r = await rows(p);
    ok(r.length === 4 && r[0].includes('HR 30') && r[1].includes('測試甲') && r[3].includes('HR 8'), `五年級 HR 榜：4 人由大到小、沒有欄位的人不上榜（${r.length} 列）`);
    ok(r[0].includes('神秘獵人') && !/真名/.test(r.join(' ')), '隱藏暱稱的人顯示神秘獵人、沒有真名');
    r = await pick(p, '[data-rk-sub="pw"]'); ok(r[0].includes('戰力 200'), '戰力榜');
    r = await pick(p, '[data-rk-sub="main"]'); ok(r[0].includes('主線 25'), '主線完成榜');
    r = await pick(p, '[data-rk-sub="exp"]'); ok(r[0].includes('探索 20'), '地圖探索榜');
    r = await pick(p, '[data-rk-grade="all"]'); ok(r.length === 6 && r[0].includes('探索 30'), '全校榜：四五六年級都有（6 人）');
    r = await pick(p, '[data-rk-grade="4"]'); ok(r.length === 1 && r[0].includes('探索 25'), '四年級榜只有四年級');
    noErr(p); await p.close();
  }
  {
    const p = await teacher();
    await p.evaluate(() => { window.__DENY_READ = '^mg_scores'; });
    await p.click('[data-rk-grade="6"]'); await p.waitForTimeout(700);
    ok(await p.isVisible('[data-rk-levelerr]') && (await T(p, '[data-rk-levelerr]')).includes('索引'), '讀不到：顯示錯誤與建索引的提示');
    await p.evaluate(() => { window.__DENY_READ = null; });
    await p.click('[data-rk-levelreload]'); await p.waitForTimeout(800);
    ok((await rows(p)).length === 1, '重新整理：恢復正常');
    await p.close();
  }
  await b.close();
  console.log(fails ? `\n${fails} 項失敗` : '\n全部通過');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
