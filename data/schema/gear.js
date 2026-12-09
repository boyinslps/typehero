/* 武器與裝備的 schema。規則：每把武器要有名字／類型／說明；每件裝備的圖紙在 MAT_INFO、配方用的材料與顏色都存在、
   一張圖紙只對一件裝備；表裡的每格數字齊全。 */
import { checkFields, isStr, isNum, has } from './kit.js';

export function validate(D, bad) {
  const ELEMS = Object.keys(D.ELEM), COLORS = Object.keys(D.COLOR_HEX), MATS = D.MAT_INFO;
  const SLOTS = D.GEAR_SLOTS.map(s => s[0]);
  const WEAPON_TABLES = { STARTERS: D.STARTERS, GIFT_WEAPONS: D.GIFT_WEAPONS, EXTRA_WEAPONS: D.EXTRA_WEAPONS };
  const weaponKeys = new Set(Object.values(WEAPON_TABLES).flatMap(t => Object.keys(t)));
  const seen = new Map();
  for (const [tn, t] of Object.entries(WEAPON_TABLES)) for (const [k, w] of Object.entries(t)) {
    checkFields(tn, k, w, { name: 'str', kind: 'str', desc: 'str', fam: 'str', elem: { enum: ELEMS, opt: true }, base: 'str?' }, bad);
    if (seen.has(k)) bad(tn, k, `鍵跟 ${seen.get(k)} 重複`); seen.set(k, tn);
    if (w.base && !has(D.STARTERS, w.base)) bad(tn, k, `base=${w.base} 不是初心武器`);
    /* 每把武器都屬於一種武器類型（初心武器的鍵）：圖鑑照類型分組、戰鬥照 base 決定打法。老師 2026-12-09：以後做武器都要歸類 */
    if (tn !== 'STARTERS' && !w.base) bad(tn, k, '要有 base（屬於哪一種武器類型：' + Object.keys(D.STARTERS).join('／') + '）');
    if (tn === 'GIFT_WEAPONS' && !(isNum(w.dmgMul) && w.dmgMul > 0)) bad(tn, k, 'dmgMul 要是正數');
  }
  for (const [k, w] of Object.entries(D.EXTRA_WEAPONS)) if (!Object.values(D.GEAR_DEFS).some(g => g.wk === k)) bad('EXTRA_WEAPONS', k, '沒有任何 GEAR_DEFS 指向它（打造不出來）', 'warn');
  for (const [k, w] of D.LOCKED_WEAPONS.map(w => [w[0], w])) if (!isStr(w[1]) || !isNum(w[2])) bad('LOCKED_WEAPONS', k, '要是 [鍵, 名字, 段]');

  /* 每格數字表 */
  for (const s of SLOTS) {
    const t = D.GEAR_TB[s];
    if (!t || !Array.isArray(t.base) || t.base.length !== D.GEAR_COLORS.length || !t.base.every(isNum) || !isNum(t.per)) bad('GEAR_TB', s, `要有 ${D.GEAR_COLORS.length} 個顏色的 base 與 per`);
  }
  for (const c of D.GEAR_COLORS) if (!COLORS.includes(c)) bad('GEAR_COLORS', c, '不在 COLOR_HEX');
  for (const c of D.GEAR_COLORS) if (!isNum(D.POWER_BASE[c]) || !isNum(D.COLOR_MUL[c])) bad('POWER_BASE', c, 'POWER_BASE／COLOR_MUL 缺這個顏色');

  /* 裝備 */
  const bpOwner = new Map();
  for (const [k, g] of Object.entries(D.GEAR_DEFS)) {
    checkFields('GEAR_DEFS', k, g, { name: 'str', slot: { enum: SLOTS }, bp: 'str', ver: 'obj', look: 'obj?', elem: 'str?' }, bad);
    if (!has(MATS, g.bp)) bad('GEAR_DEFS', k, `圖紙 ${g.bp} 不在 MAT_INFO`);
    else if (bpOwner.has(g.bp)) bad('GEAR_DEFS', k, `圖紙 ${g.bp} 跟 ${bpOwner.get(g.bp)} 共用`, 'warn'); else bpOwner.set(g.bp, k);
    if (g.slot === 'weapon' && !weaponKeys.has(g.wk)) bad('GEAR_DEFS', k, `wk=${g.wk} 不在任何武器表`);
    if (g.slot !== 'weapon' && g.wk) bad('GEAR_DEFS', k, '不是武器卻有 wk');
    if (g.elem && !ELEMS.includes(g.elem)) bad('GEAR_DEFS', k, `elem=${g.elem} 不在 ELEM`);
    if (!g.ver || !Object.keys(g.ver).length) bad('GEAR_DEFS', k, 'ver（各顏色的配方）是空的');
    else for (const [c, v] of Object.entries(g.ver)) {
      if (!D.GEAR_COLORS.includes(c)) bad('GEAR_DEFS', k, `ver 的顏色 ${c} 不在 GEAR_COLORS`);
      if (!isNum(v.coins) || v.coins < 0) bad('GEAR_DEFS', k, `ver.${c}.coins 要是數字`);
      if (v.any) {
        if (!COLORS.includes(v.any[0]) || !isNum(v.any[1]) || v.any[1] < 1) bad('GEAR_DEFS', k, `ver.${c}.any 要是 [顏色, 數量]`);
      } else if (v.mats) {
        for (const [mid, n] of v.mats) {
          if (!has(MATS, mid) || String(mid).startsWith('bp_')) bad('GEAR_DEFS', k, `ver.${c} 的材料 ${mid} 不在 MAT_INFO（或是圖紙）`);
          if (!isNum(n) || n < 1) bad('GEAR_DEFS', k, `ver.${c} 的材料 ${mid} 數量不合理`);
        }
      } else bad('GEAR_DEFS', k, `ver.${c} 沒有 any／mats`);
    }
    if (g.look && !isStr(g.look.color)) bad('GEAR_DEFS', k, 'look.color 要是顏色字串');
  }
  for (const bp of D.CLOTH_BPS) if (!has(MATS, bp)) bad('CLOTH_BPS', bp, '不在 MAT_INFO');
  for (const [i, a] of Object.entries(D.UP_COINS)) if (!isNum(a) || !isNum(D.UP_MATS[i])) bad('UP_COINS', i, 'UP_COINS／UP_MATS 長度或型別不對');
}
