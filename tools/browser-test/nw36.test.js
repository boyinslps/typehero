/* 存檔往返與「刪鍵」特徵測試（架構重建 P1；編號接在 nw35 之後）。不改任何遊戲程式，只記錄「現在」的行為。
   為什麼要這支：存檔是 setDoc(..., { merge: true })，本機 `delete obj[k]` 不會傳到雲端；下次載入選雲端（savedAt 相等選雲端），
   被刪的鍵會回來。docs/architecture/CURRENT-STATE.md §3 列了 5 處。這支把「現在會復活」釘成特徵測試：
     - 名稱帶 KNOWN-ISSUE 的項目＝斷言「目前的（有問題的）行為」，所以現在會 PASS，並在輸出印出明顯警示。
     - 之後修好（歸 0 不刪，或送 deleteField()）時，這幾項會變 FAIL：那是好事，把斷言改成「不復活」、名稱拿掉 KNOWN-ISSUE 即可。
   A. 存檔往返：假資料 → 玩一場（會存檔）→ 換電腦／同一台重新載入 → 各欄位相同。
   B. 材料（打造用光）、NW.esc（打贏）、NW.ev（30 天清除）、NW.bugLog（只留 20 筆）各一項刪鍵路徑。
   截圖不需要。假 Firebase 的 merge 語意跟 Firestore 相同（mock/fs.js deepMerge），見 README。 */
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
    window.__NW_CODE_HASH__ = a.hash; localStorage.setItem('mg_nw_code', a.hash); window.__NW_NOGIFT__ = true; window.__NW_NOINTRO__ = true;
    window.confetti = () => {}; window.html2canvas = async () => document.createElement('canvas');
    window.__NW_STAGES__ = ['1', '2b', '3s']; window.__BOARD_ROT__ = true; window.__NW_LVGATE__ = false; window.__NW_ELITE__ = true; window.__NW_SIDE__ = true;
    window.__NW_ATTACKS__ = [];
  }, { s: o.docs, hash, ls: o.ls || {} });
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

(async () => {
  const D = await import('../../nw-data.js');
  const b = await chromium.launch();

  /* ───── 純函式：刪鍵的源頭（不開瀏覽器）─────
     doCraft／doUpgrade 在材料歸 0 時 delete nw.mats[id]；這是下面 B1 的起點。 */
  {
    const t = D.normalizeNw({ starter: 'staff', coins: 1000, mats: { shroom_cap: 3, coo_feather: 6 }, bp: [...D.CLOTH_BPS] });
    const made = D.doCraft(t, 'cloth_hat', 'gray', 'shroom_cap');
    ok(made && !('shroom_cap' in t.mats) && t.mats.coo_feather === 6, 'doCraft：用光的材料在本機被 delete（不是歸 0）— 這是材料復活的源頭（nw-data.js:804）');
    const u = D.normalizeNw({ starter: 'dagger', coins: 1000, mats: { coo_feather: 1 }, gear: [], gearV: 1 });
    const g = D.giveGear(u, 'w_dagger', 'gray'), up = D.doUpgrade(u, g.id);
    ok(up && up.p === 1 && !('coo_feather' in u.mats), 'doUpgrade：強化用光最後 1 個材料，同樣是 delete 不是歸 0（nw-data.js:833）');
  }

  /* ───── A. 存檔往返 ───── */
  {
    const p = await open(b, { docs: seedFor(RICH()) });
    const loaded = await nwOf(p);
    const need = ['gear', 'eq', 'mats', 'items', 'zone', 'dex', 'quest', 'side', 'elite', 'shop', 'unl'];
    ok(need.every(k => loaded[k] && (Array.isArray(loaded[k]) ? loaded[k].length : Object.keys(loaded[k]).length)), `覆蓋檢查：載入後 ${need.join('／')} 都有內容`);
    ok(loaded.unlV === 1 && loaded.gearV === 1 && loaded.questV === 1, '覆蓋檢查：unlV／gearV／questV 都是 1');
    await p.click('.vb[data-bld="board"]'); await p.waitForSelector('#nwbd-board'); await p.waitForTimeout(300);   // 委託板是打開時才排單
    if (await p.$('[data-act="hub"]')) { await p.click('[data-act="hub"]'); await p.waitForSelector('.vb[data-bld="board"]'); await p.waitForTimeout(300); }
    ok((await nwOf(p)).board && (await nwOf(p)).board.slots, '覆蓋檢查：打開委託板後 board 排出來了（BOARD_ROT 開）');
    await hunt(p, fakeRes());   // 打贏一場：改 mats／coins／dex／zone／hr…，並觸發存檔
    ok(await syncWait(p), '打一場後雲端存檔追上本機（savedAt 相同）');
    const S1 = await nwOf(p), C1 = await cloudNw(p), carried = await carry(p);
    ok(S1.dex.coo === 4 && S1.hunts === 13 && S1.mats.coo_feather >= 6, `打贏後本機欄位有變（dex.coo=${S1.dex.coo}、hunts=${S1.hunts}、coo_feather=${S1.mats.coo_feather}）`);
    const dif = Object.keys(Object.assign({}, S1, C1)).filter(k => J(S1[k]) !== J(C1[k]));
    ok(dif.length === 0, '雲端存的 nw 跟本機記憶體逐欄相同（沒有欄位在存檔時遺失或多出）' + (dif.length ? '；不同：' + dif.map(k => `${k}: 本機 ${J(S1[k]).slice(0, 80)} / 雲端 ${J(C1[k]).slice(0, 80)}`).join(' | ') : ''));
    ok(!/undefined|\[\[/.test(J(C1)) && !(function nested(o) { return Array.isArray(o) ? o.some(x => Array.isArray(x) || nested(x)) : o && typeof o === 'object' ? Object.values(o).some(nested) : false; })(C1), '存檔裡沒有 undefined、沒有陣列裡的陣列（Firestore 會拒收）');
    ok(p.errs.length === 0, '存檔流程沒有 JS 錯誤 ' + p.errs.join('|'));
    await p.close();

    const KEYS = ['gear', 'eq', 'mats', 'items', 'zone', 'dex', 'quest', 'side', 'elite', 'shop', 'unl', 'unlV', 'gearV', 'questV', 'coins', 'hr', 'hrExp', 'hunts', 'bp', 'fastest', 'fastMk', 'forge', 'starter', 'look', 'tut', 'tm', 'intro', 'words', 'stat', 'mail'];
    for (const [name, withLocal] of [['換電腦（本機沒有存檔，只讀雲端）', false], ['同一台重新整理（本機與雲端都有，savedAt 相同選雲端）', true]]) {
      const q = await open(b, { docs: carried.docs, ls: withLocal ? carried.ls : {} });
      const S2 = await nwOf(q);
      const bad = KEYS.filter(k => J(S2[k]) !== J(S1[k]));
      ok(bad.length === 0, `${name}：主要欄位全部相同${bad.length ? '（不同：' + bad.join('、') + '）' : ''}`);
      if (bad.length) console.log('  差異：' + bad.map(k => `${k}: ${J(S1[k]).slice(0, 90)} → ${J(S2[k]).slice(0, 90)}`).join('\n  '));
      const all = Object.keys(Object.assign({}, S1, S2)).filter(k => J(S1[k]) !== J(S2[k]));
      ok(all.every(k => ['savedAt', 'pos', 'posV', 'day', 'board', 'runQ'].includes(k)), `${name}：其餘欄位也相同（只准 savedAt／pos／day／board 這類進村時會重算的不同；實際不同：${all.join('、') || '無'}）`);
      ok(q.errs.length === 0, `${name}：沒有 JS 錯誤 ` + q.errs.join('|'));
      await q.close();
    }
  }

  /* ───── B1. 材料刪鍵：打造用光 → 存檔 → 重新載入 ───── */
  warn('已知問題（KNOWN-ISSUE）：材料刪鍵會復活 — 以下 B1～B4 是「特徵測試」，斷言目前的（有問題的）行為；PASS 不代表正常。');
  {
    const nw = Object.assign(RICH(), { mats: { shroom_cap: 3, coo_feather: 6 }, coins: 300 });
    const p = await open(b, { docs: seedFor(nw) });
    await p.evaluate(() => window.__NWV.teleport('forge')); await p.waitForTimeout(250); await p.click('[data-bld="forge"]'); await p.waitForTimeout(500); await dismissGifts(p); await p.waitForTimeout(300);
    await p.click('#nw-forge [data-craft="cloth_hat:gray"]'); await p.waitForTimeout(200);
    await p.click('#nw-forge [data-prefer="shroom_cap"]'); await p.waitForTimeout(150);
    await p.click('#nw-forge [data-do-craft]'); await p.waitForSelector('#nw-forge [data-result]', { timeout: 4000 });
    const local = await nwOf(p);
    ok(!('shroom_cap' in local.mats) && local.mats.coo_feather === 6 && local.forge.made === 2, '打造布帽用光 3 個蘑菇傘：本機 mats 沒有 shroom_cap 這個鍵（被 delete）、其他材料不動');
    ok(await syncWait(p), '打造後雲端存檔追上本機');
    const cloud = await cloudNw(p);
    const carried = await carry(p);
    await p.close();
    const staleInCloud = cloud.mats.shroom_cap === 3;
    ok(staleInCloud, 'KNOWN-ISSUE：雲端 mats.shroom_cap 還是 3（merge 寫入沒有把刪除傳上去）');
    for (const [name, withLocal] of [['換電腦', false], ['同一台重新整理', true]]) {
      const q = await open(b, { docs: carried.docs, ls: withLocal ? carried.ls : {} });
      const n2 = await nwOf(q);
      const revived = n2.mats.shroom_cap === 3;
      ok(revived, `KNOWN-ISSUE：${name}重新載入後，用掉的蘑菇傘「復活」成 3 個（可複製材料）`);
      if (revived) warn(`已知問題：材料刪鍵會復活（${name}：蘑菇傘 3 → 用光 → 重新載入又變 3，同時多出一件布帽）`);
      else console.log(`  （${name}沒有復活：mats.shroom_cap=${n2.mats.shroom_cap}。若是修好了，請把這幾項改成斷言「不復活」）`);
      ok(n2.forge.made === 2 && n2.gear.length === 3, `${name}：打造出的布帽還在（gear ${n2.gear.length} 件）— 材料復活但成品也在，才會變成複製`);
      await q.close();
    }
  }

  /* ───── B2. NW.esc：同一星逃走 2 次後打贏 → delete NW.esc['coo:1'] ───── */
  {
    const p = await open(b, { docs: seedFor(Object.assign(RICH(), { esc: { 'coo:1': 2, 'frog:2': 1 } })) });
    await hunt(p, fakeRes({ mk: 'coo', star: 1, result: 'win' }));
    const local = await nwOf(p);
    ok(!('coo:1' in local.esc) && local.esc['frog:2'] === 1, '打贏咕咕鳥 ★1：本機 esc 的 coo:1 被 delete、別的鍵不動');
    ok(await syncWait(p), '雲端存檔追上本機');
    const cloud = await cloudNw(p), carried = await carry(p);
    await p.close();
    ok(cloud.esc['coo:1'] === 2, 'KNOWN-ISSUE：雲端 esc.coo:1 還是 2（刪除沒傳上去）');
    const q = await open(b, { docs: carried.docs });
    const n2 = await nwOf(q);
    ok(n2.esc['coo:1'] === 2, 'KNOWN-ISSUE：換電腦重新載入後 esc.coo:1 又變回 2（結算提示「試試藤蔓流」的計數沒清掉，下次逃走一次就會提示）');
    if (n2.esc['coo:1'] === 2) warn('已知問題：NW.esc 刪鍵會復活（newworld.js:2191）');
    await q.close();
  }

  /* ───── B3. NW.ev：結束超過 30 天的活動紀錄，進村時 sweep 會 delete ───── */
  {
    const old = { e: Date.now() - 40 * 86400e3, s: 5, n: 1, t: '很久以前的活動' }, fresh = { e: Date.now() + 86400e3, s: 3, n: 1, t: '進行中的活動' };
    const p = await open(b, { docs: seedFor(Object.assign(RICH(), { ev: { OLDEV: old, NEWEV: fresh }, evDone: ['OLDEV|x'] })) });
    await p.evaluate(() => window.__NWG.eventsCheck()); await p.waitForTimeout(300);
    const local = await nwOf(p);
    ok(!('OLDEV' in local.ev) && 'NEWEV' in local.ev && !local.evDone.some(x => x.startsWith('OLDEV|')), '進村掃描：本機 ev 的 OLDEV（結束 40 天）被 delete、進行中的 NEWEV 留著；evDone 陣列一起縮短');
    ok(await syncWait(p), '雲端存檔追上本機');
    const cloud = await cloudNw(p);
    await p.close();
    ok(cloud.ev.OLDEV && cloud.ev.OLDEV.n === 1, 'KNOWN-ISSUE：雲端 ev.OLDEV 一直留著（30 天清除只在本機）');
    ok(!cloud.evDone.some(x => x.startsWith('OLDEV|')), '對照：evDone 是陣列，整個換掉，所以雲端的有縮短（陣列不受刪鍵陷阱影響）');
    if (cloud.ev.OLDEV) warn('已知問題：NW.ev 刪鍵不會傳到雲端（nw-events.js:281），舊活動紀錄永遠留在雲端文件');
  }

  /* ───── B4. NW.bugLog：只留最新 20 筆，多的 delete ───── */
  {
    const log = {}; for (let i = 0; i < 21; i++) log[`bug_${ID}_${1000 + i}`] = `舊回報${i}`;
    const p = await open(b, { docs: seedFor(Object.assign(RICH(), { bugLog: log, bugsSent: 21 })) });
    await p.click('[data-act="bug"]'); await p.waitForSelector('[data-did]');
    await p.click('[data-c="按鍵／操作"]'); await p.fill('[data-did]', '我連續按左 Ctrl 三次'); await p.fill('[data-what]', '角色沒有動，也沒有換線');
    await p.click('[data-send]'); await p.waitForSelector('#nw-gift', { timeout: 5000 });
    await p.click('#nw-gift [data-ok]'); await p.waitForTimeout(400);
    const local = await nwOf(p);
    ok(Object.keys(local.bugLog).length === 20 && !(`bug_${ID}_1000` in local.bugLog) && !(`bug_${ID}_1001` in local.bugLog), '送第 22 筆回報：本機 bugLog 只留最新 20 筆（最舊 2 筆被 delete）');
    ok(await syncWait(p), '雲端存檔追上本機');
    const cloud = await cloudNw(p), carried = await carry(p);
    await p.close();
    ok(Object.keys(cloud.bugLog).length === 22, `KNOWN-ISSUE：雲端 bugLog 有 ${Object.keys(cloud.bugLog).length} 筆（22＝刪除沒傳上去，文件會慢慢變大）`);
    const q = await open(b, { docs: carried.docs });
    const n2 = await nwOf(q);
    ok(Object.keys(n2.bugLog).length === 22, `KNOWN-ISSUE：換電腦重新載入後 bugLog 變回 ${Object.keys(n2.bugLog).length} 筆`);
    if (Object.keys(n2.bugLog).length === 22) warn('已知問題：NW.bugLog 刪鍵會復活（newworld.js:1484）');
    await q.close();
  }

  await b.close();
  console.log(fails ? 'FAIL ' + fails : 'FAIL 0（全部通過）'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL 測試本身丟例外：' + (e && e.stack || e)); process.exit(1); });
