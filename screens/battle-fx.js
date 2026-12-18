/* 戰鬥打字回饋（batch-2 F）：錯字／連擊／完成的文字判斷與音效。
   為什麼獨立一檔：screens/battle.js 有行數上限（baseline 只准下降），純判斷放這裡還能在 node 測。
   音效預設關（教室裡不能吵）：開關存本機設定（依學生分鍵，同台電腦換人不互相影響），
   不進存檔、不碰 Firebase；聲音用 WebAudio 現場合成短音，不放音檔。 */
import { LS } from '../svc/paths.js';

/** 連擊到幾題全對值得跳大字慶祝（太常跳會擋題目，所以只在這幾個數字跳） */
export const COMBO_MILESTONES = [3, 5, 10, 15, 20];

/**
 * 這一題送出後的回饋文字。純函式：battle.js 負責畫，這裡只決定講什麼、什麼顏色。
 * @param {{ perfect?: boolean, correct?: number, wrong?: number, combo?: number }} r judge 結果＋現在連擊
 * @returns {{ kind: string, text: string, color: string }}
 */
export function submitFeedback(r) {
  const correct = r.correct || 0, wrong = r.wrong || 0, combo = r.combo || 0;
  if (r.perfect) return COMBO_MILESTONES.includes(combo)
    ? { kind: 'combo', text: `🔥 ${combo} 連擊！全部打對`, color: '#ffd24a' }
    : { kind: 'perfect', text: '✨ 全部打對！', color: '#8ec96b' };
  if (!correct) return { kind: 'wrong', text: '這一題沒有打對的字，看清楚再打一次', color: '#ff8a6a' };
  return { kind: 'part', text: `打對 ${correct} 個字${wrong ? `，有 ${wrong} 個字不對` : ''}`, color: '#ffd98a' };
}

/** @param {string} docId @returns {boolean} 音效開了沒（預設關；讀不到設定也當關） */
export function soundOn(docId) {
  try { return localStorage.getItem(LS.nwSound(docId)) === '1'; } catch (e) { return false; }
}

/** @param {string} docId @param {boolean} on */
export function setSoundOn(docId, on) {
  try { localStorage.setItem(LS.nwSound(docId), on ? '1' : '0'); } catch (e) { /* 存不了就只有這次有效 */ }
}

/* 每種回饋的音：[頻率, 延遲秒]，短而小聲（gain 0.035），連打字也不刺耳 */
const TONES = {
  correct: [[880, 0]],
  wrong: [[196, 0]],
  perfect: [[659, 0], [988, 0.07]],
  combo: [[659, 0], [880, 0.07], [1319, 0.14]],
  part: [[523, 0]],
  done: [[523, 0], [659, 0.09], [784, 0.18], [1047, 0.27]]
};
let ctx = null, lastAt = 0;
/**
 * 播回饋音。關著、瀏覽器不支援、或播太密（逐字打對）就安靜跳過，絕不擋打字。
 * @param {string} kind correct／wrong／perfect／combo／part／done
 * @param {boolean} on 音效開關（呼叫端讀設定傳進來，這裡不自己讀，方便測）
 */
export function playFeedback(kind, on) {
  if (!on || !TONES[kind] || typeof window === 'undefined') return;
  const now = performance.now();
  if (kind === 'correct' && now - lastAt < 90) return;   // 打很快時逐字音會糊成一片，節流
  lastAt = now;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    for (const [freq, delay] of TONES[kind]) {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + delay;
      o.type = 'triangle'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.035, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.17);
    }
  } catch (e) { /* 沒聲音就算了，視覺回饋照常 */ }
}
