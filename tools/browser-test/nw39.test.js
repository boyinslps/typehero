/* 登入頁「直接進新世界」、新手禮包、背包不再有「換武器」（nw5 的開頁法：假 Firebase＋正式規則）
   新手禮包測試要開 __NW_PACKPROMPT__（其他測試預設關掉，才不會被視窗擋住）。 */
const { chromium } = require('playwright'); const fs = require('fs');
const path = require('path'); const M = path.join(__dirname, 'mock') + '/'; const OUT = process.argv[2] || require('os').tmpdir();
const css = require('./tw.js')(OUT);
const NOTICE_ID = /export const NOTICES = \[\s*\{ id: '([^']+)'/.exec(fs.readFileSync(path.join(__dirname, '../../data/notices.js'), 'utf8'))[1];
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const ID = '五年級3班_5號';
const SCR = '/tmp/claude-0/-home-user-typehero/4a26663e-2b4e-5d34-ae7d-3ca2e25dea4b/scratchpad'; fs.mkdirSync(SCR, { recursive: true });

async function open(browser, o = {}) {
  const p = await browser.newPage({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 2 });
  const errs = []; p.on('dialog', d => d.accept());
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  const { sha256Hex } = await import('../../nw-access.js');
  const hash = await sha256Hex('Test-Pass_9!x');
  const seed = Object.assign({
    ['mg_scores/' + ID]: { className: '五年級3班', seat: 5, name: '小明', bestLevel: o.level == null ? 10 : o.level, bestScore: 20, scoreVer: 2, plays: 9, tutorialDone: true, talentIntroDone: true, tier: 'B', balanceVer: 3,
      nw: o.noNw ? undefined : Object.assign({ v: 1, savedAt: 5, look: { style: 1, hair: 2, skin: 1 }, starter: o.starter || 'dagger', quest: { done: ['1-0', '1-0a'] }, items: {}, intro: { hub: 1 }, seenNotice: NOTICE_ID, name0: '小明', nameNote: 1 }, o.nw || {}) }
  }, o.seed || {});
  if (o.cfg) seed['mg_config/settings'] = Object.assign({}, seed['mg_config/settings'], o.cfg);
  await p.addInitScript(a => {
    if (!window.__FS || a.fresh) { window.__FS = a.s; }
    window.__RULES = true; localStorage.setItem('mg_nw_fast', '1');
    if (a.fresh) localStorage.clear();
    window.__NW_NOINTRO__ = true; window.__NW_NOGIFT__ = true; if (a.pack) window.__NW_PACKPROMPT__ = true;
    window.confetti = () => {}; window.html2canvas = async () => document.createElement('canvas');
  }, { s: seed, fresh: !o.keep, pack: !!o.pack });
  await p.route('**/*', r => {
    const u = r.request().url();
    if (u.startsWith('http://localhost')) return r.continue();
    if (u.includes('cdn.tailwindcss.com')) return r.fulfill({ contentType: 'application/javascript', body: `const s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.appendChild(s);` });
    const m = u.includes('firebase-app') ? 'app.js' : u.includes('firebase-auth') ? 'auth.js' : u.includes('firebase-firestore') ? 'fs.js' : null;
    if (m) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(M + m, 'utf8') });
    return r.abort();
  });
  await p.goto((process.env.TH_BASE || 'http://localhost:8765') + '/index.html'); await p.waitForFunction(() => window.__NWG, null, { timeout: 15000 }); await p.waitForTimeout(500);
  p.errs = errs;
  return p;
}
const fill = async p => {
  await p.selectOption('#in-grade', '五年級'); await p.selectOption('#in-class', '3班'); await p.fill('#in-seat', '5'); await p.waitForTimeout(900);
};
const login = async (p, sel = '#btn-enter') => { await fill(p); await p.click(sel); await p.waitForTimeout(1500); };
const FS = (p, k) => p.evaluate(k => window.__FS[k], k);
const noErr = (p, m = '沒有 JS 錯誤') => ok(p.errs.length === 0, m + ' ' + p.errs.join(' | '));
const inNw = p => p.evaluate(() => !document.getElementById('nw-root').classList.contains('hidden'));
const visible = (p, s) => p.evaluate(s => { const e = document.querySelector(s); return !!e && !e.closest('.hidden') && e.offsetParent !== null; }, s);

(async () => {
  const b = await chromium.launch();

  /* ── C：背包沒有「換武器」 ── */
  {
    const p = await open(b); await login(p, '#btn-enter'); await p.click('#nw-door'); await p.waitForTimeout(1500);
    await p.click('[data-act="bagopen"]'); await p.waitForSelector('#nw-bag');
    const t = await p.textContent('#nw-bag');
    ok(!(await p.$('[data-bag-act="starter"]')) && !t.includes('換武器') && !t.includes('免費換'), '背包裝備頁：沒有「換武器」按鈕、沒有「免費換」的字');
    ok(t.includes('第一把武器選了就不能再換'), '背包裝備頁：寫明第一把武器不能再換');
    noErr(p); await p.close();
  }


  /* ── B：新手禮包 ── */
  const nwOf = p => FS(p, 'mg_scores/' + ID).then(d => d.nw);
  const dump = p => p.evaluate(() => JSON.parse(JSON.stringify(window.__FS)));
  const checkPack = async (p, who, before) => {
    const n = await nwOf(p);
    ok(n.starterPack === 1, who + '：存檔旗標 starterPack＝1（整數）');
    ok(n.coins === before.coins + 100, who + '：字元 +100');
    ok((n.mats.coo_feather || 0) === (before.mats.coo_feather || 0) + 3, who + '：咕咕羽毛（灰色）+3，剛好夠做布帽');
    ok((n.items.renameCard || 0) === (before.items.renameCard || 0) + 1, who + '：改名卡 +1');
    ok((n.items.weaponVoucher || 0) === 1 && n.gear.length === 1, who + '：武器兌換券 +1（禮包不直接發武器，裝備只有第一把）');
    ok(n.words.includes('hunter') && n.title === '新世界獵人', who + '：拿到稱號詞條「新世界獵人」（原本沒稱號就直接戴上）');
    ok(JSON.stringify(n).indexOf('undefined') < 0 && !Object.values(n).some(v => Array.isArray(v) && v.some(Array.isArray)), who + '：存檔沒有 undefined、沒有陣列裡的陣列');
  };
  const redeem = async (p, kind) => {
    await p.click('[data-act="bagopen"]'); await p.waitForSelector('#nw-bag'); await p.click('[data-bag-tab="items"]');
    await p.waitForSelector('[data-voucher]'); await p.click('[data-voucher]'); await p.waitForSelector('#nw-voucher');
  };
  {
    /* 老玩家：進新世界直接領（不用按領取），視窗只是告知 */
    const p = await open(b, { pack: true, nw: { coins: 50, mats: { coo_feather: 1 } } }); await login(p);
    const before = await nwOf(p);
    await p.click('#nw-door'); await p.waitForSelector('#nw-pack', { timeout: 6000 });
    ok(!(await p.$('#nw-namenote')), '禮包視窗出現時沒有疊著名字說明視窗');
    const t = await p.textContent('#nw-pack');
    ok(t.includes('已經放進你的背包') && t.includes('字元 ×100') && t.includes('咕咕羽毛') && t.includes('改名卡') && t.includes('武器兌換券') && t.includes('新世界獵人'), '禮包視窗告知「已放進背包」並列出全部內容');
    await p.screenshot({ path: SCR + '/gift.png' });
    await p.click('#nw-pack [data-ok]'); await p.waitForTimeout(800);
    ok(!(await p.$('#nw-pack')), '按「知道了」視窗關掉');
    await checkPack(p, '老玩家', before);
    /* 兌換：新視窗、4 把都不灰、選已經有的那種（雙刀）也行 */
    await redeem(p);
    const cs = await p.$$eval('#nw-voucher [data-v]', l => l.map(e => ({ k: e.dataset.v, dim: getComputedStyle(e).opacity })));
    ok(cs.length === 4 && cs.every(c => c.dim === '1') && cs.some(c => c.k === 'dagger'), '兌換視窗：4 種新手武器，沒有灰掉的');
    ok(await p.$eval('#nw-voucher [data-ok]', e => e.disabled), '還沒選的時候「兌換」按不下去');
    await p.screenshot({ path: SCR + '/voucher.png' });
    await p.click('#nw-voucher [data-v="dagger"]'); await p.dblclick('#nw-voucher [data-ok]'); await p.waitForTimeout(1500);
    const n1 = await nwOf(p);
    ok((n1.items.weaponVoucher || 0) === 0 && n1.gear.filter(g => g.k === 'w_dagger').length === 2 && n1.gear.every(g => g.s ? true : g.c === 'gray' && g.p === 0), '選已有的雙刀：券 −1、多一把灰色 +0 雙刀（雙擊也只兌換一次）');
    ok(!(await p.$('[data-voucher]')) && !(await p.$('#nw-voucher')), '兌換完：道具頁沒有兌換按鈕、視窗關掉');
    ok(n1.starter === 'dagger' && n1.gear.some(g => g.s && g.k === 'w_dagger'), '第一把武器（starter）沒被動到');
    noErr(p);
    /* 重整：券與武器都以存檔為準，不會券還在又多一把 */
    const d = await dump(p); await p.close();
    const q = await open(b, { pack: true, seed: d }); await login(q); await q.click('#nw-door'); await q.waitForTimeout(2000);
    ok(!(await q.$('#nw-pack')), '重整重進：不再跳禮包');
    const n2 = await nwOf(q); ok(n2.coins === 150 && n2.items.renameCard === 1 && n2.items.weaponVoucher === 0 && n2.gear.filter(g => g.k === 'w_dagger').length === 2, '重整重進：東西沒有再多一份、券沒有回來');
    noErr(q); await q.close();
    /* 雲端已經標了已領（雙開）：這邊不再發 */
    const dd = JSON.parse(JSON.stringify(d)); dd['mg_scores/' + ID].nw.starterPack = 1; dd['mg_scores/' + ID].nw.items = {};
    const r = await open(b, { pack: true, seed: dd, nw: { starterPack: 0, coins: 0 } }); await login(r); await r.click('#nw-door'); await r.waitForTimeout(2000);
    ok(!(await r.$('#nw-pack')) && !((await nwOf(r)).items.weaponVoucher), '雲端已有 starterPack 旗標、本機沒有：不發、不跳視窗'); await r.close();
    /* 兌換券另一個分頁先用掉：這邊不能再兌換 */
    const two = await open(b, { pack: true, nw: { starterPack: 1, items: { weaponVoucher: 1 } } }); await login(two); await two.click('#nw-door'); await two.waitForTimeout(1200);
    await redeem(two);
    await two.evaluate(() => { window.__FS['mg_scores/五年級3班_5號'].nw.items.weaponVoucher = 0; });
    await two.click('#nw-voucher [data-v="bow"]'); await two.click('#nw-voucher [data-ok]'); await two.waitForTimeout(1500);
    ok(!(await nwOf(two)).gear.some(g => g.k === 'w_bow'), '雲端的券已經是 0：不再多給武器'); await two.close();
  }
  {
    /* 領到的武器照現有規則觸發解鎖：支線「做出 3 個不同部位的裝備」（頭盔、盔甲＋這把武器）走 afterGear，跟打造、信箱同一條 */
    const se = await open(b, { pack: true, nw: { starterPack: 1, gearV: 1, items: { weaponVoucher: 1 }, hr: 5,
      gear: [{ id: 'g0', k: 'w_dagger', c: 'gray', p: 0, t: 0, s: 1 }, { id: 'g1', k: 'cloth_hat', c: 'gray', p: 0, t: 1 }, { id: 'g2', k: 'cloth_vest', c: 'gray', p: 0, t: 2 }], eq: { weapon: 'g0' } } });
    await login(se); await se.click('#nw-door'); await se.waitForTimeout(1200);
    const sb = await nwOf(se); ok(!(sb.side && sb.side.done && sb.side.done.se3), '兌換前：支線「3 個不同部位」還沒完成');
    await redeem(se); await se.click('#nw-voucher [data-v="crossbow"]'); await se.click('#nw-voucher [data-ok]'); await se.waitForTimeout(1500);
    const sa = await nwOf(se); ok(sa.side.done.se3 === 1 && sa.gear.some(g => g.k === 'w_crossbow'), '兌換連弩後：支線「3 個不同部位」完成（跟打造同一條判斷）');
    await se.click('[data-bag-tab="equip"]'); await se.waitForTimeout(300);
    ok(await se.$('#nw-bag [data-equip]') !== null, '兌換來的武器在裝備背包的格子裡，可以點來裝備');
    const eqk = await se.evaluate(() => { const b = [...document.querySelectorAll('#nw-bag [data-equip]')]; const w = b.find(e => e.dataset.equip && window.__NWG.nw.gear.find(g => g.id === e.dataset.equip && g.k === 'w_crossbow')); if (w) w.click(); const n = window.__NWG.nw; const it = n.gear.find(g => g.id === n.eq.weapon); return it && it.k; });
    ok(eqk === 'w_crossbow', '點一下就裝備上兌換來的連弩'); noErr(se); await se.close();
  }
  {
    /* 新玩家：選完第一把武器、才跳禮包 */
    const p = await open(b, { pack: true, noNw: true, seed: { ['mg_scores/' + ID]: { className: '五年級3班', seat: 5, name: '小明', bestLevel: 10, bestScore: 20, scoreVer: 2, plays: 9, tutorialDone: true, talentIntroDone: true, tier: 'B', balanceVer: 3 } } });
    await login(p); await p.click('#nw-door'); await p.waitForTimeout(1200);
    ok(!(await p.$('#nw-pack')), '新玩家：還沒選第一把武器時不跳禮包');
    await p.click('[data-save]'); await p.waitForSelector('[data-card="bow"]'); await p.click('[data-card="bow"]'); await p.click('[data-ok]');
    await p.waitForSelector('#nw-pack', { timeout: 6000 });
    const before = await nwOf(p);
    await p.click('#nw-pack [data-ok]'); await p.waitForTimeout(800);
    await checkPack(p, '新玩家', Object.assign({ coins: 0, mats: {}, items: {} }, before, { coins: before.coins - 100, mats: { coo_feather: (before.mats.coo_feather || 0) - 3 }, items: { renameCard: (before.items.renameCard || 0) - 1 } }));
    await redeem(p); await p.click('#nw-voucher [data-v="staff"]'); await p.click('#nw-voucher [data-ok]'); await p.waitForTimeout(1200);
    const nn = await nwOf(p); ok(nn.gear.some(g => g.k === 'w_staff') && nn.starter === 'bow', '新玩家：兌換法杖進背包，第一把長弓不變');
    noErr(p); await p.close();
  }

  /* ── A：登入頁「直接進新世界」 ── */
  {
    const p = await open(b);
    await fill(p);
    ok(await visible(p, '#btn-nw-enter') && (await p.textContent('#btn-nw-enter')).includes('新世界'), '登入頁有「直接進新世界」按鈕（預設全開）');
    await p.screenshot({ path: SCR + '/login.png' });
    await p.click('#btn-enter'); await p.waitForTimeout(1500);
    ok(!(await inNw(p)) && await visible(p, '#screen-lobby'), '一般登入：照舊到主畫面，沒有直接進新世界');
    await p.close();
    const q = await open(b); await fill(q); await q.click('#btn-nw-enter'); await q.waitForTimeout(2500);
    ok(await inNw(q), '按「直接進新世界」：登入後直接進新世界');
    /* 只開 LV8 以上：LV 不夠登入後回主畫面並說明；夠的人直接進 */
    const lo = await open(b, { level: 3, cfg: { nwMode: 'epic' } }); await fill(lo); await lo.click('#btn-nw-enter'); await lo.waitForTimeout(2500);
    ok(!(await inNw(lo)) && await visible(lo, '#screen-lobby'), 'nwMode=只開 LV8 以上、等級不夠：回主畫面');
    ok(/LV/.test(await lo.evaluate(() => document.body.innerText)) , '有白話說明（要練到幾級）'); await lo.close();
    const hi = await open(b, { level: 10, cfg: { nwMode: 'epic' } }); await fill(hi); await hi.click('#btn-nw-enter'); await hi.waitForTimeout(2500);
    ok(await inNw(hi), 'nwMode=只開 LV8 以上、等級夠：直接進'); await hi.close();
    /* 關閉：按鈕不顯示；就算被觸發也進不去 */
    const cl = await open(b, { cfg: { nwMode: 'closed' } }); await fill(cl);
    ok(!(await visible(cl, '#btn-nw-enter')), 'nwMode=關閉：登入頁不顯示按鈕');
    await cl.evaluate(() => document.getElementById('btn-nw-enter').click()); await cl.waitForTimeout(2500);
    ok(!(await inNw(cl)) && await visible(cl, '#screen-lobby'), 'nwMode=關閉：硬點也進不去，回主畫面'); noErr(cl); await cl.close();
  }
  console.log(fails ? `FAIL ${fails}` : 'FAIL 0'); await b.close(); process.exit(fails ? 1 : 0);
})();
