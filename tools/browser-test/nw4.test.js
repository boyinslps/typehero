/* 測試魔物回饋、任務目標標籤、序號禮物、測試者之刃 */
const { chromium } = require('playwright'); const fs = require('fs');
const path = require('path'); const M = path.join(__dirname, 'mock') + '/'; const OUT = process.argv[2] || require('os').tmpdir();
const css = require('./tw.js')(OUT);
/* 最新一則改版公告的 id：發新公告時不用回來改測試（「已讀」的種子資料要等於它，不然會跳公告、冒「！」） */
const NOTICE_ID = /export const NOTICES = \[\s*\{ id: '([^']+)'/.exec(fs.readFileSync(path.join(__dirname, '../../data/notices.js'), 'utf8'))[1];
const NOTICE_TITLE = /export const NOTICES = \[\s*\{ id: '[^']+', date: '[^']+', title: '([^']+)'/.exec(fs.readFileSync(path.join(__dirname, '../../data/notices.js'), 'utf8'))[1];
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const ID = '五年級3班_5號';

async function open(browser, o = {}) {
  const p = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  const errs = []; p.on('dialog', d => d.accept());
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  const { sha256Hex, cleanCode } = await import('../../nw-access.js');
  const hash = await sha256Hex('Test-Pass_9!x');
  const seed = {
    ['mg_scores/' + ID]: { className: '五年級3班', seat: 5, name: '小明', bestLevel: 10, bestScore: 20, scoreVer: 2, plays: 9, tutorialDone: true, talentIntroDone: true, tier: 'B', balanceVer: 3,
      nw: Object.assign({ v: 1, savedAt: 5, look: { style: 1, hair: 2, skin: 1 }, starter: 'dagger', quest: { done: ['1-0', '1-0a'] }, items: { potion: 3 } }, o.nw || {}) }
  };
  if (o.gift) { const h = await sha256Hex('gift:' + cleanCode(o.gift.code)); seed['mg_config/gift_codes'] = { codes: { [h]: Object.assign({ used: 0, label: '測試' }, o.gift.entry) } }; }
  await p.addInitScript(a => { window.__NW_STAGES__ = ['1']; window.__BOARD_ROT__ = false; window.__FS = a.s; window.__RULES = true; localStorage.clear(); localStorage.setItem('mg_nw_fast', '1'); window.__NW_CODE_HASH__ = a.hash; localStorage.setItem('mg_nw_code', a.hash); if (!a.intro) window.__NW_NOINTRO__ = true; if (a.nogift) window.__NW_NOGIFT__ = true; if (a.atk) window.__NW_ATTACKS__ = []; window.confetti = () => {}; window.html2canvas = async () => document.createElement('canvas'); }, { s: seed, hash, nogift: !o.early, atk: o.noattack, intro: o.intro });
  await p.route('**/*', r => {
    const u = r.request().url();
    if (u.startsWith('http://localhost')) return r.continue();
    if (u.includes('cdn.tailwindcss.com')) return r.fulfill({ contentType: 'application/javascript', body: `const s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.appendChild(s);` });
    const m = u.includes('firebase-app') ? 'app.js' : u.includes('firebase-auth') ? 'auth.js' : u.includes('firebase-firestore') ? 'fs.js' : null;
    if (m) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(M + m, 'utf8') });
    return r.abort();
  });
  await p.goto((process.env.TH_BASE || 'http://localhost:8765') + '/index.html'); await p.waitForTimeout(1300);
  await p.selectOption('#in-grade', '五年級'); await p.selectOption('#in-class', '3班'); await p.fill('#in-seat', '5'); await p.waitForTimeout(900);
  await p.click('#btn-enter'); await p.waitForTimeout(1000);
  p.errs = errs;
  if (o.lobby) return p;
  await p.click('#nw-door'); await p.waitForTimeout(1200);
  return p;
}
const qText = p => p.$$eval('#nwb-q .zy-han', els => els.map(e => e.textContent).join(''));
async function winHunt(p, rk, mk, star) {
  await p.click('.vb[data-bld="board"]'); await p.waitForSelector('#nwbd-board');
  await p.click(`.qs[data-q="${rk}:${mk}:${star}"]`); await p.click('[data-go]'); await p.waitForSelector('[data-view="room"]');
  await p.click('[data-act="startroom"]'); await p.waitForTimeout(80);
  for (let i = 0; i < 80; i++) {
    if (await p.isVisible('#nw-result')) return true;
    if (await p.$('#nwb-root') === null) return true;
    if (await p.isDisabled('#nwb-in')) { await p.waitForTimeout(300); continue; }
    await p.fill('#nwb-in', await qText(p)); await p.waitForTimeout(480); await p.press('#nwb-in', 'Enter'); await p.waitForTimeout(60);
  }
  return false;
}

(async () => {
  const b = await chromium.launch();

  {
    const p = await open(b, { early: true, lobby: true });
    ok(await p.$eval('#nw-door', e => e.dataset.gift) === '1' && (await p.textContent('#nw-door-sub')).includes('禮物'), '登入後，新世界之門上有 🎁，寫著有禮物等你領');
    ok((await p.textContent('body')).includes('新世界有一份禮物等你領取'), '登入時跳出「新世界有一份禮物」的通知');
    await p.click('#nw-door'); await p.waitForSelector('#nw-gift', { timeout: 8000 });   // 等禮物視窗出現，不靠固定秒數（O-test-hygiene：慢機器偶發逾時）
    ok((await p.textContent('#nw-gift')).includes('收到禮物') && (await p.textContent('#nw-gift')).includes('測試者之刃'), '提前用密語進來的人：自動收到「測試者之刃」禮物通知');
    ok(await p.$('#nw-gift .dkp') !== null && await p.$('#nw-gift canvas') !== null, '禮物通知有黑色粒子與武器圖');
    await p.screenshot({ path: OUT + '/nw4-gift.png' });
    await p.click('#nw-gift [data-ok]'); await p.waitForTimeout(600);
    let nw = await p.evaluate(() => JSON.parse(localStorage.getItem('mg_nw_五年級3班_5號')));
    ok(nw.gw.includes('testblade') && nw.giftedEarly, '禮物存進存檔，只送一次');
    await p.waitForSelector('#nw-tour', { timeout: 3000 });
    ok((await p.textContent('#nw-tour')).includes('背包') && (await p.textContent('#nw-tour')).includes('第 1 / 3 步'), '收到武器後：跳出「換裝備教學」，第 1 步要你按背包');
    await p.waitForTimeout(500);
    ok((await p.textContent('#nw-tour')).includes('第 1 / 3 步'), '沒按背包就一直等在第 1 步');
    await p.click('[data-act="bagopen"]'); await p.waitForTimeout(500);
    ok((await p.textContent('#nw-tour')).includes('第 2 / 3 步') && (await p.textContent('#nw-tour')).includes('測試者之刃'), '打開背包後，換成第 2 步：點測試者之刃');
    await p.click('#nw-bag [data-bag-close]'); await p.waitForTimeout(400);
    ok((await p.textContent('#nw-tour')).includes('第 1 / 3 步'), '第 2 步時太快把背包關掉：退回第 1 步，不會指著不存在的按鈕');
    await p.click('[data-act="bagopen"]'); await p.click('#nw-bag [data-bag-tab="items"]'); await p.waitForTimeout(400);
    ok((await p.textContent('#nw-tour')).includes('裝備背包') && await p.$('#nw-bag [data-gear-k="testblade"]') === null, '背包開在別的分頁：提示改成請你先點「裝備背包」那一頁');
    await p.click('#nw-bag [data-bag-tab="equip"]'); await p.waitForTimeout(400);
    ok((await p.textContent('#nw-tour')).includes('測試者之刃'), '切到裝備背包以後，回到「點測試者之刃」');
    await p.click('#nw-bag [data-gear-k="testblade"]'); await p.waitForTimeout(500);
    ok((await p.textContent('#nw-tour')).includes('第 3 / 3 步'), '換上武器後，第 3 步：關閉背包');
    await p.screenshot({ path: OUT + '/nw4-tour.png' });
    await p.click('#nw-bag [data-bag-close]'); await p.waitForTimeout(500);
    ok(await p.$('#nw-tour') === null && await p.evaluate(() => JSON.parse(localStorage.getItem('mg_nw_五年級3班_5號')).tut.equip) === 1, '三步都做完：教學結束並記下來');
    await p.keyboard.press('b'); await p.waitForTimeout(300);
    ok(await p.$('#nw-bag [data-gear-k="testblade"]') !== null, '背包的裝備格有測試者之刃');
    await p.click('#nw-bag [data-gear-k="testblade"]'); await p.waitForTimeout(300);
    ok(await p.$('#nw-bag .bp-slot[data-slot="weapon"].dark') !== null && (await p.textContent('#nw-bag')).includes('測試者之刃'), '點一下換上：武器格有黑色粒子、說明寫出能力');
    await p.screenshot({ path: OUT + '/nw4-bag.png' });
    ok(p.errs.length === 0, '沒有 JS 錯誤 ' + p.errs.join(' | '));
    await p.close();
  }

  {
    const p = await open(b, { nw: { gw: ['testblade'], equip: 'testblade', giftedEarly: true }, noattack: true });
    await p.click('.vb[data-bld="board"]'); await p.waitForSelector('#nwbd-board');
    ok(await p.$('.qs-wrap.goal .qs-goal') !== null && (await p.textContent('.qs-goal')).includes('任務目標') && (await p.textContent('.nwbd-goal')).includes('討伐泡泡蛙'), '委託板：現在的任務目標那張單子有紅色「任務目標」標籤，並寫出任務');
    ok(await p.$('.qs-wrap.on.goal') !== null, '一打開就選好任務目標那張');
    ok(!(await p.textContent('#nwbd-list')).includes('測試）'), '魔物名字後面沒有（閃避／防禦／攻擊測試）標籤');
    await p.screenshot({ path: OUT + '/nw4-board.png' });
    await p.click('[data-act="hub"]'); await p.waitForTimeout(800);
    const done = await winHunt(p, 'grass', 'coo', 1);
    ok(done, '用測試者之刃打贏咕咕鳥');
    await p.waitForSelector('#nw-result', { timeout: 8000 });
    await p.click('#nw-result [data-close]'); await p.waitForSelector('#nw-fb', { timeout: 5000 });
    ok((await p.textContent('#nw-fb')).includes('可以寫，也可以不寫') && (await p.textContent('#nw-fb')).includes('貨幣'), '打贏測試魔物：跳出回饋視窗，說可以不寫、字元是貨幣');
    await p.click('#nw-fb [data-r="太難"]');
    await p.fill('#nw-fb [data-text]', '紅線很清楚，但是有點快'); await p.click('#nw-fb [data-send]');
    await p.waitForSelector('#nw-gift', { timeout: 5000 });
    ok((await p.textContent('#nw-gift')).includes('字元 ×30'), '寫了回饋：收到 30 字元的禮物通知');
    const fb = await p.evaluate(() => Object.entries(window.__FS).filter(([k]) => k.startsWith('mg_nw_flags/fb_')).map(([, v]) => v));
    ok(fb.length === 1 && fb[0].type === 'feedback' && fb[0].mk === 'coo' && fb[0].rate === '太難' && fb[0].text.includes('紅線'), '回饋存進 mg_nw_flags，老師後台看得到');
    await p.click('#nw-gift [data-ok]'); await p.waitForTimeout(400);
    const nw = await p.evaluate(() => JSON.parse(localStorage.getItem('mg_nw_五年級3班_5號')));
    ok(nw.fb.coo === 1 && nw.coins >= 30, '字元加進存檔，同一隻不會再問');
    ok(p.errs.length === 0, '沒有 JS 錯誤 ' + p.errs.join(' | '));
    await p.close();
  }

  {
    const p = await open(b, { gift: { code: 'ABC-xyz_123', entry: { reward: { type: 'coins', n: 50 }, max: 1 } } });
    await p.click('[data-act="gift"]'); await p.waitForSelector('[data-code]');
    ok(await p.getAttribute('[data-code]', 'type') === 'password', '序號輸入框是密碼欄：輸入時看不到字');
    await p.fill('[data-code]', 'wrong'); await p.press('[data-code]', 'Enter'); await p.waitForTimeout(300);
    ok((await p.textContent('body')).includes('序號不對'), '亂打的序號：說序號不對');
    await p.fill('[data-code]', ' ABC-xyz_123 '); await p.press('[data-code]', 'Enter');
    await p.waitForSelector('#nw-gift', { timeout: 5000 });
    ok((await p.textContent('#nw-gift')).includes('字元 ×50'), '對的序號：跳出「收到禮物」，獎勵是字元 ×50');
    await p.click('#nw-gift [data-ok]'); await p.waitForTimeout(500);
    const used = await p.evaluate(() => Object.entries(window.__FS).filter(([k]) => k.startsWith('mg_gift_used/')));
    ok(used.length === 1 && used[0][0].endsWith('_五年級3班_5號') && Object.keys(used[0][1]).sort().join() === 'h,id,t' && used[0][1].id === '五年級3班_5號', '序號領取記成一人一份：mg_gift_used/{雜湊}_{班級_座號}，只有 h、id、t');
    ok(await p.evaluate(() => !('used' in Object.values(window.__FS['mg_config/gift_codes'].codes)[0]) || Object.values(window.__FS['mg_config/gift_codes'].codes)[0].used === 0), '學生端不再改 gift_codes 的 used');
    await p.click('[data-act="gift"]'); await p.waitForSelector('[data-code]');
    await p.fill('[data-code]', 'ABC-xyz_123'); await p.press('[data-code]', 'Enter'); await p.waitForTimeout(400);
    ok((await p.textContent('body')).includes('已經領過'), '同一個人再領：說已經領過了');
    ok(p.errs.length === 0, '沒有 JS 錯誤 ' + p.errs.join(' | '));
    await p.close();
  }

  {
    const p = await open(b, { nw: { hunts: 1 } });
    await p.click('.vb[data-bld="academy"]'); await p.waitForSelector('#nw-acad');
    ok((await p.$$('#nw-acad [data-l]')).length === 4 && (await p.textContent('#nw-acad')).includes('閃避') && (await p.textContent('#nw-acad')).includes('防禦') && (await p.textContent('#nw-acad')).includes('攻擊'), '教學大樓：有攻擊、閃避、防禦、換裝備四堂課');
    ok(await p.isDisabled('#nw-acad [data-l="equip"]'), '還沒拿到新武器：換裝備那堂先鎖著');
    await p.keyboard.press('Enter'); await p.waitForTimeout(500);
    ok((await p.$$('#nw-acad')).length === 1, '教學大樓裡按 Enter：不會又彈出一個建築畫面');
    await p.screenshot({ path: OUT + '/nw4-academy.png' });
    await p.click('#nw-acad [data-l="dodge"]'); await p.waitForSelector('#nw-acad [data-go]', { timeout: 15000 });
    ok((await p.textContent('#nw-acad [data-say]')).includes('看示範') && await p.$('#nw-acad [data-again]') !== null, '閃避課：先演示一遍，可以再看一次');
    await p.click('#nw-acad [data-go]');
    const danger = () => p.evaluate(() => window.__acScene.danger);
    const waitDanger = () => p.waitForFunction(() => window.__acScene && window.__acScene.danger.length, null, { timeout: 12000, polling: 50 });
    await waitDanger();
    let d0 = (await danger())[0].lane, ln = await p.evaluate(() => window.__acScene.lane);
    ok((await p.textContent('#nw-acad [data-say]')).includes('換你了'), '輪到學生做');
    // 故意不躲：被打到後要重來
    await p.waitForFunction(() => !window.__acScene.danger.length, null, { timeout: 8000, polling: 50 });
    await p.waitForTimeout(300);
    ok((await p.textContent('#nw-acad [data-say]')).includes('再來一次'), '沒躲開：說再來一次，不會往下一步');
    await waitDanger();
    d0 = (await danger())[0].lane;
    await p.keyboard.press(d0 === 0 ? 'ControlRight' : 'ControlLeft');
    await p.waitForFunction(() => document.querySelector('#nw-acad [data-say]').textContent.includes('躲開了'), null, { timeout: 8000 });
    ok(true, '躲開了：過關，換下一步');
    await waitDanger();
    const dd = await danger(); const safe = [0, 1, 2].find(l => !dd.some(x => x.lane === l));
    ln = await p.evaluate(() => window.__acScene.lane);
    for (let i = 0; i < 2 && await p.evaluate(() => window.__acScene.lane) !== safe; i++) { await p.keyboard.press(await p.evaluate(() => window.__acScene.lane) > safe ? 'ControlLeft' : 'ControlRight'); await p.waitForTimeout(80); }
    await p.waitForSelector('#nw-acad [data-in]', { timeout: 15000 });
    ok((await p.textContent('#nw-acad [data-say]')).includes('實戰'), '三步練習之後，還要把稻草魔物打倒（實戰）');
    for (let k = 0; k < 5; k++) {
      await p.waitForSelector('#nw-acad [data-in]', { timeout: 15000 });
      const w = await p.textContent('#nw-acad .ac-word');
      await p.fill('#nw-acad [data-in]', 'x'); await p.press('#nw-acad [data-in]', 'Enter'); await p.waitForTimeout(150);
      if (k === 0) ok((await p.textContent('#nw-acad [data-say]')).includes('字不一樣'), '打錯字：要再打一次，魔物不會倒');
      await p.waitForSelector('#nw-acad [data-in]', { timeout: 15000 });
      await p.fill('#nw-acad [data-in]', w); await p.press('#nw-acad [data-in]', 'Enter'); await p.waitForTimeout(150);
    }
    await p.waitForSelector('#nw-gift', { timeout: 15000 });
    ok((await p.textContent('#nw-gift')).includes('字元 ×200'), '三步都過：「閃避」學會了，收到 200 字元禮物');
    await p.click('#nw-gift [data-ok]'); await p.waitForTimeout(500);
    ok(await p.evaluate(() => JSON.parse(localStorage.getItem('mg_nw_五年級3班_5號')).tut.dodge) === 1 && (await p.textContent('#nw-acad')).includes('✓ 學會了'), '教學大樓的選單顯示「✓ 學會了」');
    ok(p.errs.length === 0, '沒有 JS 錯誤 ' + p.errs.join(' | '));
    await p.close();
  }

  {
    const p = await open(b, { nw: { hunts: 1 } });
    await p.click('[data-act="bug"]'); await p.waitForSelector('[data-did]');
    const bt = await p.textContent('.nw-sheet');
    ok(bt.includes('做了什麼事') && bt.includes('錯誤狀況') && bt.includes('好的例子') && bt.includes('不好的例子') && bt.includes('職業除錯師'), '回報問題：說明要寫「做了什麼事」和「出現什麼錯誤狀況」，附好壞例子，提到抓最多有特別稱號');
    await p.screenshot({ path: OUT + '/nw4-bug.png' });
    await p.fill('[data-did]', '很'); await p.click('[data-send]'); await p.waitForTimeout(200);
    ok((await p.textContent('body')).includes('你做了什麼事'), '只寫一個字：提醒第 ① 欄要多寫');
    await p.fill('[data-did]', '我連續按左 Ctrl'); await p.click('[data-send]'); await p.waitForTimeout(200);
    ok((await p.textContent('body')).includes('出現了什麼錯誤狀況'), '第 ② 欄沒寫：提醒要寫錯誤狀況');
    await p.click('[data-c="按鍵／操作"]'); await p.fill('[data-did]', '我連續按左 Ctrl 三次'); await p.fill('[data-what]', '角色沒有動，也沒有換線');
    await p.click('[data-send]'); await p.waitForSelector('#nw-gift', { timeout: 5000 });
    ok((await p.textContent('#nw-gift')).includes('回報收到了') && (await p.textContent('#nw-gift')).includes('老師看過'), '回報問題：送出後只說收到了，要老師確認才有獎勵');
    await p.click('#nw-gift [data-ok]'); await p.waitForTimeout(400);
    let nw0 = await p.evaluate(() => JSON.parse(localStorage.getItem('mg_nw_五年級3班_5號')));
    ok(nw0.bugs === 0 && nw0.bugsSent === 1 && nw0.coins === 0 && !nw0.words.includes('bughunter'), '老師還沒確認：沒有字元、沒有除蟲員');
    ok(Object.keys(nw0.bugLog || {}).length === 1 && Object.values(nw0.bugLog)[0].includes('／') && Object.keys(nw0.bugLog)[0].startsWith('bug_'), '回報內容留在自己的存檔（「我的回報」才看得到自己寫了什麼）：' + JSON.stringify(nw0.bugLog));
    const bug = await p.evaluate(() => Object.entries(window.__FS).filter(([, v]) => v && v.type === 'bug'));
    ok(bug.length === 1 && bug[0][1].status === 'pending' && bug[0][1].cat === '按鍵／操作' && bug[0][1].text.includes('【我做了什麼】') && bug[0][1].text.includes('【錯誤狀況】') && bug[0][1].did.includes('左 Ctrl') && bug[0][1].what.includes('沒有動'), '回報存進 mg_nw_flags（type: bug、待確認），老師看得到');
    ok(!('claimed' in bug[0][1]), '送出的回報不帶 claimed（新規則的欄位清單沒有它，帶了會被擋）');
    await p.click('[data-act="book"]'); await p.waitForTimeout(500);
    ok(await p.$('#nw-gift') === null && (await p.textContent('body')).includes('老師確認 0 個'), '老師還沒確認：手冊上寫老師確認 0 個');
    await p.click('body [data-close]').catch(() => {});
    /* 老師在管理頁確認 → 寫 mg_bugboard；學生端只讀這份，不再讀 mg_nw_flags */
    await p.evaluate(k => { window.__FS['mg_bugboard/五年級3班_5號'] = { n: 1, score: 2, reports: [{ id: k, st: 'approved', sev: 2, reply: '謝謝你！', t: Date.now() }] }; }, bug[0][0]);
    await p.evaluate(() => { document.querySelectorAll('.fixed.overflow-y-auto').forEach(e => e.remove()); });
    await p.click('[data-act="book"]'); await p.waitForSelector('#nw-gift', { timeout: 6000 });
    ok((await p.textContent('#nw-gift')).includes('除蟲員'), '老師確認後：學生進手冊，件數同步，解鎖「除蟲員」任務、跳出任務完成通知');
    await p.click('#nw-gift [data-ok]'); await p.waitForTimeout(600);
    const bt2 = await p.textContent('body');
    ok(bt2.includes('測試員手冊') && bt2.includes('✓ 已蓋章') && bt2.includes('老師確認 1 個'), '測試員手冊：顯示蓋章與老師確認的數量');
    ok(bt2.includes('我的回報') && bt2.includes('老師確認了') && bt2.includes('謝謝你！') && bt2.includes('抓蟲分 2'), '「我的回報」讀 mg_bugboard.reports：狀態、老師的回覆、抓蟲分');
    await p.screenshot({ path: OUT + '/nw4-book.png' });
    /* 重複、不採用：溫和的話；不採用有老師的回覆就顯示 */
    await p.evaluate(() => { document.querySelectorAll('.nw-sheet').forEach(e => e.remove()); const b = window.__FS['mg_bugboard/五年級3班_5號']; b.reports.push({ id: 'x_dup', st: 'dup', sev: 0, reply: '', t: Date.now() - 1000 }, { id: 'x_rej', st: 'rejected', sev: 0, reply: '這是設計成這樣的', t: Date.now() - 2000 }, { id: 'x_rej2', st: 'rejected', sev: 0, reply: '', t: Date.now() - 3000 }); });
    await p.click('[data-act="book"]'); await p.waitForSelector('[data-reports]', { timeout: 6000 });
    const rep = await p.textContent('[data-reports]');
    ok(rep.includes('老師已經收到其他同學的回報，謝謝你！') && rep.includes('這次沒有採用，謝謝你') && rep.includes('老師說：這是設計成這樣的') && !rep.includes('老師還沒看'), '「我的回報」：重複顯示「別人先回報了…」、不採用顯示「這次沒有採用，謝謝你」與老師的回覆：' + rep.replace(/\s+/g, ' ').slice(0, 160));
    /* 老師的回覆：mg_bugboard 全班讀得到，所以另外寄信給本人；信箱裡有那句就優先用信裡的 */
    await p.evaluate(() => {
      document.querySelectorAll('.nw-sheet').forEach(e => e.remove());
      window.__FS['mg_bugboard/五年級3班_5號'].reports.push({ id: 'x_rej3', st: 'rejected', sev: 0, reply: '公開欄位的舊回覆', t: Date.now() - 4000 });
      window.__FS['mg_mail/bugr_x_rej3'] = { aud: ['id:五年級3班_5號'], title: '謝謝你幫忙抓蟲', body: '這次沒有採用，謝謝你回報。\n老師說：信裡的回覆', items: [], from: '老師', sendAt: Date.now() - 5000, expireAt: 0, t: Date.now() - 5000, src: 'bug' };
    });
    await p.click('[data-act="book"]'); await p.waitForSelector('[data-reports]', { timeout: 6000 }); await p.waitForTimeout(600);
    const rep2 = await p.textContent('[data-reports]');
    ok(rep2.includes('老師說：信裡的回覆') && !rep2.includes('公開欄位的舊回覆') && rep2.includes('老師說：這是設計成這樣的'), '「我的回報」優先用寄給本人的信裡那句回覆；沒有信的回報照用 mg_bugboard.reports 的 reply：' + rep2.replace(/\s+/g, ' ').slice(0, 200));
    const nw = await p.evaluate(() => JSON.parse(localStorage.getItem('mg_nw_五年級3班_5號')));
    ok(nw.bugs === 1 && nw.bugScore === 2 && nw.words.includes('bughunter') && nw.tm.m_bug1 === 1 && nw.coins >= 20, '除蟲員詞條、任務蓋章、抓蟲分存進存檔');
    ok(!(await p.evaluate(() => (window.__READS || []).some(r => r.path.startsWith('mg_nw_flags')))), '學生端沒有讀過 mg_nw_flags（正式規則只有老師能讀）');
    ok(p.errs.length === 0, '沒有 JS 錯誤 ' + p.errs.join(' | '));
    await p.close();
  }

  {
    const p = await open(b, { intro: true, lobby: true, nw: { nick: ['a_brave', 'b_slime'], nameSet: 1, nameNote: 1, quest: { done: ['1-0'] }, hunts: 0 } });
    await p.click('#nw-door'); await p.waitForSelector('#nw-intro', { timeout: 6000 });
    ok((await p.textContent('#nw-intro')).includes('歡迎來到獵人村') && (await p.textContent('#nw-intro')).includes('1 / 3'), '第一次進村：先跳出介紹（第 1 頁：怎麼走路、怎麼進房子）');
    await p.click('#nw-intro [data-next]');
    ok((await p.textContent('#nw-intro')).includes('任務系統') && (await p.textContent('#nw-intro')).includes('黃色的箭頭') && (await p.textContent('#nw-intro')).includes('教學大樓'), '第 2 頁：任務系統介紹（金色📌、地板箭頭、第一個任務是教學大樓）');
    await p.click('#nw-intro [data-next]');
    ok((await p.textContent('#nw-intro')).includes('測試員手冊') && (await p.textContent('#nw-intro')).includes('回報問題'), '第 3 頁：上面每個按鈕是做什麼的');
    await p.click('#nw-intro [data-next]'); await p.waitForTimeout(400);
    ok(await p.$('#nw-intro') === null && (await p.$('#nw-notice')) === null && (await p.textContent('[data-act="bagq"]')).includes('教學大樓'), '第一次來的新人：看完介紹就好，不會再跳改版公告；上面金色任務寫「到教學大樓學會三堂課」');
    ok(await p.evaluate(() => JSON.parse(localStorage.getItem('mg_nw_五年級3班_5號')).seenNotice) === NOTICE_ID, '新人的公告直接記成已讀');
    await p.click('[data-act="notice"]'); await p.waitForSelector('#nw-notice');
    ok((await p.textContent('#nw-notice')).includes('佈告欄') && (await p.textContent('#nw-notice')).includes('新世界改版啦') && (await p.textContent('#nw-notice')).includes('標點符號挑戰') && (await p.textContent('#nw-notice')).includes('職業除錯師'), '佈告欄按鈕：可以再看改版內容');
    await p.click('#nw-notice [data-close]'); await p.waitForTimeout(300);
    await p.click('.vb[data-bld="academy"]'); await p.waitForSelector('#nw-intro', { timeout: 5000 });
    ok((await p.textContent('#nw-intro')).includes('教學大樓') && (await p.textContent('#nw-intro')).includes('打 5 下'), '第一次進教學大樓：先介紹這裡能做什麼');
    await p.click('#nw-intro [data-next]'); await p.waitForSelector('#nw-acad');
    await p.click('#nw-acad [data-close]'); await p.waitForTimeout(500);
    await p.click('.vb[data-bld="academy"]'); await p.waitForSelector('#nw-acad', { timeout: 5000 });
    ok(await p.$('#nw-intro') === null, '第二次進教學大樓：不再介紹');
    ok(await p.evaluate(() => JSON.parse(localStorage.getItem('mg_nw_五年級3班_5號')).intro.hub) === 1, '看過的介紹記在存檔');
    ok(p.errs.length === 0, '沒有 JS 錯誤 ' + p.errs.join(' | '));
    await p.close();
  }

  {
    /* 任務改版前就上完三堂課的存檔：進村要自動補算，不能卡在「到教學大樓」 */
    const p = await open(b, { lobby: true, nw: { nameSet: 1, nameNote: 1, quest: { done: ['1-0'] }, tut: { dodge: 1, defend: 1, attack: 1 }, coins: 0, intro: { hub: 1 } } });
    await p.click('#nw-door');
    /* 等補算真的做完（任務提示換成泡泡蛙、存檔寫進 1-0a）才斷言；等不到就照常往下，讓下面的斷言報 FAIL */
    await p.waitForFunction(() => { const e = document.querySelector('[data-act="bagq"]'); return !!e && e.textContent.includes('泡泡蛙'); }, null, { timeout: 8000 }).catch(() => {});
    await p.waitForFunction(() => { try { return JSON.parse(localStorage.getItem('mg_nw_五年級3班_5號')).quest.done.includes('1-0a'); } catch (e) { return false; } }, null, { timeout: 5000 }).catch(() => {});
    const chip = await p.textContent('[data-act="bagq"]');
    ok(!chip.includes('教學大樓') && chip.includes('泡泡蛙'), '三堂課早就做完的存檔：進村就跳到下一個任務（泡泡蛙），不卡在教學大樓 → ' + chip.trim());
    const sv = await p.evaluate(() => JSON.parse(localStorage.getItem('mg_nw_五年級3班_5號')));
    /* 100＝主線「學會三堂課」，30＝測試員任務「教學大樓畢業」（進村時本來就會補算） */
    ok(sv.quest.done.includes('1-0a') && sv.coins === 130, '補算時發了教學大樓主線的 100 字元，加上畢業任務 30（共 130，只發一次）');
    ok(p.errs.length === 0, '沒有 JS 錯誤 ' + p.errs.join(' | '));
    await p.close();
  }

  {
    const p = await open(b, { intro: true, lobby: true, nw: { nick: ['a_brave', 'b_slime'], nameSet: 1, nameNote: 1, quest: { done: ['1-0'] }, hunts: 3, intro: { hub: 1 } } });
    await p.click('#nw-door'); await p.waitForSelector('#nw-notice', { timeout: 6000 });
    ok((await p.textContent('#nw-notice')).includes(NOTICE_TITLE) && (await p.textContent('#nw-notice')).includes('只會跳一次') && (await p.textContent('#nw-notice')).includes('佈告欄'), '老玩家進新世界：跳出改版公告，說明只跳一次、想再看去佈告欄');
    await p.screenshot({ path: OUT + '/nw4-notice.png' });
    await p.click('#nw-notice [data-close]'); await p.waitForTimeout(400);
    await p.click('[data-act="leave"]'); await p.waitForTimeout(600);
    await p.click('#nw-door'); await p.waitForTimeout(1500);
    ok(await p.$('#nw-notice') === null && await p.isVisible('#nw-root'), '再進去：不會再跳');
    ok(p.errs.length === 0, '沒有 JS 錯誤 ' + p.errs.join(' | '));
    await p.close();
  }

  await b.close(); process.exit(fails ? 1 : 0);
})();
