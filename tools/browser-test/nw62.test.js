/* 世界頻道徵召（docs/SPEC-RECRUIT.md §5）：房主開房按徵召 → 同年級同學在獵人村看到徵召條 → 點加入進同一房；
   不同年級看不到、滿房看不到、最多 2 條、關掉徵召就消失、✕ 關掉這一條、離開獵人村取消監聽、回村再出現。
   多分頁做法照 nw46：假 Firestore 每個分頁各一份，mg_rooms 的寫入經 Node 中繼站轉給其他分頁。 */
const { chromium } = require('playwright'); const fs = require('fs');
const path = require('path'); const M = path.join(__dirname, 'mock') + '/'; const OUT = process.argv[2] || require('os').tmpdir();
const css = require('./tw.js')(OUT);
const NOTICE_ID = /export const NOTICES = \[\s*\{ id: '([^']+)'/.exec(fs.readFileSync(path.join(__dirname, '../../data/notices.js'), 'utf8'))[1];
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const CLS = '五年級3班', idOf = seat => `${CLS}_${seat}號`;
const FSM = 'https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js';
const NW = { title: '新手獵人', titleParts: ['w1', 'w2'], hr: 9, unl: { rooms: 2 }, zone: { grass: 1 }, quest: { done: ['1-0', '1-0a', '1-1', '1-1u', '1-2', '1-2u', '1-3', '1-4', '1-5', '1-6', '1-7', '2-1'] } };

function makeHub() {
  const hub = { pages: [], store: new Map() };
  const apply = (p, k, v) => (p.q = (p.q || Promise.resolve()).then(() => applyNow(p, k, v)));
  const applyNow = (p, k, v) => p.evaluate(async a => {
    const m = window.__FSM || (window.__FSM = await import(a.FSM)); const ref = m.doc({ db: null }, a.k);
    window.__HUB_KEY = a.k;
    try { if (a.v === null) await m.deleteDoc(ref); else await m.setDoc(ref, JSON.parse(a.v)); } finally { window.__HUB_KEY = null; }
  }, { FSM, k, v }).catch(() => {});
  hub.apply = apply;
  hub.send = (from, k, v) => {
    if (v === null) hub.store.delete(k); else hub.store.set(k, v);
    hub.pages.forEach(p => { if (p === from || p.closed) return; apply(p, k, v); });
  };
  hub.put = (k, data) => { hub.store.set(k, JSON.stringify(data)); hub.pages.forEach(p => apply(p, k, JSON.stringify(data))); };
  return hub;
}

async function open(browser, hub, seat, o = {}) {
  const grade = o.grade || '五年級', cls = o.cls || '3班', className = grade + cls;
  const p = await browser.newPage({ viewport: o.vp || { width: 900, height: 700 } });
  p.seat = seat; p.closed = false; p.on('close', () => { p.closed = true; });
  const errs = []; p.errs = errs; p.on('dialog', d => d.accept());
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  const { sha256Hex } = await import('../../nw-access.js');
  const hash = await sha256Hex('Test-Pass_9!x');
  const seed = { ['mg_scores/' + className + '_' + seat + '號']: { className, seat, name: '同學' + seat, bestLevel: 10, bestScore: 20, scoreVer: 2, plays: 9, tutorialDone: true, talentIntroDone: true, tier: 'B', balanceVer: 3, punctDone: true,
    nw: Object.assign({ v: 1, questV: 1, savedAt: 5, look: { style: 1, hair: 2, skin: 1 }, starter: 'dagger', hunts: 5, quest: { done: ['1-0', '1-0a'] }, zone: { grass: 5 }, dex: { coo: 1, frog: 1, shroom: 1 }, tm: { m_dodge: 1, m_defend: 1, m_attack: 1 }, intro: { hub: 1, notice: 1 }, seenNotice: NOTICE_ID, nameSet: 1, nameNote: 1 }, NW) } };
  await p.exposeFunction('__hubSend', (k, v) => hub.send(p, k, v));
  await p.addInitScript(a => {
    window.__FS = new Proxy(a.s, {
      set(t, k, v) { t[k] = v; if (typeof k === 'string' && k.startsWith('mg_rooms/')) { if (window.__HUB_KEY === k) window.__HUB_KEY = null; else window.__hubSend(k, JSON.stringify(v)); } return true; },
      deleteProperty(t, k) { const had = k in t; delete t[k]; if (had && typeof k === 'string' && k.startsWith('mg_rooms/')) { if (window.__HUB_KEY === k) window.__HUB_KEY = null; else window.__hubSend(k, null); } return true; }
    });
    window.__NW_SIDE__ = false; window.__RULES = true; window.__NW_LVGATE__ = false; localStorage.clear(); localStorage.setItem('mg_nw_fast', '1');
    window.__NW_CODE_HASH__ = a.hash; localStorage.setItem('mg_nw_code', a.hash); window.__NW_NOGIFT__ = true; window.__NW_NOINTRO__ = true;
    window.confetti = () => {}; window.html2canvas = async () => document.createElement('canvas');
    window.__NW_STAGES__ = ['1', '2b', '3a']; window.__NW_ELITE__ = false; window.__BOARD_ROT__ = true;
    window.__NW_ATTACKS__ = [];
  }, { s: seed, hash });
  await p.route('**/*', r => {
    const u = r.request().url();
    if (u.startsWith('http://localhost')) return r.continue();
    if (u.includes('cdn.tailwindcss.com')) return r.fulfill({ contentType: 'application/javascript', body: `const s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.appendChild(s);` });
    const m = u.includes('firebase-app') ? 'app.js' : u.includes('firebase-auth') ? 'auth.js' : u.includes('firebase-firestore') ? 'fs.js' : null;
    if (m) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(M + m, 'utf8') });
    return r.abort();
  });
  await p.goto((process.env.TH_BASE || 'http://localhost:8765') + '/index.html'); await p.waitForFunction(() => window.__NWG, null, { timeout: 15000 }); await p.waitForTimeout(400);
  await p.selectOption('#in-grade', grade); await p.selectOption('#in-class', cls); await p.fill('#in-seat', String(seat)); await p.waitForTimeout(700);
  await p.click('#btn-enter'); await p.waitForTimeout(900);
  await p.click('#nw-door'); await p.waitForFunction(() => window.__NWV, null, { timeout: 12000 }); await p.waitForTimeout(400);
  for (const [k, v] of hub.store) await hub.apply(p, k, v);
  hub.pages.push(p);
  return p;
}
const toBoard = async p => {
  if (await p.$('#nwbd-board')) await p.click('[data-act="hub"]');
  await p.waitForSelector('.vb[data-bld="board"]'); await p.click('.vb[data-bld="board"]'); await p.waitForSelector('#nwbd-board'); await p.waitForTimeout(150);
};
const hostOpen = async p => { await toBoard(p); let card = null, best = 99; for (const c of await p.$$('.qs[data-q]:not(.lock)')) { const t = await c.textContent(), st = (t.match(/★/g) || []).length; if (/咕咕|青蛙|蘑菇|泡泡蛙|跳跳菇/.test(t) && st < best) { best = st; card = c; } } await (card || await p.$('.qs[data-q]:not(.lock)')).click(); await p.waitForTimeout(200); await p.click('[data-go]'); await p.waitForTimeout(700); };
const barText = p => p.evaluate(() => { const b = document.getElementById('nw-recruit'); return b && b.style.display !== 'none' ? b.innerText.replace(/\s+/g, ' ') : ''; }).catch(() => '');
const waitBar = async (p, sub, want = true) => { try { await p.waitForFunction(a => { const b = document.getElementById('nw-recruit'); const t = b && b.style.display !== 'none' ? b.innerText : ''; return a.want ? t.includes(a.sub) : !t.includes(a.sub); }, { sub, want }, { timeout: 6000 }); return true; } catch (e) { return false; } };
const cnt = async p => p.evaluate(() => { const e = document.querySelector('[data-cnt]'); return e ? e.textContent : '?'; }).catch(() => '?');

(async () => {
  const b = await chromium.launch();
  const hub = makeHub();
  const H = await open(b, hub, 9);
  const B = await open(b, hub, 11, { vp: { width: 1024, height: 600 } });
  const C = await open(b, hub, 7, { grade: '六年級', cls: '1班' });

  await hostOpen(H);
  ok(await H.$('[data-recruit-toggle]'), '房主等待室有徵召按鈕');
  await H.selectOption('[data-recruit-msg]', '1');
  await H.click('[data-recruit-toggle]'); await H.waitForTimeout(500);
  const doc = await H.evaluate(id => window.__FS['mg_rooms/' + id], idOf(9));
  ok(doc && doc.rc === true && doc.msg === 1, `按徵召後房間文件 rc=true、msg=1（實際 ${JSON.stringify(doc && { rc: doc.rc, msg: doc.msg })}）`);
  await H.screenshot({ path: path.join(OUT, 'nw62-room.png') });

  ok(await waitBar(B, '同學9'), '同年級同學在獵人村看到徵召條：' + await barText(B));
  const bt = await barText(B);
  ok(bt.includes('新手歡迎') && bt.includes('1/4') && bt.includes('加入'), '徵召條有短語、人數與加入鈕：' + bt);
  const layout = await B.evaluate(() => {
    const bar = document.getElementById('nw-recruit'), stage = document.querySelector('.nwh-stage'), root = document.getElementById('nw-root');
    return { docScroll: document.documentElement.scrollHeight - innerHeight, rootScroll: root.scrollHeight - root.clientHeight, barBottom: bar.getBoundingClientRect().bottom, stageTop: stage.getBoundingClientRect().top };
  });
  ok(layout.docScroll <= 1 && layout.rootScroll <= 1, `1024×600 沒有整頁捲軸（doc 多 ${layout.docScroll}、root 多 ${layout.rootScroll}）`);
  ok(layout.barBottom <= layout.stageTop + 1, '徵召條在地圖上方，不擋地圖操作');
  await B.screenshot({ path: path.join(OUT, 'nw62-hub.png') });

  await C.waitForTimeout(800);
  ok(!(await barText(C)).includes('同學9'), '不同年級看不到徵召條');

  /* 滿房不顯示；再加兩間徵召中的，最多只出 2 條 */
  const fake = (seat, host, n) => hub.put('mg_rooms/五年級1班_' + seat + '號', { host, cls: '五年級1班', mk: 'coo', rk: 'grass', star: 1, lv: 1, state: 'open', n, rc: true, msg: 2, t: Date.now() });
  fake(20, '滿房同學', 4); fake(21, '第二間', 1); fake(22, '第三間', 2);
  await B.waitForTimeout(900);
  const nBars = await B.evaluate(() => document.querySelectorAll('#nw-recruit [data-recruit]').length);
  ok(nBars === 2, `徵召條最多 2 條（實際 ${nBars}）`);
  ok(!(await barText(B)).includes('滿房同學'), '房間滿了看不到');
  for (const seat of [20, 21, 22]) hub.send(null, 'mg_rooms/五年級1班_' + seat + '號', null);
  ok(await waitBar(B, '同學9'), '假房間清掉後，房主那條回來');

  /* 關掉徵召 → 消失；再打開 → 回來 */
  await H.click('[data-recruit-toggle]'); await H.waitForTimeout(300);
  ok(await waitBar(B, '同學9', false), '房主關掉徵召後，徵召條消失');
  await H.click('[data-recruit-toggle]'); await H.waitForTimeout(300);
  ok(await waitBar(B, '同學9'), '房主再打開徵召，徵召條回來');

  /* ✕ 只關這一次；離開獵人村取消監聽，回村重新出現 */
  await B.click('[data-recruit-close]'); await B.waitForTimeout(300);
  ok(!(await barText(B)).includes('同學9'), '按 ✕ 後這一條先不見');
  await toBoard(B); await B.waitForTimeout(400);
  ok(await B.evaluate(() => !window.__NW_RECRUIT || !window.__NW_RECRUIT.active()), '離開獵人村後取消監聽');
  await H.click('[data-recruit-toggle]'); await H.waitForTimeout(300);
  await H.click('[data-recruit-toggle]'); await H.waitForTimeout(300);
  await B.click('[data-act="hub"]'); await B.waitForFunction(() => window.__NWV, null, { timeout: 12000 }); await B.waitForTimeout(500);
  ok(await waitBar(B, '同學9'), '回獵人村後徵召條再出現（✕ 只關一次）');
  ok(await B.evaluate(() => window.__NW_RECRUIT && window.__NW_RECRUIT.active()), '回獵人村後重新監聽');

  /* 戰力不夠的房間照樣顯示，點加入跳「戰力還不夠」、不進房 */
  hub.put('mg_rooms/五年級1班_23號', { host: '強房同學', cls: '五年級1班', mk: 'coo', rk: 'grass', star: 5, lv: 99, state: 'open', n: 1, rc: true, msg: 4, t: Date.now() });
  ok(await waitBar(B, '強房同學'), '戰力不夠的房間也出現在徵召條');
  await B.click('[data-recruit="五年級1班_23號"] [data-recruit-join]'); await B.waitForTimeout(900);
  const toastText = await B.evaluate(() => document.getElementById('toast-body').textContent);
  ok(toastText.includes('戰力還不夠'), '點加入跳戰力還不夠：' + toastText);
  ok(await B.evaluate(() => !document.querySelector('[data-slots]')), '戰力不夠沒有進房');
  hub.send(null, 'mg_rooms/五年級1班_23號', null);
  ok(await waitBar(B, '同學9'), '強房清掉後，房主那條還在');

  /* 點加入進同一房 */
  await B.click('[data-recruit-join]'); await B.waitForTimeout(1200);
  ok(await B.evaluate(() => !!document.querySelector('[data-slots]')), '點加入後進到等待室');
  ok((await cnt(B)) === '2' && (await cnt(H)) === '2', `兩邊都看到 2 人（加入者 ${await cnt(B)}、房主 ${await cnt(H)}）`);

  for (const p of [H, B, C]) ok(!p.errs.length, `分頁 ${p.seat} 沒有 JS 錯誤 ${p.errs.join('|')}`);
  await b.close();
  console.log(fails ? `\n${fails} 個失敗` : '\n全部通過'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
