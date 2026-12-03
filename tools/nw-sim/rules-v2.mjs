/* 平衡 V2 的規則常數（docs/SPEC-BALANCE-V2.md 最前面的參數表、§1.3、§2、§3、§6.2）。
   數字一律直接讀 data/balance.js、data/monsters.js（遊戲用的同一份）：以前這裡留了一份「後備值」跟 STD_SECS_V22，
   遊戲端跟上之後就成了第二個來源，改一邊忘了另一邊就會悄悄分岔，所以拿掉。 */
import { NW_V2_PARAMS, FLOWS as GAME_FLOWS, BAL } from '../../data/balance.js';
import { ATTACK_FROM as GAME_ATTACK_FROM, ATTACK_DMG as GAME_ATTACK_DMG, ATTACKS_V2 as GAME_ATTACKS_V2 } from '../../data/monsters.js';

/* 這個行程裡的副本：下面的 NW_V2_SET 試算會改它們，不能動到遊戲用的那份 */
export const NW_V2 = structuredClone(NW_V2_PARAMS);
export const FLOWS = structuredClone(GAME_FLOWS);
export const ATTACK_FROM = structuredClone(GAME_ATTACK_FROM);
export const ATTACK_DMG = structuredClone(GAME_ATTACK_DMG);
export const ATTACKS_V2 = structuredClone(GAME_ATTACKS_V2);
/* 試算用：NW_V2_SET="k=0.4,cap=600,guard.rho=0.06,vine.n=6,wolf=0.5,downMax=4" 在這個行程裡改上面的值（不改檔案；沒設＝不動）。
   guard.／vine. 開頭改 FLOWS；wolf／coo／frog／shroom 改 ATTACK_DMG；downMax 改 data/balance.js 的 BAL.downMax（倒下幾次算輸） */
const SET = ((typeof process !== 'undefined' && process.env && process.env.NW_V2_SET) || '').split(',').filter(Boolean);
for (const t of SET) {
  const [k, v] = t.split('='), n = +v;
  if (k.startsWith('guard.') || k.startsWith('vine.')) { const [f, x] = k.split('.'); FLOWS[f][x] = n; }
  else if (['wolf', 'coo', 'frog', 'shroom'].includes(k)) ATTACK_DMG[k] = n;
  else if (k === 'downMax') BAL.downMax = n;
  else NW_V2[k] = n;
}
export const RULE_SOURCE = {
  NW_V2: 'data/balance.js', FLOWS: 'data/balance.js', ATTACK_FROM: 'data/monsters.js', ATTACK_DMG: 'data/monsters.js', ATTACKS_V2: 'data/monsters.js'
};

/* 逐場模擬（sim.mjs）的規則包：A.rules。每一項都可以單獨開關，沒給＝舊行為。
     tierless  拿掉層級：血量 (440+20Lv)·hpMul·k、預警一律 laneW、出招節奏用 B
     cap       逃走秒數（到了＝'escape'，不是輸）；沒給＝照 BAL.timeLimit、結果 'retreat'
     attacks／attackFrom／atkMul  V2 攻擊表、全部從 ★1 出招、狼 ×0.7（乘在 atk.mul 上，在 monDmg 的最低 4 點之前）
     elem／gCap  屬性 ×1.05／×0.95、武器×屬性封頂 1.37
     armorCeil／slam15  盔甲無條件進位、重壓沒擋住只扣一次 ×1.5（跟 nw-data.js 的 strikeDamage 一樣）
     flow      'none' | 'guard' | 'vine'
     afk       防掛機 §3.4：{ win, cap, escFlow }（逃走／輸時流派傷害算幾成）；沒給＝流派一直有效、不封頂
     failBase  輸／逃走的獎勵 ×(failBase×a ＋ (1−failBase)×f)
   用法：{ ...DEFAULT_ASSUME, rules: v2Rules({ flow: 'guard' }) } */
export function v2Rules(o = {}) {
  const V = { ...NW_V2, ...(o.v2 || {}) };
  const flow = o.flow || 'none';
  return {
    tierless: true, k: V.k, laneW: V.laneW, cap: V.cap,
    attacks: ATTACKS_V2, attackFrom: { ...ATTACK_FROM }, atkMul: { ...ATTACK_DMG },
    elem: { up: 1.05, down: 0.95 }, gCap: 1.37,
    armorCeil: true, slam15: true,
    flow, flowDef: flow === 'none' ? null : { ...FLOWS[flow] },
    afk: o.afk === false ? null : { win: V.afkWin, cap: V.flowCap, escFlow: V.escFlow != null ? V.escFlow : 0.5 },
    failBase: V.failBase,
    ...(o.over || {})
  };
}
