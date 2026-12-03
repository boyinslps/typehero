/* 舊世界特徵測試 2（拆檔工作包 E）：舊控制台（老師門、email 登入、記住這台電腦、四個分頁、存設定、開戰／結束／回營地、
   結算預覽）、比賽進行中的學生端、離線提示。斷言現在的行為，拆檔後必須照樣全過。
   開 __RULES：沒登入老師帳號就寫會被擋，所以「寫入走 admin」也順便被釘住。 */
const { chromium } = require('playwright'); const fs = require('fs');
const path = require('path'); const M = path.join(__dirname, 'mock') + '/'; const OUT = process.argv[2] || require('os').tmpdir();
const css = require('./tw.js')(OUT);
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

const base = () => ({
  'mg_admins/T1': { ok: true },
  'mg_scores/五年級3班_5號': { className: '五年級3班', seat: 5, name: '小明', bestLevel: 10, bestScore: 20, scoreVer: 2, bestWpm: 30, bestAcc: 95, bestKills: 40, totalKills: 60, plays: 9, tutorialDone: true, talentIntroDone: true, tier: 'B', balanceVer: 3, growthPts: 200, talents: { t1: 10 } },
  'mg_scores/五年級3班_6號': { className: '五年級3班', seat: 6, name: '小華', bestLevel: 3, bestScore: 8, scoreVer: 2, bestWpm: 12, bestAcc: 80, bestKills: 12, plays: 2, tutorialDone: true, talentIntroDone: true, tier: 'A', balanceVer: 3 },
  'mg_scores/五年級2班_1號': { className: '五年級2班', seat: 1, name: '隔壁班', bestLevel: 15, bestScore: 33.3, scoreVer: 2, bestWpm: 45, bestAcc: 99, bestKills: 90, plays: 20, tutorialDone: true, tier: 'C', balanceVer: 3 },
  'mg_config/settings': { duration: 240, difficulty: 1.2, mode: 'zhuyin', rankLimit: 12, grades: ['四年級', '五年級'], classes: ['2班', '3班'], balanceVer: 3 }
});

async function open(b, o = {}) {
  const p = await b.newPage({ viewport: { width: 1200, height: 900 } });
  p.errs = []; p.on('dialog', d => d.accept());
  p.on('pageerror', e => p.errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|permission|Missing or insufficient/.test(m.text())) p.errs.push('console: ' + m.text()); });
  const seed = Object.assign(base(), o.seed || {});
  await p.addInitScript(a => {
    window.__NW_STAGES__ = ['1']; window.__BOARD_ROT__ = false; window.__NW_NOGIFT__ = true; window.__NW_NOINTRO__ = true; window.__NW_LVGATE__ = false;
    window.__RULES = true; window.__FS = a.s; localStorage.clear();
    window.confetti = () => {}; window.html2canvas = async () => document.createElement('canvas');
  }, { s: seed });
  await p.route('**/*', r => {
    const u = r.request().url();
    if (u.startsWith('http://localhost')) return r.continue();
    if (u.includes('cdn.tailwindcss.com')) return r.fulfill({ contentType: 'application/javascript', body: `const s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.appendChild(s);` });
    const m = u.includes('firebase-app') ? 'app.js' : u.includes('firebase-auth') ? 'auth.js' : u.includes('firebase-firestore') ? 'fs.js' : null;
    if (m) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(M + m, 'utf8') });
    return r.abort();
  });
  await p.goto((process.env.TH_BASE || 'http://localhost:8765') + '/index.html');
  await p.waitForFunction(() => window.__NWG, null, { timeout: 15000 }); await p.waitForTimeout(500);
  return p;
}
const gate = async (p, btn = '#btn-teacher') => { await p.click(btn); await p.fill('#auth-pw', 'teacher'); await p.click('#auth-ok'); await p.waitForTimeout(500); };
const adminLogin = async (p, remember) => {
  await p.fill('#al-email', 'teacher@example.test'); await p.fill('#al-pw', 'pw-ok');
  if (remember) await p.check('#al-remember');
  await p.click('#al-ok'); await p.waitForTimeout(700);
};
const lastW = (p, path) => p.evaluate(path => window.__WRITES.filter(w => w.path === path).pop(), path);
const qText = p => p.$$eval('#q-text .zy-han', els => els.map(e => e.textContent).join(''));

(async () => {
  const b = await chromium.launch();

  /* ── 登入頁讀老師設定（班級選單、標題列文字） ── */
  {
    const p = await open(b);
    ok((await p.$$eval('#in-grade option', o => o.map(x => x.value))).join() === '四年級,五年級', '老師設定的年級選單：四、五年級');
    ok((await p.$$eval('#in-class option', o => o.map(x => x.value))).join() === '2班,3班', '老師設定的班級選單：2、3 班');
    const hs = await p.textContent('#hdr-sub');
    ok(hs.includes('注音模式') && hs.includes('每場 240 秒') && hs.includes('難度 1.2×'), '標題列顯示模式、每場秒數、難度：' + hs);
    ok(p.errs.length === 0, '設定載入：沒有 JS 錯誤 ' + p.errs.join(' | ')); await p.close();
  }

  /* ── 老師門＋登入＋四個分頁 ── */
  {
    const p = await open(b);
    await p.click('#btn-teacher'); await p.fill('#auth-pw', 'wrong'); await p.click('#auth-ok'); await p.waitForTimeout(300);
    ok(await p.isHidden('#teacher-modal') && await p.isHidden('#admin-login-modal'), '老師門：密碼錯，進不去');
    await p.fill('#auth-pw', 'teacher'); await p.click('#auth-ok'); await p.waitForTimeout(500);
    ok(await p.isVisible('#admin-login-modal'), '密碼對：跳老師 email 登入視窗');
    await adminLogin(p);
    ok(await p.isVisible('#teacher-modal') && await p.isHidden('#admin-login-modal'), '登入成功：開控制台');
    ok((await p.textContent('#tc-state-banner')).includes('營地待命中'), '預設分頁「比賽控制」：狀態條「營地待命中」');
    ok(await p.inputValue('#tc-duration') === '240' && await p.inputValue('#tc-ranklimit') === '12' && await p.inputValue('#tc-grades') === '四年級,五年級' && await p.inputValue('#tc-classes') === '2班,3班' && await p.inputValue('#tc-mode') === 'zhuyin', '設定欄位帶入目前設定（秒數、排行人數、年級、班級、模式）');
    ok(await p.inputValue('#tc-nwmode') === 'all', '新世界選單：沒設定顯示「全開」');
    /* 存設定 */
    await p.fill('#tc-duration', '300'); await p.selectOption('#tc-nwmode', 'epic'); await p.fill('#tc-classes', '1班,2班,3班');
    await p.click('#tc-save-cfg'); await p.waitForTimeout(500);
    const cfg = await p.evaluate(() => window.__FS['mg_config/settings']), w = await lastW(p, 'mg_config/settings');
    ok(cfg.duration === 300 && cfg.nwMode === 'epic' && cfg.rankLimit === 12 && cfg.mode === 'zhuyin' && cfg.grades.join() === '四年級,五年級' && cfg.classes.join() === '1班,2班,3班' && cfg.balanceVer >= 3 && w.by === 'admin' && w.merge === true, '存設定：duration／nwMode／rankLimit／mode／grades／classes／balanceVer 寫進 mg_config/settings（merge、admin）');
    ok((await p.textContent('#toast-body')).includes('設定已同步給全班'), '存設定提示');
    ok((await p.$$eval('#in-class option', o => o.map(x => x.value))).join() === '1班,2班,3班', '存完學生端選單即時更新（onSnapshot）');
    await p.fill('#tc-nwcode', 'Test-Pass_9!x'); await p.click('#tc-save-cfg'); await p.waitForTimeout(500);
    const c2 = await p.evaluate(() => window.__FS['mg_config/settings']);
    ok(/^[0-9a-f]{64}$/.test(c2.nwCodeHash || ''), '填了新通關密語：只存 64 碼雜湊，不存明文');
    ok(!JSON.stringify(c2).includes('Test-Pass_9'), '設定文件沒有密語明文');

    /* 注音校對台 */
    await p.click('.tc-tab[data-tab="proof"]'); await p.waitForTimeout(500);
    const tot = parseInt(await p.textContent('#proof-total')), uniq = parseInt(await p.textContent('#proof-uniq'));
    ok(await p.isVisible('#tab-proof') && await p.isHidden('#tab-battle') && tot > 500 && uniq > 100 && (await p.$$('#proof-list > div')).length >= 4, '注音校對台：總字數 ' + tot + '、相異字 ' + uniq + '、題庫區塊 ' + (await p.$$('#proof-list > div')).length);
    ok((await p.textContent('#proof-msg')).includes('題目來源'), '校對台：顯示題目來源');
    const all = (await p.$$('#proof-list .mb-3')).length;
    await p.click('#proof-only-poly'); await p.waitForTimeout(300);
    const poly = (await p.$$('#proof-list .mb-3')).length;
    ok(poly < all && poly > 0, '只看破音字：題目從 ' + all + ' 減到 ' + poly);
    await p.click('#proof-only-poly');

    /* 成績管理 */
    await p.click('.tc-tab[data-tab="scores"]'); await p.waitForTimeout(600);
    ok(await p.isVisible('#tab-scores') && (await p.$$('.sc-row')).length === 3 && (await p.textContent('#sc-count')).includes('共 3 人'), '成績管理：3 筆學生');
    ok((await p.$$eval('#sc-filter option', o => o.map(x => x.textContent))).join() === '全部班級,五年級2班,五年級3班', '班級篩選選項來自資料');
    ok((await p.$$eval('.sc-row', r => r.map(x => x.querySelector('td:nth-child(3)').textContent))).join() === '隔壁班,小明,小華', '預設依戰績分由高到低');
    await p.selectOption('#sc-filter', '五年級3班'); await p.waitForTimeout(200);
    ok((await p.$$('.sc-row')).length === 2 && (await p.textContent('#sc-count')).includes('（全部 3 人）'), '篩班級：2 人、「全部 3 人」');
    await p.fill('#sc-search', '華'); await p.waitForTimeout(200);
    ok((await p.$$('.sc-row')).length === 1 && (await p.textContent('#sc-count')).includes('搜尋「華」'), '搜尋姓名：1 人');
    await p.fill('#sc-search', '不存在'); await p.waitForTimeout(200);
    ok((await p.textContent('#sc-table')).includes('找不到符合的學生'), '搜不到：提示');
    await p.fill('#sc-search', ''); await p.selectOption('#sc-filter', ''); await p.selectOption('#sc-sort', 'seat'); await p.waitForTimeout(200);
    ok((await p.$$eval('.sc-row', r => r.map(x => x.querySelector('td:nth-child(3)').textContent))).join() === '隔壁班,小明,小華', '依座號排序：先依班級再依座號');
    await p.selectOption('#sc-sort', 'score'); await p.selectOption('#sc-tier', 'A'); await p.waitForTimeout(200);
    ok((await p.$$('.sc-row')).length === 1, '層級篩選 A：1 人');
    await p.selectOption('#sc-tier', ''); await p.waitForTimeout(100);
    await p.click('.sc-row[data-id="五年級3班_5號"]'); await p.waitForTimeout(300);
    ok(await p.isVisible('#sc-detail') && (await p.textContent('#sc-detail')).includes('小明'), '點一列：展開學生完整資料');
    await p.click('#sc-detail-close'); await p.waitForTimeout(150);
    ok(!(await p.isVisible('#sc-detail')), '關閉學生資料');

    /* 班級數據圖 */
    await p.click('.tc-tab[data-tab="viz"]'); await p.waitForTimeout(700);
    ok(await p.isVisible('#tab-viz') && (await p.$$('#viz-tiles > *')).length >= 3 && (await p.$$eval('#viz-class option', o => o.length)) === 3, '班級數據圖：有統計方塊、班級選單 3 個選項');
    ok((await p.$$('#viz-hist svg, #viz-hist path, #viz-hist rect')).length > 0, '直方圖有畫出來');
    await p.click('#viz-metric button:nth-child(2)'); await p.waitForTimeout(300);
    ok((await p.textContent('#viz-hist-title')).includes('正確率'), '切到正確率：標題跟著換');
    await p.click('#viz-table-toggle'); await p.waitForTimeout(200);
    ok(await p.isVisible('#viz-tables') && (await p.$$('#viz-person-table tr')).length >= 3, '展開表格：每人一列');

    /* 比賽控制：開始／結束／回營地都走 admin */
    await p.click('.tc-tab[data-tab="battle"]'); await p.waitForTimeout(200);
    await p.click('#tc-start'); await p.waitForTimeout(500);
    const r = await p.evaluate(() => window.__FS['mg_round/current']);
    ok(r.state === 'running' && r.duration === 300 && /^R\d+$/.test(r.roundId) && r.startAtMs > 0 && (await lastW(p, 'mg_round/current')).by === 'admin', '開始比賽：mg_round/current running、duration=300、roundId、startAtMs（admin）');
    ok((await p.textContent('#tc-state-banner')).includes('比賽進行中'), '狀態條：比賽進行中');
    await p.click('#tc-stop'); await p.waitForTimeout(300);
    ok((await p.textContent('#tc-state-banner')).includes('比賽已結束') && (await p.evaluate(() => window.__FS['mg_round/current'].state)) === 'ended', '結束比賽');
    await p.click('#tc-reset-round'); await p.waitForTimeout(300);
    ok((await p.textContent('#tc-state-banner')).includes('營地待命中') && (await p.evaluate(() => window.__FS['mg_round/current'].state)) === 'lobby', '回到營地');

    /* 結算預覽 */
    await p.click('#tc-preview-result'); await p.waitForSelector('#screen-result:not(.hidden)', { timeout: 15000 }); await p.waitForTimeout(800);
    ok(await p.isHidden('#teacher-modal') && (await p.textContent('#r-acc')).includes('94') && (await p.textContent('#r-wpm')).includes('19'), '結算預覽：假資料 94% / 19 字每分');
    ok(!(await p.evaluate(() => Object.keys(window.__FS).some(k => k.startsWith('mg_scores/測試班')))), '預覽不寫進成績');
    ok(p.errs.length === 0, '舊控制台：沒有 JS 錯誤 ' + p.errs.join(' | ')); await p.close();
  }

  /* ── 老師開戰 → 已登入的學生被拉進比賽 ── */
  {
    const p = await open(b);
    await p.selectOption('#in-grade', '五年級'); await p.selectOption('#in-class', '3班'); await p.fill('#in-seat', '5'); await p.waitForTimeout(900);
    await p.click('#btn-enter'); await p.waitForTimeout(1200);
    ok(await p.isVisible('#screen-lobby'), '學生在營地');
    await gate(p, '#btn-teacher-lobby'); await adminLogin(p);
    await p.click('#tc-start'); await p.waitForTimeout(600); await p.click('#tc-close'); await p.waitForTimeout(800);
    ok(await p.isVisible('#screen-game') && !(await p.isVisible('#screen-lobby')), '老師開始比賽：學生畫面直接進戰場（不是練習）');
    await p.click('#btn-escape'); await p.waitForTimeout(300);
    ok(await p.isVisible('#screen-game') && (await p.textContent('#toast-body')).includes('比賽是全班同步的'), '正式比賽按「結算」鍵：只跳提示、不離開');
    await p.waitForSelector('#type-input:not([disabled])', { timeout: 10000 });
    for (let i = 0; i < 3; i++) { const t = await qText(p); await p.fill('#type-input', t); await p.press('#type-input', 'Enter'); await p.waitForTimeout(300); }
    ok(p.errs.length === 0, '正式比賽：沒有 JS 錯誤 ' + p.errs.join(' | ')); await p.close();
  }

  /* ── 記住這台電腦 ── */
  {
    const p = await open(b);
    await gate(p); await adminLogin(p, true);
    ok(await p.evaluate(() => window.__LAST_PERSISTENCE) === 'LOCAL' && await p.isVisible('#teacher-modal'), '勾「記住這台電腦」：Local persistence，控制台開啟');
    await p.click('#tc-close'); await p.waitForTimeout(200);
    ok(!(await p.isVisible('#teacher-modal')), '關閉控制台');
    await p.close();
  }
  {
    const p = await open(b);
    await gate(p); await adminLogin(p, false);
    ok(await p.evaluate(() => window.__LAST_PERSISTENCE) === 'SESSION', '沒勾：Session persistence'); await p.close();
  }
  /* ── 離線：連不上時標題列講原因 ── */
  {
    const p = await b.newPage({ viewport: { width: 1200, height: 900 } });
    p.errs = []; p.on('pageerror', e => p.errs.push('pageerror: ' + e.message));
    await p.addInitScript(() => { window.__FS = {}; localStorage.clear(); window.confetti = () => {}; window.html2canvas = async () => document.createElement('canvas'); });
    await p.route('**/*', r => {
      const u = r.request().url();
      if (u.startsWith('http://localhost')) return r.continue();
      return r.abort();   // Firebase 模組也載不到＝完全離線
    });
    await p.goto((process.env.TH_BASE || 'http://localhost:8765') + '/index.html'); await p.waitForTimeout(2500);
    const hdr = await p.textContent('#hdr-sub');
    ok(await p.isVisible('#screen-login') && hdr.trim() !== '', '連不上 Firebase：登入頁還在，標題列有提示：' + hdr.trim().slice(0, 40));
    await p.close();
  }

  await b.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error('TEST FAIL', e.message); process.exit(1); });
