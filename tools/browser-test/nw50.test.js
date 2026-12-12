/* 第 3b 段（珊瑚海岸、熔岩火山）先做好不開放：沒開 3b 看不到；localhost 用 __NW_STAGES__ 開了才有分頁、打得到、材料圖鑑都記得到。 */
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
    if (o.block && u.includes(o.block)) return r.abort();   // 模擬某個檔讀不到（題庫載入失敗）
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


const fakeRes = (o = {}) => {
  const q = o.q || Array.from({ length: 12 }, () => [2, 5, 2400, 2]);
  const cor = q.reduce((a, x) => a + x[3], 0), act = Math.round(q.reduce((a, x) => a + x[2], 0)) / 1000;
  return Object.assign({ rk: 'grass', mk: 'coo', star: 1, lv: 1, qb: '6:0', result: 'win', secs: 80, accuracy: 0.96, answered: q.length, ans: q.length, cor, typ: cor + 1, keys: q.reduce((a, x) => a + x[1], 0), nokey: 0, act, cpm: Math.round(cor / act * 600) / 10,
    dodgeOk: 0, dodgeAll: 0, defOk: 0, defAll: 0, maxCombo: 5, flags: { fast: 0, paste: 0, wrong: 1 }, tier: 'B', weapon: 'dagger', wk: 'dagger', atk: 105, pw: 40, valid: true, lvAcc: true, q,
    live: 70, idle: 10, frac: 1, fEff: 1, flow: 'normal', guards: 0, vines: 0, dodgeReal: 0, react: [] }, o.over || {});
};
const hunt = (p, id, over) => { const [rk, mk, star] = id.split(':'); return p.evaluate(r => { r.t0 = Date.now(); return JSON.parse(JSON.stringify(window.__NWG.finishHunt(r))); }, fakeRes({ over: Object.assign({ rk, mk, star: +star }, over || {}) })); };
const toBoard = async p => {
  if (await p.$('#nwbd-board')) await p.click('[data-act="hub"]');
  await p.waitForSelector('.vb[data-bld="board"]'); await p.click('.vb[data-bld="board"]'); await p.waitForSelector('#nwbd-board'); await p.waitForTimeout(150);
};
const cardsOf = p => p.$$eval('.qs[data-q]:not(.lock)', els => els.map(e => ({ id: e.dataset.q, role: (e.querySelector('.qs-role') || {}).textContent || '', tag: ((e.parentElement.querySelector('.qs-goal') || {}).textContent || ''), isNew: e.parentElement.classList.contains('new'), tagNew: ((e.parentElement.querySelector('.qs-newtag') || {}).textContent || '') })));
const sumB = bs => Object.fromEntries(Object.entries(bs || {}).map(([k, v]) => [k, ['a', 'b', 'c', 'd', 'e'].map(x => v.slots[x].id).filter(Boolean)]));
(async () => {
  const b = await chromium.launch();
  const Q = ['1-0', '1-0a', '1-1', '1-1u', '1-2', '1-2u'], NW = { zone: { grass: 5, forest: 5 }, quest: { done: Q }, dex: { coo: 1, frog: 1, shroom: 1, wolf: 1 } };
  /* 正式站的樣子（沒有 3b）：森林 ★5 打完也只有草原、森林；圖鑑 4 隻；沒有新材料 */
  let p = await open(b, { rot: true, nw: NW }); await toBoard(p);
  ok(await p.$$eval('[data-rgn]', e => e.map(x => x.dataset.rgn).join()) === 'grass,forest', '沒開 3b：只有草原、森林的分頁');
  ok(await p.evaluate(() => !('ink' in window.__NWG.nw.dex) && !window.__NWG.nw.boards.coast), '沒開 3b：沒有海岸的板');
  await p.click('[data-act="hub"]'); await p.keyboard.press('b'); await p.waitForSelector('#nw-bag');
  if (await p.$('#nw-intro [data-next]')) await p.click('#nw-intro [data-next]');
  await p.click('#nw-bag [data-bag-tab="dex"]'); await p.waitForTimeout(300);
  const dexN = await p.$$eval('#nw-bag [data-sprite^="monster:"]', e => e.map(x => x.dataset.sprite.split(':')[1]));
  ok(dexN.join() === 'coo,frog,shroom,wolf', '沒開 3b：背包圖鑑只有原本 4 隻 ' + dexN.join());
  ok(p.errs.length === 0, '沒有錯誤 ' + p.errs.join('|')); await p.close();

  /* 開了 3b（localhost 覆寫）：森林 ★5 打完，海岸、火山都開 */
  p = await open(b, { rot: true, stages: ['1', '2b', '3s', '3b'], nw: NW }); await toBoard(p);
  ok(await p.$$eval('[data-rgn]', e => e.map(x => x.dataset.rgn).join()) === 'grass,forest,coast,volcano', '開了 3b：四個分頁（海岸、火山在後面）');
  await p.click('[data-rgn="coast"]'); await p.waitForTimeout(400);
  const cs = await cardsOf(p);
  ok(cs.length > 0 && cs.every(c => c.id.startsWith('coast:')), '海岸的板只有海岸的單子：' + cs.map(c => c.id).join());
  const r = await hunt(p, 'coast:ink:1');
  const nw = await p.evaluate(() => JSON.parse(JSON.stringify({ dex: window.__NWG.nw.dex, mats: window.__NWG.nw.mats, zone: window.__NWG.nw.zone })));
  ok(nw.dex.ink >= 1 && (nw.mats.ink_scale || 0) > 0 && nw.zone.coast === 1, `海岸打贏墨鱗龍 ★1：圖鑑、材料、區域進度 ${JSON.stringify({ dex: nw.dex.ink, mat: nw.mats.ink_scale, z: nw.zone.coast })}`);
  ok(p.errs.length === 0, '沒有錯誤 ' + p.errs.join('|')); await p.close();

  /* 真的開打一場火山（全部列出的舊委託板比較好點）：背景、魔物出現，打一題扣血 */
  p = await open(b, { rot: false, stages: ['1', '2b', '3s', '3b'], nw: NW });
  await p.click('.vb[data-bld="board"]'); await p.waitForSelector('#nwbd-board');
  const card = await p.$('.qs[data-q="volcano:lava:1"]');
  ok(!!card, '舊委託板列出熔岩龜 ★1');
  if (card) {
    await card.click(); await p.click('[data-go]'); await p.waitForSelector('[data-view="room"]');
    await p.click('[data-act="startroom"]'); await p.waitForSelector('#nwb-root'); await p.waitForTimeout(400);
    const w0 = await p.$eval('#nwb-mhp', e => parseFloat(e.style.width));
    /* 標點魔物：題目出自 nw_punct 題庫、每題都有標點；整句（含標點，跟詠唱題一樣直接輸入全形標點）打對才扣血 */
    const puncts = await p.evaluate(async () => (await (await fetch('assets/banks/nw_punct.json')).json())['題目'].map(x => x.t));
    const q = await p.$$eval('#nwb-q .zy-han', els => els.map(e => e.textContent).join(''));
    ok(puncts.includes(q) && /[，。！？、；：]/.test(q), `熔岩龜題目「${q}」出自標點題庫、含標點`);
    await p.fill('#nwb-in', q); await p.waitForTimeout(480);
    ok(await p.$$eval('#nwb-q .zy', els => els.length > 0 && els.every(e => e.classList.contains('st-correct'))), '整句含標點打完，每一格都是對的');
    await p.press('#nwb-in', 'Enter'); await p.waitForTimeout(200);
    const w1 = await p.$eval('#nwb-mhp', e => parseFloat(e.style.width));
    ok(w1 < w0, `打對一題，熔岩龜扣血 ${w0}% → ${w1}%`);
    const seenQ = new Set([q]);
    for (let i = 0; i < 4; i++) {   // 多打幾題：每題都出自標點題庫，而且不是同一句一直重複
      const qi = await p.$$eval('#nwb-q .zy-han', els => els.map(e => e.textContent).join('')); seenQ.add(qi);
      ok(puncts.includes(qi), `熔岩龜再一題「${qi}」出自標點題庫`);
      await p.fill('#nwb-in', qi); await p.waitForTimeout(480); await p.press('#nwb-in', 'Enter'); await p.waitForTimeout(300);
    }
    ok(seenQ.size >= 4, `5 題裡至少 4 句不一樣（${seenQ.size}）`);
    ok(/熔岩龜/.test(await p.textContent('#nwb-root')), '戰鬥畫面寫著熔岩龜');
    await p.screenshot({ path: path.join(OUT, 'nw50-volcano.png') });
  }
  /* 墨鱗龍噴墨：出招時題目蓋住一半（左或右），幾秒後恢復 */
  p = await open(b, { rot: false, stages: ['1', '2b', '3s', '3b'], nw: NW });
  await p.click('.vb[data-bld="board"]'); await p.waitForSelector('#nwbd-board');
  await p.evaluate(() => { window.__NW_ATTACKS__ = ['single', 'slam']; });
  const ink = await p.$('.qs[data-q="coast:ink:1"]'); ok(!!ink, '舊委託板列出墨鱗龍 ★1');
  if (ink) {
    await ink.click(); await p.click('[data-go]'); await p.waitForSelector('[data-view="room"]'); await p.click('[data-act="startroom"]'); await p.waitForSelector('#nwb-root');
    /* 成語魔物：題目出自 nw_idiom 題庫（而不是詞語池）；題庫載入失敗退回詞語池由 tools/unit/core-idiom.test.mjs 驗 */
    const idioms = await p.evaluate(async () => (await (await fetch('assets/banks/nw_idiom.json')).json())['題目'].map(q => q.t));
    for (let i = 0; i < 6; i++) {
      const qt = await p.$$eval('#nwb-q .zy-han', els => els.map(e => e.textContent).join(''));
      ok(idioms.includes(qt), `墨鱗龍第 ${i + 1} 題「${qt}」出自成語題庫`);
      await p.fill('#nwb-in', qt); await p.waitForTimeout(480); await p.press('#nwb-in', 'Enter'); await p.waitForTimeout(350);
    }
    let seen = false; for (let i = 0; i < 80 && !seen; i++) { seen = await p.evaluate(() => /nwb2-ink[LR]/.test((document.getElementById('nwb-q') || {}).className || '') || !!document.querySelector('.nwb2-inkL,.nwb2-inkR')); if (!seen) await p.waitForTimeout(500); }
    ok(seen, '墨鱗龍出招後，題目被蓋住一半（nwb2-inkL／inkR）');
    ok(await p.evaluate(() => !!(window.__NWB && window.__NWB.S)), '戰鬥還在跑（沒壞）');
  }
  /* 熔岩龜閉殼：殼閉著時沒全對打不進去、全對照樣扣血 */
  p = await open(b, { rot: false, stages: ['1', '2b', '3s', '3b'], nw: NW });
  await p.click('.vb[data-bld="board"]'); await p.waitForSelector('#nwbd-board');
  const sh = await p.$('.qs[data-q="volcano:lava:1"]');
  if (sh) {
    await sh.click(); await p.click('[data-go]'); await p.waitForSelector('[data-view="room"]'); await p.click('[data-act="startroom"]'); await p.waitForSelector('#nwb-root'); await p.waitForTimeout(500);
    await p.evaluate(() => { window.__NWB.S.shellUntil = performance.now() / 1000 + 600; });
    const hp = () => p.$eval('#nwb-mhp', e => parseFloat(e.style.width));
    const h0 = await hp(); const qs = await p.$$eval('#nwb-q .zy-han', els => els.map(e => e.textContent));
    const bad = qs.map((c, i) => (i === qs.length - 1 ? '的' === c ? '了' : '的' : c)).join('');   // 最後一個字故意打錯
    await p.fill('#nwb-in', bad); await p.waitForTimeout(480); await p.press('#nwb-in', 'Enter'); await p.waitForTimeout(250);
    const h1 = await hp(); ok(h1 === h0, `閉殼時沒全對：熔岩龜沒扣血（${h0}% → ${h1}%）`);
    const q2 = await p.$$eval('#nwb-q .zy-han', els => els.map(e => e.textContent).join(''));
    await p.fill('#nwb-in', q2); await p.waitForTimeout(480); await p.press('#nwb-in', 'Enter'); await p.waitForTimeout(250);
    const h2 = await hp(); ok(h2 < h1, `閉殼時全對：照樣扣血（${h1}% → ${h2}%）`);
    await p.evaluate(() => { window.__NWB.S.shellUntil = 0; });   // 對照：殼沒閉時同樣的「錯一個字」會扣血（確認上面沒扣血是因為閉殼，不是別的原因）
    const q3 = await p.$$eval('#nwb-q .zy-han', els => els.map(e => e.textContent)); const bad3 = q3.map((c, i) => (i === q3.length - 1 ? (c === '的' ? '了' : '的') : c)).join('');
    await p.fill('#nwb-in', bad3); await p.waitForTimeout(480); await p.press('#nwb-in', 'Enter'); await p.waitForTimeout(250);
    const h3 = await hp(); ok(h3 < h2, `殼沒閉：錯一個字還是扣血（${h2}% → ${h3}%）`);
  }
  /* 英文魔物（機械蟹、海盜章魚）：題目出自 nw_english、一個字母一格、沒有注音；打大寫也算對 */
  const enBank = async pg => pg.evaluate(async () => (await (await fetch('assets/banks/nw_english.json')).json())['題目'].map(x => x.t));
  const qText = pg => pg.$$eval('#nwb-q .zy-han', els => els.map(e => e.textContent).join(''));
  /* 機械蟹護盾：盾長出來後，沒全對盾不破、連續 3 題全對才破；盾在時打不到血，破了照樣扣血 */
  p = await open(b, { rot: false, stages: ['1', '2b', '3s', '3b'], nw: NW });
  await p.click('.vb[data-bld="board"]'); await p.waitForSelector('#nwbd-board');
  const cr = await p.$('.qs[data-q="volcano:crab:1"]');
  if (cr) {
    await cr.click();
    await p.waitForTimeout(200); const inf = await p.textContent('#nwbd-info'); ok(/打：英文/.test(inf), '委託板寫著機械蟹「打：英文」：' + (inf.match(/打：\S+/) || [''])[0]);
    await p.click('[data-go]'); await p.waitForSelector('[data-view="room"]'); await p.click('[data-act="startroom"]'); await p.waitForSelector('#nwb-root'); await p.waitForTimeout(500);
    const words = await enBank(p);
    ok(await p.$eval('#nwb-q', e => e.dataset.mode === 'english' && !e.querySelector('.zy-bpmf') && !!e.dataset.mean), '機械蟹：英文模式、題目沒有注音、下面有中文意思');
    ok(await p.$('.nwb-en-warn') !== null, '一開打就大字提示「這隻要打英文！按 Shift 切換」：' + await p.$eval('.nwb-en-warn', e => e.textContent).catch(() => '沒有')); await p.screenshot({ path: path.join(OUT, 'nw50-crab-warn.png') });
    await p.waitForTimeout(3100); await p.evaluate(() => document.getElementById('nwb-in').dispatchEvent(new CompositionEvent('compositionstart'))); await p.waitForTimeout(150);
    ok(await p.$('.nwb-en-warn') !== null, '輸入框開始注音組字：再大字提示一次');
    await p.evaluate(() => document.getElementById('nwb-in').dispatchEvent(new CompositionEvent('compositionend')));
    for (let i = 0; i < 3; i++) {
      const t = await qText(p); ok(words.includes(t) && t.length <= 3, `機械蟹 ★1 第 ${i + 1} 題「${t}」出自英文題庫（字母或三字母單字）`);
      await p.fill('#nwb-in', t.toUpperCase()); await p.waitForTimeout(480); await p.press('#nwb-in', 'Enter'); await p.waitForTimeout(250);
    }
    await p.evaluate(() => { window.__NWB.S.shield = 3; });
    const hp = () => p.$eval('#nwb-mhp', e => parseFloat(e.style.width)), shield = () => p.evaluate(() => window.__NWB.S.shield);
    const answer = async bad => { for (let k = 0; bad && k < 20 && (await qText(p)).length < 3; k++) { await p.press('#nwb-in', 'Escape'); await p.waitForTimeout(60); }   // 單一字母錯一個＝整題錯，會被當亂打（不經過護盾），所以錯的那題換到三字母以上
      const q = [...await qText(p)]; const t = q.map((c, i) => (bad && i === q.length - 1 ? (c === 'x' ? 'y' : 'x') : c)).join(''); await p.fill('#nwb-in', t); await p.waitForTimeout(480); await p.press('#nwb-in', 'Enter'); await p.waitForTimeout(250); };
    const h0 = await hp(); await answer(false); await answer(false);
    ok((await shield()) === 1 && (await hp()) === h0, `盾在：連續 2 題全對，盾剩 1 層、沒扣血`);
    await answer(true); ok((await shield()) === 3 && (await hp()) === h0, '第 3 題錯一個字母：盾長回 3 層、沒扣血');
    await answer(false); await answer(false); await answer(false);
    ok((await shield()) === 0 && (await hp()) === h0, '再連續 3 題全對：盾破了（破盾那題不扣血）');
    const t1 = await qText(p); ok(t1.split(' ').every(w => words.includes(w)), `盾破後的題目「${t1}」也出自英文題庫（匕首連環斬是三個短單字）`);
    await p.fill('#nwb-in', t1.toUpperCase()); await p.waitForTimeout(480);
    ok(await p.$$eval('#nwb-q .zy', els => els.length > 0 && els.every(e => e.classList.contains('st-correct'))), '打大寫：每一格都算對（大小寫不分）');
    await p.press('#nwb-in', 'Enter'); await p.waitForTimeout(250); ok((await hp()) < h0, '盾破了以後：打大寫也扣血');
    ok(p.errs.length === 0, '沒有錯誤 ' + p.errs.join('|')); await p.close();
  }
  /* 海盜章魚：一次出兩個短的英文單字（中間一個空白），兩個都打完才算一下；打大寫也算對 */
  p = await open(b, { rot: false, stages: ['1', '2b', '3s', '3b'], nw: NW });
  await p.click('.vb[data-bld="board"]'); await p.waitForSelector('#nwbd-board');
  const oc = await p.$('.qs[data-q="coast:octo:1"]');
  if (oc) {
    await oc.click(); await p.click('[data-go]'); await p.waitForSelector('[data-view="room"]'); await p.click('[data-act="startroom"]'); await p.waitForSelector('#nwb-root'); await p.waitForTimeout(500);
    const words = await enBank(p);
    ok(await p.evaluate(() => window.__NWB.S.q.sp === 'octo'), '章魚的題目標著 octo'); await p.waitForTimeout(2600); await p.fill('#nwb-in', 'ol'); await p.screenshot({ path: path.join(OUT, 'nw50-octo.png') }); await p.fill('#nwb-in', '');
    const hp = () => p.$eval('#nwb-mhp', e => parseFloat(e.style.width));
    for (let i = 0; i < 3; i++) {
      const h0 = await hp(), q = await qText(p), ws = q.split(' ');
      ok(ws.length === 2 && ws[0] !== ws[1] && ws.every(w => words.includes(w) && w.length >= 3 && w.length <= 5), `章魚第 ${i + 1} 題「${q}」是兩個英文短單字`);
      await p.fill('#nwb-in', i === 1 ? q.toUpperCase() : q); await p.waitForTimeout(480); await p.press('#nwb-in', 'Enter'); await p.waitForTimeout(250);
      ok((await hp()) < h0, `兩個一起打對${i === 1 ? '（打大寫）' : ''}：章魚扣血`);
    }
    ok(p.errs.length === 0, '沒有錯誤 ' + p.errs.join('|')); await p.close();
  }
  /* 英文題庫讀不到：機械蟹退回一般詞語（中文、有注音），不會卡住，也不會跳出切英文的提示 */
  p = await open(b, { rot: false, stages: ['1', '2b', '3s', '3b'], nw: NW, block: 'nw_english.json' });
  await p.click('.vb[data-bld="board"]'); await p.waitForSelector('#nwbd-board');
  const cr2 = await p.$('.qs[data-q="volcano:crab:1"]');
  if (cr2) {
    await cr2.click(); await p.click('[data-go]'); await p.waitForSelector('[data-view="room"]'); await p.click('[data-act="startroom"]'); await p.waitForSelector('#nwb-root'); await p.waitForTimeout(500);
    const t = await qText(p);
    ok(await p.$eval('#nwb-q', e => e.dataset.mode === 'hanzi') && /[一-鿿]/.test(t) && !(await p.$('.nwb-en-warn')), `英文題庫讀不到：機械蟹改打詞語「${t}」、沒有英文提示`);
    const h0 = await p.$eval('#nwb-mhp', e => parseFloat(e.style.width));
    await p.fill('#nwb-in', t); await p.waitForTimeout(480); await p.press('#nwb-in', 'Enter'); await p.waitForTimeout(250);
    ok((await p.$eval('#nwb-mhp', e => parseFloat(e.style.width))) < h0, '退回詞語也打得動');
    await p.close();
  }
  /* 星圖台（第 5 段）：開了第 5 段、HR 夠，村莊的星圖台點得進去；點亮起點旁的星會寫進 nw.starLit；重新整理後仍在；沒開第 5 段就是施工中 */
  p = await open(b, { rot: false, stages: ['1', '2b', '3s', '5'], nw: Object.assign({}, NW, { hr: 14, stars: 3, unl: { rooms: 2, star: 2 } }) });
  await p.waitForSelector('.vb[data-bld="star"]');
  ok(!(await p.$eval('.vb[data-bld="star"]', e => e.textContent.includes('施工中'))), '開了第 5 段：星圖台不是施工中');
  await p.evaluate(() => window.__NWV.teleport('star')); await p.waitForTimeout(300);
  for (let i = 0; i < 6 && await p.$('#nw-unlock, #nw-gift, #nw-intro'); i++) { await p.evaluate(() => { const bt = document.querySelector('#nw-unlock button, #nw-gift [data-ok], #nw-intro button'); if (bt) bt.click(); }); await p.waitForTimeout(250); }
  await p.click('.vb[data-bld="star"]'); await p.waitForTimeout(600);
  for (let i = 0; i < 8 && !(await p.$('#nw-star')); i++) { await p.evaluate(() => { const bt = document.querySelector('#nw-unlock button, #nw-gift [data-ok], #nw-intro button, #nw-tour button'); if (bt) bt.click(); }); await p.waitForTimeout(300); }
  await p.waitForSelector('#nw-star', { timeout: 8000 }); ok(true, '星圖台視窗開得起來');
  const can = await p.$('.sm-star.can'); ok(!!can, '起點旁有「可以點」的星');
  if (can) { await can.click(); await p.waitForTimeout(400); }
  ok(await p.evaluate(() => (window.__NWG.nw.starLit || []).length) === 1, '點亮 1 顆：nw.starLit 有 1 個 id');
  await p.keyboard.press('Escape'); await p.waitForTimeout(300); ok(!(await p.$('#nw-star')), 'Esc 關得掉');
  /* 星圖效果：沒點亮＝獎勵一模一樣；點亮 loot1＋loot2（各字元 +5%）後，同一場打贏的字元變多、經驗不變 */
  const fake = { rk: 'grass', mk: 'coo', star: 1, lv: 1, qb: '6:0', result: 'win', secs: 80, accuracy: 0.96, answered: 12, ans: 12, cor: 24, typ: 25, keys: 60, nokey: 0, act: 28.8, cpm: 50, dodgeOk: 0, dodgeAll: 0, defOk: 0, defAll: 0, maxCombo: 5, flags: { fast: 0, paste: 0, wrong: 1 }, tier: 'B', weapon: 'dagger', wk: 'dagger', atk: 105, pw: 40, valid: true, lvAcc: true, q: Array.from({ length: 12 }, () => [2, 5, 2400, 2]), live: 70, idle: 10, frac: 1, fEff: 1, flow: 'normal', guards: 0, vines: 0, dodgeReal: 0, react: [] };
  const rewardWith = async lit => { const pp = await open(b, { rot: false, stages: ['1', '2b', '3s', '5'], nw: Object.assign({}, NW, { hr: 14, stars: 9, starLit: lit }) }); const r = await pp.evaluate(x => { x.t0 = Date.now(); const s = window.__NWG.finishHunt(x); return { exp: s.exp, coins: s.coins, lit: window.__NWG.nw.starLit.length }; }, fake); await pp.close(); return r; };
  const r0 = await rewardWith([]), r1 = await rewardWith(['loot1', 'loot2']);
  ok(r1.lit === 2, '連得上的兩顆星留在存檔裡：' + r1.lit + ' 顆');
  console.log('  獎勵 沒點亮', JSON.stringify(r0), '點亮', JSON.stringify(r1));
  ok(r1.coins > r0.coins && r1.exp === r0.exp, `點亮之後字元變多（${r0.coins} → ${r1.coins}）、經驗不變`);
  /* 英文魔物（機械蟹）的場次不做可疑標記、不進進步榜速度；中文魔物照舊會標 */
  { const pp = await open(b, { rot: false, stages: ['1', '2b', '3s', '3b'], nw: Object.assign({}, NW, { hr: 14 }) });
    const fastKeys = Object.assign({}, fake, { keys: 5, cor: 40, qb: '6:0', q: Array.from({ length: 12 }, () => [2, 1, 300, 2]), cpm: 400 });
    const run = (rk, mk) => pp.evaluate(x => { x.t0 = Date.now(); const s = window.__NWG.finishHunt(x); return { sus: s.sus || [], hist: Object.values(window.__NWG.nw.cpmHist || {}).flat().length }; }, Object.assign({}, fastKeys, { rk, mk, star: 1 }));
    const en = await run('volcano', 'crab'), zh = await run('grass', 'coo');
    ok(en.sus.length === 0 && en.hist === 0, '英文魔物：沒有可疑標記、cpmHist 沒有新增 ' + JSON.stringify(en));
    ok(zh.sus.length > 0, '對照：中文魔物同樣的「按鍵太少又太快」會標 ' + JSON.stringify(zh));
    await pp.close(); }
  ok(p.errs.length === 0, '沒有錯誤 ' + p.errs.join('|'));
  await b.close();
  console.log(fails ? `\n${fails} 項失敗` : "\n全部通過"); process.exit(fails ? 1 : 0);
})();
