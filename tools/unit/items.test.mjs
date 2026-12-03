/* 物品索引（data/items.js）的單元測試：uid 唯一、每個掉落／配方／商店／任務參照都解得開。
   跑法：node --test tools/unit/items.test.mjs（只用 node 內建，不需要瀏覽器） */
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildItemIndex, DEFAULT_TABLES as T, ITEM_KINDS, uidOf, itemByUid } from '../../data/items.js';
import { validate } from '../../data/schema/items.js';
import { MONSTERS } from '../../data/monsters.js';
import { GEAR_DEFS } from '../../data/gear.js';
import { MAT_INFO } from '../../data/mats.js';
import { SHOP } from '../../data/shop.js';

const index = buildItemIndex();
const run = (idx, tables = T) => { const errs = []; validate(idx, tables, (table, id, msg, level = 'error') => { if (level === 'error') errs.push(`${table}[${id}] ${msg}`); }); return errs; };

test('索引不是空的，六種都有', () => {
  assert.ok(index.length > 0);
  for (const k of ITEM_KINDS) assert.ok(index.some(x => x.kind === k), `沒有 ${k}`);
});

test('uid 唯一、格式是「種類:鍵」', () => {
  const uids = index.map(x => x.uid);
  assert.equal(new Set(uids).size, uids.length);
  for (const it of index) assert.equal(it.uid, uidOf(it.kind, it.key));
});

test('每個魔物掉落（含圖紙）都有對應物品，且物品的 drop 管道指回那隻魔物', () => {
  for (const [mk, m] of Object.entries(MONSTERS)) for (const d of [...(m.drops || []), ...(m.rare || [])]) {
    const it = itemByUid(index, uidOf(String(d[0]).startsWith('bp_') ? 'bp' : 'mat', d[0]));
    assert.ok(it, `${mk} 掉的 ${d[0]} 不在索引`);
    assert.ok(it.sources.some(s => s.type === 'drop' && s.mk === mk), `${d[0]} 沒有 drop:${mk}`);
  }
});

test('每個配方的圖紙與材料都解得開，裝備有 craft 管道', () => {
  for (const [gk, g] of Object.entries(GEAR_DEFS)) {
    assert.ok(MAT_INFO[g.bp], `${gk} 的圖紙 ${g.bp}`);
    assert.ok(itemByUid(index, uidOf('bp', g.bp)), `${gk} 的圖紙不在索引`);
    for (const v of Object.values(g.ver)) for (const [mid] of v.mats || []) assert.ok(itemByUid(index, uidOf('mat', mid)), `${gk} 的材料 ${mid}`);
    const owner = itemByUid(index, uidOf(g.slot === 'weapon' ? 'weapon' : 'gear', g.slot === 'weapon' ? g.wk : gk));
    assert.ok(owner && owner.sources.some(s => s.type === 'craft' && s.gear === gk), `${gk} 沒有 craft 管道`);
  }
});

test('商店賣的東西：材料顏色與改名卡都有 shop 管道', () => {
  for (const [k, s] of Object.entries(SHOP)) {
    if (s === false) continue;
    const hits = index.filter(it => it.sources.some(x => x.type === 'shop' && x.price === s.price));
    assert.ok(hits.length > 0, `SHOP.${k} 沒有任何物品指到`);
  }
  assert.ok(itemByUid(index, 'i:renameCard').sources.some(s => s.type === 'shop'));
});

test('每個取得管道的參照都解得開（schema 檢查 0 個錯誤）', () => {
  assert.deepEqual(run(index), []);
});

test('檢查真的會擋：壞掉的資料要被抓到', () => {
  const copy = JSON.parse(JSON.stringify(index));
  copy.push({ ...copy[0] });                                                                    // uid 重複
  copy.push({ ...copy[1], uid: 'm:zz', key: 'zz', kind: 'mat', rarity: 'pink', sources: [{ type: 'drop', mk: 'nope' }] });   // 稀有度與魔物都不存在
  copy.push({ ...copy[1], uid: 'g:yy', key: 'yy', kind: 'gear', sources: [{ type: 'craft', gear: 'nope', bp: 'bp_nope' }] });
  copy.push({ ...copy[1], uid: 'bp:xx', key: 'xx', kind: 'bp', sources: [{ type: 'quest', id: '9-9' }] });
  const errs = run(copy).join('\n');
  for (const want of ['uid 重複', 'rarity=pink', '魔物 nope', '裝備 nope', '圖紙 bp_nope', 'quest 9-9']) assert.ok(errs.includes(want), `沒抓到：${want}`);
});
