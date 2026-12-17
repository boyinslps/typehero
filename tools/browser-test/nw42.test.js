/* 存檔刪鍵 diff（nw42；架構重建 F2 工作包）。svc/save.js 在 push 時把「上次確定在雲端、現在從 nw 消失」的鍵改送 deleteField()，
   所以：材料打造用光（delete nw.mats.x）、活動紀錄 30 天清除（delete nw.ev.X）存檔後，雲端文件也沒有那個鍵，換電腦載入不會復活。
   旗標 SAVE_DELKEYS（config/flags.js）預設開；localhost 用 window.__NW_DELKEYS__ = false 關掉＝舊版純 merge，鍵會復活。
   這支兩邊都斷言，證明旗標確實有作用（nw36 的 B 系列釘的是同一批路徑，那邊預設開之後也已改成斷言「不復活」）。
   假 Firebase 的 merge／deleteField 語意跟 Firestore 相同（mock/fs.js）。 */
const { chromium } = require('playwright'); const fs = require('fs');
const path = require('path'); const M = path.join(__dirname, 'mock') + '/'; const OUT = process.argv[2] || require('os').tmpdir();
const css = require('./tw.js')(OUT);
const NOTICE_ID = /export const NOTICES = \[\s*\{ id: '([^']+)'/.exec(fs.readFileSync(path.join(__dirname, '../../data/notices.js'), 'utf8'))[1];
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const warn = m => console.log('⚠⚠ ' + m);
const ID = '五年級3班_5號', CLS = '五年級3班', DOC = 'mg_scores/' + ID, LKEY = 'mg_nw_' + ID;
const TODAY = Math.floor((Date.now() + 8 * 3600e3) / 86400e3);

/* 玩家存檔：每個 nw 主要欄位都有值（gear／eq／mats／items／zone／dex／quest／side／elite／shop／unlV…）。
   board 不放：開著 __BOARD_ROT__ 進村時遊戲自己會排出來。 */
const RICH = () => ({
  v: 1, savedAt: 5, look: { style: 1, hair: 2, skin: 1 }, starter: 'dagger', hunts: 12, hr: 5, hrExp: 30, stars: 2, coins: 500, title: '', titleParts: [],
  mats: { coo_feather: 6, shroom_cap: 3, frog_slime: 2, coo_down: 4 }, items: { potion: 2, renameCard: 1 },
  bp: ['bp_coo_hat', 'bp_flame_dagger', 'bp_cloth_hat', 'bp_cloth_vest', 'bp_cloth_gloves', 'bp_cloth_shoes'],
  zone: { grass: 5, forest: 2 }, dex: { coo: 3, frog: 2, shroom: 1, wolf: 1 }, fastest: { 'grass:3': 120 }, fastMk: { 'coo:3': 118 },
  quest: { done: ['1-0', '1-0a', '1-1', '1-2', '1-3', '1-4', '1-5', '1-6'] }, questV: 1, words: ['novice'],
  tut: { dodge: 1, defend: 1, attack: 1 }, tm: { m_dodge: 1, m_defend: 1, m_attack: 1, m_school: 1 }, intro: { hub: 1, notice: 1, forge: 1, storage: 1, shop: 1 },
  seenNotice: NOTICE_ID, nameSet: 1, nameNote: 1, fb: { coo: 1, frog: 1, shroom: 1 },
  gearV: 1, gear: [{ id: 'g1', k: 'w_dagger', c: 'gray', p: 0, s: 1, t: 1 }, { id: 'g2', k: 'cloth_hat', c: 'green', p: 2, t: 2 }], eq: { weapon: 'g1', helm: 'g2', armor: null, gloves: null, boots: null },
  forge: { made: 1, ups: 2, top: 2, gift: 0 }, shop: { day: TODAY, buy: { coo_feather: 2 }, spent: 80, n: 2 },
  side: { done: { sc1: 1 }, p: { sc2: 3 }, wk: 0, wq: '', wp: {}, wd: 0, wb: 0 }, elite: { d: 0, on: 0, b: '', hm: 1, am: 1, s: 2, sm: 1, n: 0, wk: 0, wn: 0, won: 0, ent: 0 },
  unl: { storage: 2, forge: 2, shop: 2 }, unlV: 1, mail: { m_old: 1 }, evDone: [], seenEv: {}, esc: {}, bugLog: {}, bugsSent: 0
});
const seedFor = nw => ({ [DOC]: { className: CLS, seat: 5, name: '小明', bestLevel: 10, bestScore: 20, scoreVer: 2, plays: 9, tutorialDone: true, talentIntroDone: true, tier: 'B', balanceVer: 3, punctDone: true, nw } });

async function open(browser, o = {}) {
  const p = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  const errs = []; p.on('dialog', d => d.accept());
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  const { sha256Hex } = await import('../../nw-access.js');
  const hash = await sha256Hex('Test-Pass_9!x');
  await p.addInitScript(a => {
    window.__FS = a.s; window.__RULES = true; localStorage.clear(); localStorage.setItem('mg_nw_fast', '1');
    for (const [k, v] of Object.entries(a.ls || {})) localStorage.setItem(k, v);   // 「同一台電腦」：把上一次的本機存檔放回去
    if (a.delkeys !== undefined) window.__NW_DELKEYS__ = a.delkeys;   // 刪鍵 diff 旗標覆寫（config/flags.js SAVE_DELKEYS）
    window.__NW_CODE_HASH__ = a.hash; localStorage.setItem('mg_nw_code', a.hash); window.__NW_NOGIFT__ = true; window.__NW_NOINTRO__ = true;
    window.confetti = () => {}; window.html2canvas = async () => document.createElement('canvas');
    window.__NW_STAGES__ = ['1', '2b', '3s']; window.__BOARD_ROT__ = true; window.__NW_LVGATE__ = false; window.__NW_ELITE__ = true; window.__NW_SIDE__ = true;
    window.__NW_ATTACKS__ = []; window.__NW_LOOT__ = false;   /* 這支用打造路徑刪材料：掉落預設開（2026-12-14）時鐵匠鋪沒有打造分頁，要明寫關，測舊路徑 */
  }, { s: o.docs, hash, ls: o.ls || {}, delkeys: o.delkeys });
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
  await dismissGifts(p);
  return p;
}
const dismissGifts = async p => { for (let i = 0; i < 12; i++) { if (!(await p.$('#nw-gift'))) break; await p.evaluate(() => { const g = [...document.querySelectorAll('#nw-gift [data-ok]')].pop(); if (g) g.click(); }); await p.waitForTimeout(250); } };
const nwOf = p => p.evaluate(() => JSON.parse(JSON.stringify(window.__NWG.nw)));
const cloudNw = p => p.evaluate(d => JSON.parse(JSON.stringify((window.__FS[d] || {}).nw || null)), DOC);
/* 等雲端那份的 savedAt 追上本機（存檔有 800ms 延遲）。回傳是否追上 */
const syncWait = p => p.waitForFunction(d => { const c = (window.__FS[d] || {}).nw, n = window.__NWG.nw; return c && n && c.savedAt === n.savedAt && c.savedAt > 5; }, DOC, { timeout: 8000 }).then(() => true, () => false);
/* 把這個分頁「關掉」前帶走的東西：雲端文件、本機存檔 */
const carry = async p => ({ docs: { [DOC]: await p.evaluate(d => JSON.parse(JSON.stringify(window.__FS[d])), DOC) }, ls: { [LKEY]: await p.evaluate(k => localStorage.getItem(k), LKEY) } });
const fakeRes = (o = {}) => {
  const q = Array.from({ length: 12 }, () => [2, 5, 2400, 2]);
  const cor = q.reduce((a, x) => a + x[3], 0), act = Math.round(q.reduce((a, x) => a + x[2], 0)) / 1000;
  return Object.assign({ rk: 'grass', mk: 'coo', star: 1, lv: 1, qb: '6:0', result: 'win', secs: 80, accuracy: 0.96, answered: q.length, ans: q.length, cor, typ: cor + 1, keys: q.reduce((a, x) => a + x[1], 0), nokey: 0, act, cpm: Math.round(cor / act * 600) / 10,
    dodgeOk: 0, dodgeAll: 0, defOk: 0, defAll: 0, maxCombo: 5, flags: { fast: 0, paste: 0, wrong: 1 }, tier: 'B', weapon: 'dagger', wk: 'dagger', atk: 105, pw: 40, valid: true, lvAcc: true, q,
    live: 70, idle: 10, frac: 1, fEff: 1, flow: 'normal', guards: 0, vines: 0, dodgeReal: 0, react: [] }, o);
};
const hunt = (p, res) => p.evaluate(r => { r.t0 = r.t0 || Date.now(); const s = window.__NWG.finishHunt(r); return JSON.parse(JSON.stringify(s)); }, res);
/* 鍵順序不算差異（雲端存回來的順序不一定跟本機一樣） */
const J = x => JSON.stringify(x, (k, v) => (v && typeof v === 'object' && !Array.isArray(v)) ? Object.fromEntries(Object.keys(v).sort().map(n => [n, v[n]])) : v);


const MATS = () => Object.assign(RICH(), { mats: { shroom_cap: 3, coo_feather: 6 }, coins: 300 });
/* 打造布帽、指定用蘑菇傘：3 個蘑菇傘剛好用光 */
const craftHat = async p => {
  await p.evaluate(() => window.__NWV.teleport('forge')); await p.waitForTimeout(250); await p.click('[data-bld="forge"]'); await p.waitForTimeout(500); await dismissGifts(p); await p.waitForTimeout(300);
  await p.click('#nw-forge [data-craft="cloth_hat:gray"]'); await p.waitForTimeout(200);
  await p.click('#nw-forge [data-prefer="shroom_cap"]'); await p.waitForTimeout(150);
  await p.click('#nw-forge [data-do-craft]'); await p.waitForSelector('#nw-forge [data-result]', { timeout: 4000 });
};

(async () => {
  const b = await chromium.launch();
  for (const on of [true, false]) {
    const tag = on ? '旗標開（預設）' : '旗標關（__NW_DELKEYS__=false）';
    /* ── 材料：打造用光 ── */
    const p = await open(b, { docs: seedFor(MATS()), delkeys: on ? undefined : false });
    await craftHat(p);
    const local = await nwOf(p);
    ok(!('shroom_cap' in local.mats) && local.mats.coo_feather === 6 && local.forge.made === 2, `${tag}：打造用光 3 個蘑菇傘，本機 mats 沒有 shroom_cap`);
    ok(await syncWait(p), `${tag}：雲端存檔追上本機`);
    const cloud = await cloudNw(p), carried = await carry(p);
    if (on) {
      ok(!('shroom_cap' in cloud.mats) && cloud.mats.coo_feather === 6, `${tag}：雲端 mats 沒有 shroom_cap（deleteField 生效），其他材料不動`);
    } else {
      ok(cloud.mats.shroom_cap === 3, `${tag}：雲端 mats.shroom_cap 仍是 3（舊版純 merge，刪除沒傳上去）`);
    }
    await p.close();
    /* 換電腦：新分頁（localStorage 清空，只有雲端）；同一台：本機與雲端都有 */
    for (const [name, withLocal] of [['換電腦（只讀雲端）', false], ['同一台重新整理', true]]) {
      const q = await open(b, { docs: carried.docs, ls: withLocal ? carried.ls : {}, delkeys: on ? undefined : false });
      const n2 = await nwOf(q);
      if (on) ok(!('shroom_cap' in n2.mats) && n2.mats.coo_feather === 6, `${tag}・${name}：用光的蘑菇傘沒有回來`);
      else if (!withLocal) ok(n2.mats.shroom_cap === 3, `${tag}・${name}：蘑菇傘「復活」成 3 個（舊行為，證明旗標有作用）`);
      else ok(n2.mats.shroom_cap === 3, `${tag}・${name}：本機與雲端 savedAt 相同選雲端，雲端還有 3 個，舊版同樣會復活`);
      ok(n2.forge.made === 2 && n2.gear.length === 3, `${tag}・${name}：打造出的布帽還在（gear ${n2.gear.length} 件）`);
      ok(q.errs.length === 0, `${tag}・${name}：沒有 JS 錯誤 ` + q.errs.join('|'));
      await q.close();
    }
  }

  /* ── 巢狀 map：nw.ev 的舊活動紀錄被進村掃描 delete → 雲端那筆也刪掉；evDone 陣列整個換掉 ── */
  for (const on of [true, false]) {
    const tag = on ? '旗標開' : '旗標關';
    const old = { e: Date.now() - 40 * 86400e3, s: 5, n: 1, t: '很久以前的活動' }, fresh = { e: Date.now() + 86400e3, s: 3, n: 1, t: '進行中的活動' };
    const p = await open(b, { docs: seedFor(Object.assign(RICH(), { ev: { OLDEV: old, NEWEV: fresh }, evDone: ['OLDEV|x'] })), delkeys: on ? undefined : false });
    await p.evaluate(() => window.__NWG.eventsCheck()); await p.waitForTimeout(300);
    const local = await nwOf(p);
    ok(!('OLDEV' in local.ev) && 'NEWEV' in local.ev, `${tag}：進村掃描後本機 ev 沒有 OLDEV、NEWEV 留著`);
    ok(await syncWait(p), `${tag}：雲端存檔追上本機`);
    const cloud = await cloudNw(p), carried = await carry(p);
    await p.close();
    if (on) ok(!('OLDEV' in cloud.ev) && cloud.ev.NEWEV && cloud.ev.NEWEV.n === 1, `${tag}：雲端 ev 也沒有 OLDEV，NEWEV 完整留著`);
    else ok(cloud.ev.OLDEV && cloud.ev.OLDEV.n === 1, `${tag}：雲端 ev.OLDEV 留著（舊行為）`);
    const q = await open(b, { docs: carried.docs, delkeys: on ? undefined : false });
    const n2 = await nwOf(q);
    ok(on ? !('OLDEV' in n2.ev) : true, `${tag}・換電腦：${on ? '舊活動沒有回來' : '載入後再掃描一次（不檢查復活，只確認沒壞）'}`);
    ok(q.errs.length === 0, `${tag}・換電腦：沒有 JS 錯誤 ` + q.errs.join('|'));
    await q.close();
  }

  await b.close();
  console.log(fails ? 'FAIL ' + fails : 'FAIL 0（全部通過）'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL 測試本身丟例外：' + (e && e.stack || e)); process.exit(1); });
