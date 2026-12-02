#!/usr/bin/env node
/* 驗證 nw-data.js 資料表的基本結構與交叉參照（魔物、區域、任務、商店、裝備、武器、材料）。
   為什麼先只報告：P2 要把資料表搬進 data/，到時才改成會擋；現在先知道有多少既有問題。
   用法：node tools/architecture/validate-data.mjs [--json] [--strict]（--strict 才會在有錯誤時 exit 1） */
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './dependency-scan.mjs';

const D = await import(pathToFileURL(path.join(ROOT, 'nw-data.js')).href);
const issues = [];
const bad = (table, id, msg, level = 'error') => issues.push({ level, table, id: String(id), msg });
const isStr = v => typeof v === 'string' && v.length > 0;
const isNum = v => typeof v === 'number' && Number.isFinite(v);
const STAGE_RE = /^\d[a-z]?$/;
const ELEMS = Object.keys(D.ELEM), COLORS = Object.keys(D.COLOR_HEX), MATS = D.MAT_INFO;
const WEAPON_TABLES = { STARTERS: D.STARTERS, GIFT_WEAPONS: D.GIFT_WEAPONS, EXTRA_WEAPONS: D.EXTRA_WEAPONS };
const weaponKeys = new Set(Object.values(WEAPON_TABLES).flatMap(t => Object.keys(t)));

/* 魔物 */
const BIG = { spotsFor: k => Object.keys(D.BIGMAP.spots).some(s => s.split(':')[1] === k) };
for (const [k, m] of Object.entries(D.MONSTERS)) {
  for (const f of ['name', 'elem', 'fear', 'resist', 'ask', 'sp', 'spKey']) if (!isStr(m[f])) bad('MONSTERS', k, `缺欄位 ${f}`);
  for (const f of ['elem', 'fear', 'resist']) if (isStr(m[f]) && !ELEMS.includes(m[f])) bad('MONSTERS', k, `${f}=${m[f]} 不在 ELEM`);
  if (!isNum(m.hpMul) || m.hpMul <= 0) bad('MONSTERS', k, 'hpMul 要是正數');
  if (!Array.isArray(m.attacks) || !m.attacks.length) bad('MONSTERS', k, '沒有 attacks');
  else for (const a of m.attacks) {
    if (!isStr(a.name) || !['dodge', 'defend'].includes(a.type) || !isNum(a.mul)) bad('MONSTERS', k, `attack 欄位不全：${JSON.stringify(a)}`);
    if (a.status && !D.STATUS[a.status]) bad('MONSTERS', k, `attack status=${a.status} 不在 STATUS`);
  }
  for (const d of m.drops || []) {
    const [id, name, color, lo, hi] = d;
    if (!MATS[id]) bad('MONSTERS', k, `掉落 ${id} 不在 MAT_INFO`);
    else if (MATS[id][0] !== name || MATS[id][1] !== color) bad('MONSTERS', k, `掉落 ${id} 的名字／顏色跟 MAT_INFO 不同`, 'warn');
    if (!COLORS.includes(color)) bad('MONSTERS', k, `掉落 ${id} 顏色 ${color} 不在 COLOR_HEX`);
    if (!isNum(lo) || !isNum(hi) || lo > hi || lo < 0) bad('MONSTERS', k, `掉落 ${id} 數量範圍 [${lo},${hi}] 不合理`);
  }
  for (const r of m.rare || []) if (!MATS[r[0]]) bad('MONSTERS', k, `稀有掉落 ${r[0]} 不在 MAT_INFO`);
  if (!isNum(D.FASTEST_FLOOR[k])) bad('MONSTERS', k, 'FASTEST_FLOOR 沒有這隻（排行榜最快討伐的下限）');
  if (!D.ELITE.names[k]) bad('MONSTERS', k, 'ELITE.names 沒有菁英名字', 'warn');
  if (!BIG.spotsFor(k)) bad('MONSTERS', k, 'BIGMAP.spots 沒有這隻的定位', 'warn');
}

/* 區域 */
for (const [k, r] of Object.entries(D.REGIONS)) {
  if (!isStr(r.name) || !isStr(r.icon)) bad('REGIONS', k, '缺 name／icon');
  if (!D.MAP_POS[k]) bad('REGIONS', k, 'MAP_POS 沒有座標');
  if (!D.BIGMAP.sites[k]) bad('REGIONS', k, 'BIGMAP.sites 沒有座標');
  if (!D.BIGMAP.areas[k]) bad('REGIONS', k, 'BIGMAP.areas 沒有名字');
  if (r.wip) { if (r.mons) bad('REGIONS', k, '施工中的區域卻有 mons', 'warn'); continue; }
  if (!Array.isArray(r.lv) || r.lv.length !== 2 || r.lv[0] > r.lv[1]) bad('REGIONS', k, 'lv 要是 [低, 高]');
  if (!Array.isArray(r.mons) || !r.mons.length) bad('REGIONS', k, '開放中的區域沒有 mons');
  for (const mk of r.mons || []) {
    if (!D.MONSTERS[mk]) bad('REGIONS', k, `mons 的 ${mk} 不在 MONSTERS`);
    if (!Array.isArray(D.STD_SECS[`${k}:${mk}`]) || D.STD_SECS[`${k}:${mk}`].length !== 5) bad('REGIONS', k, `STD_SECS 缺 ${k}:${mk}（要 5 個星級的標準秒數）`);
    if (!D.BIGMAP.spots[`${k}:${mk}`]) bad('REGIONS', k, `BIGMAP.spots 缺 ${k}:${mk}`, 'warn');
  }
  if (r.needs && !D.REGIONS[r.needs]) bad('REGIONS', k, `needs=${r.needs} 不在 REGIONS`);
}
for (const key of Object.keys(D.STD_SECS)) {
  const [rk, mk] = key.split(':');
  if (!D.REGIONS[rk] || !(D.REGIONS[rk].mons || []).includes(mk)) bad('STD_SECS', key, '對不到區域的 mons');
}
for (const key of Object.keys(D.BIGMAP.spots)) {
  const [rk, mk] = key.split(':');
  if (!D.REGIONS[rk] || !D.MONSTERS[mk]) bad('BIGMAP.spots', key, '對不到區域或魔物');
}
for (const k of Object.keys(D.MAP_POS)) if (!D.REGIONS[k]) bad('MAP_POS', k, '不在 REGIONS');

/* 材料 */
for (const [id, v] of Object.entries(MATS)) {
  if (!Array.isArray(v) || !isStr(v[0]) || !COLORS.includes(v[1])) bad('MAT_INFO', id, '要是 [名字, 顏色]');
}

/* 武器與裝備 */
for (const [tn, t] of Object.entries(WEAPON_TABLES)) for (const [k, w] of Object.entries(t)) {
  if (!isStr(w.name) || !isStr(w.kind) || !isStr(w.desc)) bad(tn, k, '缺 name／kind／desc');
  if (w.base && !D.STARTERS[w.base]) bad(tn, k, `base=${w.base} 不是初心武器`);
  if (w.elem && !ELEMS.includes(w.elem)) bad(tn, k, `elem=${w.elem} 不在 ELEM`);
}
for (const [k, g] of Object.entries(D.GEAR_DEFS)) {
  if (!isStr(g.name)) bad('GEAR_DEFS', k, '缺 name');
  if (!D.GEAR_SLOTS.some(s => s[0] === g.slot)) bad('GEAR_DEFS', k, `slot=${g.slot} 不在 GEAR_SLOTS`);
  if (!MATS[g.bp]) bad('GEAR_DEFS', k, `圖紙 ${g.bp} 不在 MAT_INFO`);
  if (g.slot === 'weapon' && !weaponKeys.has(g.wk)) bad('GEAR_DEFS', k, `wk=${g.wk} 不在任何武器表`);
  if (!g.ver || typeof g.ver !== 'object') bad('GEAR_DEFS', k, '缺 ver（各顏色的配方）');
  else for (const [c, v] of Object.entries(g.ver)) {
    if (!COLORS.includes(c)) bad('GEAR_DEFS', k, `ver 的顏色 ${c} 不在 COLOR_HEX`);
    if (!v.any && !v.mats) bad('GEAR_DEFS', k, `ver.${c} 沒有 any／mats`, 'warn');
  }
}
for (const [k, w] of Object.entries(D.EXTRA_WEAPONS)) if (!Object.values(D.GEAR_DEFS).some(g => g.wk === k)) bad('EXTRA_WEAPONS', k, '沒有任何 GEAR_DEFS 指向它（打造不出來）', 'warn');

/* 主線任務 */
const ids = new Set();
for (const q of D.MAIN_QUESTS) {
  if (ids.has(q.id)) bad('MAIN_QUESTS', q.id, 'id 重複'); ids.add(q.id);
  if (!isStr(q.t) || !isStr(q.hint) || !isStr(q.rewardText)) bad('MAIN_QUESTS', q.id, '缺 t／hint／rewardText');
  if (!D.CHAPTERS[q.ch]) bad('MAIN_QUESTS', q.id, `ch=${q.ch} 不在 CHAPTERS`);
  if (q.target) {
    if (q.target.rk && !D.REGIONS[q.target.rk]) bad('MAIN_QUESTS', q.id, `target.rk=${q.target.rk} 不在 REGIONS`);
    if (q.target.mk && !D.MONSTERS[q.target.mk]) bad('MAIN_QUESTS', q.id, `target.mk=${q.target.mk} 不在 MONSTERS`);
    if (!isNum(q.target.star)) bad('MAIN_QUESTS', q.id, 'target.star 要是數字');
  }
  if (q.building && !D.VILLAGE.buildings.some(b => b.id === q.building)) bad('MAIN_QUESTS', q.id, `building=${q.building} 不在 VILLAGE.buildings`);
  const r = q.reward || {};
  for (const i of Object.keys(r.items || {})) if (!D.ITEM_DEFS[i]) bad('MAIN_QUESTS', q.id, `獎勵道具 ${i} 不在 ITEM_DEFS`);
  for (const m of Object.keys(r.mats || {})) if (!MATS[m]) bad('MAIN_QUESTS', q.id, `獎勵材料 ${m} 不在 MAT_INFO`);
  for (const b of [].concat(r.bp || [])) if (!MATS[b]) bad('MAIN_QUESTS', q.id, `獎勵圖紙 ${b} 不在 MAT_INFO`);
  if (r.word && !D.WORDS.some(w => w.id === r.word)) bad('MAIN_QUESTS', q.id, `獎勵稱號 ${r.word} 不在 WORDS`);
}
for (const q of D.MAIN_QUESTS) if (q.hold && !ids.has(q.hold) && typeof q.hold === 'string') bad('MAIN_QUESTS', q.id, `hold=${q.hold} 不是任務 id`, 'warn');

/* 支線與每週 */
const sids = new Set();
for (const q of D.SIDE_QUESTS) {
  if (sids.has(q.id) || ids.has(q.id)) bad('SIDE_QUESTS', q.id, 'id 重複'); sids.add(q.id);
  if (!D.SIDE_KINDS[q.kind]) bad('SIDE_QUESTS', q.id, `kind=${q.kind} 不在 SIDE_KINDS`);
  if (!STAGE_RE.test(String(q.stage))) bad('SIDE_QUESTS', q.id, `stage=${q.stage} 格式不對`);
  if (!isNum(q.need) || q.need < 1) bad('SIDE_QUESTS', q.id, 'need 要是 ≥1 的數字');
  if (!isStr(q.t) || !isStr(q.hint) || !isStr(q.rewardText)) bad('SIDE_QUESTS', q.id, '缺 t／hint／rewardText');
  if (q.zone && !D.REGIONS[q.zone]) bad('SIDE_QUESTS', q.id, `zone=${q.zone} 不在 REGIONS`);
  const r = q.reward || {};
  for (const m of Object.keys(r.mats || {})) if (!MATS[m]) bad('SIDE_QUESTS', q.id, `獎勵材料 ${m} 不在 MAT_INFO`);
  if (r.word && !D.WORDS.some(w => w.id === r.word)) bad('SIDE_QUESTS', q.id, `獎勵稱號 ${r.word} 不在 WORDS`);
}
for (const w of D.SIDE_WEEKLY) if (!isStr(w.id) || (w.stage && !STAGE_RE.test(String(w.stage)))) bad('SIDE_WEEKLY', w.id, 'id／stage 不合');

/* 商店 */
for (const [k, s] of Object.entries(D.SHOP)) {
  if (s === false) continue;
  if (!isNum(s.price) || s.price <= 0 || !isNum(s.day) || s.day < 1) bad('SHOP', k, 'price／day 要是正數');
  if (!COLORS.includes(k) && !D.ITEM_DEFS[k]) bad('SHOP', k, '既不是材料顏色也不在 ITEM_DEFS');
}

/* 村莊建築 */
const bids = new Set();
for (const b of D.VILLAGE.buildings) {
  if (bids.has(b.id)) bad('VILLAGE.buildings', b.id, 'id 重複'); bids.add(b.id);
  if (!isStr(b.name) || !isNum(b.x) || !isNum(b.y)) bad('VILLAGE.buildings', b.id, '缺 name／x／y');
  if (b.x < 0 || b.y < 0 || b.x >= D.VILLAGE.cols || b.y >= D.VILLAGE.rows) bad('VILLAGE.buildings', b.id, '座標超出村莊', 'warn');
  if (b.wip != null && !STAGE_RE.test(String(b.wip))) bad('VILLAGE.buildings', b.id, `wip=${b.wip} 格式不對`, 'warn');
}

/* 公告與稱號 */
const nids = new Set();
for (const n of D.NOTICES) {
  if (nids.has(n.id)) bad('NOTICES', n.id, 'id 重複'); nids.add(n.id);
  if (!isStr(n.id) || !isStr(n.title || n.t)) bad('NOTICES', n.id, '缺 id／title', 'warn');
}
const wids = new Set();
for (const w of D.WORDS) { if (wids.has(w.id)) bad('WORDS', w.id, 'id 重複'); wids.add(w.id); if (!isStr(w.w)) bad('WORDS', w.id, '缺 w（詞）'); }

for (const s of D.OPEN_STAGES) if (!STAGE_RE.test(String(s))) bad('OPEN_STAGES', s, '格式不對');

const errors = issues.filter(i => i.level === 'error'), warns = issues.filter(i => i.level === 'warn');
if (process.argv.includes('--json')) console.log(JSON.stringify({ errors, warns }, null, 2));
else {
  console.log(`[validate-data] 資料表檢查：錯誤 ${errors.length}、提醒 ${warns.length}`);
  for (const i of issues) console.log(`  ${i.level === 'error' ? '✗' : '・'} ${i.table}[${i.id}] ${i.msg}`);
}
if (process.argv.includes('--strict') && errors.length) process.exit(1);
