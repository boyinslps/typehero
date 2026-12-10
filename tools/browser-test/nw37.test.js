/* 戰鬥換線（nw37）：老師回報「閃避時只能到最左或最右，中間那條過不去」。這支測試把「每按一次 Ctrl 只移一格、從邊線按對向鍵回到中間」
   在各種按法下都釘住：連按、同時按住兩個 Ctrl、注音組字中（isComposing）、輸入框有焦點、e.repeat、倒下中；並檢查畫面（紅線位置、小人 S.hx）跟判定用的 S.lane 一致。 */
const { chromium } = require('playwright'); const fs = require('fs');
const path = require('path'); const M = path.join(__dirname, 'mock') + '/'; const OUT = process.argv[2] || require('os').tmpdir();
const css = require('./tw.js')(OUT);
const NOTICE_ID = /export const NOTICES = \[\s*\{ id: '([^']+)'/.exec(fs.readFileSync(path.join(__dirname, '../../data/notices.js'), 'utf8'))[1];
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const ID = '五年級3班_5號', CLS = '五年級3班';

/* 測試專用裝備：正式資料沒有任何裝備帶 flow（老師之後設計），所以測試時在送出 data/gear.js（GEAR_DEFS 定義在這）的當下把兩件加進 GEAR_DEFS，不碰正式檔 */
const TEST_DEFS = `
GEAR_DEFS.t_guard_hat = { name: '測試守護帽', slot: 'helm', flow: 'guard', ver: { gray: { any: ['gray', 3, 30], coins: 30 } }, look: { helm: 'cloth', color: '#a08a6a' } };
GEAR_DEFS.t_vine_vest = { name: '測試藤蔓衣', slot: 'armor', flow: 'vine', ver: { gray: { any: ['gray', 3, 30], coins: 30 } }, look: { color: '#6aa84f' } };`;
const gearNw = (...ks) => ({ gearV: 1, gear: [{ id: 'g0', k: 'w_dagger', c: 'gray', p: 0, t: 0, s: 1 }].concat(ks.map((k, i) => ({ id: 'x' + i, k, c: 'gray', p: 0, t: i + 1 }))), eq: Object.assign({ weapon: 'g0', helm: null, armor: null, gloves: null, boots: null }, ...ks.map((k, i) => ({ [k === 't_guard_hat' ? 'helm' : 'armor']: 'x' + i }))) });
const G_GUARD = gearNw('t_guard_hat'), G_VINE = gearNw('t_vine_vest');

async function open(browser, o = {}) {
  const p = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  const errs = []; p.on('dialog', d => d.accept());
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  const { sha256Hex } = await import('../../nw-access.js');
  const hash = await sha256Hex('Test-Pass_9!x');
  const seed = { ['mg_scores/' + ID]: { className: CLS, seat: 5, name: '小明', bestLevel: 10, bestScore: 20, scoreVer: 2, plays: 9, tutorialDone: true, talentIntroDone: true, tier: o.tier || 'B', balanceVer: 3, punctDone: true,
    nw: Object.assign({ v: 1, savedAt: 5, look: { style: 1, hair: 2, skin: 1 }, starter: 'dagger', hunts: 5, quest: { done: ['1-0', '1-0a'] }, zone: { grass: 5 }, dex: { coo: 1, frog: 1, shroom: 1 }, tm: { m_dodge: 1, m_defend: 1, m_attack: 1 }, intro: { hub: 1, notice: 1 }, seenNotice: NOTICE_ID, nameSet: 1, nameNote: 1 }, o.nw || {}) } };
  await p.addInitScript(a => {window.__NW_STAGES__ = ['1']; window.__NW_ELITE__ = false; window.__BOARD_ROT__ = false; 
    window.__FS = a.s; window.__RULES = true; window.__NW_LVGATE__ = false; localStorage.clear(); localStorage.setItem('mg_nw_fast', '1');
    window.__NW_CODE_HASH__ = a.hash; localStorage.setItem('mg_nw_code', a.hash); window.__NW_NOGIFT__ = true; window.__NW_NOINTRO__ = true;
    window.confetti = () => {}; window.html2canvas = async () => document.createElement('canvas');
    window.__NW_STAGES__ = ['1', '2b']; window.__NW_ELITE__ = false; if (typeof a.v2 === 'boolean') window.__NW_V2__ = a.v2;
    if (a.pattern) window.__NW_PATTERN__ = a.pattern;
    window.__NW_ATTACKS__ = []; window.__tOff = 0; const _n = performance.now.bind(performance); performance.now = () => _n() + window.__tOff;
  }, { s: seed, hash, v2: o.v2, pattern: o.pattern || null });
  await p.route('**/*', r => {
    const u = r.request().url();
    if (u.startsWith('http://localhost')) return r.continue();
    if (u.includes('cdn.tailwindcss.com')) return r.fulfill({ contentType: 'application/javascript', body: `const s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.appendChild(s);` });
    const m = u.includes('firebase-app') ? 'app.js' : u.includes('firebase-auth') ? 'auth.js' : u.includes('firebase-firestore') ? 'fs.js' : null;
    if (m) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(M + m, 'utf8') });
    return r.abort();
  });
  await p.route(/\/data\/gear\.js(\?.*)?$/, async r => { r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(path.join(__dirname, '../../data/gear.js'), 'utf8') + TEST_DEFS }); });
  await p.goto((process.env.TH_BASE || 'http://localhost:8765') + '/index.html'); await p.waitForFunction(() => window.__NWG, null, { timeout: 15000 }); await p.waitForTimeout(500);
  await p.selectOption('#in-grade', '五年級'); await p.selectOption('#in-class', '3班'); await p.fill('#in-seat', '5'); await p.waitForTimeout(900);
  await p.click('#btn-enter'); await p.waitForTimeout(1000);
  p.errs = errs;
  await p.click('#nw-door'); await p.waitForFunction(() => window.__NWV, null, { timeout: 12000 }); await p.waitForTimeout(500);
  return p;
}

const goHunt = async (p, region, mon, star) => {
  await p.click('.vb[data-bld="board"]'); await p.waitForSelector('#nwbd-board');
  await p.click(`.qs[data-q="${region}:${mon}:${star || 1}"]`);
  await p.click('[data-go]'); await p.waitForSelector('[data-view="room"]');
  await p.click('[data-act="startroom"]'); await p.waitForTimeout(80);
};
const qText = p => p.$$eval('#nwb-q .zy-han', els => els.map(e => e.textContent).join(''));
async function answer(p, n = 1) { for (let i = 0; i < n; i++) { await p.fill('#nwb-in', await qText(p)); await p.waitForTimeout(480); await p.press('#nwb-in', 'Enter'); await p.waitForTimeout(80); } }
const jump = (p, sec) => p.evaluate(s => { window.__tOff = s * 1000; }, sec);
const runsOf = p => p.evaluate(async () => { const h = window.__LAST_HUNT; if (h && !h.logged && h.res.valid && Array.isArray(h.res.q)) { h.logged = 1; window.__NWG.queueRun(h.res, h.sum); await window.__NWG.flushRuns(); } return Object.entries(window.__FS).filter(([k]) => k.startsWith('mg_nw_runs/')).map(([k, v]) => v); });   // mg_nw_runs 只在破紀錄時寫：把剛打完的這一場當成破紀錄補寫
const coins = p => p.evaluate(() => window.__NWG.nw.coins);
const exp = p => p.evaluate(() => window.__NWG.nw.hrExp + (window.__NWG.nw.hr - 1) * 1000);
const fails0 = p => p.evaluate(() => window.__NWG.nw.stat.fails);
/* 出發：這個版本的 goHunt 在按「出發」之前先設好出招（__NW_ATTACKS__／__NW_PATTERN__），而且不自己出招（nextCast 推到很遠），由測試手動排 */
const room = async (p, region, mon, star) => {
  await p.click('.vb[data-bld="board"]'); await p.waitForSelector('#nwbd-board');
  await p.click(`.qs[data-q="${region}:${mon}:${star || 1}"]`);
  await p.click('[data-go]'); await p.waitForSelector('[data-view="room"]');
};
const start = async (p, attacks) => {
  await p.evaluate(a => { window.__NW_ATTACKS__ = a; window.__NW_PATTERN__ = a.length ? a[0] : null; }, attacks || []);
  await p.click('[data-act="startroom"]'); await p.waitForFunction(() => window.__NWB, null, { timeout: 8000 }); await p.waitForTimeout(150);
  await p.evaluate(() => { window.__NWB.S.nextCast = 1e9; });   // 魔物不自己出招
};
const S = (p, f) => p.evaluate(`(() => { const S = window.__NWB.S; return (${f})(S); })()`);
/* 排一招：kind＝'slam'／'single'；lane＝單線打在哪一條（預設不是我站的那條）。回傳之前先讓它進入預警 */
const cast = async (p, kind, laneMode) => {
  await p.evaluate(k => { window.__NW_PATTERN__ = k; const S = window.__NWB.S; S.nextCast = 0; }, kind);
  await p.waitForFunction(() => window.__NWB.S.cast, null, { timeout: 5000 });
  await p.evaluate(m => { const S = window.__NWB.S; S.nextCast = 1e9; if (S.cast.strikes.length === 1 && !S.cast.strikes[0].slam) S.cast.strikes[0].lane = m === 'same' ? S.lane : (S.lane + 1) % 3; }, laneMode || 'other');
};
const nowOff = (p, to) => p.evaluate(t => { window.__tOff += (t - performance.now() / 1000) * 1000; }, to);
const toWarn = p => p.evaluate(() => { const c = window.__NWB.S.cast, w = Math.min(...c.strikes.map(x => x.warn)); window.__tOff += (w - performance.now() / 1000 + 0.15) * 1000; });
const toHit = p => p.evaluate(() => { const c = window.__NWB.S.cast; window.__tOff += (c.hitAt - performance.now() / 1000 + 0.2) * 1000; });
const settle = async p => { await p.waitForFunction(() => !window.__NWB.S.cast, null, { timeout: 5000 }); await p.waitForTimeout(100); };
const near = p => p.evaluate(() => { const c = window.__NWB.S.cast; window.__tOff += (c.hitAt - 0.5 - performance.now() / 1000) * 1000; });
/* 預警 → 出手前 0.5 秒（舉盾要在這時按，盾才罩得到出手）→ 出手。how＝'alt' 就按一下 Alt（盾 1.5 秒，守護流 2.0 秒） */
const block = async (p, how) => { await toWarn(p); await p.waitForTimeout(150); await near(p); await p.waitForTimeout(100); if (how === 'alt') { await p.keyboard.down('Alt'); await p.keyboard.up('Alt'); } await toHit(p); await settle(p); };
/* 打 n 題，每題打完把魔物補滿血（長題的詠唱會一下打死，結束了就不能繼續測）；傷害統計照記 */
const ans = async (p, n = 1) => { for (let i = 0; i < n; i++) { await answer(p, 1); await p.evaluate(() => { const S = window.__NWB.S; if (!S.over) S.mon.hp = S.mon.max; }); } };
const snap = p => S(p, 'S => ({ g: S.guards, f: S.dmgFlow, t: S.dmgType, v: S.vineN, hp: S.mon.hp, max: S.mon.max, over: S.over })');



const lane = p => S(p, 'S => S.lane');
const press = async (p, code) => { await p.keyboard.down(code); await p.keyboard.up(code); await p.waitForTimeout(70); };   // 人手連按的間隔；比 50 毫秒快會被當成鍵盤彈跳
/* 畫面上紅色警告格的中心 x（畫布座標）；沒有紅格回 null */
const redRuns = p => p.evaluate(() => {
  const c = document.getElementById('nwb-cv'), d = c.getContext('2d').getImageData(0, 20 + 70, c.width, 1).data, runs = [], ox = Math.round((c.width - 160) / 2);
  let st = -1;   // 小人、魔物身上也有零星紅點，只取 15 像素以上的連續紅色；小人站在紅格上會把紅格切成兩段，所以回傳每一段
  for (let x = 0; x <= c.width; x++) {
    const red = x < c.width && d[x * 4] > d[x * 4 + 1] + 25 && d[x * 4] > d[x * 4 + 2] + 25;
    if (red && st < 0) st = x;
    if (!red && st >= 0) { if (x - st >= 15) runs.push((st + x - 1) / 2 - ox); st = -1; }
  }
  return runs;
});

(async () => {
  const b = await chromium.launch();
  const p = await open(b, { v2: true });
  await room(p, 'grass', 'frog', 1); await start(p, ['single']);
  const dl = () => p.$eval('#nwb-root', e => +e.dataset.lane);
  ok(await lane(p) === 1 && await dl() === 1, '起點：中間線（lane 1）');

  /* 一、單鍵：每按一次只移一格，從邊線按對向鍵一定先回到中間 */
  await press(p, 'ControlLeft'); ok(await lane(p) === 0, '左 Ctrl：中間 → 最左');
  await press(p, 'ControlLeft'); ok(await lane(p) === 0, '左 Ctrl 再按：停在最左（下限）');
  await press(p, 'ControlRight'); await p.waitForTimeout(100); ok(await lane(p) === 1 && await dl() === 1, '右 Ctrl：最左 → 中間（會停在中間，沒有跳過去）');
  await press(p, 'ControlRight'); ok(await lane(p) === 2, '右 Ctrl 再按：中間 → 最右');
  await press(p, 'ControlRight'); ok(await lane(p) === 2, '右 Ctrl 再按：停在最右（上限）');
  await press(p, 'ControlLeft'); ok(await lane(p) === 1, '左 Ctrl：最右 → 中間');
  await p.waitForTimeout(400);
  const hx = await S(p, 'S => S.hx');
  ok(Math.abs(hx - 78) < 1, `小人畫面位置 hx 停在中間線（${hx.toFixed(1)}，中間線 = 78）`);

  /* 二、連按：快速連點、兩個 Ctrl 交替 */
  for (const [seq, want] of [[['ControlLeft', 'ControlRight'], 1], [['ControlRight', 'ControlLeft'], 1], [['ControlLeft', 'ControlLeft', 'ControlRight'], 1], [['ControlRight', 'ControlRight', 'ControlLeft'], 1]]) {
    await p.evaluate(() => { window.__NWB.S.lane = 1; });
    for (const c of seq) await press(p, c);
    ok(await lane(p) === want, `連按 ${seq.map(c => c.slice(7)).join('、')}：lane＝${await lane(p)}`);
  }
  await p.evaluate(() => { window.__NWB.S.lane = 1; });
  for (let i = 0; i < 6; i++) { await press(p, 'ControlLeft'); await press(p, 'ControlRight'); await p.waitForTimeout(40); }
  ok(await lane(p) === 1, '左右左右連按 6 輪：回到中間');

  /* 三、同時按住兩個 Ctrl（先左後右、不放）：左 Ctrl 先 −1，右 Ctrl 再 +1 → 回到中間；放開不會再動 */
  await p.evaluate(() => { window.__NWB.S.lane = 1; });
  await p.keyboard.down('ControlLeft'); const l1 = await lane(p); await p.keyboard.down('ControlRight'); const l2 = await lane(p);
  await p.keyboard.up('ControlLeft'); await p.keyboard.up('ControlRight');
  ok(l1 === 0 && l2 === 1 && await lane(p) === 1, `同時按住兩個 Ctrl：${l1} → ${l2}，放開後 ${await lane(p)}（停在中間）`);
  await p.waitForTimeout(80); await p.keyboard.down('ControlRight'); await p.keyboard.down('ControlLeft'); await p.keyboard.up('ControlRight'); await p.keyboard.up('ControlLeft');
  ok(await lane(p) === 1, '先右後左同時按住：也是回到中間');
  /* 一顆 Ctrl 還沒放開就按另一顆：瀏覽器判斷「長按重複」時不分左右，第二顆可能帶 e.repeat，這一下不能丟掉（學生回報「中間那條過不去」） */
  const fire = (type, code, repeat) => p.evaluate(a => window.dispatchEvent(new KeyboardEvent(a.type, { code: a.code, key: 'Control', repeat: a.repeat, ctrlKey: true, bubbles: true })), { type, code, repeat });
  for (const [first, second] of [['ControlLeft', 'ControlRight'], ['ControlRight', 'ControlLeft']]) {
    await p.waitForTimeout(80); await p.evaluate(() => { window.__NWB.S.lane = 1; });
    await p.keyboard.down(first); await fire('keydown', second, true);
    const l3 = await lane(p); await fire('keydown', second, true); const l4 = await lane(p);
    await fire('keyup', second); await p.keyboard.up(first);
    ok(l3 === 1 && l4 === 1, `按住 ${first.slice(7)} 再按 ${second.slice(7)}（被標成重複）：回到中間、長按不再多跳（${l3}、${l4}）`);
  }

  /* 四、輸入框有焦點、組字中（isComposing）、e.repeat、倒下中 */
  await p.waitForTimeout(80);
  ok(await p.evaluate(() => document.activeElement && document.activeElement.id === 'nwb-in'), '輸入框有焦點');
  await p.evaluate(() => { window.__NWB.S.lane = 1; });
  await press(p, 'ControlLeft'); ok(await lane(p) === 0, '輸入框有焦點時，左 Ctrl 照樣換線');
  await p.evaluate(() => { const i = document.getElementById('nwb-in'); i.dispatchEvent(new CompositionEvent('compositionstart')); });
  await p.evaluate(() => { const ev = new KeyboardEvent('keydown', { code: 'ControlRight', key: 'Control', isComposing: true, bubbles: true }); document.getElementById('nwb-in').dispatchEvent(ev); });
  ok(await lane(p) === 1, '注音組字中（isComposing）按右 Ctrl：照樣從最左回到中間');
  await p.evaluate(() => { const ev = new KeyboardEvent('keydown', { code: 'ControlRight', key: 'Control', isComposing: true, keyCode: 229, bubbles: true }); document.getElementById('nwb-in').dispatchEvent(ev); });
  ok(await lane(p) === 1, '同一次按壓又收到一個 keyCode 229 的 keydown（輸入法重送）：不多跳');
  await fire('keyup', 'ControlRight'); await p.waitForTimeout(80); await fire('keydown', 'ControlRight'); ok(await lane(p) === 2, '放開再按：照樣移動');
  await fire('keyup', 'ControlRight');
  /* 一次按壓的各種「多出來的事件」都只能移一格 */
  await p.evaluate(() => { window.__NWB.S.lane = 0; }); await p.waitForTimeout(80);
  await fire('keydown', 'ControlRight'); await fire('keydown', 'ControlRight'); await fire('keydown', 'ControlRight');
  ok(await lane(p) === 1, '長按卻沒標 e.repeat（連續 3 個 keydown）：只移一格');
  await fire('keyup', 'ControlRight'); await fire('keydown', 'ControlRight'); await fire('keyup', 'ControlRight');
  ok(await lane(p) === 1, '放開後瞬間又按下（鍵盤彈跳）：不多跳');
  await p.evaluate(() => { document.getElementById('nwb-in').dispatchEvent(new CompositionEvent('compositionend')); });
  await p.waitForTimeout(80); await p.evaluate(() => { window.__NWB.S.lane = 0; });
  await p.evaluate(() => { for (let i = 0; i < 3; i++) window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ControlRight', key: 'Control', repeat: true, bubbles: true })); });
  ok(await lane(p) === 0, '長按產生的 e.repeat 重複事件：不會連跳（保持不動，要放開再按）');
  await p.evaluate(() => { window.__NWB.S.me.down = true; });
  await press(p, 'ControlRight'); ok(await lane(p) === 0, '倒下中（S.me.down）：按 Ctrl 不會動');
  await p.evaluate(() => { window.__NWB.S.me.down = false; window.__NWB.S.lane = 1; });

  /* 五、畫面與判定一致：預警的紅格位置 = 該線；站在該線被打到、換到別線躲掉 */
  const SPX = [27, 80, 133];
  for (const target of [0, 1, 2]) {
    await cast(p, 'single', 'other');
    await p.evaluate(t => { window.__NWB.S.cast.strikes.forEach(x => { x.lane = t; }); window.__NWB.S.lane = (t + 1) % 3; }, target);
    await p.waitForTimeout(500);
    await toWarn(p); await p.waitForTimeout(120);
    const runs = await redRuns(p);
    ok(runs.length > 0 && runs.every(m => Math.abs(m - SPX[target]) <= 25), `預警的紅格畫在第 ${target} 條線（紅色段中心 ${runs.map(m => m.toFixed(0))}，線中心 ${SPX[target]}）`);
    if (target === 1) await p.screenshot({ path: path.join(OUT, 'nw37-lane-mid-warn.png') });
    const hp0 = await S(p, 'S => S.me.hp');
    await p.evaluate(t => { window.__NWB.S.lane = t; }, target);
    await toHit(p); await settle(p);
    ok(await S(p, 'S => S.me.hp') < hp0, `站在第 ${target} 條被打到（紅格畫在哪、就打在哪）`);
    await p.evaluate(() => { const S = window.__NWB.S; S.me.hp = S.me.max; });
    await cast(p, 'single', 'other');
    await p.evaluate(t => { window.__NWB.S.cast.strikes.forEach(x => { x.lane = t; }); window.__NWB.S.lane = (t + 1) % 3; }, target);
    const hp1 = await S(p, 'S => S.me.hp');
    await toWarn(p); await toHit(p); await settle(p);
    ok(await S(p, 'S => S.me.hp') === hp1, `第 ${target} 條被打、站在別條：躲掉`);
  }
  /* 中間線被攻擊時，從最左用「按右 Ctrl 一次」躲不到（只到中間，仍在紅格上）；要換到最右才安全——這是現行規則 */
  await p.evaluate(() => { window.__NWB.S.lane = 0; });
  await press(p, 'ControlRight');
  ok(await lane(p) === 1, '從最左按一次右 Ctrl 只到中間（不是最右）');

  /* 六、手機：戰鬥畫面沒有換線按鈕（只有鍵盤 Ctrl） */
  const touch = await p.evaluate(() => [...document.querySelectorAll('#nwb-root button, #nwb-root [data-lane], #nwb-root [data-key]')].map(e => e.id || e.className || e.tagName).join(','));
  console.log('INFO 戰鬥畫面上的按鈕：' + touch);
  ok(p.errs.length === 0, '沒有 JS 錯誤 ' + p.errs.join('|'));
  await p.close(); await b.close();
  console.log(fails ? `\n${fails} 個失敗` : '\n全部通過'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
