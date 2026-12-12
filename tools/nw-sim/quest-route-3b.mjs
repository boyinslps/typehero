/* 第 4 章主線（data/quests-3b.js：海岸與火山 5 個任務）的路線時間：跟 quest-route.mjs 同一套代理人，只是先假裝第 3b 段開了。
   為什麼另外一支：3b 只在載入前設 __NW_STAGES__ 才會攤進 MAIN_QUESTS／REGIONS（跟 stage-3b.mjs 一樣）；原本的 quest-route.mjs 不受影響。
   限制：bal2b-term 的戰鬥是中文模型，沒有英文題、盾、墨、殼，所以海盜章魚與機械蟹是照「中文魔物」打的（偏樂觀）；英文那一半請看 stage-3b-en.mjs。
   用法：node tools/nw-sim/quest-route-3b.mjs [--reps 3] [--sessions 14]（其餘參數同 quest-route.mjs） */
globalThis.location = { hostname: 'localhost' }; globalThis.window = globalThis;
const { OPEN_STAGES } = await import('../../config/flags.js');
globalThis.__NW_STAGES__ = [...OPEN_STAGES, '3b'];
await import('./quest-route.mjs');
