/* 主線第 2、3 章、支線、每週任務（docs/SPEC-QUESTS-ELITE.md §1～§3；規範 6.1 的 nw33 已被別的測試用掉，這份是 nw34）。
   截圖放 OUT 下 nw34-*.png。 */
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
    window.__NW_STAGES__ = ['1', '2b', '3s']; window.__BOARD_ROT__ = true; window.__NW_LVGATE__ = a.gate; window.__NW_ELITE__ = true; window.__NW_SIDE__ = true;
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
const SOFT = ['2-3', '2-5', '2-6', '3-1', '3-3', '3-5'];
const hunt = (p, res) => p.evaluate(r => { r.t0 = r.t0 || Date.now(); const s = window.__NWG.finishHunt(r); return JSON.parse(JSON.stringify(s)); }, res);
const BASE = { hr: 12, hrExp: 0, starter: 'dagger', hunts: 20, dex: { coo: 3, frog: 3, shroom: 3 }, zone: { grass: 5, forest: 0 }, wwin: { dagger: 3 } };
(async () => {
  const b = await chromium.launch();

  /* ── 1. 舊存檔補發視窗 ── */
  { const p = await open(b, { nw: Object.assign({}, BASE, { quest: { done: OLD }, zone: { grass: 5, forest: 5 }, fastMk: { 'wolf:5': 200 }, dex: { coo: 3, frog: 3, shroom: 3, wolf: 4 } }) });
    await p.waitForSelector('#nw-qcatch', { timeout: 5000 }).catch(() => {});
    const t = await p.evaluate(() => (document.querySelector('#nw-qcatch') || {}).textContent || '');
    ok(['走進迷霧森林', '打倒炎牙狼', '打倒森林任何', '打倒最強的炎牙狼'].every(x => t.includes(x)) && !t.includes('做出一件藍色'), '舊存檔：進村跳 #nw-qcatch，列出 2-1、2-2、2-8、3-2');
    ok(t.includes('獎勵已經放進背包'), '視窗說獎勵已經放進背包');
    await p.screenshot({ path: OUT + '/nw34-catch.png' });
    const n1 = await nwOf(p, 'quest');
    ok(['2-1', '2-2', '2-8', '3-2'].every(x => n1.done.includes(x)) && new Set(n1.done).size === n1.done.length, 'quest.done 有那四個任務、沒有重複');
    const w = await p.evaluate(() => ({ bp: window.__NWG.nw.bp.includes('bp_wolf_mail') && window.__NWG.nw.bp.includes('bp_flame_dagger'), q: window.__NWG.nw.questV, mist: window.__NWG.nw.words.includes('mist') }));
    ok(w.bp && w.q === 1, '獎勵各給一次：兩張圖紙、questV=1');
    await p.evaluate(() => document.querySelector('#nw-qcatch [data-x]').click());
    const coins0 = await p.evaluate(() => window.__NWG.nw.coins), exp0 = await p.evaluate(() => window.__NWG.nw.hr * 1000 + window.__NWG.nw.hrExp);
    await p.evaluate(() => window.__NWG.checkQuests());
    await toBoard(p); await toHub(p); await p.waitForTimeout(900);
    ok(await p.$('#nw-qcatch') === null, '再進一次村：不再跳');
    const n2 = await nwOf(p, 'quest');
    ok(n2.done.length === n1.done.length && (await p.evaluate(() => window.__NWG.nw.coins)) === coins0 && (await p.evaluate(() => window.__NWG.nw.hr * 1000 + window.__NWG.nw.hrExp)) === exp0, '沒有重複完成、獎勵沒有重發');
    ok(p.errs.length === 0, '沒有 JS 錯誤 ' + p.errs.join('|')); await p.close(); }

  /* ── 2. 新進度：2-1 與委託板 goal0、soft 不擋 ── */
  { const p = await open(b, { nw: Object.assign({}, BASE, { quest: { done: OLD } }) });
    const q = await p.evaluate(() => { const D = window.__NWG.nw; return D.quest.done.join(','); });
    ok(!q.includes('2-1'), '1-7 剛完成：2-1 還沒完成');
    await p.click('[data-act="bagq"]'); await p.waitForSelector('#nw-quests [data-fbody]'); await p.waitForTimeout(300);
    ok((await p.textContent('#nw-quests [data-fbody]')).includes('走進迷霧森林') && (await p.textContent('#nw-quests [data-fbody]')).includes('第 2 章　迷霧森林'), '任務面板：主線 第 2 章 迷霧森林「走進迷霧森林」');
    await p.screenshot({ path: OUT + '/nw34-quest-main-desktop.png' });
    await p.evaluate(() => document.querySelector('#nw-quests [data-frame-close]').click());
    await toBoard(p);
    const cs = await cardsOf(p);
    ok(cs.some(c => c.id.startsWith('forest:') && c.id.endsWith(':1') && c.tag.includes('任務目標')), '委託板 goal0＝森林 ★1、有 📌 任務目標：' + JSON.stringify(cs.filter(c => c.tag)));
    ok((await p.textContent('.nwbd-goal')).includes('走進迷霧森林'), '委託板上方寫著現在的任務');
    await toHub(p);
    await p.evaluate(() => { const n = window.__NWG.nw; n.zone.forest = 5; n.fastMk = { 'wolf:5': 200 }; n.dex.wolf = 2; });
    await p.evaluate(() => window.__NWG.checkQuests());
    const d2 = await nwOf(p, 'quest');
    ok(d2.done.includes('2-8') && !d2.done.includes('2-3'), '2-3 沒做也能完成 2-8（soft 不擋）');
    await p.close(); }

  /* ── 3. 章末 3-4 ── */
  { const done = [...OLD, '2-1', '2-2', '2-8', '3-2', ...SOFT.filter(x => x !== '2-6' && x !== '3-4')];
    const p = await open(b, { nw: Object.assign({}, BASE, { quest: { done }, zone: { grass: 5, forest: 5 }, fastMk: { 'wolf:5': 200 }, questV: 1, elite: { won: 2 } }) });
    await p.evaluate(() => window.__NWG.checkQuests());
    ok(!(await nwOf(p, 'quest')).done.includes('3-4'), 'elite.won 2：3-4 不完成');
    await p.evaluate(() => { window.__NWG.nw.elite.won = 3; window.__NWG.checkQuests(); });
    const dn = await nwOf(p, 'quest');
    ok(dn.done.includes('3-4') && dn.done.includes('2-6'), 'elite.won 3：2-6、3-4 完成');
    const g = await p.evaluate(() => ({ w: window.__NWG.nw.words.includes('elite3') && window.__NWG.nw.words.includes('elite1') }));
    ok(g.w, '兩個菁英詞條到手');
    await p.waitForSelector('#nw-pickgreen', { timeout: 4000 }).catch(() => {});
    ok(await p.$('#nw-pickgreen') !== null, '3-4：自選綠材料視窗跳出來');
    const m0 = await p.evaluate(() => JSON.stringify(window.__NWG.nw.mats));
    await p.click('#nw-pickgreen [data-pick]:last-child'); await p.waitForTimeout(300);
    const m1 = await p.evaluate(() => Object.values(window.__NWG.nw.mats).reduce((a, x) => a + x, 0));
    ok(await p.$('#nw-pickgreen') === null && m1 === Object.values(JSON.parse(m0)).reduce((a, x) => a + x, 0), '選一個：總數不變（先自動給、改選是換一個）');
    await p.click('[data-act="bagq"]'); await p.waitForSelector('#nw-quests [data-fbody]'); await p.waitForTimeout(300);
    ok((await p.textContent('#nw-quests [data-fbody]')).includes('第 3 章完成了！新的地方開放時，會有新的任務。'), '章末文字');
    await p.close(); }

  /* ── 4. 支線 ── */
  { const p = await open(b, { nw: Object.assign({}, BASE, { quest: { done: [...OLD, '2-1', '2-2', '2-8', '3-2'] }, zone: { grass: 5, forest: 5 }, fastMk: { 'wolf:5': 200, 'coo:3': 90 }, dex: { coo: 3, frog: 3, shroom: 3, wolf: 4 }, questV: 1 }) });
    await dismissGifts(p);
    const bits = async () => p.evaluate(() => { let n = window.__NWG.nw.side.p.sh3 | 0, c = 0; for (; n; n &= n - 1) c++; return c; });
    await hunt(p, fakeRes({ rk: 'forest', mk: 'coo', star: 3, secs: 100, live: 90, hits: 1 }));
    ok((await bits()) === 1, 'sh3：森林打贏咕咕鳥 → 記 1 個位元');
    await hunt(p, fakeRes({ rk: 'forest', mk: 'shroom', star: 3, secs: 200, live: 10, hits: 1 }));
    ok((await bits()) === 1, 'u<0.6（live 很小）不算');
    await hunt(p, fakeRes({ rk: 'grass', mk: 'shroom', star: 1, secs: 90, live: 80, hits: 0 }));
    ok(!(await nwOf(p, 'side')).done.sx1, 'sx1：跳跳菇 ★1（不攻擊、也不到 ★3）不算');
    await hunt(p, fakeRes({ rk: 'forest', mk: 'wolf', star: 3, secs: 150, live: 140, hits: 0 }));
    ok((await nwOf(p, 'side')).done.sx1 === 1, 'sx1：有攻擊的星、0 次被打到 → 完成');
    await hunt(p, fakeRes({ rk: 'forest', mk: 'coo', star: 3, secs: 80, live: 70, hits: 2, accuracy: 1 }));
    const s2 = await nwOf(p, 'side');
    ok(s2.done.sx3 === 1 && s2.done.sx2 === 1, 'sx3（全對）、sx2（比自己最快還快 90 → 80）完成');
    await dismissGifts(p);
    await p.click('[data-act="bagq"]'); await p.waitForSelector('#nw-quests'); await p.click('[data-fcat="weekly"]'); await p.waitForTimeout(200);
    ok((await p.$$('#nw-quests [data-wk]')).length === 3, '每週分類：3 張');
    await p.click('[data-fcat="side"]'); await p.waitForTimeout(300);
    const st = await p.textContent('#nw-quests [data-fbody]');
    ok(st.includes('📦 收集') && st.includes('🧭 探索') && !st.includes('🎯 挑戰'), '支線分類：分組（挑戰組三個都做完了，不再列）');
    await p.click('[data-fcat="done"]'); await p.waitForTimeout(200);
    ok((await p.textContent('#nw-quests [data-fbody]')).includes('🗂 支線'), '做完的支線收到「完成了」');
    await p.screenshot({ path: OUT + '/nw34-quest-side-desktop.png', fullPage: false });
    await p.close(); }

  /* ── 5. 每週 ── */
  { const p = await open(b, { nw: Object.assign({}, BASE, { quest: { done: [...OLD, '2-1', '2-2', '2-8', '3-2'] }, zone: { grass: 5, forest: 5 }, fastMk: { 'wolf:5': 200 }, dex: { coo: 3, frog: 3, shroom: 3, wolf: 4 }, questV: 1 }) });
    await dismissGifts(p);
    await hunt(p, fakeRes({ secs: 80, live: 70 }));
    const a = await nwOf(p, 'side');
    ok(a.wq.split(',').length === 3 && a.wk > 0, '每週：抽了 3 張 ' + a.wq);
    const ids = a.wq.split(',');
    // 把這週三張都做完（直接餵事件）
    const fin = await p.evaluate(() => {
      const S = window.__NWG.nw.side; const out = [];
      for (let i = 0; i < 40; i++) {
        window.__NWG.sideEv('run', { rk: 'forest', mk: ['coo', 'frog', 'shroom', 'wolf'][i % 4], star: 3, win: true, flow: i % 2 ? 'guard' : 'vine', accuracy: 1, hits: 0, secs: 50, prevBest: 99, weapon: ['staff', 'bow', 'dagger', 'crossbow'][i % 4] });
        window.__NWG.sideEv('buy', { c: 'gray' }); window.__NWG.sideEv('up', { p: 1 }); window.__NWG.sideEv('elite', { win: true });
      }
      return { wd: S.wd, wb: S.wb };
    });
    ok(fin.wd === 7 && fin.wb === 1, '三張都做完：wd=7、加碼領過 ' + JSON.stringify(fin));
    const g1 = await p.evaluate(() => JSON.stringify(window.__NWG.nw.mats));
    await p.evaluate(() => { for (let i = 0; i < 5; i++) window.__NWG.sideEv('run', { win: true, rk: 'grass', mk: 'coo', star: 3 }); });
    ok((await p.evaluate(() => JSON.stringify(window.__NWG.nw.mats))) === g1, '加碼綠材料只給一次、做完的不再給');
    await p.close();
    const q = await open(b, { nw: Object.assign({}, BASE, { quest: { done: [...OLD, '2-1', '2-2', '2-8', '3-2'] }, zone: { grass: 5, forest: 5 }, fastMk: { 'wolf:5': 200 }, dex: { coo: 3, frog: 3, shroom: 3, wolf: 4 }, questV: 1, side: { done: {}, p: { sh3: 1 }, wk: 1, wq: 'w1,w2,w3', wp: { w1: 2, w2: 1 }, wd: 1, wb: 0 } }) });
    await q.evaluate(() => window.__NWG.sideEv('tp'));
    const r = await nwOf(q, 'side');
    ok(r.wk > 1 && r.wd === 0 && r.wb === 0 && r.wp.w1 === 0 && r.wp.w2 === 0 && 'w1' in r.wp, '跨週：重抽、wp 各鍵歸 0（鍵還在）、wd=0、wb=0 ' + JSON.stringify(r));
    ok(r.p.sh3 === 1, '一次性支線的進度不會被週換掉');
    await q.close(); }

  /* ── 6. 存檔合法性（Firestore 不收 undefined、陣列裡的陣列）── */
  { const p = await open(b, { nw: Object.assign({}, BASE, { quest: { done: OLD }, zone: { grass: 5, forest: 5 }, fastMk: { 'wolf:5': 200 } }) });
    await p.evaluate(() => { for (let i = 0; i < 10; i++) window.__NWG.sideEv('run', { rk: 'forest', mk: 'coo', star: 3, win: true, flow: 'vine', accuracy: 1, hits: 0, secs: 70, prevBest: 90, weapon: 'dagger' }); window.__NWG.checkQuests(); });
    const bad = await p.evaluate(() => {
      const probs = []; const walk = (o, path) => { if (o === undefined) probs.push(path + ' undefined'); else if (Array.isArray(o)) o.forEach((x, i) => { if (Array.isArray(x)) probs.push(path + ' 陣列裡的陣列'); walk(x, path + '[' + i + ']'); }); else if (o && typeof o === 'object') Object.keys(o).forEach(k => walk(o[k], path + '.' + k)); else if (typeof o === 'number' && !Number.isFinite(o)) probs.push(path + ' 非有限數字'); };
      walk(JSON.parse(JSON.stringify(window.__NWG.nw)), 'nw'); const raw = window.__NWG.nw; const walk2 = (o, path) => { if (o && typeof o === 'object') Object.keys(o).forEach(k => { if (o[k] === undefined) probs.push(path + '.' + k + ' undefined'); walk2(o[k], path + '.' + k); }); }; walk2(raw, 'nw'); return probs; });
    ok(bad.length === 0, '整份存檔沒有 undefined／陣列裡的陣列 ' + bad.slice(0, 3).join('|'));
    await p.close(); }

  /* ── 7. 老師信 quest ── */
  { const T = Date.now(), mail = (id, items) => ['mg_mail/' + id, { aud: ['id:' + ID], title: '信 ' + id, body: '', items, from: '老師', sendAt: T - 1000, expireAt: 0, t: T - 1000, src: 'manual' }];
    const p = await open(b, { nw: Object.assign({}, BASE, { quest: { done: OLD }, questV: 1 }), docs: Object.fromEntries([mail('q1', [{ type: 'quest', key: '3-3' }]), mail('q2', [{ type: 'quest', key: '3-3' }, { type: 'quest', key: 'sc1' }])]) });
    await p.evaluate(() => window.__NWV.teleport('mail')); await p.waitForTimeout(250); await p.click('.vb[data-bld="mail"]'); await p.waitForSelector('#nw-mail'); await p.waitForTimeout(400);
    ok((await p.textContent('#nw-mail')).includes('補發任務：三格穿上綠色以上的裝備'), '信上的標籤：📌 補發任務');
    const h0 = await p.evaluate(() => window.__NWG.nw.hr * 10000 + window.__NWG.nw.hrExp);
    await p.click('#nw-mail [data-all]'); await p.waitForSelector('#nw-gift'); await dismissGifts(p);
    const d = await nwOf(p, 'quest'), s = await nwOf(p, 'side');
    ok(d.done.includes('3-3') && s.done.sc1 === 1, '信 quest:3-3 → 完成；sc1（支線）也標完成');
    const h1 = await p.evaluate(() => window.__NWG.nw.hr * 10000 + window.__NWG.nw.hrExp);
    ok(h1 - h0 === 60, '3-3 的獎勵（經驗 +60）只給一次，第二封信裡的 3-3 不重給（' + (h1 - h0) + '）');
    await p.close(); }

  /* ── 8. 390 寬：任務面板不橫向捲 ── */
  { const p = await open(b, { vp: { width: 390, height: 800 }, nw: Object.assign({}, BASE, { quest: { done: [...OLD, '2-1', '2-2', '2-8', '3-2'] }, zone: { grass: 5, forest: 5 }, fastMk: { 'wolf:5': 200 }, questV: 1 }) });
    await p.evaluate(() => { document.querySelector('[data-act="bagq"]') && document.querySelector('[data-act="bagq"]').click(); });
    await p.waitForSelector('#nw-quests [data-fbody]'); await p.waitForTimeout(300);
    const fits = () => p.evaluate(() => [document.querySelector('.nwf'), document.querySelector('.nwf-body')].every(s => s.scrollWidth <= s.clientWidth + 1));
    ok(await fits(), '390 寬：主線頁不橫向捲出');
    await p.screenshot({ path: OUT + '/nw34-quest-main-390.png' });
    await p.click('[data-fcat="side"]'); await p.waitForTimeout(300);
    ok(await noOverflow(p) && await fits(), '390 寬：支線頁不橫向捲出');
    await p.screenshot({ path: OUT + '/nw34-quest-side-390.png' });
    await p.close(); }

  await b.close();
  console.log(fails ? 'FAIL ' + fails : 'FAIL 0（全部通過）'); process.exit(fails ? 1 : 0);
})();
