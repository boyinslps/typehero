/* 舊世界特徵測試 1（拆檔工作包 E 之前先釘住現在的行為）：
   登入（年級／班級／座號／姓名、擋錯誤、名字固定、localStorage）、新手教學（跳過與完整走完）、
   練習戰一場到結算（存檔欄位）、天賦面板買／重置、排行榜、標點挑戰入口、新世界入口按鈕在各 nwMode 的顯示。
   斷言的是「現在的行為」，不是「應該的行為」：拆檔後這支必須照樣全過。 */
const { chromium } = require('playwright'); const fs = require('fs');
const path = require('path'); const M = path.join(__dirname, 'mock') + '/'; const OUT = process.argv[2] || require('os').tmpdir();
const css = require('./tw.js')(OUT);
let CODE_H = ''; let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

const S5 = '五年級3班_5號', S6 = '五年級3班_6號', S7 = '五年級3班_7號';
const base = () => ({
  ['mg_scores/' + S5]: { className: '五年級3班', seat: 5, name: '小明', bestLevel: 10, bestScore: 20, scoreVer: 2, bestKills: 40, plays: 9, tutorialDone: true, talentIntroDone: true, tier: 'B', balanceVer: 3, growthPts: 200, talentCount: 0 },
  ['mg_scores/' + S6]: { className: '五年級3班', seat: 6, name: '小華', bestLevel: 3, bestScore: 8, scoreVer: 2, bestKills: 12, plays: 2, tutorialDone: true, talentIntroDone: true, tier: 'B', balanceVer: 3, growthPts: 5 },
  'mg_scores/五年級2班_1號': { className: '五年級2班', seat: 1, name: '隔壁班', bestLevel: 15, bestScore: 33.3, scoreVer: 2, bestKills: 90, plays: 20, tutorialDone: true, tier: 'A', balanceVer: 3 },
  'mg_scores/五年級3班_9號': { className: '五年級3班', seat: 9, name: '舊紀錄', bestLevel: 12, bestScore: 101.8, bestKills: 50, plays: 30, tutorialDone: true, tier: 'B', balanceVer: 3 }
});

async function open(b, o = {}) {
  const p = await b.newPage({ viewport: { width: 1200, height: 900 } });
  p.errs = []; p.on('dialog', d => d.accept());
  p.on('pageerror', e => p.errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|permission|Missing or insufficient/.test(m.text())) p.errs.push('console: ' + m.text()); });
  const seed = Object.assign(base(), o.seed || {});
  if (o.cfg) seed['mg_config/settings'] = o.cfg;
  await p.addInitScript(a => {
    window.__NW_STAGES__ = ['1']; window.__BOARD_ROT__ = false; window.__NW_NOGIFT__ = true; window.__NW_NOINTRO__ = true; window.__NW_LVGATE__ = false;
    window.__RULES = true; window.__FS = a.s; localStorage.clear(); window.__NW_CODE_HASH__ = a.h;
    if (a.code) localStorage.setItem('mg_nw_code', a.h);
    window.confetti = () => {}; window.html2canvas = async () => document.createElement('canvas');
  }, { s: seed, code: !!o.code, h: CODE_H });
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
const fillSeat = async (p, seat, name) => {
  await p.selectOption('#in-grade', '五年級'); await p.selectOption('#in-class', '3班');
  await p.fill('#in-seat', String(seat)); await p.waitForTimeout(900);
  if (name !== undefined) await p.fill('#in-name', name);
};
const login = async (p, seat, name) => { await fillSeat(p, seat, name); await p.click('#btn-enter'); await p.waitForTimeout(1300); };
const doc = (p, id) => p.evaluate(id => window.__FS['mg_scores/' + id], id);
const visible = (p, sel) => p.isVisible(sel);
const sections = p => p.evaluate(() => [...document.querySelectorAll('section')].filter(s => !s.classList.contains('hidden')).map(s => s.id));
const qText = p => p.$$eval('#q-text .zy-han', els => els.map(e => e.textContent).join(''));

(async () => {
  const { sha256Hex } = await import('../../nw-access.js'); CODE_H = await sha256Hex('Test-Pass_9!x');
  const b = await chromium.launch();

  /* ── 登入 ── */
  {
    const p = await open(b);
    ok(await visible(p, '#screen-login') && !(await visible(p, '#screen-lobby')), '一開機停在登入畫面');
    ok((await p.textContent('#btn-verlog-num')).trim() !== '' && await visible(p, '#btn-verlog'), '右下角版本鈕有版本號');
    ok((await p.$$eval('#in-grade option', o => o.map(x => x.value))).join() === '三年級,四年級,五年級,六年級', '年級選單：三～六年級');
    ok((await p.$$eval('#in-class option', o => o.map(x => x.value))).join() === '1班,2班,3班,4班,5班,6班', '班級選單：1～6 班');
    await p.selectOption('#in-grade', '五年級'); await p.selectOption('#in-class', '3班');
    await p.click('#btn-enter'); await p.waitForTimeout(300);
    ok((await p.textContent('#login-err')).includes('請輸入座號') && await visible(p, '#login-err') && await visible(p, '#screen-login'), '沒填座號：提醒 1～60，留在登入頁');
    await p.fill('#in-seat', '5'); await p.waitForTimeout(1000);
    ok(await p.inputValue('#in-name') === '小明', '輸入座號後查到雲端紀錄，姓名自動帶入');
    ok((await p.textContent('#lh-title') + await p.textContent('#lh-bestgame')).trim() !== '', '登入頁顯示這位同學的歷史（最佳一場）');
    await p.fill('#in-name', ''); await p.click('#btn-enter'); await p.waitForTimeout(300);
    ok((await p.textContent('#login-err')).includes('請輸入姓名'), '姓名空白：提醒');
    await p.fill('#in-name', '亂打的名字'); await p.click('#btn-enter'); await p.waitForTimeout(1300);
    ok(await visible(p, '#screen-lobby') && !(await visible(p, '#screen-login')), '登入成功：進營地');
    const me = await p.evaluate(() => JSON.parse(localStorage.getItem('mg_me')));
    ok(me && me.grade === '五年級' && me.cls === '3班' && me.seat === '5' && me.name === '小明', 'localStorage mg_me 存年級／班級／座號（座號是字串），姓名用雲端固定的「小明」');
    ok((await p.textContent('#toast-body')).includes('你的名字固定是「小明」') || await p.evaluate(() => !document.getElementById('toast').classList.contains('hidden')), '打了不同的名字：跳出「名字固定」提示');
    ok((await p.textContent('#lobby-who')).replace(/\s/g, '') === '五年級3班5號小明', '營地顯示「五年級3班　5號　小明」');
    ok(await visible(p, '#btn-talent') && await visible(p, '#btn-rank') && await visible(p, '#btn-relogin'), '營地有天賦、排行榜、換人按鈕');
    ok(!(await doc(p, S5)).name || (await doc(p, S5)).name === '小明', '雲端名字沒被覆蓋');
    await p.click('#btn-relogin'); await p.waitForTimeout(500);
    ok(await visible(p, '#screen-login') && !(await visible(p, '#screen-lobby')), '換人：回登入頁');
    ok(await p.evaluate(() => document.getElementById('btn-verlog') && !document.getElementById('btn-verlog').classList.contains('hidden')), '回登入頁後版本鈕還在');
    ok(p.errs.length === 0, '登入：沒有 JS 錯誤 ' + p.errs.join(' | '));
    await p.close();
  }
  /* 版本紀錄 */
  {
    const p = await open(b);
    await p.click('#btn-verlog'); await p.waitForTimeout(300);
    const txt = await p.textContent('#verlog-body'), ver = (await p.textContent('#btn-verlog-num')).trim();
    ok(await visible(p, '#verlog-modal') && txt.includes('v' + ver) && (await p.$$('#verlog-body .panel-flat')).length > 20, '版本紀錄視窗列出每一版，第一筆是目前版本 v' + ver);
    ok(p.errs.length === 0, '版本紀錄：沒有 JS 錯誤'); await p.close();
  }
  /* 第一次登入：新手教學（跳過） */
  {
    const p = await open(b);
    await login(p, 7, '新來的');
    ok(await visible(p, '#tutorial-intro') && (await p.textContent('#tut-title')) === '歡迎來到打字勇者！' && (await p.textContent('#tut-step')).startsWith('1 / '), '第一次登入：跳新手教學第 1 張說明卡');
    ok(!(await visible(p, '#screen-lobby')) && !(await visible(p, '#screen-login')), '教學中：登入頁與營地都收起來');
    await p.click('#tut-next'); await p.waitForTimeout(200);
    ok((await p.textContent('#tut-title')) === '看注音打字' && (await p.textContent('#tut-step')).startsWith('2 / '), '按「開始」進第 2 張');
    await p.click('#tutorial-skip'); await p.waitForTimeout(800);
    const d = await doc(p, S7);
    ok(await visible(p, '#screen-lobby') && !(await visible(p, '#tutorial-intro')), '跳過教學：進營地');
    ok(d && d.tutorialDone === true && d.tierSetBy === 'skip' && d.tier === 'B' && d.name === '新來的' && String(d.seat) === '7', '跳過教學寫入：tutorialDone、tier=B（預設）、tierSetBy=skip、姓名座號');
    await p.waitForSelector('#talent-intro:not(.hidden)', { timeout: 5000 });
    ok((await p.textContent('#ti-step')).startsWith('1 / ') && (await p.textContent('#ti-title')).trim() !== '', '教學完第一次進營地：跳出天賦介紹');
    await p.click('#ti-skip'); await p.waitForTimeout(500);
    ok(!(await visible(p, '#talent-intro')) && (await doc(p, S7)).talentIntroDone === true, '「之後再看」：關掉並記 talentIntroDone');
    await p.click('#btn-relogin'); await p.waitForTimeout(300);
    await login(p, 7, '新來的');
    ok(await visible(p, '#screen-lobby') && !(await visible(p, '#tutorial-intro')), '再登入：不再跳教學');
    ok(p.errs.length === 0, '教學跳過：沒有 JS 錯誤 ' + p.errs.join(' | ')); await p.close();
  }
  /* 第一次登入：教學完整走完（量手速、定層級） */
  {
    const p = await open(b);
    await login(p, 7, '新來的');
    const titles = []; let battles = 0;
    for (let i = 0; i < 400 && !(await visible(p, '#screen-lobby')); i++) {
      if (await visible(p, '#tutorial-intro')) { titles.push(await p.textContent('#tut-title')); await p.click('#tut-next'); await p.waitForTimeout(120); continue; }
      if (await visible(p, '#screen-game') && await p.isEnabled('#type-input')) {
        let t = await qText(p);
        if (!t) t = await p.$eval('#q-text', e => e.textContent);
        battles++;
        await p.fill('#type-input', t); await p.press('#type-input', 'Enter'); await p.waitForTimeout(120); continue;
      }
      await p.waitForTimeout(100);
    }
    ok(titles.length === 10 && titles[0] === '歡迎來到打字勇者！' && titles.includes('詠唱') && titles.includes('神射手模式') && titles.includes('連環斬') && titles[titles.length - 1] === '準備出發！', '教學 10 張說明卡依序出現（含詠唱／神射手／連環斬）：' + titles.length);
    ok(battles === 12, '教學對戰段共打了 ' + battles + ' 題（2+1+2+4+2+1）');
    await p.waitForTimeout(800);
    const d = await doc(p, S7);
    ok(await visible(p, '#screen-lobby') && d && d.tutorialDone === true && d.tierSetBy === 'tutorial' && /^[ABCD]$/.test(d.tier || '') && d.bestWpm > 0, '教學走完：進營地，寫入 tutorialDone、tier（依手速）、tierSetBy=tutorial、bestWpm=' + (d && d.bestWpm) + '、tier=' + (d && d.tier));
    ok(p.errs.length === 0, '教學走完：沒有 JS 錯誤 ' + p.errs.join(' | ')); await p.close();
  }

  /* ── 練習戰：開始 → 結算 → 存檔欄位 ── */
  {
    const p = await open(b);
    await login(p, 5);
    const before = await doc(p, S5);
    await p.click('[data-battle="practice"]');
    await p.waitForSelector('#type-input:not([disabled])', { timeout: 15000 }); await p.waitForTimeout(500);
    ok(await visible(p, '#screen-game') && !(await visible(p, '#screen-lobby')) && await visible(p, '#btn-escape'), '練習戰開始：戰鬥畫面、結算鍵出現');
    ok((await sections(p)).join() === 'screen-game', '只有戰鬥畫面顯示');
    for (let i = 0; i < 6; i++) {
      const t = await qText(p); await p.fill('#type-input', t); await p.press('#type-input', 'Enter'); await p.waitForTimeout(450);
    }
    const hp = await p.evaluate(() => ({ combo: document.getElementById('st-combo') && document.getElementById('st-combo').textContent, any: document.getElementById('hdr-timer') && document.getElementById('hdr-timer').textContent }));
    ok(hp.any !== '', '戰鬥中有倒數計時文字 ' + hp.any);
    await p.click('#btn-escape'); await p.waitForSelector('#screen-result:not(.hidden)', { timeout: 45000 }); await p.waitForTimeout(800);
    ok((await sections(p)).join() === 'screen-result', '結算：只剩結算畫面');
    ok((await p.textContent('#r-acc')).includes('100') && parseFloat(await p.textContent('#r-wpm')) > 0, '結算畫面：正確率 ' + (await p.textContent('#r-acc')) + '、手速 ' + (await p.textContent('#r-wpm')));
    const d = await doc(p, S5);
    ok(d.plays === before.plays + 1, '存檔：plays +1（' + before.plays + ' → ' + d.plays + '）');
    ok(d.scoreVer === 2 && d.bestScore > before.bestScore && d.bestScoreAcc === 100 && d.lastAcc === 100 && d.lastWpm > 0, '存檔：新公式戰績 scoreVer=2、bestScore=' + d.bestScore + '、bestScoreAcc、lastAcc、lastWpm');
    ok(d.growthPts > 200 && typeof d.bestLevel === 'number' && d.bestLevel >= 10 && d.className === '五年級3班' && String(d.seat) === '5' && d.name === '小明', '存檔：成長點數增加（' + d.growthPts + '）、bestLevel 不退步、班級座號姓名');
    ok(await p.evaluate(() => window.__WRITES.filter(w => w.path === 'mg_scores/五年級3班_5號').length) > 0 && (await p.evaluate(() => window.__WRITES.filter(w => w.path === 'mg_scores/五年級3班_5號').every(w => w.by !== 'admin'))), '寫入走學生身分，路徑 mg_scores/{班級_座號}');
    const hist = await p.evaluate(() => Object.keys(localStorage).filter(k => /hist|mg_/.test(k)));
    ok(hist.length > 0, '本機也存了歷史：' + hist.join(','));
    await p.click('#btn-back-lobby'); await p.waitForTimeout(800);
    ok(await visible(p, '#screen-lobby'), '結算按「回營地」：回到營地');
    ok(p.errs.length === 0, '練習戰：沒有 JS 錯誤 ' + p.errs.join(' | ')); await p.close();
  }

  /* ── 天賦 ── */
  {
    const p = await open(b);
    await login(p, 5);
    ok(await p.evaluate(() => document.getElementById('btn-talent').classList.contains('can-buy')), '點數 200 夠買：天賦鈕有 can-buy');
    await p.click('#btn-talent'); await p.waitForTimeout(300);
    ok(await visible(p, '#talent-modal') && (await p.textContent('#tal-pts')).trim() === '200', '天賦面板：點數 200');
    ok((await p.textContent('#tal-hint')).includes('下一個要 10 點') && (await p.textContent('#tal-hint')).includes('大節點 20 點'), '提示：下一個 10 點、大節點 20 點');
    const trees = await p.$$eval('#tal-trees .tal-tree h3', e => e.length);
    ok(trees === 3, '三棵天賦樹');
    ok(await p.$$eval('.tal-ring', e => e.filter(x => x.textContent.includes('要先點亮外一圈')).length) === 6, '第 2、3 圈都標「要先點亮外一圈」（共 6 個）');
    const id1 = await p.$eval('.tal-node.tn-can:not(.tn-big)', e => e.dataset.tal);
    await p.click(`[data-tal="${id1}"]`); await p.waitForTimeout(600);
    let d = await doc(p, S5);
    ok(d.talents && d.talents[id1] === 10 && d.talentCount === 1 && d.growthPts === 190, '買第 1 個：talents[' + id1 + ']=10、talentCount=1、growthPts=190');
    ok((await p.textContent('#tal-pts')).trim() === '190' && await p.$eval(`[data-tal="${id1}"]`, e => e.classList.contains('tn-on') && e.disabled), '面板更新：剩 190、該節點「已點亮」且不能再按');
    ok((await p.textContent('#tal-hint')).includes('下一個要 30 點'), '下一個變 30 點');
    ok(await p.$$eval('.tal-ring', e => e.filter(x => x.textContent.includes('要先點亮外一圈')).length) < 6, '點亮外圈後內一圈解鎖');
    const id2 = await p.$eval('.tal-node.tn-can:not(.tn-big)', e => e.dataset.tal);
    await p.click(`[data-tal="${id2}"]`); await p.waitForTimeout(600);
    d = await doc(p, S5);
    ok(d.talents[id2] === 30 && d.talentCount === 2 && d.growthPts === 160, '買第 2 個：花 30 點，剩 160');
    await p.click('#tal-reset'); await p.waitForTimeout(700);
    d = await doc(p, S5);
    ok(d.talentCount === 0 && d.growthPts === 200, '重置：點數全數退回 200、talentCount=0');
    /* F 包修的 bug：以前重置送 talents: {} 加 merge，Firestore 往下合併、舊天賦鍵留在雲端，換電腦或雲端較新時天賦會連同已退的點數一起回來 */
    ok(Object.keys(d.talents || {}).length === 0, '重置：雲端文件裡也沒有任何天賦鍵（不只是 talentCount=0）' + JSON.stringify(d.talents));
    {
      const cloud = JSON.parse(JSON.stringify(d));
      const q = await open(b, { seed: { ['mg_scores/' + S5]: cloud } });   // 另一台電腦：沒有本機紀錄，只讀雲端
      await login(q, 5);
      await q.click('#btn-talent'); await q.waitForTimeout(300);
      ok((await q.textContent('#tal-pts')).trim() === '200' && await q.$$eval('.tal-node.tn-on', e => e.length) === 0, '換電腦載入重置後的雲端：點數 200、沒有點亮的節點（天賦沒有復活）');
      await q.close();
    }
    ok(await p.$$eval('.tal-node.tn-on', e => e.length) === 0, '面板沒有點亮的節點');
    await p.click('#tal-reset'); await p.waitForTimeout(300);
    ok((await p.textContent('#toast-body')).includes('還沒點亮任何天賦'), '沒有天賦時按重置：提示');
    await p.click('#tal-close'); await p.waitForTimeout(200);
    ok(!(await visible(p, '#talent-modal')), '關閉天賦面板');
    ok(p.errs.length === 0, '天賦：沒有 JS 錯誤 ' + p.errs.join(' | ')); await p.close();
  }
  {
    const p = await open(b);
    await login(p, 6);
    await p.click('#btn-talent'); await p.waitForTimeout(300);
    ok(!(await p.evaluate(() => document.getElementById('btn-talent').classList.contains('can-buy'))), '點數只有 5：天賦鈕沒有 can-buy');
    ok(await p.$$eval('.tal-node.tn-can', e => e.length) === 0 && await p.$$eval('.tal-node.tn-no', e => e.length) > 0, '點數不夠：沒有可買的節點');
    await p.close();
  }

  /* ── 排行榜 ── */
  {
    const p = await open(b);
    await login(p, 5);
    await p.click('#btn-rank'); await p.waitForTimeout(800);
    let t = (await p.textContent('#rank-list')).replace(/\s+/g, ' ');
    ok(await visible(p, '#rank-modal') && t.includes('小明') && t.includes('小華') && !t.includes('隔壁班') && !t.includes('舊紀錄'), '預設：我的班級、戰績分、只列新公式（小明、小華；不含別班與舊紀錄）');
    ok(t.indexOf('小明') < t.indexOf('小華') && t.includes('20.0') && t.includes('8.0'), '依戰績分由高到低，分數一位小數');
    ok(await p.$eval('#rank-list .rank-row.me', e => e.textContent.includes('小明')), '自己那列標 me');
    await p.check('#rank-old'); await p.waitForTimeout(200);
    t = (await p.textContent('#rank-list')).replace(/\s+/g, ' ');
    ok(t.includes('舊紀錄') && t.includes('舊版') && t.indexOf('舊紀錄') < t.indexOf('小明'), '勾「包含舊紀錄」：舊紀錄列入並標「舊版」');
    await p.click('#rank-scope [data-s="all"]'); await p.waitForTimeout(200);
    t = (await p.textContent('#rank-list')).replace(/\s+/g, ' ');
    ok(t.includes('隔壁班') && t.indexOf('舊紀錄') < t.indexOf('隔壁班'), '切到全校：別班的人出現');
    await p.click('#rank-metric [data-m="level"]'); await p.waitForTimeout(200);
    t = (await p.textContent('#rank-list')).replace(/\s+/g, ' ');
    ok(t.includes('LV 15') && !(await visible(p, '#rank-old-wrap')), '最高等級：顯示 LV，隱藏「舊紀錄」勾選');
    await p.click('#rank-metric [data-m="kills"]'); await p.waitForTimeout(200);
    t = (await p.textContent('#rank-list')).replace(/\s+/g, ' ');
    ok(t.includes('90 隻'), '總擊倒：顯示「隻」');
    await p.click('#rank-close'); await p.waitForTimeout(200);
    ok(!(await visible(p, '#rank-modal')), '關閉排行榜');
    ok(p.errs.length === 0, '排行榜：沒有 JS 錯誤 ' + p.errs.join(' | ')); await p.close();
  }

  /* ── 標點挑戰入口 ── */
  {
    const p = await open(b);
    await login(p, 6);
    ok(await visible(p, '[data-battle="punct"]'), '營地有標點挑戰按鈕');
    await p.click('[data-battle="punct"]'); await p.waitForSelector('#pt-lesson:not(.hidden)', { timeout: 8000 });
    ok((await p.textContent('#ptl-badge')).includes('第 1 關') && !(await visible(p, '#screen-lobby')), '標點挑戰：進第 1 關教學，營地收起來');
    ok(await visible(p, '#screen-punct') || await visible(p, '#pt-lesson'), '標點挑戰畫面');
    ok(p.errs.length === 0, '標點挑戰入口：沒有 JS 錯誤 ' + p.errs.join(' | ')); await p.close();
  }

  /* ── 新世界入口按鈕：登入頁（btn-nw-enter）與營地（nw-door-sec）在各 nwMode 的顯示 ── */
  for (const [mode, cfg, lsCode, seat, loginBtn, door] of [
    ['沒設定', undefined, false, 6, true, true],
    ['off', { nwMode: 'off' }, false, 6, true, true],
    ['all', { nwMode: 'all' }, false, 6, true, true],
    ['closed', { nwMode: 'closed' }, false, 5, false, false],
    ['closed＋有通關密語', { nwMode: 'closed' }, true, 5, true, true],
    ['epic 低等級', { nwMode: 'epic' }, false, 6, true, false],
    ['epic 高等級', { nwMode: 'epic' }, false, 5, true, true],
  ]) {
    const p = await open(b, { cfg, code: lsCode });
    ok(await visible(p, '#btn-nw-enter') === loginBtn, 'nwMode=' + mode + '：登入頁「直接進新世界」' + (loginBtn ? '顯示' : '隱藏'));
    await login(p, seat);
    await p.waitForTimeout(500);
    ok(await visible(p, '#nw-door-sec') === door, 'nwMode=' + mode + '：營地「新世界之門」' + (door ? '顯示' : '隱藏'));
    ok(p.errs.length === 0, 'nwMode=' + mode + '：沒有 JS 錯誤 ' + p.errs.join(' | ')); await p.close();
  }

  await b.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error('TEST FAIL', e.message); process.exit(1); });
