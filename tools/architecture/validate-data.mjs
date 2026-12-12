#!/usr/bin/env node
/* 驗證資料表（config/、data/）的欄位、列舉與交叉參照：魔物、區域、裝備、武器、材料、任務、稱號、禮物種類、商店、村莊、公告、物品索引。
   規則寫在 data/schema/*.js（每張表一份）；這支只負責組出所有表、跑每份 schema、回報。P2 起有錯誤就 exit 1（提醒 warn 不擋）。
   用法：node tools/architecture/validate-data.mjs [--json] [--report]（--report＝只報告、永遠 exit 0；舊的 --strict 已是預設） */
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT } from './dependency-scan.mjs';

const imp = f => import(pathToFileURL(path.join(ROOT, f)).href);
const ND = await imp('nw-data.js');
const [quests, side, words, rewards, items, loot] = await Promise.all(['data/quests.js', 'data/side.js', 'data/words.js', 'data/rewards.js', 'data/items.js', 'data/gear-loot.js'].map(imp));
const schemas = await Promise.all(['monsters', 'gear', 'quests', 'shop', 'items', 'gear-loot'].map(n => imp(`data/schema/${n}.js`)));

/* nw-data.js 已經 re-export 所有舊名字；「列」(xxx_ROWS)、GIFT_KINDS 是資料欄位那一半，直接讀 data/ */
const D = { ...ND, MAIN_QUEST_ROWS: quests.MAIN_QUEST_ROWS, TESTER_MISSION_ROWS: quests.TESTER_MISSION_ROWS, SIDE_QUEST_ROWS: side.SIDE_QUEST_ROWS, SIDE_WEEKLY_ROWS: side.SIDE_WEEKLY_ROWS, WORD_ROWS: words.WORD_ROWS, GIFT_KINDS: rewards.GIFT_KINDS, LOOT_DEFS: loot.LOOT_DEFS, LOOT_WEAPONS: loot.LOOT_WEAPONS, OBTAIN_COLORS: loot.OBTAIN_COLORS };
const issues = [];
const bad = (table, id, msg, level = 'error') => issues.push({ level, table, id: String(id), msg });

for (const s of schemas.slice(0, 4)) s.validate(D, bad);
schemas[4].validate(items.buildItemIndex(), items.DEFAULT_TABLES, bad);
schemas[5].validate(D, bad);

const errors = issues.filter(i => i.level === 'error'), warns = issues.filter(i => i.level === 'warn');
if (process.argv.includes('--json')) console.log(JSON.stringify({ errors, warns }, null, 2));
else {
  console.log(`[validate-data] 資料表檢查：錯誤 ${errors.length}、提醒 ${warns.length}`);
  for (const i of issues) console.log(`  ${i.level === 'error' ? '✗' : '・'} ${i.table}[${i.id}] ${i.msg}`);
}
if (errors.length && !process.argv.includes('--report')) process.exit(1);
