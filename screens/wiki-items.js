/* 冒險者圖鑑：武器、裝備、材料與圖紙、道具、稱號五個區塊。
   為什麼一檔放五塊：它們都從 data/items.js 的 buildItemIndex() 來（uid、稀有度、取得管道已經反查好），
   只差數值與配方怎麼寫成白話；拆開會各自重做一遍「沒開放就只顯示名字」。數字一律呼叫 core/gear 的公式，不手抄。 */
import { buildItemIndex, uidOf } from '../data/items.js';
import { ELEM_DOWN, ELEM_UP, GEAR_DEFS, GEAR_MAX_P, GEAR_SLOTS, defColors } from '../data/gear.js';
import { EXTRA_WEAPONS, GIFT_WEAPONS, LOCKED_WEAPONS, STARTERS } from '../data/weapons.js';
import { COLOR_NAME } from '../data/mats.js';
import { ITEM_DEFS } from '../data/shop.js';
import { WORD_GROUPS, WORD_ROWS } from '../data/words.js';
import { gearDef, gearPowerOf, slotValue, valueText } from '../core/gear/items.js';
import { badgeArt, card, ELEM_NAME, esc, gemArt, grid, lockedCard, matName, pxArt, rarHex, scrollArt, section, sourceText } from './wiki-ui.js';
import { stageOpen } from '../core/util/flags.js';

const INDEX = buildItemIndex();
const kindOf = kind => INDEX.filter(x => x.kind === kind);
const WEAPON_TB = { ...STARTERS, ...GIFT_WEAPONS, ...EXTRA_WEAPONS };
const GEAR_OF_WEAPON = k => Object.entries(GEAR_DEFS).filter(([, d]) => d.slot === 'weapon' && d.wk === k);

/* 每個顏色：+0 的數字，和強化到頂（+5）的數字 */
function statLines(slot, colors, fixed) {
  return colors.map(c => {
    const a = slotValue(slot, c, 0, fixed), b = slotValue(slot, c, GEAR_MAX_P, fixed);
    return `<b style="color:${rarHex(c)}">${COLOR_NAME[c]}色</b>　${valueText(slot, a)}（強化到 +${GEAR_MAX_P}：${valueText(slot, b).replace(/^[^\d+]*/, '')}，戰力 ${gearPowerOf(c, 0)}→${gearPowerOf(c, GEAR_MAX_P)}）`;
  });
}
/* 配方：any＝任意某顏色的材料；mats＝指定材料 */
function recipeLines(d) {
  return Object.entries(d.ver || {}).map(([c, v]) => {
    const need = v.any ? `任意${COLOR_NAME[v.any[0]]}色材料 ${v.any[1]} 個` : (v.mats || []).map(([id, n]) => `${esc(matName(id))} ${n} 個`).join('、');
    return `<b style="color:${rarHex(c)}">${COLOR_NAME[c]}色配方</b>　${need}＋${v.coins} 字元`;
  });
}
const elemLine = e => e ? `<b>${ELEM_NAME[e] || e}屬性</b>：打「怕${ELEM_NAME[e]}」的魔物傷害 ×${ELEM_UP}，打「不怕${ELEM_NAME[e]}」的 ×${ELEM_DOWN}` : '';

export function weaponsSection() {
  const root = section('武器', '每種武器有自己的特殊打法。數字是「攻擊力」，100 是一般，越高傷害越多。');
  const cards = kindOf('weapon').map(it => {
    if (!stageOpen(it.stage)) return lockedCard(it.name);
    const w = WEAPON_TB[it.key] || {}, defs = GEAR_OF_WEAPON(it.key), lines = [`<b>${esc(w.kind || '')}</b>　${esc(w.desc || '')}`];
    if (w.elem) lines.push(elemLine(w.elem));
    if (w.dmgMul) lines.push(`<b>傷害倍率</b> ×${w.dmgMul}`);
    if (w.chantEvery) lines.push(`<b>特殊攻擊</b>每 ${w.chantEvery} 題一次`);
    if (defs.length) {
      const d = defs[defs.length - 1][1];
      lines.push(...statLines('weapon', defColors(d)), ...recipeLines(d));
    } else if (gearDef(it.key)) lines.push(...statLines('weapon', ['green'], gearDef(it.key).fixed.atk));
    /* 初心武器是進新世界時四選一拿到的；物品索引只記得打造這條路，不補這句孩子會以為一定要打造 */
    const first = STARTERS[it.key] ? ['剛進新世界時，四把初心武器選一把'] : [];
    return card({ uid: it.uid, name: it.name, rarity: it.rarity, art: pxArt('weapon', it.key, 3, '⚔'), lines, sources: [...first, ...it.sources.map(sourceText).filter(Boolean)] });
  });
  /* 還沒開放的武器：遊戲裡本來就看得到名字，只列名字 */
  LOCKED_WEAPONS.forEach(([, name]) => cards.push(lockedCard(name)));
  root.appendChild(grid(cards));
  return root;
}

export function gearSection() {
  const root = section('裝備', '裝備只對「會攻擊你的魔物」有用。到鐵匠鋪用材料和圖紙打造，強化最多 +5。');
  for (const [slot, label] of GEAR_SLOTS) {
    if (slot === 'weapon') continue;
    const h = document.createElement('h3'); h.textContent = label; root.appendChild(h);
    root.appendChild(grid(kindOf('gear').filter(x => x.slot === slot).map(it => {
      if (!stageOpen(it.stage)) return lockedCard(it.name);
      const d = GEAR_DEFS[it.key];
      return card({
        uid: it.uid, name: it.name, rarity: it.rarity, art: pxArt('gear', it.key, 4, '🛡'),
        lines: [...statLines(slot, defColors(d)), ...recipeLines(d)], sources: it.sources.map(sourceText).filter(Boolean)
      });
    })));
  }
  return root;
}

const NEED_IN = id => Object.values(GEAR_DEFS).filter(d => Object.values(d.ver || {}).some(v => (v.mats || []).some(m => m[0] === id))).map(d => d.name);

export function matsSection() {
  const root = section('材料與圖紙', '魔物會掉材料。圖紙很少見，有圖紙才能在鐵匠鋪打造那件裝備。');
  const mk = it => {
    if (!stageOpen(it.stage)) return lockedCard(it.name);
    const isBp = it.kind === 'bp', lines = [];
    if (isBp) lines.push(`<b>可以打造</b>：${(it.makes || []).map(k => esc(GEAR_DEFS[k].name)).join('、') || '—'}`);
    else {
      const use = NEED_IN(it.key);
      lines.push(`<b>用在</b>：${use.length ? use.map(esc).join('、') : '任意顏色的材料配方（算一份同顏色材料）'}`);
    }
    return card({
      uid: it.uid, name: it.name, rarity: it.rarity, art: isBp ? scrollArt(rarHex(it.rarity)) : gemArt(rarHex(it.rarity)),
      lines, sources: it.sources.map(sourceText).filter(Boolean)
    });
  };
  const h1 = document.createElement('h3'); h1.textContent = '材料'; root.appendChild(h1);
  root.appendChild(grid(kindOf('mat').map(mk)));
  const h2 = document.createElement('h3'); h2.textContent = '圖紙'; root.appendChild(h2);
  root.appendChild(grid(kindOf('bp').map(mk)));
  return root;
}

export function itemsSection() {
  const root = section('道具');
  root.appendChild(grid(kindOf('item').map(it => {
    if (!stageOpen(it.stage)) return lockedCard(it.name);
    const d = ITEM_DEFS[it.key];
    return card({
      uid: it.uid, name: it.name, art: pxArt('item', d.pixel || it.key, 4, d.icon || '🎁'),
      lines: [esc(d.desc)], sources: it.sources.map(sourceText).filter(Boolean)
    });
  })));
  return root;
}

/* 稱號詞條：how 就是取得方法。徽章的等級只是好看，照取得難度分 1～3 */
const tierOfWord = w => w.g === '等級' ? 1 + Math.min(2, Math.floor((WORD_ROWS.indexOf(w)) / 2)) : (w.n >= 20 ? 3 : w.n >= 5 ? 2 : 1);
export function titlesSection() {
  const root = section('稱號', '稱號由兩個詞組成，打字、升級、完成任務都能解開新的詞。');
  for (const g of WORD_GROUPS) {
    const h = document.createElement('h3'); h.textContent = g; root.appendChild(h);
    root.appendChild(grid(kindOf('title').filter(it => WORD_ROWS.find(w => w.id === it.key).g === g).map(it => {
      if (!stageOpen(it.stage)) return lockedCard(it.name);
      const w = WORD_ROWS.find(x => x.id === it.key);
      return card({ uid: uidOf('title', it.key), name: it.name, art: badgeArt(tierOfWord(w)), sources: it.sources.map(sourceText).filter(Boolean) });
    })));
  }
  return root;
}
