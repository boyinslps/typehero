/* 榮譽碑老師端彙總的「一筆 run 的檢查與正規化」與共用小工具（拆自 rank-calc.js 以守 400 行上限；用法與規則說明見 rank-calc.js 檔頭）。 */
import { clsShort, normName } from '../util/name.js';
import { twDay } from '../util/time.js';
import { MONSTERS } from '../../data/monsters.js';
import { RANK_MIN_ACC, SUS, SUS_WHY } from '../../data/rank.js';
import { qBand } from './sus.js';

export const GRADES = ['4', '5', '6'];
export const RANK = {
  improveNeed: 3,        // 進步：兩邊各至少幾場，也是「最好幾場」的幾
  recentWeeks: 2,        // 「最近兩週」＝這週與上週
  improveMin: 1,         // 進步至少要 1％才上榜
  improveHold: 100,      // 超過這個％先不上榜（SPEC §2.2）
  listMax: 10,           // 榜單前幾名
  viewMax: 30,           // 教師頁榜單檢視最多列幾列
  accNeed: 10,           // 神準：最近幾場
  accMin: 0.97,          // 神準：平均正確率
  accLvMin: 10,          // 神準：魔物等級至少
  accListMax: 20,
  keepRuns: 40,          // 一人在私有狀態最多留幾場（舊的先丟），文件才不會超過 1 MB
  overlapMs: 5000,       // 游標往回退的毫秒：伺服器時間同一毫秒的兩筆，後到的可能被 where('ts','>') 漏掉
  nameMax: 20,
  bytesWarn: 900000
};
const STATE_V = 1, BOARD_V = 1;
const SCAN_MAX = 50;

const isNum = v => typeof v === 'number' && Number.isFinite(v);
const isInt = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
const clone = o => JSON.parse(JSON.stringify(o));
const round = (x, k) => Math.round(x * 10 ** k) / 10 ** k;
const cmpStr = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o);

/* 週一開始的第幾週（台灣時間）。SPEC §2.7：floor((twDay + 3) / 7)；1970-01-01 是星期四，所以 +3 */
/**
 * @param {number} ms
 * @returns {number}
 */
export const twWeek = ms => Math.floor((twDay(ms) + 3) / 7);

/**
 * @param {any} cls
 * @returns {string|null}
 */
export function gradeOf(cls) {
  const m = /^([四五六4-6])年級[0-9]{1,2}班$/.exec(typeof cls === 'string' ? normName(cls) : '');
  return m ? ({ 四: '4', 五: '5', 六: '6' }[m[1]] || m[1]) : null;
}

/* Firestore Timestamp（toMillis）、{seconds}、Date、毫秒數都收；其他一律 NaN */
/**
 * @param {any} v
 * @returns {number}
 */
export function tsMs(v) {
  if (isNum(v)) return v;
  if (v && typeof v.toMillis === 'function') { const x = v.toMillis(); return isNum(x) ? x : NaN; }
  if (v instanceof Date) return v.getTime();
  if (isObj(v) && isNum(v.seconds)) return v.seconds * 1000 + (isNum(v.nanoseconds) ? Math.floor(v.nanoseconds / 1e6) : 0);
  return NaN;
}

/**
 * @param {any} flat
 * @returns {any[]|null}
 */
export function splitQ(flat) {
  if (!Array.isArray(flat) || flat.length % 4 !== 0) return null;
  const out = [];
  for (let i = 0; i < flat.length; i += 4) {
    const x = [flat[i], flat[i + 1], flat[i + 2], flat[i + 3]];
    /* 打對的字不可能比題目字數多；負數、小數毫秒以外的怪值都不收 */
    if (!x.every(isNum) || x.some(n => n < 0) || x[3] > x[0]) return null;
    out.push(x);
  }
  return out;
}

/**
 * @param {any} raw
 * @returns {any}
 */
export function normalizeRun(raw) {
  const bad = why => ({ ok: false, why });
  if (!isObj(raw)) return bad('shape');
  const ts = tsMs(raw.ts);
  if (!(ts > 0)) return bad('ts');
  const grade = gradeOf(raw.cls);
  if (!grade) return bad('grade');
  if (!isInt(raw.seat, 1, 99)) return bad('seat');
  const id = `${raw.cls}_${raw.seat}號`;
  if (raw.id !== id) return bad('id');
  if (!isInt(raw.t, 1, 1e14)) return bad('t');
  if (raw._rid !== undefined && raw._rid !== `${id}_${raw.t}`) return bad('rid');
  /* 公開榜單會出現 mk：只收真的魔物，不然學生可以用自己的字串開新榜 */
  if (typeof raw.mk !== 'string' || !Object.prototype.hasOwnProperty.call(MONSTERS, raw.mk)) return bad('mk');
  if (!isInt(raw.star, 1, 5)) return bad('star');
  if (!isNum(raw.lv) || raw.lv < 1 || raw.lv > 99) return bad('lv');
  if (!isNum(raw.secs) || raw.secs < 0 || raw.secs > 610) return bad('secs');   // 10 分鐘（600 秒）逃走的場次也要收，跟 firestore-rules.txt 的 secs 上限一致
  if (!isNum(raw.acc) || raw.acc < 0 || raw.acc > 1) return bad('acc');
  const nums = {};
  for (const k of ['ans', 'cor', 'typ', 'keys']) {
    const v = raw[k] === undefined && k === 'typ' ? 0 : raw[k];
    if (!isInt(v, 0, 99999)) return bad('num');
    nums[k] = v;
  }
  const qs = splitQ(raw.q);
  if (!qs || qs.length > SUS.qMax) return bad('q');
  const lv = Math.round(raw.lv), win = raw.res === 'win';
  if (!win && !(nums.ans >= 3)) return bad('invalid');
  const actMs = qs.reduce((a, x) => a + x[2], 0), corQ = qs.reduce((a, x) => a + x[3], 0);
  const cpm = actMs > 0 ? round(corQ / (actMs / 1000) * 60, 1) : 0;
  const acc = round(Math.min(raw.acc, nums.typ > 0 ? Math.min(1, nums.cor / nums.typ) : 1), 3);
  return {
    ok: true,
    run: {
      id, rid: `${id}_${raw.t}`, cls: raw.cls, seat: raw.seat, grade, c: clsShort(raw.cls), t: raw.t, ts,
      mk: raw.mk, star: raw.star, lv, qb: qBand(raw.star, lv), win, secs: round(raw.secs, 1), acc, cpm, qs,
      ans: nums.ans, cor: nums.cor, keys: nums.keys,
      sus: Array.isArray(raw.sus) ? raw.sus.filter(x => typeof x === 'string' && Object.prototype.hasOwnProperty.call(SUS_WHY, x)) : [],
      ok1: raw.ok === 1 ? 1 : raw.ok === -1 ? -1 : 0,
      w: typeof raw.w === 'string' && /^[a-z_]{1,24}$/.test(raw.w) ? raw.w : '',
      pw: isInt(raw.pw, 0, 99999) ? raw.pw : 0
    }
  };
}


/* 給 rank-calc.js 用的內部小工具（舊檔 teacher/rank-calc.js 的出口清單不含它們） */
export { STATE_V, BOARD_V, SCAN_MAX, isNum, isInt, clone, round, cmpStr, isObj };
