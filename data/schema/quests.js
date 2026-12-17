/* 任務、稱號、禮物種類的 schema（檢查的是資料欄位那一半：MAIN_QUEST_ROWS、SIDE_QUEST_ROWS…，函式那一半在 nw-data.js）。
   規則：任務指到的魔物、區域、建築、材料、圖紙、稱號都要存在；解鎖任務要跟村莊建築的 lv／wip／uq 對得上。 */
import { checkFields, isStr, isNum, isStage, uniqueIds, has } from './kit.js';

export function validate(D, bad) {
  const MATS = D.MAT_INFO;
  const wordIds = new Set(D.WORD_ROWS.map(w => w.id));
  const buildings = D.VILLAGE.buildings.concat(D.VILLAGE.hiddenBuildings || []);

  const rewardRefs = (table, id, r = {}) => {
    for (const i of Object.keys(r.items || {})) if (!has(D.ITEM_DEFS, i)) bad(table, id, `獎勵道具 ${i} 不在 ITEM_DEFS`);
    for (const m of Object.keys(r.mats || {})) if (!has(MATS, m)) bad(table, id, `獎勵材料 ${m} 不在 MAT_INFO`);
    for (const b of [].concat(r.bp || [])) if (!has(MATS, b)) bad(table, id, `獎勵圖紙 ${b} 不在 MAT_INFO`);
    if (r.word && !wordIds.has(r.word)) bad(table, id, `獎勵稱號 ${r.word} 不在 WORDS`);
    for (const f of ['coins', 'hrExp']) if (r[f] !== undefined && !(isNum(r[f]) && r[f] > 0)) bad(table, id, `獎勵 ${f} 要是正數`);
  };

  /* 主線 */
  const ids = uniqueIds('MAIN_QUEST_ROWS', D.MAIN_QUEST_ROWS, 'id', bad);
  for (const q of D.MAIN_QUEST_ROWS) {
    if (!has(D.CHAPTERS, q.ch)) bad('MAIN_QUEST_ROWS', q.id, `ch=${q.ch} 不在 CHAPTERS`);
    if (q.unlock) {
      const b = buildings.find(x => x.id === q.unlock);
      if (!b) { bad('MAIN_QUEST_ROWS', q.id, `unlock=${q.unlock} 不在 VILLAGE.buildings`); continue; }
      if (b.uq !== q.id) bad('MAIN_QUEST_ROWS', q.id, `建築 ${b.id} 的 uq 是 ${b.uq}，對不上這個解鎖任務`);
      if (b.lv !== q.lv) bad('MAIN_QUEST_ROWS', q.id, `lv=${q.lv} 跟建築 ${b.id} 的 lv=${b.lv} 不同`);
      if (String(b.wip) !== String(q.stage)) bad('MAIN_QUEST_ROWS', q.id, `stage=${q.stage} 跟建築 ${b.id} 的 wip=${b.wip} 不同`);
      continue;
    }
    checkFields('MAIN_QUEST_ROWS', q.id, q, { t: 'str', hint: 'str', rewardText: 'str', reward: 'obj' }, bad);
    if (q.target) {
      if (q.target.rk && !has(D.REGIONS, q.target.rk)) bad('MAIN_QUEST_ROWS', q.id, `target.rk=${q.target.rk} 不在 REGIONS`);
      if (q.target.mk && !has(D.MONSTERS, q.target.mk)) bad('MAIN_QUEST_ROWS', q.id, `target.mk=${q.target.mk} 不在 MONSTERS`);
      if (q.target.rk && q.target.mk && has(D.REGIONS, q.target.rk) && !(D.REGIONS[q.target.rk].mons || []).includes(q.target.mk)) bad('MAIN_QUEST_ROWS', q.id, `${q.target.mk} 不在 ${q.target.rk} 的 mons`);
      if (!isNum(q.target.star) || q.target.star < 1 || q.target.star > 5) bad('MAIN_QUEST_ROWS', q.id, 'target.star 要是 1～5');
    }
    if (q.building && !buildings.some(b => b.id === q.building)) bad('MAIN_QUEST_ROWS', q.id, `building=${q.building} 不在 VILLAGE.buildings`);
    rewardRefs('MAIN_QUEST_ROWS', q.id, q.reward);
  }
  for (const b of buildings) if (b.uq && !D.MAIN_QUEST_ROWS.some(q => q.id === b.uq && q.unlock === b.id)) bad('VILLAGE.buildings', b.id, `uq=${b.uq} 沒有對應的解鎖任務列`);

  /* 支線與每週 */
  const sids = uniqueIds('SIDE_QUEST_ROWS', D.SIDE_QUEST_ROWS, 'id', bad);
  for (const q of D.SIDE_QUEST_ROWS) {
    checkFields('SIDE_QUEST_ROWS', q.id, q, { kind: { enum: Object.keys(D.SIDE_KINDS) }, stage: 'str', t: 'str', hint: 'str', rewardText: 'str', need: 'pos', reward: 'obj' }, bad);
    if (ids.has(q.id)) bad('SIDE_QUEST_ROWS', q.id, '跟主線 id 重複');
    if (!isStage(q.stage)) bad('SIDE_QUEST_ROWS', q.id, `stage=${q.stage} 格式不對`);
    if (q.zone && !has(D.REGIONS, q.zone)) bad('SIDE_QUEST_ROWS', q.id, `zone=${q.zone} 不在 REGIONS`);
    rewardRefs('SIDE_QUEST_ROWS', q.id, q.reward);
  }
  uniqueIds('SIDE_WEEKLY_ROWS', D.SIDE_WEEKLY_ROWS, 'id', bad);
  for (const w of D.SIDE_WEEKLY_ROWS) {
    if (w.stage && !isStage(w.stage)) bad('SIDE_WEEKLY_ROWS', w.id, `stage=${w.stage} 格式不對`);
    if (w.need !== undefined && !(isNum(w.need) && w.need >= 1)) bad('SIDE_WEEKLY_ROWS', w.id, 'need 要是 ≥1 的數字（或不寫、改由函式算）');
  }

  /* 測試員任務、稱號 */
  uniqueIds('TESTER_MISSION_ROWS', D.TESTER_MISSION_ROWS, 'id', bad);
  for (const m of D.TESTER_MISSION_ROWS) checkFields('TESTER_MISSION_ROWS', m.id, m, { icon: 'str', t: 'str', how: 'str', coins: 'pos' }, bad);
  uniqueIds('WORD_ROWS', D.WORD_ROWS, 'id', bad);
  for (const w of D.WORD_ROWS) {
    checkFields('WORD_ROWS', w.id, w, { w: 'str', g: { enum: D.WORD_GROUPS }, how: 'str' }, bad);
    if (w.wk && !has(D.STARTERS, w.wk)) bad('WORD_ROWS', w.id, `wk=${w.wk} 不是初心武器`);
    if (w.wip != null && !isStage(w.wip)) bad('WORD_ROWS', w.id, `wip=${w.wip} 格式不對`);
  }
  const wnames = new Map();
  for (const w of D.WORD_ROWS) { if (wnames.has(w.w)) bad('WORD_ROWS', w.id, `詞「${w.w}」跟 ${wnames.get(w.w)} 同名`, 'warn'); wnames.set(w.w, w.id); }

  /* 信箱禮物種類 */
  uniqueIds('GIFT_KINDS', D.GIFT_KINDS, 'type', bad);
  for (const g of D.GIFT_KINDS) {
    checkFields('GIFT_KINDS', g.type, g, { type: 'str', label: 'str', qty: 'bool', def: 'num?', min: 'num?', max: 'num?', bigNorm: 'num?' }, bad);
    if (g.qty && !isNum(g.def)) bad('GIFT_KINDS', g.type, '有數量卻沒有 def');
    if (g.min !== undefined && g.max !== undefined && g.min > g.max) bad('GIFT_KINDS', g.type, 'min 大於 max');
    if (g.def !== undefined && ((g.min !== undefined && g.def < g.min) || (g.max !== undefined && g.def > g.max))) bad('GIFT_KINDS', g.type, 'def 超出 min～max');
  }
  for (const [k, v] of Object.entries(D.TUT_LESSONS)) if (!Array.isArray(v) || !isStr(v[0]) || !isStr(v[1])) bad('TUT_LESSONS', k, '要是 [鍵, 名字]');
}
