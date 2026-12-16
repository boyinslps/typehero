/* 物品索引（TARGET-ARCHITECTURE §5）：由各資料表「導出」，不手寫、不新增存檔欄位。
   uid＝`種類:鍵`，鍵就是現有資料表的鍵：w:武器、g:非武器裝備、m:材料、bp:圖紙、i:道具、t:稱號詞條。
   sources 一律由反查得出（魔物掉落、任務獎勵、商店、鍛造配方），表裡加了東西這裡自動跟著多，不用另外登記。
   純函式、沒有畫面：教師頁的物品資料庫、「用 uid 贈送」、validate-data 都讀它。 */
import { STARTERS, GIFT_WEAPONS, EXTRA_WEAPONS } from './weapons.js';
import { GEAR_DEFS, GEAR_COLORS, CLOTH_BPS } from './gear.js';
import { MONSTERS } from './monsters.js';
import { MAT_INFO } from './mats.js';
import { ITEM_DEFS, SHOP } from './shop.js'; import { UST_SHOP } from './ust.js';
import { MAIN_QUEST_ROWS } from './quests.js';
import { SIDE_QUEST_ROWS } from './side.js';
import { WORD_ROWS } from './words.js';
import { VILLAGE } from './village.js';

export const ITEM_KINDS = ['weapon', 'gear', 'mat', 'bp', 'item', 'title'];
export const RARITIES = ['gray', 'green', 'blue', 'purple'];
const UID_PREFIX = { weapon: 'w', gear: 'g', mat: 'm', bp: 'bp', item: 'i', title: 't' };
export const uidOf = (kind, key) => `${UID_PREFIX[kind]}:${key}`;

const buildingStage = id => { const b = VILLAGE.buildings.find(x => x.id === id); return b && b.wip != null ? String(b.wip) : '1'; };
const topColor = d => { const l = (d && d.fixed) ? [d.fixed.c] : GEAR_COLORS.filter(c => d && d.ver && d.ver[c]); return l[l.length - 1] || 'gray'; };

/* 預設用真的資料表；測試可以傳自己的小表進來（只要欄位同形） */
export const DEFAULT_TABLES = {
  STARTERS, GIFT_WEAPONS, EXTRA_WEAPONS, GEAR_DEFS, MONSTERS, MAT_INFO, ITEM_DEFS, SHOP,
  QUESTS: [...MAIN_QUEST_ROWS.map(r => ({ ...r, main: true })), ...SIDE_QUEST_ROWS],
  WORDS: WORD_ROWS, CLOTH_BPS
};

export function buildItemIndex(T = DEFAULT_TABLES) {
  const items = [];
  const add = it => items.push({ rarity: null, slot: null, sources: [], stage: '1', ...it });
  const forgeStage = buildingStage('forge'), shopStage = buildingStage('shop');
  const questsGiving = pick => T.QUESTS.filter(q => q.reward && pick(q.reward)).map(q => ({ type: 'quest', id: q.id }));
  const gearsOfBp = bp => Object.entries(T.GEAR_DEFS).filter(([, d]) => d.bp === bp).map(([k]) => k);

  /* 武器（含裝備表裡 slot=weapon 的配方）：一把武器一個 uid，打造配方記在 craft */
  const weaponTables = [['starter', T.STARTERS], ['gift', T.GIFT_WEAPONS], ['extra', T.EXTRA_WEAPONS]];
  for (const [from, tb] of weaponTables) for (const [k, w] of Object.entries(tb)) {
    const defs = Object.entries(T.GEAR_DEFS).filter(([, d]) => d.slot === 'weapon' && d.wk === k);
    /** @type {any[]} */ const sources = defs.map(([gk, d]) => ({ type: 'craft', gear: gk, bp: d.bp }));
    if (from === 'gift') sources.push({ type: 'mail' });
    add({
      uid: uidOf('weapon', k), kind: 'weapon', key: k, name: w.name, slot: 'weapon',
      rarity: from === 'gift' ? 'green' : defs.length ? topColor(defs[defs.length - 1][1]) : 'gray',
      sources, art: `weapon:${k}`, stage: from === 'extra' ? forgeStage : '1', info: w.kind
    });
  }
  /* 其他部位的裝備 */
  for (const [k, d] of Object.entries(T.GEAR_DEFS)) {
    if (d.slot === 'weapon') continue;
    add({ uid: uidOf('gear', k), kind: 'gear', key: k, name: d.name, slot: d.slot, rarity: topColor(d), sources: [{ type: 'craft', gear: k, bp: d.bp }], art: `gear:${k}`, stage: forgeStage });
  }
  /* 材料與圖紙：MAT_INFO 一次列完，id 以 bp_ 開頭的是圖紙（跟遊戲同一個規則） */
  const dropsOf = id => Object.entries(T.MONSTERS).flatMap(([mk, m]) => [
    ...(m.drops || []).filter(d => d[0] === id).map(d => ({ type: 'drop', mk, range: [d[3], d[4]] })),
    ...(m.rare || []).filter(d => d[0] === id).map(() => ({ type: 'drop', mk, rare: true }))
  ]);
  for (const [id, [name, color]] of Object.entries(T.MAT_INFO)) {
    if (id.startsWith('bp_')) {
      /** @type {any[]} */ const sources = [...dropsOf(id), ...questsGiving(r => [].concat(r.bp || []).includes(id))];
      if (T.CLOTH_BPS.includes(id)) sources.push({ type: 'npc', who: 'smith' });
      add({ uid: uidOf('bp', id), kind: 'bp', key: id, name, rarity: color, sources, art: `bp:${id}`, stage: forgeStage, makes: gearsOfBp(id) });
    } else {
      /** @type {any[]} */ const sources = [...dropsOf(id), ...questsGiving(r => !!(r.mats && r.mats[id]))];
      const rule = id.startsWith('ust_') ? UST_SHOP[color] : T.SHOP[color]; if (rule) sources.push({ type: 'shop', price: rule.price, perDay: rule.day }); if (id.startsWith('ust_')) sources.push({ type: 'npc', who: 'smith', how: '在鐵匠鋪分解綠色以上的裝備' });   // 強化石
      add({ uid: uidOf('mat', id), kind: 'mat', key: id, name, rarity: color, sources, art: `mat:${id}`, stage: sources.some(s => s.type === 'drop') ? '1' : shopStage });
    }
  }
  /* 道具 */
  for (const [k, d] of Object.entries(T.ITEM_DEFS)) {
    /** @type {any[]} */ const sources = questsGiving(r => !!(r.items && r.items[k]));
    if (T.SHOP[k]) sources.push({ type: 'shop', price: T.SHOP[k].price, perDay: T.SHOP[k].day });
    sources.push({ type: 'mail' });
    add({ uid: uidOf('item', k), kind: 'item', key: k, name: d.name, sources, art: `item:${d.pixel || k}`, stage: T.SHOP[k] ? shopStage : '1' });
  }
  /* 稱號詞條：條件達成就得（achievement），或任務獎勵 */
  for (const w of T.WORDS) {
    add({ uid: uidOf('title', w.id), kind: 'title', key: w.id, name: w.w, sources: [{ type: 'achievement', how: w.how }, ...questsGiving(r => r.word === w.id)], art: `title:${w.id}`, stage: w.wip != null ? String(w.wip) : '1' });
  }
  return items;
}

export const itemByUid = (index, uid) => index.find(x => x.uid === uid) || null;
