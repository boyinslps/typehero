import { FLOWS } from '../../data/balance.js';
import { BOARD } from '../../data/board.js';
import { MAT_INFO } from '../../data/mats.js';
import { cleanGear } from '../gear/legacy.js';
import { lvBuildings } from '../progress/unlocks.js';
/**
 * @typedef {import('../save/types.js').NwSave} NwSave
 * @typedef {import('../save/types.js').BoardSave} BoardSave
 */

/**
 * @returns {NwSave}
 */
export const defaultNw = () => ({
  v: 1, savedAt: 0, look: null, starter: null, swaps: 0, hunts: 0,
  hr: 1, hrExp: 0, stars: 0, coins: 0, mats: {}, items: {}, bp: [],
  zone: { grass: 0, forest: 0 }, dex: {}, fastest: {},
  quest: { done: [] }, title: '', titleParts: [], words: [], used: {}, wwin: {},
  stat: { dodgeOk: 0, dodgeAll: 0, defOk: 0, defAll: 0, accN: 0, accSum: 0, wins: 0, fails: 0, flowWin: 0 },
  flags: 0, fb: {}, gw: [], equip: '', gifts: [], giftedEarly: false, tm: {}, bugLog: {}, bugs: 0, bugsSent: 0, tut: {}, intro: {}, awards: {}, seenNotice: '', seenNews: 0, seenEv: {}, seenBug: 0,
  name0: '', bugScore: 0, evDone: [], nameFlagged: {},
  mail: {}, nameLog: [], nameSet: 0, nameNote: 0, starterPack: 0, ev: {}, fastMk: {}, rec: {}, cpmHist: {}, runQ: [],
  gearV: 0, gear: [], eq: { weapon: null, helm: null, armor: null, gloves: null, boots: null }, bpDry: {}, forge: { made: 0, ups: 0, top: 0, gift: 0 },
  board: null,   // 委託板（BOARD_ROT 開著才用，格式見 normalizeBoard）
  shop: { day: 0, buy: {}, spent: 0, n: 0 },   // 商店（格式見 normalizeShop）
  unl: {}, unlV: 0,   // 解鎖路線（見 grantUnlock）；unlV＝舊存檔相容跑過了沒
  side: { done: {}, p: {}, wk: 0, wq: '', wp: {}, wd: 0, wb: 0 },   // 支線與每週任務（normalizeSide；換週把 wp 每個鍵歸 0，不刪鍵）
  elite: { d: 0, on: 0, b: '', hm: 1, am: 1, s: 0, sm: 1, n: 0, wk: 0, wn: 0, won: 0, ent: 0 },   // 菁英魔物（normalizeElite）
  questV: 0,   // 1＝第 2、3 章新任務的舊存檔補發視窗已經處理過
  flow: '', esc: {}   // 舊的「上次選的流派」，2026-12-03 起不再使用（流派由裝備決定）但欄位保留；esc＝「怪物:星級」逃走了幾次（打贏就清掉），結算提示藤蔓流用
});

const numObj = x => { const r = {}; if (x && typeof x === 'object' && !Array.isArray(x)) for (const k in x) { const v = Math.floor(+x[k]); if (Number.isFinite(v) && v >= 0) r[k] = v; } return r; };
const nn = x => { const v = Math.floor(+x); return Number.isFinite(v) && v >= 0 ? v : 0; };
/**
 * @param {any} d
 * @returns {any}
 */
export function normalizeSide(d) {
  d = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
  const done = {}; for (const k in numObj(d.done)) done[k] = 1;
  return { done, p: numObj(d.p), wk: nn(d.wk), wq: typeof d.wq === 'string' ? d.wq.slice(0, 40) : '', wp: numObj(d.wp), wd: nn(d.wd), wb: d.wb ? 1 : 0 };
}
/**
 * @param {any} d
 * @returns {any}
 */
export function normalizeElite(d) {
  d = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
  const f = (x, lo, hi, def) => { const v = +x; return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : def; };
  return { d: nn(d.d), on: Math.min(2, nn(d.on)), b: typeof d.b === 'string' ? d.b.slice(0, 40) : '', hm: f(d.hm, 1, 3, 1), am: f(d.am, 1, 4, 1),
    s: Math.min(6, nn(d.s)), sm: Math.max(1, Math.min(6, nn(d.sm) || 1)), n: nn(d.n), wk: nn(d.wk), wn: nn(d.wn), won: nn(d.won), ent: d.ent ? 1 : 0 };
}
/**
 * @param {any} d
 * @returns {NwSave}
 */
export function normalizeNw(d) {
  const b = defaultNw();
  if (!d || typeof d !== 'object') return b;
  const o = Object.assign(b, d);
  o.zone = Object.assign(b.zone, d.zone || {});
  o.stat = Object.assign(b.stat, d.stat || {});
  o.quest = Object.assign(b.quest, d.quest || {});
  if (!Array.isArray(o.quest.done)) o.quest.done = [];
  o.mats = d.mats || {}; o.items = d.items || {}; o.dex = d.dex || {}; o.fastest = d.fastest || {};
  o.bp = Array.isArray(d.bp) ? d.bp : [];
  o.words = Array.isArray(d.words) ? d.words : [];
  o.titleParts = Array.isArray(d.titleParts) ? d.titleParts : [];
  o.used = d.used || {}; o.wwin = d.wwin || {}; o.fb = d.fb || {};
  o.gw = Array.isArray(d.gw) ? d.gw : []; o.gifts = Array.isArray(d.gifts) ? d.gifts : [];
  o.tm = d.tm || {}; o.bugLog = (d.bugLog && typeof d.bugLog === 'object' && !Array.isArray(d.bugLog)) ? d.bugLog : {}; o.tut = d.tut || {}; o.bugs = d.bugs || 0; o.bugsSent = d.bugsSent || 0; o.intro = d.intro || {}; o.awards = d.awards || {}; o.seenNotice = d.seenNotice || '';
  o.seenNews = +d.seenNews || 0; o.seenBug = +d.seenBug || 0;
  o.seenEv = (d.seenEv && typeof d.seenEv === 'object' && !Array.isArray(d.seenEv)) ? d.seenEv : {};
  o.name0 = typeof d.name0 === 'string' ? d.name0 : ''; o.bugScore = +d.bugScore || 0;
  o.evDone = Array.isArray(d.evDone) ? d.evDone : []; o.nameFlagged = d.nameFlagged || {};
  /* 已領的信是物件不是陣列：兩個分頁各自合併存檔時，不會整份蓋掉對方領過的紀錄 */
  o.mail = (d.mail && typeof d.mail === 'object' && !Array.isArray(d.mail)) ? d.mail : {};
  o.board = normalizeBoard(d.board);
  o.shop = normalizeShop(d.shop);
  /* 舊的詞庫暱稱不再使用，丟掉；nameLog＝用改名卡改過的名字（老師在學生卡看得到） */
  delete o.nick; delete o.nickAt;
  o.side = normalizeSide(d.side); o.elite = normalizeElite(d.elite); o.questV = d.questV ? 1 : 0;
  o.flow = FLOWS[d.flow] ? d.flow : '';
  o.esc = (d.esc && typeof d.esc === 'object' && !Array.isArray(d.esc)) ? d.esc : {};
  o.nameSet = d.nameSet ? 1 : 0; o.nameNote = d.nameNote ? 1 : 0;
  o.starterPack = d.starterPack ? 1 : 0;
  o.nameLog = Array.isArray(d.nameLog) ? d.nameLog.filter(x => x && typeof x.to === 'string').slice(-5) : [];
  /* ev＝每個活動的個人進度（SPEC §4.3）；fastMk＝每隻魔物（含星級）自己最快的秒數，給「進步獎」當活動前的紀錄。
     NW.fastest 的鍵是「區域:星級」，沒有魔物，進步獎用不了 */
  o.ev = (d.ev && typeof d.ev === 'object' && !Array.isArray(d.ev)) ? d.ev : {};
  o.fastMk = (d.fastMk && typeof d.fastMk === 'object' && !Array.isArray(d.fastMk)) ? d.fastMk : {};
  o.rec = {};   // 每個「魔物:星級」領過的紀錄名次獎勵（1～3）；只准變小，洗不出無限字元
  if (d.rec && typeof d.rec === 'object') Object.keys(d.rec).forEach(k => { if (/^[a-z_]+:[1-5]$/.test(k) && [1, 2, 3].includes(d.rec[k])) o.rec[k] = d.rec[k]; });
  /* 村莊座標：posV 不是 2 的是舊地圖（22×15）的座標，在新地圖上可能站在牆裡，一律丟掉回出生點 */
  fixPos(o, d);
  cleanGear(o, d);
  /* 每場紀錄（2b-9）：cpmHist＝每個題目等級最近 5 場的打字速度（「進步太跳」用）；runQ＝還沒寫進雲端的紀錄（最多 5 筆） */
  o.cpmHist = (d.cpmHist && typeof d.cpmHist === 'object' && !Array.isArray(d.cpmHist)) ? d.cpmHist : {};
  /* V2 的一天帳（dayStep）：型別不對就丟掉，當作今天第一場 */
  if (d.day && typeof d.day === 'object' && !Array.isArray(d.day) && [d.day.d, d.day.n, d.day.work, d.day.ws].every(x => Number.isFinite(+x))) o.day = { d: +d.day.d, n: Math.max(0, Math.floor(+d.day.n)), work: Math.max(0, Math.floor(+d.day.work)), st: Math.max(0, Math.floor(+d.day.st || 0)), ws: Math.max(0, +d.day.ws) };
  else delete o.day;
  o.runQ = Array.isArray(d.runQ) ? d.runQ.filter(x => x && typeof x.rid === 'string' && x.run && typeof x.run === 'object').slice(-5) : [];
  /* unl 只留認得的建築、值 1 或 2（存檔是 merge 寫入，本機不會刪鍵，所以解開了就不會被收回） */
  o.unl = {};
  if (d.unl && typeof d.unl === 'object' && !Array.isArray(d.unl)) for (const b of lvBuildings()) { const v = +d.unl[b.id]; if (v === 1 || v === 2) o.unl[b.id] = v; }
  o.unlV = d.unlV ? 1 : 0;
  if (!o.unlV) { legacyUnlock(o); o.unlV = 1; }
  return o;
}
/* 村莊座標：posV 不是 2 的是舊地圖的座標，丟掉（獨立成函式，給 core/save/migrations.js 當「pos」那一步） */
/**
 * @param {any} o
 * @param {any} d
 * @returns {void}
 */
export function fixPos(o, d) {
  if (d.posV !== 2 || !Array.isArray(d.pos) || d.pos.length !== 2 || !d.pos.every(Number.isInteger)) { delete o.pos; delete o.posV; }
}
/* 舊存檔相容（只跑一次）：用過那個建築、或等級本來就夠的人，直接解開、不慶祝（他們升級時本來就看得到）。
   裝備要排除初始武器（s＝1）：每個人都有它，不代表用過鐵匠鋪 */
/**
 * @param {any} o
 * @returns {void}
 */
export function legacyUnlock(o) {
  const it = o.intro || {}, f = o.forge || {}, sh = o.shop || {};
  const forgeUsed = !!(it.forge || f.made > 0 || f.ups > 0 || f.gift > 0 || (o.gear || []).some(g => g && !g.s));
  const used = { storage: !!it.storage || forgeUsed, forge: forgeUsed, shop: !!(it.shop || sh.n > 0 || sh.spent > 0) };
  for (const b of lvBuildings()) if (!o.unl[b.id] && (used[b.id] || !!it[b.id] || (o.hr || 1) >= b.lv)) o.unl[b.id] = 2;
}
/* NW.shop：day＝上次買東西的 twDay；buy＝這天每種買了幾個（換日把每個鍵歸 0，不刪鍵：存檔是 merge 寫入，本機刪的鍵雲端刪不掉）。
   只留認得的 id、整數 0～99，沒有 undefined、沒有陣列 */
/**
 * @param {any} d
 * @returns {any}
 */
export function normalizeShop(d) {
  const int = (x, max = 1e9) => (Number.isFinite(+x) ? Math.min(max, Math.max(0, Math.floor(+x))) : 0);
  const o = { day: 0, buy: {}, spent: 0, n: 0 };
  if (!d || typeof d !== 'object' || Array.isArray(d)) return o;
  o.day = int(d.day); o.spent = int(d.spent); o.n = int(d.n);
  if (d.buy && typeof d.buy === 'object' && !Array.isArray(d.buy))
    for (const [id, v] of Object.entries(d.buy)) if (id === 'renameCard' || (Object.prototype.hasOwnProperty.call(MAT_INFO, id) && !id.startsWith('bp_'))) o.buy[id] = int(v, 99);
  return o;
}
const BOARD_ID_RE = /^[a-z]+:[a-z]+:[1-5]$/;
/* 格式不對就丟掉（下次打開看板重排）；五個鍵一定都在：存檔是 merge 寫入，本機刪掉的鍵雲端刪不掉；重複的第二張清空 */
/**
 * @param {any} d
 * @returns {any}
 */
export function normalizeBoard(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d) || d.v !== 1) return null;
  const int = x => (Number.isFinite(+x) ? Math.max(0, Math.floor(+x)) : 0);
  const empty = () => ({ id: '', k: '', at: 0, m: 0 });
  /* 舊存檔的 out 是字串（只換一張的年代）、沒有 swapN：今天換過＝已經用掉 1 次 */
  const out = BOARD_ID_RE.test(d.out) ? [d.out] : Array.isArray(d.out) ? d.out.filter((x, i, a) => BOARD_ID_RE.test(x) && a.indexOf(x) === i).slice(0, BOARD.outN) : [];
  const o = { v: 1, seed: int(d.seed) >>> 0, day: int(d.day), n: int(d.n), done: int(d.done), swap: int(d.swap),
    swapN: 'swapN' in d ? Math.min(BOARD.swapCost.length, int(d.swapN)) : (int(d.swap) > 0 && int(d.swap) === int(d.day) ? 1 : 0), swapCoin: int(d.swapCoin),
    lose: Math.min(9, int(d.lose)),
    last: BOARD_ID_RE.test(d.last) ? d.last : '', recent: Array.isArray(d.recent) ? d.recent.filter(x => BOARD_ID_RE.test(x)).slice(0, BOARD.recentN) : [],
    out, slots: {} };
  const seen = [];
  BOARD.keys.forEach(k => {
    /* 舊版「蓋完成章」的單子（ok＝1）現在視為已經打贏撤下，不留在板上 */
    const s = d.slots && d.slots[k], id = s && !int(s.ok) && BOARD_ID_RE.test(s.id) && !seen.includes(s.id) ? s.id : '';
    if (id) seen.push(id);
    o.slots[k] = id ? { id, k: typeof s.k === 'string' ? s.k.slice(0, 8) : '', at: int(s.at), m: Math.min(99, int(s.m)) } : empty();
  });
  return o;
}
