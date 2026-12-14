#!/usr/bin/env node
/* Firestore 寫入基準：用假 Firebase 的 window.__WRITES 錄下幾個代表流程「寫了哪些路徑、哪些欄位」，
   存到 __writes__/<流程>.json。重建 Firebase 轉接層（F 包）與存檔層時，用 --check 證明寫入沒有悄悄改變。
     node tools/browser-test/writes-baseline.mjs            重新錄製並覆蓋基準
     node tools/browser-test/writes-baseline.mjs --check    重新錄製後跟基準比對，有差異印出並 exit 1
     node tools/browser-test/writes-baseline.mjs --only craft,mail   只錄指定流程
   為什麼只存「路徑＋鍵集合」不存值與次數：值含時間與亂數、次數取決於存檔延遲，這兩樣會讓基準每次不同；
   而重建要守住的是「寫到哪、寫哪些欄位、用 set／update／delete 哪一種」。
   路徑裡的時間戳與隨機 id（回報、每場紀錄）換成 {t}／{id}；同一筆寫入只記一次。
   需要 playwright（NODE_PATH=$(npm root -g)）；伺服器用 TH_BASE（或 TH_PORT，預設 8765），沒人聽就自己起 python3 http.server。 */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const OUT_DIR = path.join(HERE, '__writes__');
const M = path.join(HERE, 'mock') + '/';
const OUT = process.env.TH_OUT || os.tmpdir();
const PORT = process.env.TH_PORT || 8765;
const BASE = process.env.TH_BASE || `http://localhost:${PORT}`;
const args = process.argv.slice(2);
const CHECK = args.includes('--check');
const ONLY = (args.find(a => a.startsWith('--only=')) || '').slice(7) || (args.includes('--only') ? args[args.indexOf('--only') + 1] : '');

const ID = '五年級3班_5號', CLS = '五年級3班';

/* ── 伺服器 ── */
async function alive() { try { return (await fetch(BASE + '/index.html', { signal: AbortSignal.timeout(2000) })).ok; } catch { return false; } }
let server = null;
async function ensureServer() {
  if (await alive()) return;
  const u = new URL(BASE);
  server = spawn('python3', ['-m', 'http.server', u.port || '80'], { cwd: ROOT, stdio: 'ignore' });
  for (let i = 0; i < 30 && !(await alive()); i++) await new Promise(r => setTimeout(r, 300));
  if (!(await alive())) throw new Error('伺服器起不來：' + BASE);
}

/* ── 頁面 ── */
const { chromium } = require('playwright');
const css = require('./tw.js')(OUT);
const NOTICE_ID = /export const NOTICES = \[\s*\{ id: '([^']+)'/.exec(fs.readFileSync(path.join(ROOT, 'data/notices.js'), 'utf8'))[1];
const RICH_NW = () => ({
  v: 1, savedAt: 5, look: { style: 1, hair: 2, skin: 1 }, starter: 'dagger', hunts: 12, hr: 5, hrExp: 30, coins: 500,
  mats: { shroom_cap: 3, coo_feather: 6 }, items: {}, bp: ['bp_cloth_hat'], zone: { grass: 5 }, dex: { coo: 3, frog: 2, shroom: 1 },
  quest: { done: ['1-0', '1-0a', '1-1', '1-2', '1-3'] }, questV: 1, tm: { m_dodge: 1, m_defend: 1, m_attack: 1 }, intro: { hub: 1, notice: 1, forge: 1, storage: 1, shop: 1 },
  seenNotice: NOTICE_ID, nameSet: 1, nameNote: 1, fb: { coo: 1, frog: 1, shroom: 1 }, unl: { storage: 2, forge: 2, shop: 2 }, unlV: 1,
  gearV: 1, gear: [{ id: 'g1', k: 'w_dagger', c: 'gray', p: 0, s: 1, t: 1 }], eq: { weapon: 'g1', helm: null, armor: null, gloves: null, boots: null }
});
const scoresDoc = nw => ({ className: CLS, seat: 5, name: '小明', bestLevel: 10, bestScore: 20, scoreVer: 2, plays: 9, tutorialDone: true, talentIntroDone: true, tier: 'B', balanceVer: 3, punctDone: true, nw });

async function open(browser, o = {}) {
  const p = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  const errs = []; p.on('dialog', d => d.accept());
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  const { sha256Hex } = await import(path.join(ROOT, 'nw-access.js'));
  const hash = await sha256Hex('Test-Pass_9!x');
  const seed = Object.assign({ ['mg_scores/' + ID]: scoresDoc(Object.assign(RICH_NW(), o.nw || {})) }, o.docs || {});
  await p.addInitScript(a => {
    window.__FS = a.s; window.__RULES = true; localStorage.clear(); localStorage.setItem('mg_nw_fast', '1');
    window.__NW_CODE_HASH__ = a.hash; localStorage.setItem('mg_nw_code', a.hash); window.__NW_NOGIFT__ = true; window.__NW_NOINTRO__ = true;
    window.confetti = () => {}; window.html2canvas = async () => document.createElement('canvas');
    window.__NW_STAGES__ = a.stages; window.__BOARD_ROT__ = false; window.__NW_LVGATE__ = false; window.__NW_ELITE__ = false; window.__NW_SIDE__ = false;
    window.__NW_ATTACKS__ = []; window.__NW_LOOT__ = false;   /* 旗標預設開之後，這份基準仍錄舊路徑（打造等）；旗標開的存檔欄位由 nw49 與 FIREBASE-DATA 的 lv／r／g: 鍵負責 */
  }, { s: seed, hash, stages: o.stages || ['1', '2b'] });
  await p.route('**/*', r => {
    const u = r.request().url();
    if (u.startsWith('http://localhost')) return r.continue();
    if (u.includes('cdn.tailwindcss.com')) return r.fulfill({ contentType: 'application/javascript', body: `const s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.appendChild(s);` });
    const m = u.includes('firebase-app') ? 'app.js' : u.includes('firebase-auth') ? 'auth.js' : u.includes('firebase-firestore') ? 'fs.js' : null;
    if (m) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(M + m, 'utf8') });
    return r.abort();
  });
  await p.goto(BASE + '/index.html'); await p.waitForFunction(() => window.__NWG, null, { timeout: 15000 }); await p.waitForTimeout(500);
  await p.selectOption('#in-grade', '五年級'); await p.selectOption('#in-class', '3班'); await p.fill('#in-seat', '5'); await p.waitForTimeout(900);
  await p.click('#btn-enter'); await p.waitForTimeout(1000);
  p.errs = errs;
  return p;
}
const enterNw = async p => { await p.click('#nw-door'); await p.waitForFunction(() => window.__NWV, null, { timeout: 12000 }); await p.waitForTimeout(700); await dismissGifts(p); };
const dismissGifts = async p => { for (let i = 0; i < 12; i++) { if (!(await p.$('#nw-gift'))) break; await p.evaluate(() => { const g = [...document.querySelectorAll('#nw-gift [data-ok]')].pop(); if (g) g.click(); }); await p.waitForTimeout(250); } };
/* 存檔有 800ms 延遲：等雲端追上本機，這樣兩次錄製都一定包含那筆存檔寫入 */
const syncWait = p => p.waitForFunction(d => { const c = (window.__FS[d] || {}).nw, n = window.__NWG.nw; return c && n && c.savedAt === n.savedAt && c.savedAt > 5; }, 'mg_scores/' + ID, { timeout: 8000 }).catch(() => {});
const fakeRes = () => {
  const q = Array.from({ length: 12 }, () => [2, 5, 2400, 2]);
  const cor = q.reduce((a, x) => a + x[3], 0), act = Math.round(q.reduce((a, x) => a + x[2], 0)) / 1000;
  return { rk: 'grass', mk: 'coo', star: 1, lv: 1, qb: '6:0', result: 'win', secs: 80, accuracy: 0.96, answered: q.length, ans: q.length, cor, typ: cor + 1, keys: q.reduce((a, x) => a + x[1], 0), nokey: 0, act, cpm: Math.round(cor / act * 600) / 10,
    dodgeOk: 0, dodgeAll: 0, defOk: 0, defAll: 0, maxCombo: 5, flags: { fast: 0, paste: 0, wrong: 1 }, tier: 'B', weapon: 'dagger', wk: 'dagger', atk: 105, pw: 40, valid: true, lvAcc: true, q,
    live: 70, idle: 10, frac: 1, fEff: 1, flow: 'normal', guards: 0, vines: 0, dodgeReal: 0, react: [] };
};
const mail = (aud, o = {}) => Object.assign({ aud, title: '信', body: '內容', items: [{ type: 'coins', n: 10 }], from: '老師', sendAt: 1, expireAt: 0, t: 1, src: 'manual' }, o);

/* ── 流程：每個回傳 { page, 做完後要等的事 }；錄的是這個頁面整段的 __WRITES ── */
const FLOWS = {
  /* 登入並進新世界：只該寫 mg_scores 自己那份（與每日登入類的紀錄） */
  async login(b) { const p = await open(b); await enterNw(p); await syncWait(p); return p; },
  /* 打一場（用 finishHunt 餵假結果，nw34／nw36 同款）：存檔、每場紀錄 */
  async hunt(b) {
    const p = await open(b); await enterNw(p);
    await p.evaluate(r => { r.t0 = Date.now(); window.__NWG.finishHunt(r); }, fakeRes());
    await syncWait(p); await p.waitForTimeout(1200); return p;
  },
  /* 打造布帽，用光蘑菇傘：材料歸零走 delete（F 包要改成 deleteField 時，這份基準會出現 mats.*(deleteField)） */
  async craft(b) {
    const p = await open(b, { nw: { mats: { shroom_cap: 3, coo_feather: 6 }, coins: 300 } }); await enterNw(p);
    await p.evaluate(() => window.__NWV.teleport('forge')); await p.waitForTimeout(250); await p.click('[data-bld="forge"]'); await p.waitForTimeout(500); await dismissGifts(p); await p.waitForTimeout(300);
    await p.click('#nw-forge [data-craft="cloth_hat:gray"]'); await p.waitForTimeout(200);
    await p.click('#nw-forge [data-prefer="shroom_cap"]'); await p.waitForTimeout(150);
    await p.click('#nw-forge [data-do-craft]'); await p.waitForSelector('#nw-forge [data-result]', { timeout: 4000 });
    await syncWait(p); return p;
  },
  /* 商店買一個（階段 3s 用 __NW_STAGES__ 強制開，預設商店是關的） */
  async shop(b) {
    const p = await open(b, { stages: ['1', '2b', '3s'], nw: { coins: 1000, dex: { coo: 3, frog: 2, shroom: 1 }, mats: { coo_feather: 2 } } }); await enterNw(p);
    await p.waitForSelector('.vb[data-bld="shop"]'); await p.click('.vb[data-bld="shop"]'); await p.waitForSelector('#nw-shop'); await p.waitForTimeout(150);
    await p.click('[data-buy="coo_down"]'); await p.waitForTimeout(500);
    await syncWait(p); return p;
  },
  /* 領信：領了存進自己存檔的 mail 欄；學生端不該寫 mg_mail */
  async mail(b) {
    const p = await open(b, { docs: { 'mg_mail/a': mail(['all']), 'mg_mail/b': mail(['cls:' + CLS], { items: [{ type: 'exp', n: 50 }] }) } }); await enterNw(p);
    await p.click('.vb[data-bld="mail"]'); await p.waitForSelector('#nw-mail', { timeout: 4000 });
    await p.waitForFunction(() => !document.querySelector('#nw-mail [data-msg]') || document.querySelector('#nw-mail [data-msg]').textContent !== '讀信中…', null, { timeout: 4000 }); await p.waitForTimeout(150);
    await p.click('#nw-mail [data-all]'); await p.waitForSelector('#nw-gift', { timeout: 4000 }); await dismissGifts(p);
    await syncWait(p); return p;
  },
  /* 回報問題：寫 mg_nw_flags（type: bug）＋自己存檔的 bugLog */
  async bug(b) {
    const p = await open(b, { nw: { hunts: 1 } }); await enterNw(p);
    await p.click('[data-act="bug"]'); await p.waitForSelector('[data-did]');
    await p.click('[data-c="按鍵／操作"]'); await p.fill('[data-did]', '我連續按左 Ctrl 三次'); await p.fill('[data-what]', '角色沒有動，也沒有換線');
    await p.click('[data-send]'); await p.waitForSelector('#nw-gift', { timeout: 5000 });
    await p.click('#nw-gift [data-ok]'); await p.waitForTimeout(400);
    await syncWait(p); return p;
  }
};

/* ── 正規化：路徑的隨機 id → {id}；同一筆只記一次；排序 ── */
const normPath = s => s.split('/').map((seg, i, a) => {
  if (i === 0) return seg;
  seg = seg.replace(/_\d{10,}$/, '_{t}');   // 每場紀錄、回報的文件 id 結尾是毫秒時間
  if (a[0] === 'mg_scores' || a[0] === 'mg_mail' || a[0] === 'mg_bugboard') return seg;   // 學生 id、信 id 是測試給定的固定值
  return /^[A-Za-z0-9_-]{8,}$/.test(seg) && /\d/.test(seg) ? '{id}' : seg;
}).join('/');
const normalize = writes => {
  const seen = new Map();
  for (const w of writes) {
    const e = { op: w.op, path: normPath(w.path), by: w.by };
    if ('merge' in w) e.merge = w.merge;
    if (w.keys) e.keys = w.keys.map(k => k.replace(/^((?:nw\.)?(?:mail|bugLog|ev|runQ|cpmHist))\.[^.]+$/, '$1.{k}')).filter((k, i, a) => a.indexOf(k) === i).sort();
    seen.set(JSON.stringify(e), e);
  }
  return [...seen.values()].sort((x, y) => (x.path + x.op + JSON.stringify(x.keys || [])).localeCompare(y.path + y.op + JSON.stringify(y.keys || [])));
};

(async () => {
  await ensureServer();
  const names = Object.keys(FLOWS).filter(n => !ONLY || ONLY.split(',').includes(n));
  const b = await chromium.launch();
  let bad = 0;
  fs.mkdirSync(OUT_DIR, { recursive: true });
  for (const name of names) {
    let p;
    try {
      p = await FLOWS[name](b);
      const writes = await p.evaluate(() => JSON.parse(JSON.stringify(window.__WRITES)));
      const out = normalize(writes);
      const file = path.join(OUT_DIR, name + '.json');
      const text = JSON.stringify(out, null, 1) + '\n';
      if (!out.length) { console.log(`FAIL ${name}：沒有錄到任何寫入（流程沒走完？）`); bad++; }
      else if (p.errs.length) { console.log(`FAIL ${name}：頁面有 JS 錯誤 ${p.errs.join('|')}`); bad++; }
      else if (CHECK) {
        const old = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
        if (old === text) console.log(`PASS ${name}（${out.length} 種寫入）`);
        else {
          bad++; console.log(`FAIL ${name}：寫入跟基準不同`);
          const A = old ? JSON.parse(old).map(x => JSON.stringify(x)) : [], B = out.map(x => JSON.stringify(x));
          A.filter(x => !B.includes(x)).forEach(x => console.log('  - ' + x)); B.filter(x => !A.includes(x)).forEach(x => console.log('  + ' + x));
        }
      } else { fs.writeFileSync(file, text); console.log(`寫入 ${path.relative(ROOT, file)}（${out.length} 種寫入）`); }
    } catch (e) { bad++; console.log(`FAIL ${name}：${e.message.split('\n')[0]}`); }
    finally { if (p) await p.close().catch(() => {}); }
  }
  await b.close();
  if (server) server.kill();
  console.log(CHECK ? (bad ? `FAIL ${bad}（與基準不同）` : 'FAIL 0（寫入與基準相同）') : (bad ? `FAIL ${bad}` : '基準已產生'));
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); if (server) server.kill(); process.exit(1); });
