/* 第一次打某隻魔物的特性說明（nw51）：學生回報「毒霧跳跳菇打字時字變小」其實是牠的特性，
   所以第一次出發前跳一次說明視窗；看過就記在 nw.intro['mon_<魔物>']，不再跳。
   這支測試要把 __NW_NOINTRO__ 關掉（其他測試都開著）。PORT 環境變數可換伺服器埠（預設 8765）。 */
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
    window.__NW_CODE_HASH__ = a.hash; localStorage.setItem('mg_nw_code', a.hash); window.__NW_NOGIFT__ = true; window.__NW_NOINTRO__ = false; window.__NW_NICKPROMPT__ = false;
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

const room = async (p, region, mon, star) => {
  if (!(await p.$('#nwbd-board'))) await p.click('.vb[data-bld="board"]');
  await p.waitForSelector('#nwbd-board');
  await p.click(`.qs[data-q="${region}:${mon}:${star || 1}"]`);
  await p.click('[data-go]'); await p.waitForSelector('[data-view="room"]');
};

(async () => {
  const b = await chromium.launch();
  const p = await open(b);
  /* 這支測試只看魔物說明視窗；其他第一次的導覽（村莊、委託板）先記成看過，免得擋住 */
  await p.evaluate(() => { const n = window.__NWG.nw; ['hub', 'board', 'board2', 'academy', 'bag'].forEach(k => { n.intro[k] = 1; }); n.nameNote = 1; n.starterPack = 1; });
  await p.click('.vb[data-bld="board"]'); await p.waitForSelector('#nwbd-board');
  const dismissOther = async () => { for (let i = 0; i < 4; i++) { const t = await p.$('#nw-intro [data-next]'); if (!t) break; const txt = await p.textContent('#nw-intro'); if (/登場/.test(txt)) break; await t.click(); await p.waitForTimeout(200); } };
  await dismissOther();
  await p.click('.qs[data-q="grass:shroom:1"]'); await p.click('[data-go]'); await p.waitForSelector('[data-view="room"]');
  await p.click('[data-act="startroom"]'); await p.waitForSelector('#nw-intro', { timeout: 5000 });
  const txt = await p.textContent('#nw-intro');
  ok(/跳跳菇 登場/.test(txt) && /題目的字會變得很小/.test(txt), '第一次打跳跳菇：跳出特性說明（含「字會變小」）');
  ok(!(await p.evaluate(() => !!window.__NWB)), '說明視窗還開著時，戰鬥還沒開始');
  await p.screenshot({ path: path.join(OUT, 'nw51-popup.png') });
  await p.click('#nw-intro [data-next]');
  await p.waitForFunction(() => window.__NWB, null, { timeout: 8000 });
  ok(true, '按「知道了」之後開始戰鬥');
  ok(await p.evaluate(() => window.__NWG.nw.intro.mon_shroom === 1), '看過記在 nw.intro.mon_shroom');
  await p.click('#nwb-quit').catch(() => {}); await p.waitForTimeout(500);
  await p.screenshot({ path: path.join(OUT, 'nw51-intro.png') });
  ok(p.errs.length === 0, '沒有 JS 錯誤 ' + p.errs.join('|'));
  await p.close(); await b.close();
  console.log(fails ? `\n${fails} 個失敗` : '\n全部通過'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
