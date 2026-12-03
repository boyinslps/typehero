/* 物品索引（data/items.js 的 buildItemIndex）的 schema：uid 唯一、種類與稀有度合法、
   每個取得管道指到的魔物／任務／裝備／圖紙都存在、沒有人能取得的東西要提醒。
   單元測試（tools/unit/items.test.mjs）與 validate-data 共用同一份，所以測試不會跟檢查各說各話。 */
import { checkFields, isStage, has } from './kit.js';
import { ITEM_KINDS, RARITIES } from '../items.js';

const SOURCE_TYPES = ['drop', 'craft', 'shop', 'mail', 'quest', 'npc', 'achievement', 'event'];

export function validate(index, T, bad) {
  const seen = new Set();
  const questIds = new Set(T.QUESTS.map(q => q.id));
  for (const it of index) {
    const id = it.uid;
    if (seen.has(id)) bad('ITEMS', id, 'uid 重複'); seen.add(id);
    checkFields('ITEMS', id, it, { uid: 'str', kind: { enum: ITEM_KINDS }, key: 'str', name: 'str', art: 'str', stage: 'str', sources: 'arr' }, bad);
    if (!String(id).startsWith({ weapon: 'w:', gear: 'g:', mat: 'm:', bp: 'bp:', item: 'i:', title: 't:' }[it.kind])) bad('ITEMS', id, `uid 前綴跟 kind=${it.kind} 不合`);
    if (id !== `${String(id).split(':')[0]}:${it.key}`) bad('ITEMS', id, 'uid 要是「種類:鍵」');
    if (it.rarity !== null && !RARITIES.includes(it.rarity)) bad('ITEMS', id, `rarity=${it.rarity} 不合法`);
    if (['weapon', 'gear', 'mat', 'bp'].includes(it.kind) && it.rarity === null) bad('ITEMS', id, `${it.kind} 一定要有 rarity`);
    if (!isStage(it.stage)) bad('ITEMS', id, `stage=${it.stage} 格式不對`);
    for (const s of it.sources || []) {
      if (!SOURCE_TYPES.includes(s.type)) { bad('ITEMS', id, `不認得的取得管道 ${s.type}`); continue; }
      if (s.type === 'drop' && !has(T.MONSTERS, s.mk)) bad('ITEMS', id, `drop 的魔物 ${s.mk} 不存在`);
      if (s.type === 'quest' && !questIds.has(s.id)) bad('ITEMS', id, `quest ${s.id} 不存在`);
      if (s.type === 'craft') {
        if (!has(T.GEAR_DEFS, s.gear)) bad('ITEMS', id, `craft 的裝備 ${s.gear} 不存在`);
        if (!has(T.MAT_INFO, s.bp)) bad('ITEMS', id, `craft 的圖紙 ${s.bp} 不在 MAT_INFO`);
      }
      if (s.type === 'shop' && !(s.price > 0)) bad('ITEMS', id, 'shop 要有正數價格');
    }
    if (!(it.sources || []).length) bad('ITEMS', id, '沒有任何取得管道（學生拿不到）', 'warn');
  }
  /* 反向：每個掉落／配方的材料都要有對應的物品 */
  for (const [mk, m] of Object.entries(T.MONSTERS)) for (const d of [...(m.drops || []), ...(m.rare || [])]) {
    const uid = `${String(d[0]).startsWith('bp_') ? 'bp' : 'm'}:${d[0]}`;
    if (!seen.has(uid)) bad('ITEMS', uid, `${mk} 掉的 ${d[0]} 沒有出現在物品索引`);
  }
  for (const [gk, g] of Object.entries(T.GEAR_DEFS)) for (const v of Object.values(g.ver || {})) for (const [mid] of v.mats || []) {
    if (!seen.has(`m:${mid}`)) bad('ITEMS', `m:${mid}`, `${gk} 的配方用到的材料沒有出現在物品索引`);
  }
}
