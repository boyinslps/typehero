/* 整合試玩補充（docs/research/INTEGRATION-PLAYTEST.md）：nw46 沒涵蓋的三個酒館情境——被房主清掉文件的隊友重連、打完回委託板再開房、同時兩個房間。
   測試設施（中繼站 hub、open）與 nw46 相同，複製過來是因為 nw46 不是模組。
   原說明：組隊酒館 3a 多人連線實測：2～5 個瀏覽器分頁同時進同一個房間（GDD §17、§23.3）。
   為什麼不改 mock/fs.js：假 Firestore 的 window.__FS 每個分頁各一份。這裡在測試檔裡把 __FS 換成 Proxy，
   只把 mg_rooms/ 底下的寫入／刪除經 Node 這個「中繼站」轉給其他分頁（可設延遲模擬網路慢），其他集合（存檔、mg_nw_runs）各分頁自己的。
   每個情境印「情境：…」一行，接著是 PASS/FAIL；結果表整理在 docs/research/TAVERN-MULTIPLAYER-TEST.md。 */
const { chromium } = require('playwright'); const fs = require('fs');
const path = require('path'); const M = path.join(__dirname, 'mock') + '/'; const OUT = process.argv[2] || require('os').tmpdir();
const css = require('./tw.js')(OUT);
const NOTICE_ID = /export const NOTICES = \[\s*\{ id: '([^']+)'/.exec(fs.readFileSync(path.join(__dirname, '../../data/notices.js'), 'utf8'))[1];
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const say = s => console.log('\n── 情境：' + s);
const CLS = '五年級3班', idOf = seat => `${CLS}_${seat}號`;
const FSM = 'https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js';
const sleep = ms => new Promise(r => setTimeout(r, ms));

const NW = { title: '新手獵人', titleParts: ['w1', 'w2'], hr: 9, unl: { rooms: 2 }, zone: { grass: 1 }, quest: { done: ['1-0', '1-0a', '1-1', '1-1u', '1-2', '1-2u', '1-3', '1-4', '1-5', '1-6', '1-7', '2-1'] } };

/* 中繼站：把某個分頁的 mg_rooms 寫入，延遲 delay 毫秒後套到其他分頁（也套到同一個學生的另一個分頁） */
function makeHub() {
  const hub = { pages: [], delay: 0, log: [], mute: new Set(), drop: new Set(), store: new Map() };   // store：目前房間資料的全貌，晚開的分頁開好後補上
  /* 同一個分頁的套用要排隊：兩個同時進行時，先做完的會把 __FROM_HUB 關掉，後做的就被當成本機寫入又轉回去（回音） */
  const apply = (p, k, v) => (p.q = (p.q || Promise.resolve()).then(() => applyNow(p, k, v)));
  const applyNow = (p, k, v) => p.evaluate(async a => {
    /* __HUB_KEY：只讓「這一筆」的第一次寫入不回傳。snapshot 的 callback 是在 setDoc 裡同步叫的，callback 裡自己的寫入（例如被擠出的人刪自己）要照常傳出去 */
    const m = window.__FSM || (window.__FSM = await import(a.FSM)); const ref = m.doc({ db: null }, a.k);
    window.__HUB_KEY = a.k;
    try { if (a.v === null) await m.deleteDoc(ref); else await m.setDoc(ref, JSON.parse(a.v)); } finally { window.__HUB_KEY = null; }
  }, { FSM, k, v }).catch(() => {});   // 分頁已關閉就算了（模擬斷線）
  hub.apply = apply;
  hub.send = (from, k, v) => {
    if (from && hub.drop.has(from.seat)) return;   // 模擬這台電腦斷網：它之後的寫入都送不出去
    hub.log.push({ from: from && from.seat, k, del: v === null }); if (v === null) hub.store.delete(k); else hub.store.set(k, v);
    hub.pages.forEach(p => { if (p === from || p.closed || hub.mute.has(p.seat)) return; setTimeout(() => apply(p, k, v), hub.delay); });
  };
  hub.put = (k, data) => { hub.store.set(k, JSON.stringify(data)); hub.pages.forEach(p => apply(p, k, JSON.stringify(data))); };   // 假隊友／測試直接寫
  return hub;
}

async function open(browser, hub, seat, o = {}) {
  const p = await browser.newPage({ viewport: { width: 900, height: 700 } });
  p.seat = seat; p.closed = false; p.on('close', () => { p.closed = true; });
  const errs = []; p.errs = errs; p.on('dialog', d => d.accept());
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  const { sha256Hex } = await import('../../nw-access.js');
  const hash = await sha256Hex('Test-Pass_9!x');
  const seed = { ['mg_scores/' + idOf(seat)]: { className: CLS, seat, name: '同學' + seat, bestLevel: 10, bestScore: 20, scoreVer: 2, plays: 9, tutorialDone: true, talentIntroDone: true, tier: 'B', balanceVer: 3, punctDone: true,
    nw: Object.assign({ v: 1, questV: 1, savedAt: 5, look: { style: 1, hair: 2, skin: 1 }, starter: 'dagger', hunts: 5, quest: { done: ['1-0', '1-0a'] }, zone: { grass: 5 }, dex: { coo: 1, frog: 1, shroom: 1 }, tm: { m_dodge: 1, m_defend: 1, m_attack: 1 }, intro: { hub: 1, notice: 1 }, seenNotice: NOTICE_ID, nameSet: 1, nameNote: 1 }, NW, o.nw || {}) } };
  await p.exposeFunction('__hubSend', (k, v) => hub.send(p, k, v));
  await p.addInitScript(a => {
    /* __FS 換成 Proxy：mg_rooms/ 的寫入與刪除轉給中繼站；__HUB_KEY 是別人傳來的那一筆，不再轉回去 */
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
  await p.selectOption('#in-grade', '五年級'); await p.selectOption('#in-class', '3班'); await p.fill('#in-seat', String(seat)); await p.waitForTimeout(700);
  await p.click('#btn-enter'); await p.waitForTimeout(900);
  await p.click('#nw-door'); await p.waitForFunction(() => window.__NWV, null, { timeout: 12000 }); await p.waitForTimeout(400);
  for (const [k, v] of hub.store) await hub.apply(p, k, v);
  hub.pages.push(p); if (process.env.TH_DEBUG) console.log('  [開好分頁]', seat);
  return p;
}
const toBoard = async p => {
  if (await p.$('#nwbd-board')) await p.click('[data-act="hub"]');
  await p.waitForSelector('.vb[data-bld="board"]'); await p.click('.vb[data-bld="board"]'); await p.waitForSelector('#nwbd-board'); await p.waitForTimeout(150);
};
/* 房主開房：點第一張沒鎖的委託 → 開房間 */
const hostOpen = async p => { if (process.env.TH_DEBUG) console.log('  [房主開房]'); await toBoard(p); let card = null, best = 99; for (const c of await p.$$('.qs[data-q]:not(.lock)')) { const t = await c.textContent(), st = (t.match(/★/g) || []).length; if (/咕咕|青蛙|蘑菇|泡泡蛙|跳跳菇/.test(t) && st < best) { best = st; card = c; } } if (!card) console.log('  （找不到新手魔物的委託，用第一張）'); await (card || await p.$('.qs[data-q]:not(.lock)')).click(); await p.waitForTimeout(200); await p.click('[data-go]'); await p.waitForTimeout(700); };
const rowOf = async (p, who) => { for (const r of await p.$$('.nwbd-room')) if ((await r.textContent()).includes(who)) return r; return null; };
const openRooms = async p => { await toBoard(p); await p.click('[data-tab="rooms"]'); await p.waitForTimeout(500); };
const joinHost = async (p, hostName) => { await openRooms(p); const r = await rowOf(p, hostName); if (!r) return false; const jb = await r.$('[data-join]'); if (await jb.isDisabled()) { console.log('  加入鈕灰的，房間列：', (await r.textContent()).replace(/\s+/g, ' ')); return false; } await jb.evaluate(e => e.click()); return true; };
const inRoom = p => p.evaluate(() => !!document.querySelector('[data-slots]')).catch(() => false);
const memKeys = (p, hostSeat) => p.evaluate(h => Object.keys(window.__FS).filter(k => k.startsWith('mg_rooms/' + h + '/members/')), idOf(hostSeat));
const cnt = async p => { const t = await p.evaluate(() => { const e = document.querySelector('[data-cnt]'); return e ? e.textContent : null; }); if (t === null) console.log('  （分頁', p.seat, '不在等待室；畫面：', (await p.evaluate(() => document.body.innerText.slice(0, 120).replace(/\s+/g, ' '))), '）'); return t === null ? '?' : t; };
const mon = p => p.evaluate(() => window.__NWB ? { max: window.__NWB.S.mon.max, hp: window.__NWB.S.mon.hp, over: window.__NWB.S.over } : null);
const runs = p => p.evaluate(() => Object.keys(window.__FS).filter(k => k.startsWith('mg_nw_runs/')));
const inBattle = p => p.evaluate(() => !!window.__NWB && document.getElementById('nw-root').classList.contains('hidden'));
const closeAll = async hub => { for (const p of hub.pages) if (!p.closed) await p.close().catch(() => {}); hub.pages.length = 0; };
const noErr = (p, m) => ok(!p.errs.length, `${m}：沒有錯誤 ${p.errs.join('|')}`);
const startFight = async host => { await host.click('[data-pstart]'); };
const dmgNow = (p, n) => p.evaluate(x => { window.__NWB.S.dmgType += x; }, n);


(async () => {
  const b = await chromium.launch();
  const only = (process.argv[3] || '').split(',').filter(Boolean), want = k => !only.length || only.includes(k);

  if (want('R')) {
    say('R 隊友斷網太久被房主清掉文件，網路回來後：不能留下沒有名字的空殼成員');
    const hub = makeHub();
    const H = await open(b, hub, 9), G = await open(b, hub, 11);
    await hostOpen(H); await joinHost(G, '同學9'); await G.waitForTimeout(800);
    ok((await cnt(H)) === '2', '先確認房主看到 2 人');
    hub.drop.add(11); await H.waitForTimeout(26000);   // 隊友的寫入送不出去（他的 t 不變），房主 20 秒後把他的文件清掉
    ok((await cnt(H)) === '1', `隊友掉線後房主看到 1 人（實際 ${await cnt(H)}）`);
    hub.drop.delete(11); await H.waitForTimeout(6000);   // 網路回來：隊友下一次心跳會寫自己的 t
    const keys = await memKeys(H, 9);
    const docs = await H.evaluate(h => Object.entries(window.__FS).filter(([k]) => k.startsWith('mg_rooms/' + h + '/members/')).map(([k, v]) => ({ k, name: v.name, j: v.j })), idOf(9));
    ok(docs.every(d => d.name), `房間裡每個成員文件都有名字（${JSON.stringify(docs)}）`);
    const txt = await H.evaluate(() => (document.querySelector('[data-slots]') || {}).innerText || '');
    ok(!/undefined/.test(txt), '房主的等待室沒有 undefined 空殼成員：' + txt.replace(/\s+/g, ' ').slice(0, 80));
    const gIn = await inRoom(G), cH = await cnt(H);
    console.log('  實際：隊友', gIn ? '還在等待室' : '已回委託板', '；房主看到', cH, '人');
    ok(gIn ? cH === '2' : cH === '1', '隊友在等待室＝房主看到 2 人；隊友已退出＝房主看到 1 人（兩邊要一致）');
    noErr(H, '房主'); noErr(G, '隊友');
    await closeAll(hub);
  }

  if (want('S')) {
    say('S 組隊打完回委託板，再開同一間房、同一位隊友再加入、再打一場');
    const hub = makeHub();
    const H = await open(b, hub, 9), G = await open(b, hub, 11);
    for (let round = 1; round <= 2; round++) {
      await hostOpen(H); ok(await joinHost(G, '同學9'), `第 ${round} 輪：隊友加入`); await G.waitForTimeout(1200);
      ok((await cnt(H)) === '2' && (await cnt(G)) === '2', `第 ${round} 輪：兩邊都看到 2 人（${await cnt(H)}/${await cnt(G)}）`);
      await startFight(H); await H.waitForTimeout(4800);
      ok((await inBattle(H)) && (await inBattle(G)), `第 ${round} 輪：同時進戰鬥`);
      const m0 = await mon(H); await dmgNow(G, m0.max); await G.waitForTimeout(4500);
      await H.waitForTimeout(2500);
      for (const p of [H, G]) { const done = await p.evaluate(() => { const r = document.getElementById('nw-result'); return !!r && !r.classList.contains('hidden'); }).catch(() => false); console.log('  分頁', p.seat, '結算畫面：', done); }
      /* 關結算、回委託板 */
      for (const p of [H, G]) { for (let i = 0; i < 6; i++) { const clicked = await p.evaluate(() => { const bt = [...document.querySelectorAll('#nw-result button, .nw-sheet button')].find(x => /回|確定|關閉|知道|領|收下|好|繼續/.test(x.innerText) && x.getClientRects().length); if (bt) { bt.click(); return bt.innerText.trim(); } return ''; }); if (!clicked) break; await p.waitForTimeout(500); } }
      await H.waitForTimeout(1000);
      console.log('  回合結束時房主畫面：', (await H.evaluate(() => document.body.innerText.slice(0, 160).replace(/\s+/g, ' '))), '| 按鈕：', JSON.stringify(await H.evaluate(() => [...document.querySelectorAll('button')].filter(x => x.getClientRects().length).map(x => x.innerText.trim().slice(0, 8)).slice(0, 12))));
      await H.waitForTimeout(6000);
      const left = await H.evaluate(() => Object.keys(window.__FS).filter(k => k.startsWith('mg_rooms/')));
      console.log('  打完 6 秒後：房主畫面', (await H.evaluate(() => !!document.querySelector('[data-slots]'))) ? '停在等待室' : '不在等待室', '／隊友', (await inRoom(G)) ? '停在等待室' : '不在等待室', '／房間文件', JSON.stringify(left), JSON.stringify(await H.evaluate(() => { const r = window.__FS['mg_rooms/五年級3班_9號']; return r ? Object.keys(r) : null; })));
      ok(left.length === 0, `第 ${round} 輪結束：房間文件清乾淨（${left.join()}）`);
      for (const p of [H, G]) ok(await p.evaluate(() => !document.querySelector('[data-slots]') && !!document.querySelector('#nwbd-board')), `第 ${round} 輪：分頁 ${p.seat} 結算視窗後面已經是委託板，不是空的等待室`);
      for (const p of [H, G]) noErr(p, `第 ${round} 輪 分頁 ${p.seat}`);
      for (const p of [H, G]) { await p.evaluate(() => { const f = document.getElementById('nw-fb'); if (f) f.remove(); }); const lv = await p.$('[data-act="leaveroom"]'); if (lv) { await lv.click(); await p.waitForTimeout(600); } }
    }
    await closeAll(hub);
  }

  if (want('T')) {
    say('T 同時兩個房間（2 位房主＋各 1 位隊友）：人數、名單不串房；一間開打，另一間不受影響');
    const hub = makeHub();
    const H1 = await open(b, hub, 9), H2 = await open(b, hub, 10), G1 = await open(b, hub, 11), G2 = await open(b, hub, 12);
    await hostOpen(H1); await hostOpen(H2);
    ok(await joinHost(G1, '同學9'), '隊友 11 加入房主 9'); ok(await joinHost(G2, '同學10'), '隊友 12 加入房主 10');
    await G2.waitForTimeout(1500);
    ok((await cnt(H1)) === '2' && (await cnt(G1)) === '2', `房間 9：2 人（${await cnt(H1)}/${await cnt(G1)}）`);
    ok((await cnt(H2)) === '2' && (await cnt(G2)) === '2', `房間 10：2 人（${await cnt(H2)}/${await cnt(G2)}）`);
    const names = p => p.evaluate(() => [...document.querySelectorAll('[data-slots] *')].map(e => e.children.length ? '' : e.textContent).join(' '));
    ok(!/同學10|同學12/.test(await names(H1)) && !/同學9|同學11/.test(await names(H2)), '兩間名單沒有串房');
    await startFight(H1); await H1.waitForTimeout(4800);
    ok((await inBattle(H1)) && (await inBattle(G1)), '房間 9 進戰鬥');
    ok(!(await inBattle(H2)) && !(await inBattle(G2)) && (await inRoom(H2)) && (await inRoom(G2)), '房間 10 還在等待室，沒被拖進去');
    await startFight(H2); await H2.waitForTimeout(4800);
    ok((await inBattle(H2)) && (await inBattle(G2)), '房間 10 也能開打');
    const [a, c] = [await mon(H1), await mon(H2)]; await dmgNow(G1, a.max); await G1.waitForTimeout(4500);
    const c2 = await mon(H2); ok(c2 && !c2.over, '房間 9 打贏之後，房間 10 的戰鬥照樣進行');
    for (const p of [H1, H2, G1, G2]) noErr(p, '分頁 ' + p.seat);
    await closeAll(hub);
  }
  await b.close(); console.log(fails ? `\n${fails} 項失敗` : '\n全部通過'); process.exit(fails ? 1 : 0);
})();
