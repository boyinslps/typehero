/* 組隊酒館 3a 多人連線實測：2～5 個瀏覽器分頁同時進同一個房間（GDD §17、§23.3）。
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
    if (a.noParty) window.__NW_STAGES__ = ['1', '2b'];   // 這一台還不能組隊（M 情境：舊版快取網頁、酒館沒開）
    if (a.skew) { const _d = Date.now.bind(Date); Date.now = () => _d() + a.skew; }   // 這台電腦的時鐘不準（K 情境）
  }, { s: seed, hash, skew: o.skew || 0, noParty: !!o.noParty });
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
const joinHost = async (p, hostName) => { await openRooms(p); const r = await rowOf(p, hostName); if (!r) return false; const jb = await r.$('[data-join]'); if (!jb) { console.log('  沒有加入鈕，房間列：', (await r.textContent()).replace(/\s+/g, ' ')); return false; } await jb.evaluate(e => e.click()); return true; };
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

  if (want('A')) { /* A 正常打完：1 房主＋2 隊友 */
    say('A 正常打完（房主＋2 位隊友，三個分頁）');
    const hub = makeHub();
    const H = await open(b, hub, 9), G1 = await open(b, hub, 11), G2 = await open(b, hub, 12);
    await hostOpen(H);
    ok(await inRoom(H), '房主：開房後進等待室');
    ok(await joinHost(G1, '同學9'), '隊友 1：委託板房間分頁看得到房主的房間');
    await G1.waitForTimeout(800);
    ok(await joinHost(G2, '同學9'), '隊友 2：看得到房間');
    await G2.waitForTimeout(1200);
    ok((await cnt(H)) === '3' && (await cnt(G1)) === '3' && (await cnt(G2)) === '3', `三個分頁都看到 3 人（房主 ${await cnt(H)}／${await cnt(G1)}／${await cnt(G2)}）`);
    ok(await H.evaluate(() => window.__FS['mg_rooms/五年級3班_9號'].n) === 3, '房主把人數 n=3 寫回房間文件');
    await startFight(H); await H.waitForTimeout(4800);
    ok((await inBattle(H)) && (await inBattle(G1)) && (await inBattle(G2)), '三個人同時進入戰鬥畫面');
    const [mH, m1, m2] = [await mon(H), await mon(G1), await mon(G2)];
    ok(mH.max === m1.max && m1.max === m2.max, `三人看到同一個魔物最大血量（${mH.max}/${m1.max}/${m2.max}）`);
    await dmgNow(H, 100); await dmgNow(G1, 60); await dmgNow(G2, 40); await H.waitForTimeout(3600);
    const [h2, h3] = [await mon(G1), await mon(G2)];
    ok(Math.abs(h2.hp - (mH.max - 200)) <= 3 && Math.abs(h3.hp - (mH.max - 200)) <= 3, `3 秒回報後，隊友看到的共用血量 = 最大 − 200（${h2.hp}/${h3.hp}，最大 ${mH.max}）`);
    await dmgNow(G1, mH.max); await G1.waitForTimeout(3500);
    const ov = [await mon(H), await mon(G2)];
    ok(ov[0] === null || ov[0].over, '一人打倒魔物：房主跟著結束');
    ok(ov[1] === null || ov[1].over, '一人打倒魔物：另一位隊友跟著結束');
    await H.waitForTimeout(2500);
    for (const p of [H, G1, G2]) ok((await runs(p)).length === 0, `分頁座號 ${p.seat}：組隊場次不寫 mg_nw_runs`);
    ok(/最多傷害/.test(await G1.textContent('#nw-result').catch(() => '')) || (await G1.$('#nw-result [data-team]')) !== null, '結算畫面有隊伍貢獻');
    for (const p of [H, G1, G2]) noErr(p, '分頁 ' + p.seat);
    await sleep(500);
    ok((await H.evaluate(() => Object.keys(window.__FS).filter(k => k.startsWith('mg_rooms/')))).length === 0, '打完後房間與成員文件都清掉（房主分頁）');
    await closeAll(hub);
  }

  const fakeMem = (hub, seat, j) => hub.put(`mg_rooms/${idOf(9)}/members/${idOf(seat)}`, { name: '同學' + seat, cls: CLS, chibi: { style: 1, hair: 2, skin: 1 }, ready: true, dmg: 0, j, t: Date.now() });
  for (const [key, delay] of [['B', 0], ['B2', 250]]) if (want(key)) { /* B 同時按加入、房間滿 */
    say(`${key} 同時按加入${delay ? '＋網路延遲 ' + delay + 'ms' : ''}：房主＋1 位已在房內的隊友，3 位同時搶剩下 2 個位子（記憶體限制，分頁最多 4 個）`);
    const hub = makeHub(); hub.delay = delay;
    const H = await open(b, hub, 9); await hostOpen(H); await fakeMem(hub, 20, 1); await H.waitForTimeout(500);
    const G = []; for (const s of [11, 12, 13]) { const g = await open(b, hub, s); G.push(g); await openRooms(g); }
    await Promise.all(G.map(async g => { const r = await rowOf(g, '同學9'); await r.$eval('[data-join]', e => e.click()); }));
    await H.waitForTimeout(3500);
    const keys = await memKeys(H, 9);
    const inside = []; for (const g of G) inside.push(await inRoom(g));
    if (process.env.TH_DEBUG) for (const g of G) console.log('  [分頁', g.seat, '看到的 member]', JSON.stringify(await g.evaluate(() => Object.keys(window.__FS).filter(k => k.includes('/members/')).map(k => k.split('/members/')[1] + ':' + window.__FS[k].j))));
    if (process.env.TH_DEBUG) { console.log('  [中繼紀錄]', hub.log.filter(l => l.k.includes('/members/')).map(l => l.from + (l.del ? '刪' : '寫') + l.k.split('_').pop()).join(' ')); for (const p of hub.pages) console.log('  [分頁', p.seat, '的 member]', (await memKeys(p, 9)).map(k => k.split('_').pop()).join(',')); }
    console.log('  實際：member 文件', keys.length, '個；留在等待室的隊友', inside.filter(Boolean).length, '位；房主看到', await cnt(H), '人');
    ok(keys.length <= 4, `房間裡最多 4 個 member 文件（實際 ${keys.length}）`);
    ok(inside.filter(Boolean).length === 2, `3 位同時搶 2 個位子：恰好 2 位留在等待室（實際 ${inside.filter(Boolean).length}）`);
    ok((await cnt(H)) === '4', `房主看到 ${await cnt(H)}/4`);
    const out = G.filter((g, i) => !inside[i]);
    for (const g of out) ok(!!(await g.$('#nwbd-board')), '被擋下的人回到委託板');
    if (out[0]) { await out[0].click('[data-tab="rooms"]').catch(() => {}); await out[0].waitForTimeout(600); const r = await rowOf(out[0], '同學9'); ok(!r || await r.$('[data-join]') === null, '房滿後：被擋的人再看，沒有加入鈕（或看不到）'); }
    for (const p of hub.pages) noErr(p, '分頁 ' + p.seat);
    await closeAll(hub);
  }

  if (want('C')) { /* C 戰鬥中有人斷線（直接關分頁）＋房主離開 */
    say('C 戰鬥中一位隊友關掉分頁，剩下的繼續打贏');
    const hub = makeHub();
    const H = await open(b, hub, 9), G1 = await open(b, hub, 11), G2 = await open(b, hub, 12);
    await hostOpen(H); await joinHost(G1, '同學9'); await G1.waitForTimeout(500); await joinHost(G2, '同學9'); await G2.waitForTimeout(1000);
    await startFight(H); await H.waitForTimeout(4800);
    await dmgNow(G2, 30); await G2.waitForTimeout(3500);
    await G2.close(); await H.waitForTimeout(300);
    ok((await memKeys(H, 9)).length === 3, '隊友關分頁：沒有任何「離開」寫入，他的 member 文件還在（鬼魂）');
    const m = await mon(H);
    await dmgNow(H, m.max); await H.waitForTimeout(3500);
    const o = await mon(G1);
    ok(o === null || o.over, '隊友斷線：其他人照樣打贏、一起結束');
    ok((await runs(H)).length === 0 && (await runs(G1)).length === 0, '沒寫 mg_nw_runs');
    noErr(H, '房主'); noErr(G1, '隊友 1');
    await closeAll(hub);

    say('C2 房主在戰鬥中關分頁，隊友繼續打');
    const hub2 = makeHub();
    const H2 = await open(b, hub2, 9), A = await open(b, hub2, 11);
    await hostOpen(H2); await joinHost(A, '同學9'); await A.waitForTimeout(800);
    await startFight(H2); await H2.waitForTimeout(4800);
    await H2.close(); await A.waitForTimeout(500);
    const mm = await mon(A);
    ok(mm && !mm.over, '房主斷線：隊友的戰鬥沒有被中斷');
    await dmgNow(A, mm.max); await A.waitForTimeout(3500);
    ok(await A.evaluate(() => !window.__NWB || window.__NWB.S.over), '隊友自己打倒魔物，正常結算');
    await A.waitForTimeout(2000);
    noErr(A, '隊友');
    ok((await runs(A)).length === 0, '沒寫 mg_nw_runs');
    await closeAll(hub2);
  }

  if (want('D')) { /* D 等待室裡房主走了、房主關分頁、隊友關分頁 */
    say('D1 等待室：房主按「離開房間」，隊友被請回委託板');
    const hub = makeHub();
    const H = await open(b, hub, 9), G1 = await open(b, hub, 11), G2 = await open(b, hub, 12);
    await hostOpen(H); await joinHost(G1, '同學9'); await G1.waitForTimeout(500); await joinHost(G2, '同學9'); await G2.waitForTimeout(1000);
    await H.click('[data-act="leaveroom"]'); await H.waitForTimeout(1200);
    ok(!(await inRoom(G1)) && !!(await G1.$('#nwbd-board')), '隊友 1 回到委託板');
    ok(!(await inRoom(G2)) && !!(await G2.$('#nwbd-board')), '隊友 2 回到委託板');
    for (const p of [H, G1, G2]) { const left = await p.evaluate(() => Object.keys(window.__FS).filter(k => k.startsWith('mg_rooms/'))); ok(left.length === 0, `分頁 ${p.seat}：房間與成員文件都清乾淨` + (left.length ? '（剩 ' + left.map(k => k.split('/').slice(1).join('/')).join('、') + '）' : '')); }
    await closeAll(hub);

    say('D2 等待室：房主掉線（斷網後關分頁）→ 隊友自動退出、死房間不留在列表');
    const hub2 = makeHub();
    const H2 = await open(b, hub2, 9), A = await open(b, hub2, 11), L = await open(b, hub2, 12);
    await hostOpen(H2); await joinHost(A, '同學9'); await A.waitForTimeout(800);
    hub2.drop.add(9); await H2.close(); await A.waitForTimeout(26000);
    ok(!(await inRoom(A)) && !!(await A.$('#nwbd-board')), '房主掉線 20 秒後：隊友自己退出，回到委託板');
    await A.waitForTimeout(22000);
    await openRooms(L); const stale = await rowOf(L, '同學9');
    ok(!stale, '房主掉線 45 秒後：死房間不再出現在房間列表');
    noErr(A, '隊友');
    await closeAll(hub2);

    say('D2b 等待室：房主關分頁（有送出離開訊息）→ 隊友很快退出');
    const hub2b = makeHub();
    const H2b = await open(b, hub2b, 9), A2 = await open(b, hub2b, 11);
    await hostOpen(H2b); await joinHost(A2, '同學9'); await A2.waitForTimeout(800);
    await H2b.close(); await A2.waitForTimeout(3000);
    console.log('  實際：隊友', (await inRoom(A2)) ? '還在等待室（靠 20 秒掉線偵測）' : '3 秒內就退出了（pagehide 送出成功）');
    await A2.waitForTimeout(24000);
    ok(!(await inRoom(A2)), '不管 pagehide 有沒有送出，27 秒內隊友一定退出');
    await closeAll(hub2b);

    say('D3 等待室：隊友掉線（斷網後關分頁）→ 房主名單與人數更新，掉線的不算人數');
    const hub3 = makeHub();
    const H3 = await open(b, hub3, 9), B = await open(b, hub3, 11);
    await hostOpen(H3); await joinHost(B, '同學9'); await B.waitForTimeout(800);
    ok((await cnt(H3)) === '2', '先確認房主看到 2 人');
    hub3.drop.add(11); await B.close(); await H3.waitForTimeout(26000);
    ok((await cnt(H3)) === '1', `隊友掉線 20 秒後：房主看到 1 人（實際 ${await cnt(H3)}）`);
    ok((await memKeys(H3, 9)).length === 1, '房主把掉線隊友的文件清掉了');
    ok(await H3.evaluate(() => window.__FS['mg_rooms/五年級3班_9號'].n) === 1, '房間 n 回到 1');
    await closeAll(hub3);

    say('D4 隊友按「離開房間」：房主人數即時更新');
    const hub4 = makeHub();
    const H4 = await open(b, hub4, 9), C = await open(b, hub4, 11);
    await hostOpen(H4); await joinHost(C, '同學9'); await C.waitForTimeout(800);
    await C.click('[data-act="leaveroom"]'); await H4.waitForTimeout(900);
    ok((await cnt(H4)) === '1', '隊友離開：房主人數回到 1');
    ok(await H4.evaluate(() => window.__FS['mg_rooms/五年級3班_9號'].n) === 1, '房間文件 n 也回 1');
    await closeAll(hub4);
  }

  if (want('E')) { /* E 同時送出／同時打倒 */
    say('E 兩位隊友同一瞬間把魔物打倒');
    const hub = makeHub();
    const H = await open(b, hub, 9), G1 = await open(b, hub, 11), G2 = await open(b, hub, 12);
    await hostOpen(H); await joinHost(G1, '同學9'); await G1.waitForTimeout(500); await joinHost(G2, '同學9'); await G2.waitForTimeout(1000);
    await startFight(H); await H.waitForTimeout(4800);
    const m = await mon(H);
    await Promise.all([dmgNow(G1, m.max), dmgNow(G2, m.max), dmgNow(H, 50)]); await H.waitForTimeout(3800);
    for (const p of [H, G1, G2]) { const s = await mon(p); ok(s === null || s.over, `分頁 ${p.seat} 結束了`); }
    await H.waitForTimeout(2500);
    for (const p of [H, G1, G2]) { ok((await runs(p)).length === 0, `分頁 ${p.seat}：沒寫 mg_nw_runs`); noErr(p, '分頁 ' + p.seat); }
    const resN = await Promise.all([H, G1, G2].map(p => p.$$eval('#nw-result', e => e.length)));
    ok(resN.every(n => n <= 1), `每個分頁最多一張結算（${resN}）`);
    await closeAll(hub);
  }

  if (want('F')) { /* F 重複加入 */
    say('F1 同一位同學連點兩次「加入」');
    const hub = makeHub();
    const H = await open(b, hub, 9), G = await open(b, hub, 11);
    await hostOpen(H); await openRooms(G);
    const r = await rowOf(G, '同學9'); await r.$eval('[data-join]', e => { e.click(); e.click(); }); await G.waitForTimeout(1500);
    ok((await memKeys(H, 9)).length === 2, `連點加入：member 文件只有 2 個（房主＋他）（實際 ${(await memKeys(H, 9)).length}）`);
    ok((await cnt(H)) === '2', '房主看到 2 人');
    noErr(G, '隊友');
    await closeAll(hub);

    say('F2 同一位學生開兩個分頁都進同一房間：後進的留下、先進的自己退出');
    const hub2 = makeHub();
    const H2 = await open(b, hub2, 9), T1 = await open(b, hub2, 11), T2 = await open(b, hub2, 11);
    await hostOpen(H2); await joinHost(T1, '同學9'); await T1.waitForTimeout(800); await joinHost(T2, '同學9'); await T2.waitForTimeout(1800);
    ok(!(await inRoom(T1)) && !!(await T1.$('#nwbd-board')), '先進房的分頁自己退出，回委託板');
    ok(await inRoom(T2), '後進房的分頁還在等待室');
    ok((await cnt(H2)) === '2', `房主名單仍是 2 人（實際 ${await cnt(H2)}）`);
    ok((await memKeys(H2, 9)).length === 2, '他的 member 文件還在（退出的分頁沒有刪掉）');
    noErr(T1, '先退出的分頁');
    await closeAll(hub2);

    say('F3 房主自己點自己的房間');
    const hub3 = makeHub();
    const H3 = await open(b, hub3, 9);
    await hostOpen(H3); await H3.click('[data-act="leaveroom"]'); await H3.waitForTimeout(500);
    await hostOpen(H3);
    ok((await memKeys(H3, 9)).length === 1, '房主離開再開：只有一個 member 文件');
    await closeAll(hub3);
  }

  if (want('G')) { /* G 開打倒數中有人加入／離開（人數 n 不一致） */
    say('G 倒數 3 秒中，有人剛好進房（人數在各分頁不一致？）');
    const hub = makeHub();
    const H = await open(b, hub, 9), G1 = await open(b, hub, 11), L = await open(b, hub, 12);
    await hostOpen(H); await joinHost(G1, '同學9'); await G1.waitForTimeout(800);
    await openRooms(L); const rr = await rowOf(L, '同學9');
    await startFight(H); await H.waitForTimeout(300);
    await rr.$eval('[data-join]', e => e.click());   // 列表是舊的（還是 open），加入前會重讀房間，可能被擋，也可能擠進去
    await H.waitForTimeout(5200);
    const st = [await mon(H), await mon(G1)];
    console.log('  實際：房主血量上限', st[0] && st[0].max, '；隊友 1', st[1] && st[1].max, '；遲到者', (await inBattle(L)) ? '也在戰鬥' : (await inRoom(L)) ? '卡在等待室' : '被擋回委託板');
    ok(st[0] && st[1] && st[0].max === st[1].max, '倒數中有人進房：房主與隊友的魔物血量上限一致');
    ok(!(await inRoom(L)), '遲到者不會卡在等待室');
    await closeAll(hub);
  }

  if (want('H')) { /* H 網路慢 */
    say('H 網路慢（每筆房間資料晚 1.5 秒才到）：加入、開始、結束');
    const hub = makeHub(); hub.delay = 1500;
    const H = await open(b, hub, 9), G = await open(b, hub, 11);
    await hostOpen(H); await H.waitForTimeout(1800);
    ok(await joinHost(G, '同學9'), '隊友在 1.5 秒後看得到房間');
    await G.waitForTimeout(2800);
    ok((await cnt(H)) === '2', '房主 1.5 秒後看到隊友（2 人）');
    await startFight(H); await H.waitForTimeout(5600);
    ok((await inBattle(H)) && (await inBattle(G)), '兩邊都進了戰鬥（隊友慢 1.5 秒收到出發）');
    const [a, c] = [await mon(H), await mon(G)];
    ok(a.max === c.max, `血量上限一致（${a.max}/${c.max}）`);
    await dmgNow(H, a.max); await H.waitForTimeout(5200);
    const o = await mon(G);
    ok(o === null || o.over, '慢網路下隊友最終也收到「打贏」並結束');
    ok((await runs(G)).length === 0, '沒寫 mg_nw_runs');
    for (const p of hub.pages) noErr(p, '分頁 ' + p.seat);
    await closeAll(hub);
  }

  if (want('L')) { /* L 隊友沒按「離開房間」就走掉（背包→改造型），回頭自己開房：房主要是自己、不能寫進舊房間（老師 2026-12-16：進房看不到房主） */
    say('L 隊友從等待室走別的路離開，再自己開房：自己的房間裡有自己（房主），舊房間沒有他');
    const hub = makeHub();
    const H = await open(b, hub, 9), G = await open(b, hub, 11);
    await hostOpen(H); ok(await joinHost(G, '同學9'), '隊友加入'); await G.waitForTimeout(1200);
    await G.keyboard.press('b'); await G.waitForTimeout(500); await G.click('[data-bag-act="creator"]'); await G.waitForTimeout(600); await G.click('[data-save]'); await G.waitForTimeout(600); await G.click('[data-bag-close]'); await G.waitForTimeout(400);
    await hostOpen(G); await G.waitForTimeout(1500);
    ok(!!(await G.$('[data-pstart]')), '自己開的房：有「開始討伐」鈕（是房主）');
    ok((await memKeys(G, 11)).some(k => k.endsWith('/' + idOf(11))), '自己的房間裡有自己的成員文件');
    await H.waitForTimeout(800);
    ok(!(await memKeys(H, 9)).some(k => k.endsWith('/' + idOf(11))), '舊房間（同學9）裡已經沒有他');
    const C3 = await open(b, hub, 12); ok(await joinHost(C3, '同學11'), '第三位同學加入他的房間'); await C3.waitForTimeout(1500);
    const slots = await C3.textContent('[data-slots]');
    ok(/同學11[\s\S]*房主/.test(slots) && /同學12/.test(slots) && (await cnt(C3)) === '2', `加入的人看得到房主與自己（${slots.replace(/\s+/g, ' ')}）`);
    for (const p of [H, G, C3]) noErr(p, '分頁 ' + p.seat);
    await closeAll(hub);
  }
  if (want('L2')) { /* L2 房主沒按「離開房間」就走掉（背包→改造型）：房間要一起收掉，列表上不能留一間沒有房主的房間 */
    say('L2 房主從等待室走別的路離開：房間跟著關掉');
    const hub = makeHub();
    const H = await open(b, hub, 9), G = await open(b, hub, 11);
    await hostOpen(H); await H.waitForTimeout(500);
    await H.keyboard.press('b'); await H.waitForTimeout(500); await H.click('[data-bag-act="creator"]'); await H.waitForTimeout(1200);
    ok(!(await H.evaluate(() => Object.keys(window.__FS).some(k => k.startsWith('mg_rooms/')))), '房主走掉：房間文件與成員文件都刪了');
    await openRooms(G); await G.waitForTimeout(600);
    ok(!(await rowOf(G, '同學9')), '同學的列表上沒有那間房');
    noErr(H, '房主'); noErr(G, '同學');
    await closeAll(hub);
  }
  if (want('M')) { /* M 房主那台還不能組隊（舊版快取網頁；2026-12-16 前是 Lv8 以下）照樣從委託板開房：列表上不能讓同學進去一個沒有房主的房間（老師 2026-12-16 回報的情形） */
    say('M 房主那台不能組隊開的房（單人房）：同學不會被放進一個沒有房主的房間');
    const hub = makeHub();
    const H = await open(b, hub, 9, { noParty: true }), G = await open(b, hub, 11);
    await hostOpen(H); await openRooms(G); await G.waitForTimeout(600);
    const r = await rowOf(G, '同學9');
    if (r && await r.$('[data-join]')) { await r.$eval('[data-join]', e => e.click()); await G.waitForTimeout(2500); }
    const alone = await inRoom(G) && (await cnt(G)) === '1';
    ok(!alone, '不會一個人待在沒有房主的等待室');
    ok(!(await inRoom(G)), '沒有進到那間房（看不到或進不去）');
    noErr(H, '房主'); noErr(G, '同學');
    await closeAll(hub);
  }
  if (want('K')) { /* K 房主電腦時鐘慢 2 分鐘（學校電腦常見）：同學還是要看得到、進得去（老師 2026-12-16 回報「看不到彼此」） */
    say('K 房主電腦時鐘慢 2 分鐘：同學看得到房間、進得去');
    const hub = makeHub();
    const H = await open(b, hub, 9, { skew: -120000 }), G = await open(b, hub, 11);
    await hostOpen(H); await openRooms(G); await G.waitForTimeout(8000);
    ok(!!(await rowOf(G, '同學9')), '時鐘慢的房主：7 秒後的列表看得到他的房間');
    ok(await joinHost(G, '同學9'), '時鐘慢的房主：按得到加入'); await G.waitForTimeout(1200);
    ok((await cnt(H)) === '2', '房主那邊看到 2 人');
    await G.setViewportSize({ width: 1366, height: 768 }); await G.click('[data-act="leaveroom"]').catch(() => {}); await G.waitForTimeout(600); await openRooms(G); await G.waitForTimeout(8000);
    const r = await rowOf(G, '同學9'); const w = r ? await r.evaluate(e => e.getBoundingClientRect().width) : 0;
    ok(w > 300, `1366 寬：房間列佔滿整列，不會擠成直排（寬 ${Math.round(w)}px）`);
    noErr(H, '房主'); noErr(G, '同學');
    await closeAll(hub);
  }
  await b.close();
  console.log(fails ? `\n${fails} 項失敗` : '\n全部通過');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
