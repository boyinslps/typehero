/* 寬版村莊、全螢幕任務面板、背包與委託板版面、署名、商店導覽與支線 sv1。1366×768 與 1920×1080 各跑一次；截圖放 OUT 下 nw43-*.png。 */
const { chromium } = require('playwright'); const fs = require('fs');
const path = require('path'); const M = path.join(__dirname, 'mock') + '/'; const OUT = process.argv[2] || require('os').tmpdir();
const css = require('./tw.js')(OUT);
const NOTICE_ID = /export const NOTICES = \[\s*\{ id: '([^']+)'/.exec(fs.readFileSync(path.join(__dirname, '../../data/notices.js'), 'utf8'))[1];
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const ID = '五年級3班_5號', CLS = '五年級3班';

/* 第 2 章中段：主線目前是 2-3（要去鐵匠鋪），後面 2-6、2-8 可以先做 */
const DONE = ['1-0', '1-0a', '1-1', '1-1u', '1-5', '1-2', '1-2u', '1-3', '1-4', '1-6', '1-7', '2-1', '2-2', '2-5'];
const NW = { v: 1, savedAt: 5, look: { style: 1, hair: 2, skin: 1 }, starter: 'dagger', hunts: 20, hr: 9, hrExp: 60, coins: 420, quest: { done: DONE }, questV: 1,
  zone: { grass: 5, forest: 2 }, dex: { coo: 3, frog: 3, shroom: 3, wolf: 1 }, mats: { coo_down: 4, wolf_fang: 1, coo_feather: 3 }, wwin: { dagger: 3 }, fastMk: { 'wolf:2': 200 },
  tut: { dodge: 1, defend: 1, attack: 1 }, tm: { m_dodge: 1, m_defend: 1, m_attack: 1, m_school: 1 }, fb: { coo: 1, frog: 1, shroom: 1 }, unl: { forge: 2, shop: 2, storage: 2, rank: 2, rooms: 2 },
  intro: { hub: 1, notice: 1, academy: 1, board: 1, board2: 1, forge: 1, storage: 1, bag: 1, title: 1, mail: 1 }, seenNotice: NOTICE_ID, nameSet: 1, nameNote: 1, starterPack: 1,
  side: { done: { sv2: 1 }, p: {}, wk: 0, wq: '', wp: {}, wd: 0, wb: 0 } };
/* 菁英卡固定「今天有出現」：它平常是擲機率的，不固定的話委託板有時高有時矮；量最高的那種 */
const TODAY = Math.floor((Date.now() + 8 * 3600e3) / 86400e3);
NW.elite = { d: TODAY, wk: Math.floor((TODAY + 3) / 7), on: 1, b: 'forest:wolf:2', hm: 1.2, am: 2.5, s: 3, sm: 1, n: 0, ent: 1, wn: 0, won: 0 };

async function open(browser, vp, o = {}) {
  const p = await browser.newPage({ viewport: vp });
  const errs = []; p.on('dialog', d => d.accept());
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  const { sha256Hex } = await import('../../nw-access.js');
  const hash = await sha256Hex('Test-Pass_9!x');
  const seed = { ['mg_scores/' + ID]: { className: CLS, seat: 5, name: '小明', bestLevel: 10, bestScore: 20, scoreVer: 2, plays: 9, tutorialDone: true, talentIntroDone: true, tier: 'B', balanceVer: 3, punctDone: true,
    nw: Object.assign({}, NW, o.nw || {}) } };
  await p.addInitScript(a => {
    window.__FS = a.s; window.__RULES = true; localStorage.clear(); localStorage.setItem('mg_nw_fast', '1');
    window.__NW_CODE_HASH__ = a.hash; localStorage.setItem('mg_nw_code', a.hash); window.__NW_NOGIFT__ = true; window.__NW_NOINTRO__ = a.noIntro;
    window.confetti = () => {}; window.html2canvas = async () => document.createElement('canvas');
    window.__NW_ATTACKS__ = [];
  }, { s: seed, hash, noIntro: o.noIntro !== false });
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
  await p.click('#nw-door'); await p.waitForFunction(() => window.__NWV, null, { timeout: 12000 }); await p.waitForTimeout(700);
  await dismiss(p);
  await p.waitForTimeout(3800);   // 補發任務的提示訊息消失後再量版面、截圖
  return p;
}
const dismiss = async p => { for (let i = 0; i < 12; i++) { if (!(await p.$('#nw-gift'))) break; await p.evaluate(() => { const g = [...document.querySelectorAll('#nw-gift [data-ok]')].pop(); if (g) g.click(); }); await p.waitForTimeout(250); } };
const rect = (p, sel) => p.$eval(sel, e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; });
const inView = async (p, sel) => { const r = await rect(p, sel), v = p.viewportSize(); return r.w > 0 && r.l >= 0 && r.t >= 0 && r.r <= v.width + 1 && r.b <= v.height + 1; };
const body = p => p.textContent('#nw-quests [data-fbody]');
const press = async (p, k) => { await p.keyboard.press(k); await p.waitForTimeout(200); };
const sameRow = (p, sel) => p.$$eval(sel, els => els.length > 0 && els.every(e => Math.abs(e.getBoundingClientRect().top - els[0].getBoundingClientRect().top) < 6));

(async () => {
  const b = await chromium.launch();
  for (const vp of [{ width: 1366, height: 768 }, { width: 1920, height: 1080 }]) {
    const w = vp.width, tag = m => `[${w}] ${m}`, shot = (p, n) => p.screenshot({ path: `${OUT}/nw43-${w}-${n}.png` });
    const p = await open(b, vp);

    /* 1. 村莊 */
    ok(await p.$eval('#nw-root', e => e.scrollHeight <= e.clientHeight + 1), tag('村莊整頁不捲'));
    ok((await rect(p, '.nwh-hud')).h <= 80, tag('HUD 一行（' + (await rect(p, '.nwh-hud')).h + 'px）'));
    ok(await sameRow(p, '.nwh-quest > button'), tag('任務條一行'));
    ok((await p.textContent('[data-act="bagq"]')).includes('做出一件藍色裝備'), tag('任務條寫著現在的任務'));
    const strip = await p.textContent('.nwh-quest');
    ok(strip.includes('炎牙 ×2') && strip.includes('帶我去') && /本週 \d／3/.test(strip), tag('任務條有獎勵、帶我去、本週 x／3'));
    ok(await inView(p, '[data-act="leave"]') && await inView(p, '[data-goto="forge"]'), tag('舊世界、帶我去都在畫面內'));
    if (w === 1920) {
      const wrap = await rect(p, '#nw-root > .nwv-wide'), host = await p.$eval('#vmap', e => ({ s: e.scrollWidth, c: e.clientWidth }));
      ok(Math.round(wrap.w) === 1600 && host.s <= host.c + 1, tag('村莊容器 1600 置中、地圖整張寬度看得到 ' + JSON.stringify(host)));
    }

    /* 2. 署名 */
    ok(await p.$eval('#made-by', e => getComputedStyle(e).zIndex === '100' && getComputedStyle(e).visibility !== 'hidden') && await inView(p, '#made-by'), tag('署名在最上層、畫面內'));
    const mb = await rect(p, '#made-by'), mini = await rect(p, '#nw-minimap-wrap');
    ok(mini.b <= mb.t + 1, tag('署名不壓小地圖'));
    await shot(p, 'hub');

    /* 3. 開關任務面板的四種入口 */
    for (const [sel, name] of [['.nwh-hud [data-qopen]', '📜 任務'], ['[data-act="bagq"]', '任務名'], ['.nwh-quest [data-qopen=""]', '全部任務']]) {
      await p.click(sel); await p.waitForTimeout(150);
      const opened = !!(await p.$('#nw-quests'));
      await p.click('#nw-quests [data-frame-close]'); await p.waitForTimeout(100);
      ok(opened && !(await p.$('#nw-quests')), tag('點「' + name + '」打開、按「關閉」關掉'));
    }
    await p.click('[data-qopen="weekly"]'); await p.waitForTimeout(150);
    ok((await p.$$('#nw-quests [data-wk]')).length === 3, tag('點「本週」直接到每週分類'));
    await press(p, 'Escape');
    await press(p, 'j');
    ok(!!(await p.$('#nw-quests')), tag('按 J 打開'));
    ok((await p.$$('#nw-quests [data-fcat]')).length === 4, tag('四個分類'));
    await p.click('[data-fcat="main"]'); await p.waitForTimeout(150);
    const main = await body(p);
    ok(main.includes('第 2 章　迷霧森林') && main.includes('現在的任務') && main.includes('也可以先做') && !main.includes('完成了'), tag('主線頁：章名、現在的任務、也可以先做、沒有完成清單'));
    ok(await p.$eval('.nwf-box', e => e.scrollHeight <= e.clientHeight + 1) && await p.$eval('.nwf-body', e => getComputedStyle(e).overflowY === 'auto'), tag('外框不捲、內容區自己捲'));
    let all = await p.textContent('#nw-quests');
    await shot(p, 'quest-main');
    await p.click('[data-fcat="weekly"]'); await p.waitForTimeout(150);
    const wk = await body(p);
    ok((await p.$$('#nw-quests [data-wk]')).length === 3 && wk.includes('換新') && wk.includes('3 張都做完') && wk.includes('灰色材料 ×2'), tag('每週頁：3 張、獎勵、換新、加碼'));
    await shot(p, 'quest-weekly');
    await p.click('[data-fcat="side"]'); await p.waitForTimeout(150);
    all += await p.textContent('#nw-quests');
    ok((await p.$$('#nw-quests [data-skind]')).length > 1, tag('支線有種類篩選鈕'));
    ok(await p.$$eval('#nw-quests [data-side]', els => els.every(e => !e.querySelector('.nwq-bar') || !e.querySelector('.nwq-n').textContent.endsWith('／1'))), tag('只要 1 次的支線沒有進度條'));
    ok((await body(p)).includes('1／4') && (await p.$$('#nw-quests [data-side="sv2"]')).length === 0, tag('支線頁有進度、做完的不在這裡'));
    await shot(p, 'quest-side');
    await p.click('[data-skind="collect"]'); await p.waitForTimeout(150);
    ok(await p.$$eval('#nw-quests [data-side]', els => els.length > 0 && els.every(e => e.dataset.side.startsWith('sc'))), tag('篩選「收集」後只剩收集組'));
    await p.click('[data-skind="all"]'); await p.waitForTimeout(100);
    await p.click('[data-fcat="done"]'); await p.waitForTimeout(150);
    ok((await body(p)).includes('主線 第 1 章') && (await body(p)).includes('用小地圖傳送一次'), tag('完成了：依章與支線分組'));
    await shot(p, 'quest-done');
    /* 暫時改記憶體裡的狀態（量完還原）：本週完成一張、當作還沒去過森林 */
    const old = await p.evaluate(() => { const n = window.__NWG.nw, o = { wd: n.side.wd, f: n.zone.forest }; n.side.wd = 1; n.zone.forest = 0; return o; });
    await p.click('[data-fcat="done"]'); await p.waitForTimeout(150);
    ok((await body(p)).includes('這週完成的每週任務'), tag('完成了：有這週完成的每週任務'));
    await p.click('[data-fcat="side"]'); await p.waitForTimeout(150);
    const far = await p.$$eval('#nw-quests .nwq-grid', gs => { const l = gs.map(g => [...g.children].map(c => c.classList.contains('far') ? 1 : 0)); return { n: l.flat().filter(Boolean).length, sorted: l.every(a => a.every((v, i) => !i || v >= a[i - 1])), op: +getComputedStyle(document.querySelector('#nw-quests .nwq-card.far') || document.body).opacity }; });
    ok(far.n > 0 && far.sorted && far.op < 1, tag('沒去過的區域排在後面、半透明 ' + JSON.stringify(far)));
    await p.evaluate(o => { const n = window.__NWG.nw; n.side.wd = o.wd; n.zone.forest = o.f; }, old);
    await p.click('[data-fcat="main"]'); await p.waitForTimeout(150);
    await p.click('#nw-quests [data-goto="board"]'); await p.waitForSelector('#nwbd-board'); await p.waitForTimeout(200);
    ok(!(await p.$('#nw-quests')), tag('「去委託板」直接開委託板'));
    await p.evaluate(() => document.querySelector('#nw-root [data-act="hub"]').click()); await p.waitForTimeout(500);
    await press(p, 'j');

    /* 4. 做不到的任務都不見了 */
    ok(!/換個打法|守護流|藤蔓流|選打法|還在準備中|手機：/.test(all + (await p.textContent('#nw-root'))), tag('看不到做不到的任務與過時說明'));

    /* 5. 帶我去 */
    await p.click('[data-fcat="main"]'); await p.waitForTimeout(100);
    ok((await p.textContent('#nw-quests [data-goto="forge"]')).includes('帶我去鐵匠鋪'), tag('主線大卡的按鈕寫「帶我去鐵匠鋪」'));
    await p.click('#nw-quests .nwq-now [data-goto="forge"]'); await p.waitForTimeout(300);
    const at = await p.evaluate(async () => { const { VILLAGE } = await import('/data/village.js'), { doorTile } = await import('/core/progress/unlocks.js'); return [window.__NWV.pos(), doorTile(VILLAGE.buildings.find(x => x.id === 'forge'))]; });
    ok(!(await p.$('#nw-quests')) && !(await p.$('#nw-forge')) && String(at[0]) === String(at[1]), tag('面板關掉、站到鐵匠鋪門口、沒有自動進去 ' + JSON.stringify(at)));

    /* 6. J／Esc／背包互斥 */
    await press(p, 'j'); await press(p, 'j');
    ok(!(await p.$('#nw-quests')), tag('再按 J 關掉'));
    await press(p, 'j'); await press(p, 'b');
    ok(!(await p.$('#nw-quests')) && !!(await p.$('#nw-bag')), tag('開背包時任務面板會關'));
    ok((await p.$$('[data-bag-tab]')).length === 6 && !(await p.$('[data-bag-tab="quest"]')) && await sameRow(p, '[data-bag-tab]'), tag('背包 6 個分頁一排、沒有任務分頁'));
    ok((await rect(p, '#nw-bag > .nwb-box')).w <= 1441, tag('背包最寬 1440'));
    await shot(p, 'bag');
    await press(p, 'j');
    ok(!!(await p.$('#nw-quests')) && !(await p.$('#nw-bag')), tag('背包開著按 J：換成任務面板'));
    await press(p, 'Escape');
    ok(!(await p.$('#nw-quests')) && !(await p.$('#nw-bag')), tag('Esc 關面板'));
    await p.evaluate(() => { const i = document.createElement('input'); i.id = 'nw43-in'; document.body.appendChild(i); i.focus(); });
    await press(p, 'j');
    ok(!(await p.$('#nw-quests')), tag('輸入框裡打 J 不會開'));
    await p.evaluate(() => document.getElementById('nw43-in').remove());

    /* 7. 委託板 */
    await p.evaluate(() => window.__NWV.teleport('board')); await p.waitForTimeout(200);
    await p.click('.vb[data-bld="board"]'); await p.waitForSelector('#nwbd-board'); await p.waitForTimeout(3800);
    const tops = await p.$$eval('.qs-wrap', els => els.map(e => Math.round(e.getBoundingClientRect().top)));
    ok(tops.length === 4 && Math.max(...tops) - Math.min(...tops) < 40, tag('委託板 4 張一排（單子本來就歪一點）' + tops.join(',')));
    ok(await inView(p, '[data-go]') && await p.$eval('#nw-root', e => e.scrollHeight <= e.clientHeight + 1), tag('「狩獵」在畫面內、整頁不捲'));
    const notes = await p.$$eval('.nwbd-note, .nwbd-prog, .nwbd-elite', els => Math.max(0, ...els.filter(e => e.offsetHeight).map(e => e.getBoundingClientRect().bottom)));
    const reds = await p.$$eval('.qs-wrap .qs-goal', els => els.map(e => e.getBoundingClientRect().top));
    ok(!!(await p.$('[data-elite-card]')) && reds.every(t => t >= notes - 8), tag('紅色任務標籤不壓上面的字（上面那塊的下緣 8px 是框線與留白） ' + Math.round(Math.min(...reds) - notes)));
    await shot(p, 'board');
    await press(p, 'j');
    ok(!!(await p.$('#nw-quests')), tag('委託板按 J 也能開'));
    await press(p, 'Escape');

    /* 8. 戰鬥中按 J 沒反應（焦點不在輸入框也一樣） */
    await p.click('[data-go]'); await p.waitForSelector('[data-act="startroom"]');
    await p.click('[data-act="startroom"]'); await p.waitForFunction(() => window.__NWB, null, { timeout: 8000 }); await p.waitForTimeout(500);
    await p.evaluate(() => document.activeElement && document.activeElement.blur());
    await press(p, 'j');
    ok(!(await p.$('#nw-quests')), tag('戰鬥中按 J 沒反應'));
    ok(await inView(p, '#made-by'), tag('戰鬥畫面也有署名'));
    ok(p.errs.length === 0, tag('沒有 JS 錯誤 ' + p.errs.join('|')));
    await p.close();
  }

  /* 9. sv1：商店有導覽，走過每棟開張的房子就完成 */
  { const p = await open(b, { width: 1366, height: 768 }, { noIntro: false });
    ok(!(await p.evaluate(() => window.__NWG.nw.side.done.sv1)), 'sv1：還沒去商店前沒完成');
    await p.evaluate(() => window.__NWV.teleport('shop')); await p.waitForTimeout(200);
    await p.click('.vb[data-bld="shop"]'); await p.waitForSelector('#nw-intro', { timeout: 6000 });
    ok((await p.textContent('#nw-intro')).includes('用字元買材料和改名卡'), '第一次進商店有導覽');
    await p.screenshot({ path: OUT + '/nw43-shop-intro.png' });
    await p.click('#nw-intro [data-next]'); await p.waitForSelector('#nw-shop'); await p.waitForTimeout(200);
    ok((await p.evaluate(() => window.__NWG.nw.intro.shop)) === 1, 'intro.shop 記下來');
    await press(p, 'Escape'); await p.waitForTimeout(600);
    ok((await p.evaluate(() => window.__NWG.nw.side.done.sv1)) === 1, '回村後支線 sv1 完成');
    ok(p.errs.length === 0, '沒有 JS 錯誤 ' + p.errs.join('|'));
    await p.close(); }

  await b.close();
  console.log(fails ? 'FAIL ' + fails : 'FAIL 0（全部通過）'); process.exit(fails ? 1 : 0);
})();
