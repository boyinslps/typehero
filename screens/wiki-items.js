/* 冒險者圖鑑：武器、裝備、材料與圖紙、道具、稱號五個區塊。
   為什麼一檔放五塊：它們都從 data/items.js 的 buildItemIndex() 來（uid、稀有度、取得管道已經反查好），
   只差數值怎麼寫成白話；拆開會各自重做一遍「沒開放就只顯示名字」。數字一律呼叫 core/gear 的公式，不手抄。
   圖鑑只列 +0 的數字：強化、戰力、配方是鐵匠鋪的事，放進來字太多，學生看不完。 */
import { buildItemIndex, uidOf } from '../data/items.js';
import { ELEM_UP, GEAR_DEFS, GEAR_SLOTS, defColors } from '../data/gear.js';
import { EXTRA_WEAPONS, GIFT_WEAPONS, LOCKED_WEAPONS, STARTERS } from '../data/weapons.js';
import { ITEM_DEFS } from '../data/shop.js';
import { WORD_GROUPS, WORD_ROWS } from '../data/words.js';
import { gearDef, slotValue, valueText } from '../core/gear/items.js';
import { badgeArt, box, card, ELEM_NAME, esc, gemArt, grid, hidden, howText, lockedCard, mysteryCard, pxArt, rarHex, rarName, rarRow, scrollArt, section, table } from './wiki-ui.js';
import { stageOpen } from '../core/util/flags.js';
import { MONSTERS } from '../data/monsters.js';

const INDEX = buildItemIndex();
/* 暫代（wip:true）的裝備，以及「只有暫代魔物會掉的材料」「只能打造暫代裝備的圖紙」：圖鑑一律只給「？？？」 */
const hiddenGear = k => !!GEAR_DEFS[k] && hidden(GEAR_DEFS[k].wip);
const hiddenItem = it => it.kind === 'gear' ? hiddenGear(it.key)
  : it.kind === 'bp' ? (it.makes || []).length > 0 && it.makes.every(hiddenGear)
  : it.kind === 'mat' ? (() => { const d = (it.sources || []).filter(s => s.type === 'drop'); return d.length > 0 && d.every(s => MONSTERS[s.mk] && hidden(MONSTERS[s.mk].wip)); })()
  : false;
const kindOf = kind => INDEX.filter(x => x.kind === kind);
const WEAPON_TB = { ...STARTERS, ...GIFT_WEAPONS, ...EXTRA_WEAPONS };
const GEAR_OF_WEAPON = k => Object.entries(GEAR_DEFS).filter(([, d]) => d.slot === 'weapon' && d.wk === k);
const fixedOf = d => d.fixed ? d.fixed.atk : null;
const colorTag = c => `<b style="color:${rarHex(c)}">${rarName(c)}</b>`;
/* 一種顏色：直接一列；多種顏色：小表（顏色｜數字）。只列 +0，強化是鐵匠鋪的事 */
function statRows(d) {
  const cs = defColors(d), val = c => valueText(d.slot, slotValue(d.slot, c, 0, fixedOf(d)));
  const lab = val(cs[0]).split(' ')[0];
  if (cs.length === 1) return [statRow(d.slot, slotValue(d.slot, cs[0], 0, fixedOf(d))), rarRow(cs[0])];
  return [[lab, table(['顏色', lab], cs.map(c => [colorTag(c), esc(val(c).slice(lab.length + 1))]))]];
}
/* 數字和單位拆成「標籤：值」，例「生命 +5」→ 生命｜+5 */
const statRow = (slot, v) => { const t = valueText(slot, v), i = t.indexOf(' '); return [t.slice(0, i), esc(t.slice(i + 1))]; };

/* 每種打法的一句話。照 STARTERS[k].desc 縮短、意思不變；新類型沒寫在這裡就直接用完整 desc，不會漏 */
const PLAY = {
  staff: '每 5 題詠唱一次，全對傷害 ×3', bow: '力量條滿了變神射手，傷害 ×2',
  dagger: '每 5 題連環斬', crossbow: '答對裝箭，Enter 一次射出'
};
const CHANT = { staff: '詠唱', dagger: '連環斬' };

function weaponCard(it) {
  const w = WEAPON_TB[it.key] || {}, base = STARTERS[it.key] ? it.key : w.base;
  const defs = GEAR_OF_WEAPON(it.key), d = defs.length ? defs[0][1] : gearDef(it.key);
  const sp = [];
  if (w.chantEvery) sp.push(`${CHANT[base] || '特殊攻擊'}每 ${w.chantEvery} 題一次`);
  if (w.dmgMul) sp.push(`傷害 +${Math.round((w.dmgMul - 1) * 100)}%`);
  /* 初心武器是進新世界時四選一拿到的；物品索引只記得打造這條路，不補這句孩子會以為一定要打造 */
  const how = howText(it.sources, STARTERS[it.key] ? ['初心武器四選一'] : []);
  return card({
    uid: it.uid, name: it.name, rarity: it.rarity, art: () => pxArt('weapon', it.key, 6, '⚔'),
    rows: [
      ['類型', box(STARTERS[base] ? STARTERS[base].kind : (w.kind || ''))],
      ...(d ? statRows({ ...d, slot: 'weapon' }).filter(r => r[0] !== '稀有度') : []),
      ['特殊攻擊', sp.join('／')],
      ['屬性', w.elem ? `${ELEM_NAME[w.elem] || w.elem}（打怕${ELEM_NAME[w.elem]}的魔物比較痛，×${ELEM_UP}）` : null],
      rarRow(it.rarity), ['怎麼拿', how]
    ]
  });
}

/* 依 base 自動分組：初心武器的鍵就是類型，其他看 base。以後在資料表加武器，圖鑑不用改 */
export function weaponsSection() {
  const root = section('武器', '攻擊力 100 是一般，越高傷害越多。');
  const open = kindOf('weapon').filter(it => stageOpen(it.stage));
  const typeOf = it => STARTERS[it.key] ? it.key : (WEAPON_TB[it.key] || {}).base;
  for (const [tk, t] of Object.entries(STARTERS)) {
    const list = open.filter(it => typeOf(it) === tk);
    if (!list.length) continue;
    const h = document.createElement('h3');
    h.innerHTML = `${esc(t.kind)}　<small style="color:#b8b0a0;font-weight:400">${esc(PLAY[tk] || t.desc)}</small>`;
    root.appendChild(h); root.appendChild(grid(list.map(weaponCard)));
  }
  /* 還沒開放的：資料表裡的鎖定武器，加上工坊還沒開所以看不得的打造武器；只列名字 */
  const locked = [...LOCKED_WEAPONS.map(x => x[1]), ...kindOf('weapon').filter(it => !stageOpen(it.stage)).map(it => it.name)];
  if (locked.length) {
    const h = document.createElement('h3'); h.textContent = '🔒 還沒開放的武器'; root.appendChild(h);
    root.appendChild(grid(locked.map(n => lockedCard(n))));
  }
  return root;
}

export function gearSection() {
  const root = section('裝備', '到鐵匠鋪用材料和圖紙打造。裝備只對「會攻擊你的魔物」有用。');
  for (const [slot, label] of GEAR_SLOTS) {
    if (slot === 'weapon') continue;
    const h = document.createElement('h3'); h.textContent = label; root.appendChild(h);
    root.appendChild(grid(kindOf('gear').filter(x => x.slot === slot).map(it => {
      if (hiddenItem(it)) return mysteryCard(() => pxArt('gear', it.key, 6, '🛡'));
      if (!stageOpen(it.stage)) return lockedCard(it.name);
      const d = GEAR_DEFS[it.key];
      return card({
        uid: it.uid, name: it.name, rarity: it.rarity, art: () => pxArt('gear', it.key, 6, '🛡'),
        rows: [['部位', esc(label)], ...statRows(d), ['怎麼拿', howText(it.sources)]]
      });
    })));
  }
  return root;
}

const NEED_IN = id => Object.values(GEAR_DEFS).filter(d => !hidden(d.wip) && Object.values(d.ver || {}).some(v => (v.mats || []).some(m => m[0] === id))).map(d => d.name);

export function matsSection() {
  const root = section('材料與圖紙', '魔物會掉材料。有圖紙才能在鐵匠鋪打造那件裝備。');
  const mk = it => {
    if (hiddenItem(it)) return mysteryCard(() => it.kind === 'bp' ? scrollArt(rarHex(it.rarity)) : gemArt(rarHex(it.rarity)));
    if (!stageOpen(it.stage)) return lockedCard(it.name);
    const isBp = it.kind === 'bp', use = isBp ? [] : NEED_IN(it.key);
    const makes = (it.makes || []).map(k => esc(GEAR_DEFS[k].name)).join('、');
    return card({
      uid: it.uid, name: it.name, rarity: it.rarity, art: () => isBp ? scrollArt(rarHex(it.rarity)) : gemArt(rarHex(it.rarity)),
      rows: [rarRow(it.rarity), isBp ? ['可以打造', makes || '—'] : ['用在', use.length ? use.map(esc).join('、') : '任何同顏色的配方'], ['怎麼拿', howText(it.sources)]]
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
      uid: it.uid, name: it.name, art: () => pxArt('item', d.pixel || it.key, 6, d.icon || '🎁'),
      rows: [['效果', esc(d.desc)], ['怎麼拿', howText(it.sources)]]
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
      return card({ uid: uidOf('title', it.key), name: it.name, art: () => badgeArt(tierOfWord(w)), rows: [['怎麼拿', howText(it.sources)]] });
    })));
  }
  return root;
}
