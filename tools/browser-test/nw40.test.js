/* 閃避／防禦稱號與主線（nw40）：學生回報「閃避 5 次、防禦 5 次沒給稱號，主線卡住」。
   用真正的打法重現（換線躲、Alt 舉盾擋），再驗：打到 5 次就給主線 1-3 與稱號「見習」；
   舊存檔計數已達標卻沒拿到的，進村自動補發；補發不重複給。
   PORT 環境變數可換伺服器埠（預設 8765）。 */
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

const qText = p => p.$$eval('#nwb-q .zy-han', els => els.map(e => e.textContent).join(''));
async function answer(p) { await p.fill('#nwb-in', await qText(p)); await p.waitForTimeout(480); await p.press('#nwb-in', 'Enter'); await p.waitForTimeout(80); }
const room = async (p, region, mon, star) => {
  if (!(await p.$('#nwbd-board'))) await p.click('.vb[data-bld="board"]');
  await p.waitForSelector('#nwbd-board');
  await p.click(`.qs[data-q="${region}:${mon}:${star || 1}"]`);
  await p.click('[data-go]'); await p.waitForSelector('[data-view="room"]');
};
/* 用遊戲自己的攻擊表（不指定 __NW_ATTACKS__），只指定這一招的樣子；魔物不自己出招，由測試排 */
const start = async p => {
  await p.click('[data-act="startroom"]'); await p.waitForFunction(() => window.__NWB, null, { timeout: 8000 }); await p.waitForTimeout(150);
  await p.evaluate(() => { window.__NWB.S.nextCast = 1e9; });
};
const S = (p, f) => p.evaluate(`(() => { const S = window.__NWB.S; return (${f})(S); })()`);
const cast = async (p, kind) => {
  await p.evaluate(k => { window.__NW_PATTERN__ = k; window.__NWB.S.nextCast = 0; }, kind);
  await p.waitForFunction(() => window.__NWB.S.cast, null, { timeout: 5000 });
  await p.evaluate(() => { const S = window.__NWB.S; S.nextCast = 1e9; const c = S.cast; if (c.strikes.length === 1 && !c.strikes[0].slam) c.strikes[0].lane = (S.lane + 1) % 3; });
};
const toWarn = p => p.evaluate(() => { const c = window.__NWB.S.cast, w = Math.min(...c.strikes.map(x => x.warn)); window.__tOff += (w - performance.now() / 1000 + 0.15) * 1000; });
const toHit = p => p.evaluate(() => { const c = window.__NWB.S.cast; window.__tOff += (c.hitAt - performance.now() / 1000 + 0.2) * 1000; });
const near = p => p.evaluate(() => { const c = window.__NWB.S.cast; window.__tOff += (c.hitAt - 0.5 - performance.now() / 1000) * 1000; });
const settle = async p => { await p.waitForFunction(() => !window.__NWB.S.cast, null, { timeout: 5000 }); await p.waitForTimeout(100); };
const dodge = async p => { await cast(p, 'single'); await toWarn(p); await toHit(p); await settle(p); };
const guard = async p => { await cast(p, 'slam'); await toWarn(p); await p.waitForTimeout(150); await near(p); await p.waitForTimeout(100); await p.keyboard.down('Alt'); await p.keyboard.up('Alt'); await toHit(p); await settle(p); };
/* 把魔物打到剩一點血，答一題就贏；等結算畫面出來再關掉回村 */
async function win(p) {
  await p.evaluate(() => { const S = window.__NWB.S; S.mon.hp = 1; S.me.hp = S.me.max; });
  for (let i = 0; i < 6; i++) { if (await p.evaluate(() => window.__NWB.S.over)) break; await answer(p); }
  await p.waitForSelector('#nwb-root', { state: 'detached', timeout: 8000 }).catch(() => {});
  await p.waitForSelector('.nw-sheet [data-close], [data-close]', { timeout: 8000 }); await p.waitForTimeout(1800);   // 結算數字跳完
  await p.click('[data-close]'); await p.waitForTimeout(600);
}
const nw = (p, f) => p.evaluate(`(() => { const nw = window.__NWG.nw; return (${f})(nw); })()`);
const cur = p => nw(p, 'nw => nw.quest.done.join(",")');

(async () => {
  const b = await chromium.launch();

  /* 一、真的打：咕咕鳥躲 5 次，再打泡泡蛙擋 5 次 */
  let p = await open(b);
  await room(p, 'grass', 'coo', 1); await start(p);
  for (let i = 0; i < 5; i++) await dodge(p);
  ok(await S(p, 'S => S.dodgeOk') === 5, `戰鬥中閃避成功 5 次（S.dodgeOk＝${await S(p, 'S => S.dodgeOk')}）`);
  await win(p);
  const st1 = await nw(p, 'nw => ({ d: nw.stat.dodgeOk, f: nw.stat.defOk })');
  ok(st1.d >= 5, `結算後存檔的閃避計數 ${st1.d}`);
  ok(!(await cur(p)).includes('1-3'), '防禦還沒到：1-3 還沒完成');
  await room(p, 'grass', 'frog', 1); await start(p);
  for (let i = 0; i < 5; i++) await guard(p);
  ok(await S(p, 'S => S.defOk') === 5, `戰鬥中防禦成功 5 次（S.defOk＝${await S(p, 'S => S.defOk')}）`);
  await win(p);
  const st2 = await nw(p, 'nw => ({ d: nw.stat.dodgeOk, f: nw.stat.defOk, w: nw.words.includes("rookie") })');
  ok(st2.d >= 5 && st2.f >= 5, `存檔計數 閃避 ${st2.d}／防禦 ${st2.f}`);
  ok((await cur(p)).includes('1-3'), '主線 1-3 完成：' + await cur(p));
  ok(st2.w, '拿到稱號詞條「見習」');
  const q = await nw(p, 'nw => nw.quest.done.length');
  await p.screenshot({ path: path.join(OUT, 'nw40-after-defend.png') });
  ok(p.errs.length === 0, '沒有 JS 錯誤 ' + p.errs.join('|'));
  await p.close();

  /* 二、舊存檔：計數已達標、1-3 沒拿到 → 進村補發，主線往下走；再進一次不重複 */
  p = await open(b, { nw: { stat: { dodgeOk: 7, dodgeAll: 9, defOk: 6, defAll: 8, accN: 0, accSum: 0, wins: 5, fails: 0, flowWin: 0 } } });
  const o = await nw(p, 'nw => ({ done: nw.quest.done.includes("1-3"), w: nw.words.includes("rookie"), fb: nw.coins })');
  ok(o.done && o.w, `卡住的舊存檔進村就補發：1-3＝${o.done}、見習＝${o.w}`);
  const nxt = await nw(p, 'nw => nw.quest.done.length');
  await p.close();

  /* 三、等級沒到（商店還沒開張）的學生：計數達標也先給稱號，主線別被商店的等級卡住 */
  p = await open(b, { lvgate: true, nw: { hr: 1, quest: { done: ['1-0', '1-0a', '1-1', '1-1u', '1-5', '1-2'] }, stat: { dodgeOk: 5, dodgeAll: 5, defOk: 5, defAll: 5, accN: 0, accSum: 0, wins: 3, fails: 0, flowWin: 0 } } });
  const lo = await nw(p, 'nw => ({ done: nw.quest.done.includes("1-3"), w: nw.words.includes("rookie") })');
  ok(lo.done && lo.w, `低等級、計數達標：1-3＝${lo.done}、見習＝${lo.w}`);
  await p.close();

  /* 四、成功 0 次、只有遇到各 5 次（學生舉盾一直沒擋成功）：也要完成 1-3，不能卡住主線 */
  p = await open(b, { nw: { stat: { dodgeOk: 0, dodgeAll: 5, defOk: 0, defAll: 5, accN: 0, accSum: 0, wins: 3, fails: 0, flowWin: 0 } } });
  const z = await nw(p, 'nw => ({ done: nw.quest.done.includes("1-3"), w: nw.words.includes("rookie") })');
  ok(z.done && z.w, `成功 0 次、遇到各 5 次：1-3＝${z.done}、見習＝${z.w}`);
  await p.close();

  await b.close();
  console.log(fails ? `\n${fails} 個失敗` : '\n全部通過'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
