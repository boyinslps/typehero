/* 大劍進戰鬥（還沒有任何管道拿得到，這裡用存檔直接塞 starter:'great'）：整題打對出力量條、Enter 停下的倍率、逾時 ×1、Ctrl 不換線、Alt 還能舉盾、沒有 JS 錯誤。 */
const { chromium } = require('playwright'); const fs = require('fs');
const path = require('path'); const M = path.join(__dirname, 'mock') + '/'; const OUT = process.argv[2] || require('os').tmpdir();
const css = require('./tw.js')(OUT);
const NOTICE_ID = /export const NOTICES = \[\s*\{ id: '([^']+)'/.exec(fs.readFileSync(path.join(__dirname, '../../data/notices.js'), 'utf8'))[1];
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const ID = '五年級3班_5號', CLS = '五年級3班';

async function open(browser, o = {}) {
  const p = await browser.newPage({ viewport: o.vp || { width: 1200, height: 900 } });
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
    window.__NW_STAGES__ = a.stages; window.__NW_ELITE__ = false; if (typeof a.v2 === 'boolean') window.__NW_V2__ = a.v2; window.__BOARD_ROT__ = a.rot;
    if (a.pattern) window.__NW_PATTERN__ = a.pattern;
    window.__NW_ATTACKS__ = []; window.__tOff = 0; const _n = performance.now.bind(performance); performance.now = () => _n() + window.__tOff;
  }, { s: Object.assign(seed, o.docs || {}), hash, v2: o.v2, pattern: o.pattern || null, rot: !!o.rot, stages: o.stages || ['1', '2b', '3s'] });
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

const toBoardCard = async (p, id) => {
  await p.click('.vb[data-bld="board"]'); await p.waitForSelector('#nwbd-board');
  const c = await p.$(`.qs[data-q="${id}"]`); if (!c) return false;
  await c.click(); await p.click('[data-go]'); await p.waitForSelector('[data-view="room"]'); await p.click('[data-act="startroom"]'); await p.waitForSelector('#nwb-root'); await p.waitForTimeout(500);
  return true;
};
const S = (p, f) => p.evaluate(f);
/* 打對一整題（等過 minShow 才送出）；bad＝最後一個字故意打錯 */
const answer = async (p, bad) => {
  const q = await p.$$eval('#nwb-q .zy-han', els => els.map(e => e.textContent));
  const t = q.map((c, i) => (bad && i === q.length - 1 ? (c === '的' ? '了' : '的') : c)).join('');
  await p.fill('#nwb-in', t); await p.waitForTimeout(480); await p.press('#nwb-in', 'Enter'); await p.waitForTimeout(120);
};
/* 把力量條的出現時間往前挪，等於「過了 t 秒才按」；回傳按下 Enter 之後打掉的血與記下的傷害 */
const stopAt = async (p, t) => {
  await p.evaluate(x => { const S = window.__NWB.S; S.great.t0 = performance.now() / 1000 - x; window.__g0 = S.dmgType; window.__gb = S.great.dmg; }, t);
  await p.press('#nwb-in', 'Enter'); await p.waitForTimeout(150);
  return p.evaluate(() => ({ d: window.__NWB.S.dmgType - window.__g0, base: window.__gb, great: window.__NWB.S.great }));
};
(async () => {
  const b = await chromium.launch();
  const NW = { starter: 'great', zone: { grass: 5 }, dex: { coo: 1 } };
  let p = await open(b, { rot: false, nw: NW });
  ok(await p.evaluate(() => window.__NWG.nw.starter === 'great'), '存檔裡的武器是大劍');
  ok(await toBoardCard(p, 'grass:coo:1'), '進得了戰鬥');
  await p.evaluate(() => { window.__NWB.S.mon.max = window.__NWB.S.mon.hp = 1e9; });   // 魔物血很多，不會打死
  ok(!(await p.isVisible('#nwb-great')), '還沒打題：沒有力量條');
  ok(/整題打對後 Enter 停力量條/.test(await p.textContent('#nwb-side')), '操作說明寫了力量條');
  /* 沒全對：照一般打、沒有力量條 */
  const hp0 = await S(p, () => window.__NWB.S.mon.hp);
  await answer(p, true);
  ok(await S(p, () => window.__NWB.S.great === null) && !(await p.$('#nwb-great:not([style*="none"])')), '沒全對：沒有力量條');
  ok((await S(p, () => window.__NWB.S.mon.hp)) <= hp0, '沒全對：照一般打');
  /* 全對：力量條出現，這一下先不打 */
  const hp1 = await S(p, () => window.__NWB.S.mon.hp);
  await answer(p, false);
  ok(await p.isVisible('#nwb-great'), '全對：力量條出現');
  ok(await S(p, () => !!window.__NWB.S.great && window.__NWB.S.great.dmg > 0), '傷害先記著');
  ok((await S(p, () => window.__NWB.S.mon.hp)) === hp1, '力量條還在擺：這一下還沒打到魔物');
  await p.waitForTimeout(300);
  const mk = await p.$eval('#nwb-great-mk', e => parseFloat(e.style.left));
  ok(mk > 0, '標記在動 ' + mk);
  await p.screenshot({ path: path.join(OUT, 'nw51-bar.png') });
  /* 金色 ×3 */
  const g3 = await stopAt(p, 0.4);
  ok(g3.great === null && !(await p.isVisible('#nwb-great')), '按 Enter 停下，力量條收起來');
  const k3 = g3.d / g3.base;
  ok(k3 > 0, '停下後才打到魔物：' + g3.d);
  /* 灰色 ×1：同一場同樣的算法，倍率差 3 倍 */
  await answer(p, false); await p.waitForTimeout(100);
  const g1 = await stopAt(p, 0.02);
  const k1 = g1.d / g1.base;
  ok(Math.abs(k3 / k1 - 3) < 0.08, `金色比灰色大 3 倍（${k3.toFixed(2)} / ${k1.toFixed(2)}）`);
  /* 黃色 ×2 */
  await answer(p, false); await p.waitForTimeout(100);
  const g2 = await stopAt(p, 0.2);
  ok(Math.abs(g2.d / g2.base / k1 - 2) < 0.08, '黃色比灰色大 2 倍 ' + (g2.d / g2.base / k1).toFixed(2));
  /* 擺太久沒按：自己停在 ×1，下一題照常 */
  await answer(p, false);
  await p.evaluate(() => { window.__g0 = window.__NWB.S.dmgType; window.__gb = window.__NWB.S.great.dmg; window.__NWB.S.great.t0 -= 3.3; });
  await p.waitForTimeout(250);
  const gt = await p.evaluate(() => ({ d: window.__NWB.S.dmgType - window.__g0, base: window.__gb, great: window.__NWB.S.great }));
  ok(gt.great === null && Math.abs(gt.d / gt.base / k1 - 1) < 0.08, '沒按就自己停在 ×1 ' + (gt.d / gt.base / k1).toFixed(2));
  /* 大劍不能換線，Alt 舉盾還行 */
  const lane0 = await S(p, () => window.__NWB.S.lane);
  await p.keyboard.down('Control'); await p.keyboard.up('Control'); await p.keyboard.press('ControlRight'); await p.waitForTimeout(100);
  ok((await S(p, () => window.__NWB.S.lane)) === lane0, `按 Ctrl 沒有換線（${lane0}）`);
  await p.keyboard.press('Alt'); await p.waitForTimeout(100);
  ok(await S(p, () => window.__NWB.S.shieldUntil > performance.now() / 1000), 'Alt 還是能舉盾');
  /* 力量條還在擺時直接打下一題的答案按 Enter：這下是送出（不是停力量條），舊的力量條當沒按算 ×1，新的又出現 */
  await answer(p, false);
  ok(await S(p, () => !!window.__NWB.S.great), '又打對一題：力量條出現');
  await p.evaluate(() => { window.__g0 = window.__NWB.S.dmgType; window.__gb = window.__NWB.S.great.dmg; window.__gq = window.__NWB.S.qCount; });
  await answer(p, false);
  const rp = await p.evaluate(() => ({ d: window.__NWB.S.dmgType - window.__g0, base: window.__gb, q: window.__NWB.S.qCount - window.__gq, great: !!window.__NWB.S.great }));
  ok(rp.q === 1 && rp.great && Math.abs(rp.d / rp.base / k1 - 1) < 0.08, `擺著時直接送出下一題：送出了、舊的算 ×1、新的力量條出現（${JSON.stringify(rp)}）`);
  /* 打倒魔物：用金色打完，結算畫面不能出錯（大劍的鍵不在任何武器表裡） */
  await p.evaluate(() => { const S = window.__NWB.S; S.mon.hp = 5; S.great.t0 = performance.now() / 1000 - 0.4; });
  await p.press('#nwb-in', 'Enter'); await p.waitForTimeout(300);
  ok(await S(p, () => window.__NWB.S.over), '金色一擊打倒魔物，戰鬥結束');
  await p.waitForSelector('#nwb-root', { state: 'detached', timeout: 8000 }); await p.waitForTimeout(1800);
  ok(!(await p.$('#nwb-root')), '回到村莊／結算畫面');
  await p.screenshot({ path: path.join(OUT, 'nw51-great.png') });
  ok(p.errs.length === 0, '沒有錯誤 ' + p.errs.join('|')); await p.close();

  /* 對照：拿別的武器（匕首）沒有力量條、Ctrl 照樣換線 */
  p = await open(b, { rot: false, nw: { starter: 'dagger', zone: { grass: 5 }, dex: { coo: 1 } } });
  await toBoardCard(p, 'grass:coo:1');
  await p.evaluate(() => { window.__NWB.S.mon.max = window.__NWB.S.mon.hp = 1e9; });
  await answer(p, false);
  ok(!(await p.$('#nwb-great')) && (await S(p, () => window.__NWB.S.great === undefined)), '匕首：沒有力量條');
  const l0 = await S(p, () => window.__NWB.S.lane); await p.keyboard.press('ControlLeft'); await p.waitForTimeout(100);
  ok((await S(p, () => window.__NWB.S.lane)) !== l0, '匕首：Ctrl 照樣換線');
  ok(p.errs.length === 0, '沒有錯誤 ' + p.errs.join('|'));
  await b.close();
  console.log(fails ? `\n${fails} 項失敗` : "\n全部通過"); process.exit(fails ? 1 : 0);
})();
