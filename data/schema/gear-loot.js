/* 「只掉落」裝備（data/gear-loot.js）的 schema。獨立一個檔：data/schema/gear.js 是只減不增的舊大檔。
   規則：沒有圖紙、沒有配方；鍵不跟打造／老師送／初心武器重複；品質區間在 GEAR_COLORS 裡由低到高；武器要有 base、不能寫 elem；
   打造配方（GEAR_DEFS 的 ver）只准用現在拿得到的顏色（OBTAIN_COLORS），不然紫橙金會從鐵匠鋪冒出來。 */
import { checkFields, isStr, has } from './kit.js';

export function validate(D, bad) {
  const ELEMS = Object.keys(D.ELEM), SLOTS = D.GEAR_SLOTS.map(s => s[0]), idx = c => D.GEAR_COLORS.indexOf(c);
  for (const [k, g] of Object.entries(D.GEAR_DEFS)) for (const c of Object.keys(g.ver || {})) {
    if (!D.OBTAIN_COLORS.includes(c)) bad('GEAR_DEFS', k, `ver 的顏色 ${c} 現在還不能取得（OBTAIN_COLORS 只有 ${D.OBTAIN_COLORS.join('／')}）`);
  }
  for (const [k, g] of Object.entries(D.LOOT_DEFS)) {
    checkFields('LOOT_DEFS', k, g, { name: 'str', slot: { enum: SLOTS }, mk: 'str', q: 'arr', look: 'obj?' }, bad);
    if (has(D.GEAR_DEFS, k) || has(D.GIFT_WEAPONS, k) || has(D.STARTERS, k)) bad('LOOT_DEFS', k, '鍵跟打造、老師送或初心武器的裝備重複');
    if (g.bp || g.ver || g.elem) bad('LOOT_DEFS', k, '只掉落的裝備不能有 bp／ver／elem');
    if (!has(D.MONSTERS, g.mk)) bad('LOOT_DEFS', k, `掉牠的魔物 ${g.mk} 不在 MONSTERS`);
    const [lo, hi] = g.q || [];
    if (!D.GEAR_COLORS.includes(lo) || !D.GEAR_COLORS.includes(hi) || idx(lo) > idx(hi)) bad('LOOT_DEFS', k, `品質區間 [${lo}, ${hi}] 要是 GEAR_COLORS 裡由低到高的兩個顏色`);
    if (has(D.LOOT_WEAPONS, k) !== (g.slot === 'weapon')) bad('LOOT_DEFS', k, '武器要有 LOOT_WEAPONS 那一列，非武器不能有');
    if (g.slot !== 'weapon' && !(g.look && isStr(g.look.color))) bad('LOOT_DEFS', k, '防具要有 look.color');
  }
  for (const [k, w] of Object.entries(D.LOOT_WEAPONS)) {
    checkFields('LOOT_WEAPONS', k, w, { name: 'str', kind: 'str', desc: 'str', fam: 'str', base: 'str', theme: { enum: ELEMS } }, bad);
    if (!has(D.STARTERS, w.base)) bad('LOOT_WEAPONS', k, `base=${w.base} 不是初心武器`);
    if (w.elem) bad('LOOT_WEAPONS', k, '不能寫 elem（屬性克制步驟 D 才拿掉，現在寫了會改到傷害）；外觀屬性用 theme');
    if (!has(D.LOOT_DEFS, k) || D.LOOT_DEFS[k].slot !== 'weapon') bad('LOOT_WEAPONS', k, '沒有對應的 LOOT_DEFS 武器列');
    if (has(D.STARTERS, k) || has(D.GIFT_WEAPONS, k) || has(D.EXTRA_WEAPONS, k)) bad('LOOT_WEAPONS', k, '鍵跟別張武器表重複');
  }
}
