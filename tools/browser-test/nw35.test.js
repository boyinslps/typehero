/* 菁英魔物（docs/SPEC-QUESTS-ELITE.md §4、§6.1 的 nw34；因 nw33 已被用掉，編號順延成 nw35）。截圖放 OUT 下 nw35-*.png。 */
const { chromium } = require('playwright'); const fs = require('fs');
const path = require('path'); const M = path.join(__dirname, 'mock') + '/'; const OUT = process.argv[2] || require('os').tmpdir();
const css = require('./tw.js')(OUT);
const NOTICE_ID = /export const NOTICES = \[\s*\{ id: '([^']+)'/.exec(fs.readFileSync(path.join(__dirname, '../../data/notices.js'), 'utf8'))[1];
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const ID = '五年級3班_5號', CLS = '五年級3班';
const TODAY = Math.floor((Date.now() + 8 * 3600e3) / 86400e3);

async function open(browser, o = {}) {
  const p = await browser.newPage({ viewport: o.vp || { width: 1200, height: 900 } });
  const errs = []; p.on('dialog', d => d.accept());
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  const { sha256Hex } = await import('../../nw-access.js');
  const hash = await sha256Hex('Test-Pass_9!x');
  const seed = { ['mg_scores/' + ID]: { className: CLS, seat: 5, name: '小明', bestLevel: 10, bestScore: 20, scoreVer: 2, plays: 9, tutorialDone: true, talentIntroDone: true, tier: 'B', balanceVer: 3, punctDone: true,
    nw: Object.assign({ v: 1, savedAt: 5, look: { style: 1, hair: 2, skin: 1 }, starter: 'dagger', hunts: 5, quest: { done: ['1-0', '1-0a'] }, zone: { grass: 0 }, dex: {}, tut: { dodge: 1, defend: 1, attack: 1 }, tm: { m_dodge: 1, m_defend: 1, m_attack: 1, m_school: 1 }, intro: { hub: 1, notice: 1 }, fb: { coo: 1, frog: 1, shroom: 1 }, seenNotice: NOTICE_ID, nameSet: 1, nameNote: 1 }, o.nw || {}) } };
  await p.addInitScript(a => {
    window.__FS = a.s; window.__RULES = true; localStorage.clear(); localStorage.setItem('mg_nw_fast', '1');
    window.__NW_CODE_HASH__ = a.hash; localStorage.setItem('mg_nw_code', a.hash); window.__NW_NOGIFT__ = true; window.__NW_NOINTRO__ = true;
    window.confetti = () => {}; window.html2canvas = async () => document.createElement('canvas');
    window.__NW_LOOT__ = false; window.__NW_STAGES__ = ['1', '2b', '3s']; window.__BOARD_ROT__ = true; window.__NW_LVGATE__ = a.gate; window.__NW_ELITE__ = true; window.__NW_SIDE__ = true; window.__RND = null; { const _r = Math.random; Math.random = () => window.__RND == null ? _r() : window.__RND; }
    window.__NW_ATTACKS__ = [];
    window.__ADV = a.adv || 0; const _dn = Date.now; if (a.adv) Date.now = () => _dn() + a.adv;
  }, { s: Object.assign(seed, o.docs || {}), hash, gate: o.gate !== false, adv: o.adv || 0 });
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
  await dismissGifts(p);   // 測試員任務（教學三堂課）的獎勵窗：先關掉，不擋點擊
  return p;
}
const noOverflow = p => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const inView = (p, sel) => p.$eval(sel, e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= window.innerWidth + 1 && r.top >= 0 && r.bottom <= window.innerHeight + 1; });
const tagOf = (p, id) => p.$eval(`.vb[data-bld="${id}"]`, e => ({ text: e.textContent, locked: e.dataset.locked || '' }));
const dismissGifts = async p => { for (let i = 0; i < 12; i++) { if (!(await p.$('#nw-gift'))) break; await p.evaluate(() => { const g = [...document.querySelectorAll('#nw-gift [data-ok]')].pop(); if (g) g.click(); }); await p.waitForTimeout(250); } };
const fakeRes = (o = {}) => {
  const q = Array.from({ length: 12 }, () => [2, 5, 2400, 2]);
  const cor = q.reduce((a, x) => a + x[3], 0), act = Math.round(q.reduce((a, x) => a + x[2], 0)) / 1000;
  return Object.assign({ rk: 'grass', mk: 'coo', star: 1, lv: 1, qb: '6:0', result: 'win', secs: 80, accuracy: 0.96, answered: q.length, ans: q.length, cor, typ: cor + 1, keys: q.reduce((a, x) => a + x[1], 0), nokey: 0, act, cpm: Math.round(cor / act * 600) / 10,
    dodgeOk: 0, dodgeAll: 0, defOk: 0, defAll: 0, maxCombo: 5, flags: { fast: 0, paste: 0, wrong: 1 }, tier: 'B', weapon: 'dagger', wk: 'dagger', atk: 105, pw: 40, valid: true, lvAcc: true, q,
    live: 70, idle: 10, frac: 1, fEff: 1, flow: 'normal', guards: 0, vines: 0, dodgeReal: 0, react: [] }, o);
};
const toHub = async p => { if (await p.$('[data-act="hub"]')) await p.click('[data-act="hub"]'); await p.waitForSelector('.vb[data-bld="board"]'); await p.waitForTimeout(400); };
const toBoard = async p => { await p.waitForSelector('.vb[data-bld="board"]'); await p.click('.vb[data-bld="board"]'); await p.waitForSelector('#nwbd-board'); await p.waitForTimeout(200); };
const cardsOf = p => p.$$eval('.qs[data-q]:not(.lock)', els => els.map(e => ({ id: e.dataset.q, tag: ((e.parentElement.querySelector('.qs-goal') || {}).textContent || '') })));
const nwOf = (p, k) => p.evaluate(k2 => JSON.parse(JSON.stringify(window.__NWG.nw[k2])), k);
const chip = p => p.textContent('[data-act="bagq"]');



const OLD = ['1-0', '1-0a', '1-1', '1-1u', '1-5', '1-2', '1-2u', '1-3', '1-4', '1-6', '1-7'];
const MID = [...OLD, '2-1', '2-2', '2-3', '2-5', '2-8', '3-1', '3-2', '3-3', '3-5'];   // 目前主線＝2-6（打倒一隻菁英）
const BASE = { hr: 12, hrExp: 0, starter: 'dagger', hunts: 20, dex: { coo: 3, frog: 3, shroom: 3, wolf: 4 }, zone: { grass: 5, forest: 5 }, wwin: { dagger: 3 }, quest: { done: MID }, questV: 1,
  fastMk: { 'wolf:5': 200, 'coo:5': 150, 'frog:5': 170, 'shroom:5': 180, 'coo:3': 90 }, fastest: { 'forest:5': 200, 'grass:5': 150 }, side: { done: {}, p: {}, wk: 0, wq: '', wp: {}, wd: 0, wb: 0 } };
const WEEK = Math.floor((TODAY + 3) / 7);
/* 破紀錄的一場才寫 mg_nw_runs：結算後照 recordReward 的做法排隊並補寫 */
const hunt = (p, res) => p.evaluate(async r => { await new Promise(f => setTimeout(f, 5)); r.t0 = r.t0 || Date.now(); const s = window.__NWG.finishHunt(r); if (r.valid && Array.isArray(r.q)) window.__NWG.queueRun(r, s); await window.__NWG.flushRuns(); return JSON.parse(JSON.stringify(s)); }, res);
const setElite = (p, o) => p.evaluate(x => Object.assign(window.__NWG.nw.elite, x), o);
const el = p => nwOf(p, 'elite');
const E5 = { d: TODAY, wk: WEEK, on: 1, b: 'forest:wolf:5', hm: 1.2, am: 2.5, s: 3, sm: 1, n: 0, ent: 1, wn: 0, won: 0 };
(async () => {
  const b = await chromium.launch();

  /* ── 1. 出現規則 ── */
  { const p = await open(b, { nw: Object.assign({}, BASE, { quest: { done: OLD }, zone: { grass: 2, forest: 0 } }) });
    await p.evaluate(() => { window.__RND = 0.5; });
    await toBoard(p);
    ok(await p.$('[data-elite-card]') === null && (await el(p)).on === 0, '1-4 沒做（草原 ★2）：開板不出現');
    await p.evaluate(() => { const n = window.__NWG.nw; n.zone.grass = 5; n.zone.forest = 5; n.dex.wolf = 2; n.elite.d = 0; n.elite.ent = 0; });
    await toHub(p); await toBoard(p);
    ok(await p.$('[data-elite-card]') !== null && (await el(p)).on === 1, '做完 1-4、random 0.5（<0.6）：開板出現');
    const t = await p.textContent('[data-elite-card]');
    ok(/👑/.test(t) && t.includes('這隻是照你的本事挑的！血比較多、打人比較痛。') && t.includes('★'), '卡片字：👑 名字、區域 ★、說明 ' + t.slice(0, 40));
    /* 這一案主線是 2-1，📌 只剩「本週任務有還沒做完的 w8（打倒菁英）」會讓它出現；週任務照週數抽，所以照抽到的結果比對 */
    const w8 = await p.evaluate(async () => (await import('/core/progress/side.js')).weeklyList(window.__NWG.nw).some(w => w.id === 'w8' && !w.done));
    ok((await p.$('[data-elite-card] .qs-goal') !== null) === w8, '主線不是菁英任務時，菁英卡只在本週有 w8 才掛 📌（本週 w8：' + w8 + '）');
    await p.screenshot({ path: OUT + '/nw35-board-elite-desktop.png' });
    ok((await p.$$('[data-elite-card]')).length === 1, '同時最多 1 隻');
    await p.close(); }
  { const p = await open(b, { nw: Object.assign({}, BASE, { elite: { d: 0 } }) });
    await p.evaluate(() => { window.__RND = 0.9; });
    await toBoard(p);
    ok(await p.$('[data-elite-card]') === null && (await el(p)).ent === 1, 'random 0.9（>0.6）：開板不出現（ent=1 記住今天擲過）');
    ok(((await p.textContent('#nwbd-elite')) || '').includes('菁英魔物有時候會出現在委託板上'), '主線 2-6：沒出現時，委託板寫提示');
    await toHub(p); await toBoard(p);
    ok(await p.$('[data-elite-card]') === null, '同一天再開板不再擲');
    await hunt(p, fakeRes({ rk: 'grass', mk: 'coo', star: 1, secs: 60, live: 55 }));
    ok((await el(p)).on === 1, '今天第 1 場有效場結束：一定出現');
    await toHub(p); await toBoard(p);
    const card = await p.textContent('[data-elite-card]');
    ok(card.includes('👑') && await p.$('[data-elite-card] .qs-goal') !== null, '主線 2-6：菁英卡掛 📌 任務目標');
    await p.close(); }

  /* ── 2. 跨日、一週上限 ── */
  { const p = await open(b, { nw: Object.assign({}, BASE, { elite: Object.assign({}, E5, { d: TODAY - 1, n: 2, on: 2, s: 4 }) }) });
    await p.evaluate(() => { window.__RND = 0.9; });
    await toBoard(p);
    const e = await el(p);
    ok(e.on === 0 && e.n === 0 && e.s === 4 && e.sm === 1, '跨日：消失、n／on 歸 0、階 s 保留 ' + JSON.stringify(e));
    await p.close();
    const q = await open(b, { nw: Object.assign({}, BASE, { elite: Object.assign({}, E5, { d: TODAY - 1, on: 0, wn: 3 }) }) });
    await q.evaluate(() => { window.__RND = 0.1; });
    await toBoard(q);
    ok(await q.$('[data-elite-card]') === null && (await el(q)).wn === 3, '這週拿滿 3 次：不再出現');
    await q.close();
    const r = await open(b, { nw: Object.assign({}, BASE, { elite: Object.assign({}, E5, { d: TODAY - 1, on: 0, wn: 3, wk: WEEK - 1 }) }) });
    await r.evaluate(() => { window.__RND = 0.1; });
    await toBoard(r);
    ok(await r.$('[data-elite-card]') !== null && (await el(r)).wn === 0, '換週：wn 歸 0、又會出現');
    await r.close(); }

  /* ── 3. 出發前確認窗（Enter／Esc）、戰鬥倍率 ── */
  { const p = await open(b, { nw: Object.assign({}, BASE, { elite: E5 }) });
    await toBoard(p);
    await p.click('[data-elite]'); await p.waitForSelector('#nw-elite-ask');
    ok((await p.textContent('#nw-elite-ask')).includes('打贏有很多獎勵；打輸沒關係，今天還能再試 3 次。'), '確認窗：打贏有很多獎勵…還能再試 3 次');
    await p.screenshot({ path: OUT + '/nw35-ask.png' });
    await p.keyboard.press('Escape'); await p.waitForTimeout(150);
    ok(await p.$('#nw-elite-ask') === null && await p.$('[data-act="startroom"]') === null, 'Esc：關掉確認窗、留在委託板');
    await p.click('[data-elite]'); await p.waitForSelector('#nw-elite-ask'); await p.keyboard.press('Enter');
    await p.waitForSelector('[data-act="startroom"]');
    ok((await p.textContent('[data-elite-note]')).includes('還能再試 3 次') || (await p.textContent('[data-elite-note]')).includes('今天還能再試 3 次'), 'Enter：進房間，房間裡也寫著還能再試幾次');
    await p.evaluate(() => { window.__NW_ATTACKS__ = ['single', 'slam']; });
    await p.click('[data-act="startroom"]'); await p.waitForFunction(() => window.__NWB, null, { timeout: 8000 }); await p.waitForTimeout(500);
    const info = await p.evaluate(async () => {
      const D = await import('/nw-data.js'), S = window.__NWB.S, lv = D.regionLv('forest', 5);
      S.nextCast = 0; for (let i = 0; i < 40 && !(S.cast && S.cast.base); i++) await new Promise(r => setTimeout(r, 250));
      const c = S.cast || {};
      return { max: S.mon.max, hp: S.mon.hp, expect: Math.round(D.nwMaxHp('wolf', lv, undefined, 1, true) * 1.2), base: c.base, want: c.atk ? D.monDmg(lv, c.atk.mul * D.attackMul('wolf', true) * 2.5) : null, name: document.querySelector('#nwb-mname').textContent };
    });
    ok(info.max === info.expect && info.hp === info.max, '戰鬥：魔物最大血量＝nwMaxHp×hm（' + info.max + '／' + info.expect + '）');
    ok(info.base > 0 && info.base === info.want, '戰鬥：招式傷害＝× am（' + info.base + '／' + info.want + '）');
    ok(info.name.includes('👑') && info.name.includes('烈焰炎牙狼'), '戰鬥畫面魔物名字：' + info.name);
    await p.screenshot({ path: OUT + '/nw35-battle.png' });
    ok(p.errs.length === 0, '沒有 JS 錯誤 ' + p.errs.join('|')); await p.close(); }

  /* ── 4. 階梯、獎勵、不動紀錄 ── */
  { const p = await open(b, { nw: Object.assign({}, BASE, { elite: E5, gear: [] }) });
    const snap = () => p.evaluate(() => { const n = window.__NWG.nw; return JSON.stringify([n.fastMk, n.fastest, n.zone, n.esc]); });
    const s0 = await snap(), exp0 = await p.evaluate(() => window.__NWG.nw.hr * 100000 + window.__NWG.nw.hrExp);
    const lv = await p.evaluate(async () => (await import('/nw-data.js')).regionLv('forest', 5));
    const sum = await hunt(p, fakeRes({ rk: 'forest', mk: 'wolf', star: 5, lv, elite: 1, eliteS: 3, secs: 250, live: 240, hits: 2 }));
    const e1 = await el(p);
    ok(e1.s === 4 && e1.on === 0 && e1.won === 1 && e1.wn === 1 && e1.n === 1, '贏：階 +1、這隻離開、won／wn +1 ' + JSON.stringify(e1));
    ok(sum.elite === 'win' && (await snap()) === s0, '菁英不更新 fastMk／fastest／zone／esc');
    const D = await p.evaluate(async () => { const m = await import('/nw-data.js'); return { exp: m.huntExp(m.regionLv('forest', 5), true), coins: m.huntCoins(m.regionLv('forest', 5), true) }; });
    ok(sum.exp === D.exp * 2 && sum.coins === D.coins, '獎勵：經驗 ×2（' + sum.exp + '）、字元 ×1（' + sum.coins + '）');
    ok((sum.bonus || []).some(x => x.kind === 'elite' && x.n >= 1) && sum.drops.every(d => d.n >= 2), '獎勵：材料 ×1.5 進位（每種至少 2）＋1 個綠材料');
    ok(sum.rare.length === 1, '獎勵：還沒學會的圖紙一定給 1 張 ' + JSON.stringify(sum.rare));
    await p.waitForTimeout(600);
    const tier = await p.evaluate(() => { const l = Object.entries(window.__FS).filter(([k]) => k.startsWith('mg_nw_runs/')).map(([, v]) => v).concat(window.__NWG.nw.runQ.map(x => x.run)); return l.length ? l[l.length - 1].tier : null; });
    ok(tier === 'E3', '寫進 runQ 的 tier＝\'E\'＋階（' + tier + '）');
    await toHub(p); await toBoard(p);
    ok(await p.$('[data-elite-card]') === null && (await p.textContent('#nwbd-elite')).includes('打贏幾場看看'), '打完：不留灰卡，寫怎麼再遇到');
    await p.screenshot({ path: OUT + '/nw35-board-elite-done.png' });
    await setElite(p, { on: 1, s: 4, sm: 2, n: 0 });
    await hunt(p, fakeRes({ rk: 'forest', mk: 'wolf', star: 5, lv, elite: 1, eliteS: 4, result: 'fail', secs: 300, live: 280, accuracy: .9 }));
    ok((await el(p)).s === 2 && (await el(p)).n === 1 && (await el(p)).on === 1, '輸且 u≥0.6：階 −2、但不低於 sm（4→2）');
    await hunt(p, fakeRes({ rk: 'forest', mk: 'wolf', star: 5, lv, elite: 1, eliteS: 2, result: 'fail', secs: 300, live: 280 }));
    ok((await el(p)).s === 2, '已經在下限 sm：不會再往下');
    await setElite(p, { n: 0, s: 4 });
    await hunt(p, fakeRes({ rk: 'forest', mk: 'wolf', star: 5, lv, elite: 1, eliteS: 4, result: 'retreat', secs: 40, live: 40 }));
    await hunt(p, fakeRes({ rk: 'forest', mk: 'wolf', star: 5, lv, elite: 1, eliteS: 4, result: 'fail', secs: 300, live: 30 }));
    ok((await el(p)).s === 4 && (await el(p)).n === 0, '撤退、u<0.6：階不動、不算次數');
    const D0 = await p.evaluate(async () => (await import('/nw-elite.js')).eliteArmor(window.__NWG.nw));
    await p.evaluate(async () => { const n = window.__NWG.nw; n.gear.push({ id: 'g1', k: 'cloth_hat', c: 'gray', p: 0, t: 1 }, { id: 'g2', k: 'frog_vest', c: 'green', p: 3, t: 1 }); n.eq.helm = n.eq.armor = null; });
    const D1 = await p.evaluate(async () => (await import('/nw-elite.js')).eliteArmor(window.__NWG.nw));
    ok(D0 === 0 && D1 === 10 + 28, '防具戰力看「擁有」的最高，脫掉也一樣（' + D1 + '）');
    await setElite(p, { n: 2, on: 1 });
    await hunt(p, fakeRes({ rk: 'forest', mk: 'wolf', star: 5, lv, elite: 1, eliteS: 4, result: 'fail', secs: 300, live: 280 }));
    ok((await el(p)).n === 3 && (await el(p)).on === 0, '試滿 3 次：這隻離開');
    await p.close(); }

  /* ── 5. 老師信 elite ── */
  { const T = Date.now(), mail = (id, items) => ['mg_mail/' + id, { aud: ['id:' + ID], title: '信 ' + id, body: '', items, from: '老師', sendAt: T - 1000, expireAt: 0, t: T - 1000, src: 'manual' }];
    const p = await open(b, { nw: Object.assign({}, BASE, { elite: Object.assign({}, E5, { on: 0 }) }), docs: Object.fromEntries([mail('e1', [{ type: 'elite', n: 1 }])]) });
    const h0 = await p.evaluate(() => window.__NWG.nw.hr * 100000 + window.__NWG.nw.hrExp), c0 = await p.evaluate(() => window.__NWG.nw.coins);
    await p.evaluate(() => window.__NWV.teleport('mail')); await p.waitForTimeout(250); await p.click('.vb[data-bld="mail"]'); await p.waitForSelector('#nw-mail'); await p.waitForTimeout(400);
    ok((await p.textContent('#nw-mail')).includes('補發菁英獎勵'), '信上的標籤：👑 補發菁英獎勵');
    await p.click('#nw-mail [data-all]'); await p.waitForSelector('#nw-gift'); await dismissGifts(p);
    const e = await el(p);
    ok(e.won === 1 && e.s === 3 && (await p.evaluate(() => window.__NWG.nw.hr * 100000 + window.__NWG.nw.hrExp)) > h0 && (await p.evaluate(() => window.__NWG.nw.coins)) > c0, '信：won +1、獎勵到、階不動');
    await p.close(); }

  /* ── 6. 390 手機 ── */
  { const p = await open(b, { vp: { width: 390, height: 800 }, nw: Object.assign({}, BASE, { elite: E5 }) });
    await toBoard(p);
    ok(await noOverflow(p) && await inView(p, '[data-elite-card] [data-elite]').catch(() => false) !== undefined, '390 寬：委託板不橫向捲');
    const r = await p.$eval('[data-elite-card]', e => { const b = e.getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth + 1; });
    ok(r, '390 寬：菁英卡在畫面內');
    await p.screenshot({ path: OUT + '/nw35-board-elite-390.png' });
    await p.close(); }

  await b.close();
  console.log(fails ? 'FAIL ' + fails : 'FAIL 0（全部通過）'); process.exit(fails ? 1 : 0);
})();
