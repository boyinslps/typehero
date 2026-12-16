/* 組隊酒館 3a 第一塊：加入房間、等待室、軟上限、同年級、房主開始倒數（GDD §17、§23.3）。假隊友直接寫進假 Firestore，不靠第二個瀏覽器。 */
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
    nw: Object.assign({ v: 1, questV: 1, savedAt: 5, look: { style: 1, hair: 2, skin: 1 }, starter: 'dagger', hunts: 5, quest: { done: ['1-0', '1-0a'] }, zone: { grass: 5 }, dex: { coo: 1, frog: 1, shroom: 1 }, tm: { m_dodge: 1, m_defend: 1, m_attack: 1 }, intro: { hub: 1, notice: 1 }, seenNotice: NOTICE_ID, nameSet: 1, nameNote: 1 }, o.nw || {}) } };
  await p.addInitScript(a => {
    window.__FS = a.s; window.__NW_SIDE__ = false; window.__RULES = true; window.__NW_LVGATE__ = false; localStorage.clear(); localStorage.setItem('mg_nw_fast', '1');
    window.__NW_CODE_HASH__ = a.hash; localStorage.setItem('mg_nw_code', a.hash); window.__NW_NOGIFT__ = true; window.__NW_NOINTRO__ = true;
    window.confetti = () => {}; window.html2canvas = async () => document.createElement('canvas');
    window.__NW_STAGES__ = a.stages; window.__NW_ELITE__ = false; if (typeof a.v2 === 'boolean') window.__NW_V2__ = a.v2; window.__BOARD_ROT__ = a.rot;
    if (a.pattern) window.__NW_PATTERN__ = a.pattern;
    window.__NW_ATTACKS__ = []; window.__tOff = 0; const _n = performance.now.bind(performance); performance.now = () => _n() + window.__tOff;
  }, { s: Object.assign(seed, o.docs || {}), hash, v2: o.v2, pattern: o.pattern || null, stages: o.stages || ['1', '2b'], rot: !!o.rot });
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
const toBoard = async p => {
  if (await p.$('#nwbd-board')) await p.click('[data-act="hub"]');
  await p.waitForSelector('.vb[data-bld="board"]'); await p.click('.vb[data-bld="board"]'); await p.waitForSelector('#nwbd-board'); await p.waitForTimeout(150);
};

const NOW = () => Date.now();
const room = (host, cls, o = {}) => Object.assign({ host, cls, mk: 'coo', rk: 'grass', star: 1, lv: 1, state: 'open', n: 1, t: NOW() }, o);
const mem = (name, cls, j) => ({ name, cls, chibi: { style: 1, hair: 2, skin: 1 }, ready: true, dmg: 0, j, t: NOW() });
const NW = { title: '新手獵人', titleParts: ['w1', 'w2'], hr: 9, unl: { rooms: 2 }, zone: { grass: 5 }, quest: { done: ['1-0', '1-0a', '1-1', '1-1u', '1-2', '1-2u', '1-3', '1-4', '1-5', '1-6', '1-7', '2-1'] } };
const fsKeys = (p, pre) => p.evaluate(x => Object.keys(window.__FS).filter(k => k.startsWith(x)), pre);
/* 假的「房主」：用假 Firestore 模組真的寫一次，監聽才會被叫醒（直接改 __FS 不會通知） */
const hostWrite = (p, path, data) => p.evaluate(async a => { const m = await import('https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js'); await m.setDoc(m.doc({ db: null }, a.path), a.data, { merge: true }); }, { path, data });
const rowOf = async (p, who) => { for (const r of await p.$$('.nwbd-room')) if ((await r.textContent()).includes(who)) return r; return null; };
const SEED = () => ({
  'mg_rooms/五年級3班_9號': room('小華', '五年級3班', { n: 1, title: '好夥伴', tn: 3 }),
  'mg_rooms/五年級3班_9號/members/五年級3班_9號': Object.assign(mem('小華', '五年級3班', 1), { title: '好夥伴', tn: 3 }),
  'mg_rooms/五年級2班_3號': room('小美', '五年級2班', { n: 4 }),
  'mg_rooms/六年級1班_1號': room('學長', '六年級1班', { n: 1 }),
  'mg_rooms/五年級1班_7號': room('小強', '五年級1班', { n: 2, state: 'fighting' })
});
const S3A = ['1', '2b', '3a'];

(async () => {
  const b = await chromium.launch();
  {
    const p = await open(b, { nw: NW, rot: true, stages: ['1', '2b'], docs: SEED() });
    await toBoard(p); await p.click('[data-tab="rooms"]'); await p.waitForTimeout(500);
    ok(await p.$('[data-join]') === null, '3a 沒開：沒有加入鈕（維持「組隊施工中」）');
    ok(/組隊施工中/.test(await p.textContent('#nwbd-list')), '3a 沒開：照舊寫「組隊施工中」');
    await p.close();
  }
  {
    const p = await open(b, { nw: NW, rot: true, stages: S3A, docs: SEED() });
    await toBoard(p); await p.click('[data-tab="rooms"]'); await p.waitForTimeout(600);
    const txt = await p.textContent('#nwbd-list');
    ok(!/學長/.test(txt), '不同年級的房間：看不到');
    /* 不能加入的房間不放灰鈕，改寫原因（老師 2026-12-16：灰鈕看起來像壞了） */
    const dis = async who => { const r = await rowOf(p, who); if (!r) return null; if (await r.$('[data-join]')) return false; const c = await r.$('[data-nojoin]'); return c ? (await c.textContent()).trim() : true; };
    ok(await dis('小美') === '滿了', '滿 4 人：寫「滿了」、沒有加入鈕');
    ok(await dis('小強') === '打怪中', '狩獵中：寫「打怪中」、沒有加入鈕');
    ok(await dis('小華') === false, '等待中且有位子：可以加入');
    ok(/好夥伴/.test(await (await rowOf(p, '小華')).textContent()) && await (await rowOf(p, '小華')).$('svg') !== null, '房間列表：房主的稱號與徽章');
    await (await (await rowOf(p, '小華')).$('[data-join]')).click(); await p.waitForTimeout(900);
    ok(await p.$('[data-slots]') !== null, '加入後進等待室');
    ok(await p.$('[data-pstart]') === null, '隊友沒有「開始討伐」鈕');
    ok((await fsKeys(p, 'mg_rooms/五年級3班_9號/members/')).length === 2, '自己的 member 文件寫進房間');
    ok((await p.textContent('[data-cnt]')) === '2', '等待室看到 2 人');
    ok(/好夥伴/.test(await p.textContent('[data-slots]')) && /新手獵人/.test(await p.textContent('[data-slots]')), '等待室：自己和隊友的稱號都在');
    ok(await p.evaluate(() => { const d = window.__FS['mg_rooms/五年級3班_9號/members/五年級3班_5號']; return d.title === '新手獵人' && d.tn === 2; }), '稱號與詞條數寫進自己的 member 文件');
    ok(/房主/.test(await p.textContent('[data-slots]')), '房主標出來');
    await hostWrite(p, 'mg_rooms/五年級3班_9號', { state: 'fighting', go: NOW() + 1500 }); await p.waitForTimeout(300);
    ok(/開打/.test(await p.textContent('[data-hint]')), '房主按開始：隊友看到倒數');
    await p.waitForTimeout(2800);
    ok(await p.evaluate(() => document.getElementById('nw-root').classList.contains('hidden')), '倒數完新世界介面收起來、進戰鬥');
    ok(!p.errs.length, '沒有錯誤：' + p.errs.join('|'));
    await p.close();
  }
  {
    /* 軟上限：member 文件已經 4 個，房間文件 n 還寫 3（剛好有人同時加入）；第 5 個進來要被擋並自己退出 */
    const s2 = Object.assign(SEED(), { 'mg_rooms/五年級3班_9號': room('小華', '五年級3班', { n: 3 }) });
    for (let i = 2; i <= 4; i++) s2['mg_rooms/五年級3班_9號/members/五年級3班_' + (20 + i) + '號'] = mem('同學' + i, '五年級3班', i);
    const p = await open(b, { nw: NW, rot: true, stages: S3A, docs: s2 });
    await toBoard(p); await p.click('[data-tab="rooms"]'); await p.waitForTimeout(600);
    await (await (await rowOf(p, '小華')).$('[data-join]')).click(); await p.waitForTimeout(1000);
    ok(await p.$('[data-slots]') === null, '房間其實滿了：被擋回委託板');
    ok((await fsKeys(p, 'mg_rooms/五年級3班_9號/members/')).length === 4, '被擋的人自己的 member 文件已刪掉');
    await p.close();
  }
  {
    /* 房主關房：隊友被請回委託板 */
    const p = await open(b, { nw: NW, rot: true, stages: S3A, docs: SEED() });
    await toBoard(p); await p.click('[data-tab="rooms"]'); await p.waitForTimeout(600);
    await (await (await rowOf(p, '小華')).$('[data-join]')).click(); await p.waitForTimeout(900);
    await p.evaluate(async () => { const m = await import('https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js'); await m.deleteDoc(m.doc({ db: null }, 'mg_rooms/五年級3班_9號')); });
    await p.waitForTimeout(500);
    ok(await p.$('[data-slots]') === null && await p.$('#nwbd-board') !== null, '房主關房：隊友回到委託板');
    ok((await fsKeys(p, 'mg_rooms/五年級3班_9號/members/' + '五年級3班_5號')).length === 0, '隊友自己的 member 文件也清掉');
    await p.close();
  }
  {
    /* 自己開房：房主有開始鈕、自己在隊伍裡、離開後清乾淨 */
    const p = await open(b, { nw: NW, rot: true, stages: S3A, docs: {} });
    await toBoard(p);
    await (await p.$('.qs[data-q]:not(.lock)')).click(); await p.waitForTimeout(200);
    await p.click('[data-go]'); await p.waitForTimeout(1000);
    const mine = await fsKeys(p, 'mg_rooms/');
    ok(mine.includes('mg_rooms/五年級3班_5號') && mine.includes('mg_rooms/五年級3班_5號/members/五年級3班_5號'), '開房間：房間文件與自己的 member 文件都寫了');
    ok(await p.$('[data-pstart]') !== null, '房主有「開始討伐」鈕');
    ok((await p.textContent('[data-cnt]')) === '1', '隊伍 1 人');
    await p.click('[data-act="leaveroom"]'); await p.waitForTimeout(700);
    ok((await fsKeys(p, 'mg_rooms/')).length === 0, '離開房間：房間與 member 文件都清掉');
    ok(!p.errs.length, '沒有錯誤：' + p.errs.join('|'));
    await p.close();
  }
  {
    /* 戰鬥同步：血量 ×1.8、隊友的傷害算進共用血條、隊友打倒就一起結束、組隊場次不寫 mg_nw_runs、每 3 秒回報自己的傷害 */
    const p = await open(b, { nw: NW, rot: true, stages: S3A, docs: SEED() });
    await toBoard(p); await p.click('[data-tab="rooms"]'); await p.waitForTimeout(600);
    await (await (await rowOf(p, '小華')).$('[data-join]')).click(); await p.waitForTimeout(900);
    await hostWrite(p, 'mg_rooms/五年級3班_9號', { state: 'fighting', go: NOW() + 1000 }); await p.waitForTimeout(2600);
    const st = await p.evaluate(async () => { const m = await import('/core/combat/monsters.js'); const S = window.__NWB.S; return { max: S.mon.max, solo: m.nwMaxHp('coo', 1, undefined, 1), two: m.nwMaxHp('coo', 1, undefined, 2) }; });
    ok(st.max === st.two && st.two > st.solo, `2 人血量比單人多（${st.solo} → ${st.max}）`);
    await hostWrite(p, 'mg_rooms/五年級3班_9號/members/五年級3班_9號', { dmg: 40, hp: 50, max: 100, downs: 0, down: 0, over: '' }); await p.waitForTimeout(700);
    ok(await p.evaluate(() => { const S = window.__NWB.S; return Math.abs(S.mon.hp - (S.mon.max - 40)) <= 1; }), '隊友的傷害算進共用血條（最大血量 − 40）');
    ok(await p.$('.nwb3-stage div.px-panel[style*="left:8px"]') !== null || (await p.textContent('#nwb-root')).includes('小華'), '戰鬥畫面看得到隊友');
    await p.waitForTimeout(3300);
    ok(await p.evaluate(() => { const d = window.__FS['mg_rooms/五年級3班_9號/members/五年級3班_5號']; return !!d && typeof d.dmg === 'number' && 'hp' in d && 'downs' in d; }), '每 3 秒把自己的傷害、生命、倒下次數寫進 member 文件');
    await hostWrite(p, 'mg_rooms/五年級3班_9號/members/五年級3班_9號', { dmg: st.max, over: 'win' }); await p.waitForTimeout(800);
    ok(await p.evaluate(() => window.__NWB.S.over === true), '隊友把魔物打倒：自己也一起結束');
    await p.waitForTimeout(2500);
    ok((await fsKeys(p, 'mg_nw_runs/')).length === 0, '組隊的場次不寫 mg_nw_runs');
    ok(/好夥伴/.test(await p.textContent('#nw-result [data-team]')), '結算的貢獻長條：隊友的稱號');
    ok(await p.$('#nw-result [data-team]') !== null && /最多傷害/.test(await p.textContent('#nw-result [data-badges]')), '結算有隊伍貢獻長條與獎章');
    ok(!p.errs.length, '沒有錯誤：' + p.errs.join('|'));
    await p.close();
  }
  {
    /* 全隊共用 3 次倒下：隊友已經倒 2 次、自己再倒 1 次就輸 */
    const p = await open(b, { nw: NW, rot: true, stages: S3A, docs: SEED() });
    await toBoard(p); await p.click('[data-tab="rooms"]'); await p.waitForTimeout(600);
    await (await (await rowOf(p, '小華')).$('[data-join]')).click(); await p.waitForTimeout(900);
    await hostWrite(p, 'mg_rooms/五年級3班_9號', { state: 'fighting', go: NOW() + 1000 }); await p.waitForTimeout(2600);
    await hostWrite(p, 'mg_rooms/五年級3班_9號/members/五年級3班_9號', { dmg: 0, hp: 10, max: 100, downs: 2, down: 0, over: '' }); await p.waitForTimeout(500);
    ok(await p.evaluate(() => window.__NWB.S.over === false), '隊友倒 2 次：還沒輸');
    await hostWrite(p, 'mg_rooms/五年級3班_9號/members/五年級3班_9號', { downs: 3 }); await p.waitForTimeout(600);
    ok(await p.evaluate(() => window.__NWB.S.over === true), '全隊倒下滿 3 次：一起輸');
    await p.close();
  }
  {
    /* 村莊的酒館：3a 開了、等級夠就點得進去，直接停在房間分頁；3a 沒開就維持灰色 */
    const p = await open(b, { nw: NW, rot: true, stages: S3A, docs: SEED() });
    await p.waitForSelector('.vb[data-bld="rooms"]'); await p.click('.vb[data-bld="rooms"]'); await p.waitForTimeout(900);
    ok(await p.$('#nwbd-board') !== null && await p.$('.nwbd-room') !== null, '點酒館：進委託板的房間分頁');
    await p.close();
    const q = await open(b, { nw: NW, rot: true, stages: ['1', '2b'], docs: SEED() });
    await q.waitForSelector('.vb[data-bld="rooms"]'); await q.click('.vb[data-bld="rooms"]'); await q.waitForTimeout(600);
    ok(await q.$('#nwbd-board') === null, '3a 沒開：酒館點了不會進去');
    await q.close();
  }
  {
    /* 菁英可以多人：隊友加入房主的菁英房，血量用房主的倍率，自己不用有菁英卡 */
    const sd = SEED(); sd['mg_rooms/五年級3班_9號'] = room('小華', '五年級3班', { elite: { hm: 2, am: 1.2, s: 1, name: '菁英咕咕鳥' } });
    const p = await open(b, { nw: NW, rot: true, stages: S3A, docs: sd });
    await toBoard(p); await p.click('[data-tab="rooms"]'); await p.waitForTimeout(600);
    await (await (await rowOf(p, '小華')).$('[data-join]')).click(); await p.waitForTimeout(900);
    ok((await p.textContent('#nw-root')).includes('👑'), '等待室標出菁英');
    await hostWrite(p, 'mg_rooms/五年級3班_9號', { state: 'fighting', go: NOW() + 1000 }); await p.waitForTimeout(2600);
    const st = await p.evaluate(async () => { const m = await import('/core/combat/monsters.js'); return { max: window.__NWB.S.mon.max, two: m.nwMaxHp('coo', 1, undefined, 2) }; });
    ok(st.max === Math.round(st.two * 2), `菁英血量 ×2 倍率照房主的（${st.max}）`);
    ok(!p.errs.length, '沒有錯誤：' + p.errs.join('|'));
    await p.close();
  }
  {
    /* 建議戰力：高等級房間顯示建議戰力、戰力不夠的灰掉；快速加入挑一間進得去的；表情 */
    const sd = SEED(); sd['mg_rooms/五年級1班_8號'] = room('小高', '五年級1班', { lv: 40, n: 2 });
    const p = await open(b, { nw: NW, rot: true, stages: S3A, docs: sd });
    await toBoard(p); await p.click('[data-tab="rooms"]'); await p.waitForTimeout(600);
    const hi = await rowOf(p, '小高');
    ok(/建議戰力 \d+/.test(await hi.textContent()) && /戰力不夠/.test(await hi.textContent()), '高等級房間：寫出建議戰力與「戰力不夠」');
    ok(await hi.$('[data-join]') === null && /戰力不夠/.test(await hi.$eval('[data-nojoin]', e => e.textContent)), '戰力不夠：沒有加入鈕、寫原因');
    await p.click('[data-quick]'); await p.waitForTimeout(900);
    ok(await p.$('[data-slots]') !== null, '快速加入：進了一間房間的等待室');
    ok((await fsKeys(p, 'mg_rooms/五年級3班_9號/members/')).length === 2 && (await fsKeys(p, 'mg_rooms/五年級1班_8號/members/')).length === 0, '快速加入：挑的是進得去的那間（不是戰力不夠的）');
    await p.click('[data-emo="0"]'); await p.waitForTimeout(400);
    ok(await p.evaluate(() => { const d = window.__FS['mg_rooms/五年級3班_9號/members/五年級3班_5號']; return !!d.emo && d.emo.k === 0; }), '按表情：寫進自己的 member 文件');
    await hostWrite(p, 'mg_rooms/五年級3班_9號/members/五年級3班_9號', { emo: { k: 1, n: NOW() } }); await p.waitForTimeout(400);
    ok(/加油/.test(await p.textContent('[data-slots]')), '隊友按表情：等待室看得到');
    await p.close();
    const q = await open(b, { nw: NW, rot: true, stages: S3A, docs: { 'mg_rooms/五年級2班_3號': room('小美', '五年級2班', { n: 4 }) } });
    await toBoard(q); await q.click('[data-tab="rooms"]'); await q.waitForTimeout(600);
    await q.click('[data-quick]'); await q.waitForTimeout(500);
    ok(await q.$('[data-slots]') === null, '沒有適合的房間：快速加入不會亂進');
    await q.close();
  }
  {
    /* 戰場上的隊友動作與拉起：動作寫進自己的文件、隊友的動作會被畫出來；點名條打字拉起倒下的隊友；自己倒下要等隊友拉、半血起來 */
    const p = await open(b, { nw: NW, rot: true, stages: S3A, docs: SEED() });
    await toBoard(p); await p.click('[data-tab="rooms"]'); await p.waitForTimeout(600);
    await (await (await rowOf(p, '小華')).$('[data-join]')).click(); await p.waitForTimeout(900);
    await hostWrite(p, 'mg_rooms/五年級3班_9號', { state: 'fighting', go: NOW() + 1000 }); await p.waitForTimeout(2600);
    const HM = 'mg_rooms/五年級3班_9號/members/五年級3班_9號', ME_ = 'mg_rooms/五年級3班_9號/members/五年級3班_5號';
    await p.keyboard.press('Alt'); await p.waitForTimeout(500);
    ok(await p.evaluate(m => { const d = window.__FS[m]; return !!d.act && d.act.k === 'guard'; }, ME_), '舉盾：動作寫進自己的文件（每秒最多多寫 1 次）');
    const myChibi = await p.evaluate(m => window.__FS[m].chibi, ME_);   // 真的造型資料（種子裡的太簡單，畫不出來）
    await hostWrite(p, HM, { chibi: myChibi, act: { k: 'atk', n: 1 }, wk: 'staff', hp: 80, max: 100, down: 0 }); await p.waitForTimeout(600);
    ok(!p.errs.length, '隊友的動作畫出來：沒有錯誤 ' + p.errs.join('|'));
    ok(await p.evaluate(() => !document.querySelector('[data-heal]')), '隊友站著：沒有「點我治療」');
    await hostWrite(p, HM, { down: 1, hp: 0 }); await p.waitForTimeout(900);
    ok(await p.$('[data-heal]') !== null, '隊友倒下：名條出現「點我治療」');
    ok(/好夥伴/.test(await p.textContent('#nwb-root')), '戰鬥名條：隊友的稱號');
    await p.screenshot({ path: path.join(OUT, 'nw44-battle.png') });   // 看隊友站位、倒下、名條
    await p.click('[data-heal]'); await p.waitForTimeout(200);
    const dmg0 = await p.evaluate(() => window.__NWB.S.dmgType);
    await p.evaluate(() => { const S = window.__NWB.S, i = document.getElementById('nwb-in'); i.value = S.q.t; S.qAt = -99; i.dispatchEvent(new Event('input', { bubbles: true })); });
    await p.keyboard.press('Enter'); await p.waitForTimeout(500);
    ok(await p.evaluate(m => typeof window.__FS[m].rv === 'number', HM), '打對一題：寫 rv 拉起隊友');
    ok(await p.evaluate(d => window.__NWB.S.dmgType === d, dmg0), '拿來治療的那題不打魔物');
    /* 自己倒下：隊友還站著，不會自己起來；隊友把我拉起 → 半血 */
    await hostWrite(p, HM, { down: 0, hp: 60, max: 100 });
    await p.evaluate(() => { const S = window.__NWB.S; S.me.down = true; S.me.downs = 1; S.downAt = performance.now() / 1000; S.me.downUntil = performance.now() / 1000 + 1; S.me.hp = 0; document.getElementById('nwb-in').disabled = true; });
    await p.waitForTimeout(2200);
    ok(await p.evaluate(() => window.__NWB.S.me.down === true), '隊友還站著：自己躺著等拉起，不會自己站起來');
    await hostWrite(p, ME_, { rv: NOW() + 50 }); await p.waitForTimeout(700);
    const up = await p.evaluate(() => { const S = window.__NWB.S; return { down: S.me.down, ratio: S.me.hp / S.me.max }; });
    ok(!up.down && Math.abs(up.ratio - .5) < .02, `被拉起：站起來、半血（${up.ratio}）`);
    ok(!p.errs.length, '沒有錯誤：' + p.errs.join('|'));
    await p.close();
  }
  await b.close();
  console.log(fails ? `\n${fails} 項失敗` : '\n全部通過');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
