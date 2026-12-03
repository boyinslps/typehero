/* 閃避／防禦「做了卻不算」（nw42）：nw40 的 guard() 是在出手前 0.5 秒才按 Alt，所以沒重現學生的狀況。
   真實學生是「藍色一出現就按 Alt」：盾只舉 1.5 秒、藍色在出手前 3.3 秒就出現，盾在出手前收掉 → 被打到、defOk 不加。
   這支用「學生真實的按法」逐種驗：太早按、剛好按、沒按、按住不放、閃避的單線／夾擊（含邊線要按兩次）、咕咕鳥不會出防禦招，
   並驗戰鬥中的主線進度、失敗原因提示、等待／現在的提示切換，以及計數有寫進存檔。 */
const { chromium } = require('playwright'); const fs = require('fs');
const path = require('path'); const M = path.join(__dirname, 'mock') + '/'; const OUT = process.argv[2] || require('os').tmpdir();
const PORT = process.env.PORT || 8765;
const css = require('./tw.js')(OUT);
const NOTICE_ID = /export const NOTICES = \[\s*\{ id: '([^']+)'/.exec(fs.readFileSync(path.join(__dirname, '../../nw-data.js'), 'utf8'))[1];
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const ID = '五年級3班_5號', CLS = '五年級3班';
const PRE = ['1-0', '1-0a', '1-1', '1-1u', '1-5', '1-2', '1-2u'];   // 1-3 前面的主線都做完了

async function open(browser, o = {}) {
  const p = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  const errs = []; p.on('dialog', d => d.accept());
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  const { sha256Hex } = await import('../../nw-access.js');
  const hash = await sha256Hex('Test-Pass_9!x');
  const seed = { ['mg_scores/' + ID]: { className: CLS, seat: 5, name: '小明', bestLevel: 10, bestScore: 20, scoreVer: 2, plays: 9, tutorialDone: true, talentIntroDone: true, tier: 'B', balanceVer: 3, punctDone: true,
    nw: Object.assign({ v: 1, savedAt: 5, look: { style: 1, hair: 2, skin: 1 }, starter: 'dagger', hunts: 5, hr: 4, quest: { done: PRE.slice() }, zone: { grass: 5 }, dex: { coo: 1, frog: 1, shroom: 1 }, fb: { coo: 'skip', frog: 'skip', shroom: 'skip' }, tm: { m_dodge: 1, m_defend: 1, m_attack: 1 }, intro: { hub: 1, notice: 1 }, seenNotice: NOTICE_ID, nameSet: 1, nameNote: 1 }, o.nw || {}) } };
  await p.addInitScript(a => {
    window.__FS = a.s; window.__RULES = true; window.__NW_LVGATE__ = a.lv; localStorage.clear(); localStorage.setItem('mg_nw_fast', '1');
    window.__NW_CODE_HASH__ = a.hash; localStorage.setItem('mg_nw_code', a.hash); window.__NW_NOGIFT__ = true; window.__NW_NOINTRO__ = true;
    window.confetti = () => {}; window.html2canvas = async () => document.createElement('canvas');
    window.__NW_STAGES__ = ['1', '2b', '3s']; window.__NW_ELITE__ = false; window.__BOARD_ROT__ = false;
    window.__tOff = 0; const _n = performance.now.bind(performance); performance.now = () => _n() + window.__tOff;
  }, { s: seed, hash, lv: !!o.lvgate });
  await p.route('**/*', r => {
    const u = r.request().url();
    if (u.startsWith('http://localhost')) return r.continue();
    if (u.includes('cdn.tailwindcss.com')) return r.fulfill({ contentType: 'application/javascript', body: `const s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.appendChild(s);` });
    const m = u.includes('firebase-app') ? 'app.js' : u.includes('firebase-auth') ? 'auth.js' : u.includes('firebase-firestore') ? 'fs.js' : null;
    if (m) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(M + m, 'utf8') });
    return r.abort();
  });
  await p.goto(`http://localhost:${PORT}/index.html`); await p.waitForFunction(() => window.__NWG, null, { timeout: 15000 }); await p.waitForTimeout(500);
  await p.selectOption('#in-grade', '五年級'); await p.selectOption('#in-class', '3班'); await p.fill('#in-seat', '5'); await p.waitForTimeout(900);
  await p.click('#btn-enter'); await p.waitForTimeout(1000);
  p.errs = errs;
  await p.click('#nw-door'); await p.waitForFunction(() => window.__NWV, null, { timeout: 12000 }); await p.waitForTimeout(500);
  return p;
}

const qText = p => p.$$eval('#nwb-q .zy-han', els => els.map(e => e.textContent).join(''));
async function answer(p) { await p.fill('#nwb-in', await qText(p)); await p.waitForTimeout(480); await p.press('#nwb-in', 'Enter'); await p.waitForTimeout(80); }
const room = async (p, region, mon, star) => {
  if (!(await p.$('#nwbd-board'))) await p.click('.vb[data-bld="board"]');
  await p.waitForSelector('#nwbd-board');
  await p.click(`.qs[data-q="${region}:${mon}:${star || 1}"]`);
  await p.click('[data-go]'); await p.waitForSelector('[data-view="room"]');
};
/* 用遊戲自己的攻擊表（不指定 __NW_ATTACKS__），只指定這一招的樣子；魔物不自己出招，由測試排 */
const start = async p => {
  await p.click('[data-act="startroom"]'); await p.waitForFunction(() => window.__NWB, null, { timeout: 8000 }); await p.waitForTimeout(150);
  await p.evaluate(() => { window.__NWB.S.nextCast = 1e9; });
};
const S = (p, f) => p.evaluate(`(() => { const S = window.__NWB.S; return (${f})(S); })()`);
const cast = async (p, kind) => {
  await p.evaluate(k => { window.__NW_PATTERN__ = k; window.__NWB.S.nextCast = 0; }, kind);
  await p.waitForFunction(() => window.__NWB.S.cast, null, { timeout: 5000 });
  await p.evaluate(() => { const S = window.__NWB.S; S.nextCast = 1e9; const c = S.cast; if (c.strikes.length === 1 && !c.strikes[0].slam) c.strikes[0].lane = (S.lane + 1) % 3; });
};
const toWarn = p => p.evaluate(() => { const c = window.__NWB.S.cast, w = Math.min(...c.strikes.map(x => x.warn)); window.__tOff += (w - performance.now() / 1000 + 0.15) * 1000; });
const toHit = p => p.evaluate(() => { const c = window.__NWB.S.cast; window.__tOff += (c.hitAt - performance.now() / 1000 + 0.2) * 1000; });
const near = p => p.evaluate(() => { const c = window.__NWB.S.cast; window.__tOff += (c.hitAt - 0.5 - performance.now() / 1000) * 1000; });
const settle = async p => { await p.waitForFunction(() => !window.__NWB.S.cast, null, { timeout: 5000 }); await p.waitForTimeout(100); };
const dodge = async p => { await cast(p, 'single'); await toWarn(p); await toHit(p); await settle(p); };
const guard = async p => { await cast(p, 'slam'); await toWarn(p); await p.waitForTimeout(150); await near(p); await p.waitForTimeout(100); await p.keyboard.down('Alt'); await p.keyboard.up('Alt'); await toHit(p); await settle(p); };
/* 把魔物打到剩一點血，答一題就贏；等結算畫面出來再關掉回村 */
async function win(p) {
  await p.evaluate(() => { const S = window.__NWB.S; S.mon.hp = 1; S.me.hp = S.me.max; });
  for (let i = 0; i < 6; i++) { if (await p.evaluate(() => window.__NWB.S.over)) break; await answer(p); }
  await p.waitForSelector('#nwb-root', { state: 'detached', timeout: 8000 }).catch(() => {});
  await p.waitForSelector('.nw-sheet [data-close], [data-close]', { timeout: 8000 }); await p.waitForTimeout(1800);   // 結算數字跳完
  await p.click('[data-close]'); await p.waitForTimeout(600);
}
const nw = (p, f) => p.evaluate(`(() => { const nw = window.__NWG.nw; return (${f})(nw); })()`);
const cur = p => nw(p, 'nw => nw.quest.done.join(",")');


const prog = p => p.evaluate(() => { const e = document.getElementById('nwb-qprog'); return e && e.style.display !== 'none' ? e.textContent : null; });
const stance = p => p.evaluate(() => document.querySelector('.nwb-stance .row b, .nwb-stance [id$="-nm"], .nwb-stance') && document.querySelector('.nwb-stance').textContent);
const toastText = p => p.evaluate(() => [...document.querySelectorAll('body *')].map(e => e.children.length === 0 ? e.textContent : '').filter(t => /盾舉太早|沒有舉盾/.test(t)).join('|'));
const hpFull = p => p.evaluate(() => { const S = window.__NWB.S; S.me.hp = S.me.max; });
/* 時間跳到「出手前 x 秒」 */
const toBefore = (p, x) => p.evaluate(x => { const c = window.__NWB.S.cast; window.__tOff += (c.hitAt - x - performance.now() / 1000) * 1000; }, x);
const alt = async p => { await p.keyboard.down('Alt'); await p.keyboard.up('Alt'); };

(async () => {
  const b = await chromium.launch();
  let p = await open(b);
  ok(await p.evaluate(async () => { const m = await import('/nw-data.js'); return !m.attacksFor('coo', 1, true).includes('slam') && m.attacksFor('frog', 1, true).includes('slam') && m.attacksFor('shroom', 1, true).includes('slam'); }), '咕咕鳥沒有重壓（防禦只能從泡泡蛙、跳跳菇來），任務說明要講清楚');
  await room(p, 'grass', 'frog', 1); await start(p);
  ok((await prog(p)) === '主線：閃避 0/5　防禦 0/5', '戰鬥中顯示主線進度：' + await prog(p));

  /* 一、學生真實按法：藍色一出現就按一下 Alt → 盾在出手前收掉，被打到、防禦不加 */
  await cast(p, 'slam'); await toWarn(p); await p.waitForTimeout(150);
  ok(/先等一下/.test(await stance(p)), '藍色剛出現：提示「先等一下」，不是叫人馬上按 · ' + (await stance(p)).replace(/\s+/g, ' '));
  await alt(p); await toHit(p); await settle(p);
  let r = await S(p, 'S => ({ ok: S.defOk, all: S.defAll })');
  ok(r.ok === 0 && r.all === 1, `太早按一下：被打到、不算防禦（${r.ok}/${r.all}）`);
  ok(/盾舉太早/.test(await toastText(p)), '被打到有說明原因：太早按');
  await hpFull(p);

  /* 二、照提示做：等到「現在」才按 → 算 */
  await cast(p, 'slam'); await toWarn(p); await p.waitForTimeout(150);
  await toBefore(p, 1.4); await p.waitForTimeout(150);
  ok(/現在/.test(await stance(p)), '倒數剩 1.5 秒內：提示換成「現在！按 Alt」· ' + (await stance(p)).replace(/\s+/g, ' '));
  await alt(p); await toHit(p); await settle(p);
  r = await S(p, 'S => ({ ok: S.defOk, all: S.defAll })');
  ok(r.ok === 1 && r.all === 2, `看到「現在」才按：擋住（${r.ok}/${r.all}）`);
  ok((await prog(p)) === '主線：閃避 0/5　防禦 1/5', '進度跟著加：' + await prog(p));

  /* 三、完全沒按 */
  await hpFull(p);
  await cast(p, 'slam'); await toWarn(p); await toHit(p); await settle(p);
  r = await S(p, 'S => ({ ok: S.defOk, all: S.defAll })');
  ok(r.ok === 1 && r.all === 3, `沒按 Alt：被打到（${r.ok}/${r.all}）`);
  ok(/沒有舉盾/.test(await toastText(p)), '沒按有說明：沒有舉盾');

  /* 四、按住 Alt 不放（鍵盤連發）也算，盾一直續 */
  await hpFull(p);
  await cast(p, 'slam'); await toWarn(p); await p.waitForTimeout(150);
  await p.keyboard.down('Alt');
  for (let i = 0; i < 3; i++) { await p.evaluate(() => { window.__tOff += 800; }); await p.keyboard.down('Alt'); await p.waitForTimeout(60); }
  await p.keyboard.up('Alt'); await toHit(p); await settle(p);
  r = await S(p, 'S => ({ ok: S.defOk, all: S.defAll })');
  ok(r.ok === 2 && r.all === 4, `按住不放：擋住（${r.ok}/${r.all}）`);

  /* 五、閃避：單線（站著不動剛好不在紅線上也算）、單線按一次換開、夾擊從中線按一次 */
  const d0 = await S(p, 'S => S.dodgeOk');
  await cast(p, 'single'); await toWarn(p); await toHit(p); await settle(p);
  ok(await S(p, 'S => S.dodgeOk') === d0 + 1, '單線：不在紅線上就算閃避成功');
  await p.evaluate(() => { window.__NW_PATTERN__ = 'single'; window.__NWB.S.nextCast = 0; }); await p.waitForFunction(() => window.__NWB.S.cast);
  await p.evaluate(() => { const S = window.__NWB.S; S.nextCast = 1e9; S.cast.strikes[0].lane = S.lane; });   // 紅線正好在腳下
  await toWarn(p); await p.keyboard.press('ControlLeft'); await toHit(p); await settle(p);
  ok(await S(p, 'S => S.dodgeOk') === d0 + 2, '單線在腳下：按一次 Ctrl 換開就算');
  await p.evaluate(() => { window.__NW_PATTERN__ = 'pair'; window.__NWB.S.nextCast = 0; }); await p.waitForFunction(() => window.__NWB.S.cast);
  await p.evaluate(() => { const S = window.__NWB.S; S.nextCast = 1e9; S.lane = 1; S.cast.strikes = [0, 1, 2].filter(l => l !== 0).map(l => ({ lane: l, warn: S.cast.strikes[0].warn, hit: S.cast.strikes[0].hit, mul: 1 })); });
  await toWarn(p); await p.keyboard.press('ControlLeft'); await toHit(p); await settle(p);
  ok(await S(p, 'S => S.dodgeOk') === d0 + 3, '夾擊：從中線往安全那條按一次 Ctrl 就算');
  /* 邊線：人在最左，安全線在最右，只按一次 Ctrl 會停在中線（紅線上）→ 被打到；這是 nw37 的結論，判定合理，所以只確認提示有講「每按一次移一格」 */
  await hpFull(p);
  await p.evaluate(() => { window.__NW_PATTERN__ = 'pair'; window.__NWB.S.nextCast = 0; }); await p.waitForFunction(() => window.__NWB.S.cast);
  await p.evaluate(() => { const S = window.__NWB.S; S.nextCast = 1e9; S.lane = 0; S.cast.strikes = [0, 1].map(l => ({ lane: l, warn: S.cast.strikes[0].warn, hit: S.cast.strikes[0].hit, mul: 1 })); });
  await toWarn(p); await p.keyboard.press('ControlRight'); await toHit(p); await settle(p);
  ok(await S(p, 'S => S.dodgeOk') === d0 + 3, '邊線只按一次 Ctrl：停在中線，被打到（不算）');
  await hpFull(p);
  await p.evaluate(() => { window.__NW_PATTERN__ = 'pair'; window.__NWB.S.nextCast = 0; }); await p.waitForFunction(() => window.__NWB.S.cast);
  await p.evaluate(() => { const S = window.__NWB.S; S.nextCast = 1e9; S.lane = 0; S.cast.strikes = [0, 1].map(l => ({ lane: l, warn: S.cast.strikes[0].warn, hit: S.cast.strikes[0].hit, mul: 1 })); });
  await toWarn(p); await p.keyboard.press('ControlRight'); await p.keyboard.press('ControlRight'); await toHit(p); await settle(p);
  ok(await S(p, 'S => S.dodgeOk') === d0 + 4, '邊線按兩次 Ctrl：算');

  /* 六、打贏後計數進存檔（本機與雲端） */
  await win(p);
  const st = await nw(p, 'nw => ({ d: nw.stat.dodgeOk, f: nw.stat.defOk })');
  const cloud = await p.evaluate(() => window.__FS['mg_scores/五年級3班_5號'].nw.stat);
  ok(st.d >= 4 && st.f === 2 && cloud.dodgeOk === st.d && cloud.defOk === st.f, `存檔與雲端計數一致 ${JSON.stringify(st)} / ${cloud.dodgeOk},${cloud.defOk}`);

  /* 七、任務說明：被打到 2 次以上就多一句提示；說明有講泡泡蛙／跳跳菇、Alt 時機 */
  const tip = await p.evaluate(async () => { const m = await import('/nw-data.js'); const q = m.MAIN_QUESTS.find(x => x.id === '1-3'); return { hint: q.hint, prog: q.prog({ stat: { dodgeOk: 5, defOk: 1, defAll: 4 } }) }; });
  ok(/1\.5 秒/.test(tip.hint) && /泡泡蛙/.test(tip.hint) && /1\.5 秒/.test(tip.prog), '1-3 的說明與進度提示講了 Alt 時機與哪隻魔物 · ' + tip.prog);
  ok(p.errs.length === 0, '沒有 JS 錯誤 ' + p.errs.join('|'));
  await p.close();

  /* 八、1-3 完成後戰鬥中不再顯示主線進度 */
  p = await open(b, { nw: { quest: { done: PRE.concat('1-3') } } });
  await room(p, 'grass', 'frog', 1); await start(p);
  ok((await prog(p)) === null, '1-3 完成後不顯示進度');
  await p.close();

  await b.close();
  console.log(fails ? `\n${fails} 個失敗` : '\n全部通過'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
