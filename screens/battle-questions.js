/* 戰鬥出題（batch-2 G 從 battle.js 拆出，判斷逐字搬移）：依等級與魔物生氣與否選詞庫層級、
   近 30 題不重複、詠唱題與連環斬題的挑法。
   為什麼獨立一檔：battle.js 有行數上限；出題只讀狀態 S 與詞庫 pool，不碰 DOM，
   亂數可注入（rng，預設 Math.random 與原本相同），所以能在 node 測。
   S.recent／S.lastT 直接寫回傳入的 S，跟拆檔前一樣。 */
import { CHANT_MAX } from '../data/balance.js';
import { SHORT_CHANTS } from '../data/words.js';
import { MAX_CHARS } from '../core/combat/monsters.js';

const TIER_KEYS = ['normal', 'fine', 'epic', 'legend'];

/**
 * @param { S: any, pool: (name: string) => any[], lv: number, star: number,
 *           weapon: string, chantEvery: number, rng?: () => number } o
 *   S＝戰鬥狀態（讀 mon.angry，寫 recent／lastT）；pool＝詞庫（C.q.pool）；chantEvery＝每幾題一題詠唱／連環斬
 */
export function createQuestionPicker({ S, pool, lv, star, weapon, chantEvery, rng = Math.random }) {
  const rnd = arr => arr[Math.floor(rng() * arr.length)];
  const tierIdx = () => Math.min(3, (lv < 10 ? 0 : lv < 20 ? 1 : 2) + (S.mon.angry ? 1 : 0));
  const maxChars = MAX_CHARS(star);
  const fits = p => p.filter(q => [...q.t].length <= maxChars);
  function wordPool() {
    for (let i = tierIdx(); i >= 0; i--) { const f = fits(pool('common_' + TIER_KEYS[i])); if (f.length) return f; }
    return pool('common_normal');
  }
  /* 只擋「上一題」會一直撞到重複（詞庫約 100 個、一場要打幾十題）：改成近 30 題不重複，
     池子比 30 小就只擋池子的一半，免得沒題可選 */
  function pickWord() {
    const p = wordPool();
    S.recent = S.recent || [];
    const keep = Math.min(30, Math.floor(p.length / 2));
    let q, n = 0;
    do { q = rnd(p); n++; } while (p.length > 1 && S.recent.includes(q.t) && n < 40);
    S.recent.push(q.t); if (S.recent.length > keep) S.recent.splice(0, S.recent.length - keep);
    S.lastT = q.t; return { t: q.t, z: q.z, sp: null };
  }
  function pickChant() {
    const short = pool('special_staff').filter(q => [...q.t].length <= CHANT_MAX);
    const q = rnd(short.length ? short : SHORT_CHANTS);
    return { t: q.t, z: q.z, sp: 'chant' };
  }
  function pickFlurry() {
    const p = wordPool(), pick = [];
    let chars = 0;
    for (let i = 0; i < 3; i++) { const q = rnd(p); const n = [...q.t].length; if (pick.length && chars + n > Math.max(6, maxChars + 2)) break; pick.push(q); chars += n; }
    return { t: pick.map(q => q.t).join(''), z: pick.map(q => q.z).join(' '), sp: 'flurry' };
  }
  /** 第 qCount 題（從 1 起）要出什麼：法杖每 chantEvery 題詠唱、匕首每 chantEvery 題連環斬、其他一般題 */
  function pick(qCount) {
    const every = qCount % chantEvery === 0;
    return (weapon === 'staff' && every) ? pickChant() : (weapon === 'dagger' && every) ? pickFlurry() : pickWord();
  }
  return { pick, pickWord, pickChant, pickFlurry, tierIdx };
}
