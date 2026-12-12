# 模組索引（自動產生，不要手改）

> 由 `node tools/architecture/module-index.mjs`（`npm run docs:index`）從檔頭註解、實際 import／export、`tools/architecture/map.json` 產生；共 221 個檔。
> 改了檔就重跑一次；`npm run docs:index -- --check` 會在索引過期時失敗。**說明不對，請改該檔的檔頭註解，不要改這份。**
> 用法：先在這裡找職責，只開列出的檔；大檔不要整個讀，用 `grep -n` 找函式。改完用 `node tools/architecture/impact.mjs <檔>` 查該跑的測試。

目錄：[入口 html](#入口-html)　[config](#config)　[data](#data)　[core/board](#coreboard)　[core/combat](#corecombat)　[core/economy](#coreeconomy)　[core/gear](#coregear)　[core/progress](#coreprogress)　[core/ranking](#coreranking)　[core/save](#coresave)　[core/util](#coreutil)　[svc](#svc)　[oldworld](#oldworld)　[app](#app)　[screens](#screens)　[teacher](#teacher)　[根目錄轉接檔（舊檔名）](#根目錄轉接檔舊檔名)

## 入口 html

> 殼；邏輯在 app/main.js 與 teacher/main.js

| 檔 | 行 | 說明（檔頭） | 對外 export | import | 被誰用 | 測試 |
|---|---|---|---|---|---|---|
| `index.html` | 1083 | 樣式分兩份：app.css 是預編的 Tailwind（tools/css/build.mjs），game.css 是遊戲自己的。… | — | app/main.js | — | seg0、nw、nw3、nw3b、nw6、ow1…（共 8） |
| `teacher.html` | 160 | 教師管理頁（docs/SPEC-TEACHER-ADMIN.md §2）。入口 teacher/main.js，每個分頁一個檔 teacher/tab-*.js。 不用 Tailwind：管理頁沒有要給學生看，少一個 CDN 依賴，雲端測試環境也不用另外編 CSS。 | — | teacher/main.js | — | — |

## config

> 旗標、階段、Firebase 設定、版本號（不 import 別層）

| 檔 | 行 | 說明（檔頭） | 對外 export | import | 被誰用 | 測試 |
|---|---|---|---|---|---|---|
| `config/firebase.js` | 15 | Firebase 網頁設定。這是公開的前端設定（不是密鑰），可以留在 repo； 存取控制靠 firestore-rules.txt，不靠藏這串字。 為什麼獨立一檔：以前學生端與教師頁各抄一份，要一起改；現在只有這一份，svc/fb.js 讀它。 | ADMIN_APP_NAME、firebaseConfig | — | svc/fb.js | nw1、nw7、nw12、nw13、nw14、nw15…（共 17） |
| `config/flags.js` | 30 | 旗標與測試覆寫的唯一出入口（TARGET-ARCHITECTURE §6）。預設值寫在這裡；函式版（sideOn、v2On…）留在 nw-data.js，用 flag()／override() 讀 window.__NW_*__。 只在 localhost 才讀覆寫，正式站（GitHub Pages）永遠用預設值。 | ATTACKS_OPEN、BOARD_ROT、ELITE_ON、LV_GATE、OPEN_STAGES、SAVE_DELKEYS、SIDE_ON、flag…（共 9） | — | core/combat/monsters.js、core/gear/stats.js、core/util/flags.js、nw-data.js | nw1、nw7、nw12、nw13、nw14、nw15…（共 17）；unit:core-util |
| `config/stages.js` | 4 | 段號（OPEN_STAGES 的元素、各表的 wip／stage 欄位）的格式。資料檢查與 schema 共用，不放在 nw-data.js 是因為 data/ 不能 import 它。 | STAGE_ID_RE、isStageId | — | data/schema/kit.js | nw1、nw7、nw12、nw13、nw14、nw15…（共 17） |
| `config/time.js` | 4 | 時間常數。放 config/：資料表與純函式都要用，但它不是遊戲數值。 | TW_OFFSET_MS | — | core/util/time.js、nw-data.js | nw1、nw7、nw12、nw13、nw14、nw15…（共 17） |
| `config/version.js` | 4 | 程式版本號。teacher 頁會 fetch 這支檔、用正規表示式（/const APP_VERSION\s*=\s*'([^']+)'/）讀出版本， 所以宣告的格式不要改。每次發版跟 data/versions.js、CHANGELOG.md 一起改。 | APP_VERSION | — | app/nw-bridge.js、oldworld/verlog.js | nw1、nw7、nw12、nw13、nw14、nw15…（共 17） |

## data

> 資料表與 schema（不 import 別層，除 config/ 與 data/）

| 檔 | 行 | 說明（檔頭） | 對外 export | import | 被誰用 | 測試 |
|---|---|---|---|---|---|---|
| `data/balance.js` | 86 | 戰鬥與成長的平衡參數（BAL、層級、V2、流派）。公式（monMaxHp、castTime、rewardRatio…）在 nw-data.js；數字要調先用 tools/nw-sim 驗，不憑感覺。 | BAL、CHANT_MAX、FLOWS、FLOW_INFO、HP_PLAYERS、HP_TIER、HR_MAX、LANE_W…（共 10） | — | app/reward.js、core/combat/monsters.js、core/progress/hr.js、core/save/normalize.js、core/util/flags.js…（共 13） | nw1、nw7、nw12、nw13、nw14、nw15…（共 17）；unit:core-progress |
| `data/bigmap.js` | 11 | 世界地圖（大地圖）的點位：區域、魔物定位與名字。 | BIGMAP | — | nw-data.js、screens/board.js | nw1、nw7、nw12、nw13、nw14、nw15…（共 17） |
| `data/board.js` | 16 | 委託板參數。純函式在 nw-board-rot.js，存檔整理（normalizeBoard）在 nw-data.js。 | BOARD | — | core/board/rot-goal.js、core/save/boards.js、screens/board.js | nw1、nw7、nw12、nw13、nw14、nw15…（共 17）；unit:core-board-regions、core-board |
| `data/events.js` | 34 | 活動的預設值與教師頁「新增活動」的範本。 | EVENT_DEFAULTS、EVENT_TEMPLATES、IMPROVE_SANE_MAX | — | core/ranking/events.js、nw-data.js、svc/events-io.js | nw1、nw7、nw12、nw13、nw14、nw15…（共 17） |
| `data/gear-loot.js` | 75 | 「只掉落」的裝備與武器（刷寶改版，docs/SPEC-GEAR-LOOP.md、docs/research/GEAR-KEY-MAP.md）。 為什麼獨立成一個檔、不放進 GEAR_DEFS／EXTRA_WEAPONS：那兩張表是「打造」用的——craftList、鐵匠鋪、圖鑑來源、教師頁圖紙清單 都是逐列走過它們。… | AFFIX_MAX、LOOT_DEFS、LOOT_GEAR、LOOT_WEAPONS、LV_BY_COLOR、OBTAIN_COLORS、R_MID | — | core/gear/fields.js、core/gear/items.js、core/gear/look.js、core/gear/weapons.js | nw1、nw7、nw12、nw13、nw14、nw15…（共 17）；unit:core-gear-loot-look、core-gear-loot |
| `data/gear.js` | 56 | 裝備資料表：格子、顏色、每格數字、戰力、每一種裝備的配方（GEAR_DEFS）。公式（slotValue、gearStats…）與 gearDef 在 nw-data.js。 2026-11-24 起的數值是 docs/SPEC-BALANCE-V2.md §9（下一色 +0 ＝ 上一色 +5）。 | CLOTH_BPS、COLOR_MUL、ELEM_DOWN、ELEM_UP、GEAR_CAP、GEAR_COLORS、GEAR_DEFS、GEAR_MAX…（共 15） | — | app/reward.js、core/combat/elite.js、core/combat/monsters.js、core/gear/forge.js、core/gear/items.js…（共 17） | nw1、nw7、nw12、nw13、nw14、nw15…（共 17）；unit:core-gear-loot-look、core-gear-loot、core-gear、items |
| `data/items.js` | 85 | 物品索引（TARGET-ARCHITECTURE §5）：由各資料表「導出」，不手寫、不新增存檔欄位。 uid＝`種類:鍵`，鍵就是現有資料表的鍵：w:武器、g:非武器裝備、m:材料、bp:圖紙、i:道具、t:稱號詞條。 sources 一律由反查得出（魔物掉落、任務獎勵、商店、鍛造配方），表裡加了東西這裡自動跟著多，不用另外登記。… | DEFAULT_TABLES、ITEM_KINDS、RARITIES、buildItemIndex、itemByUid、uidOf | data/weapons.js、data/gear.js、data/monsters.js、data/mats.js、data/shop.js、data/quests.js…（共 9） | data/schema/items.js、screens/wiki-items.js | nw1、nw7、nw12、nw13、nw14、nw15…（共 17）；unit:core-gear-loot、items |
| `data/look.js` | 8 | 人物外觀選項（不是遊戲數值）。 | DEFAULT_LOOK、LOOK | — | core/gear/look.js、nw-data.js、screens/creator.js | nw1、nw7、nw12、nw13、nw14、nw15…（共 17） |
| `data/mats.js` | 22 | 材料與圖紙的名稱表（由魔物、初心武器、裝備導出，不手寫）與顏色。 | COLOR_HEX、COLOR_NAME、MAT_INFO | data/monsters.js、data/weapons.js、data/gear.js | core/gear/forge.js、core/gear/look.js、core/gear/materials.js、core/save/normalize.js、data/items.js…（共 14） | nw1、nw7、nw12、nw13、nw14、nw15…（共 17）；unit:core-gear-loot、items |
| `data/monsters.js` | 63 | 魔物資料表：屬性、招式、掉落（drops／rare 是材料與圖紙的來源，MAT_INFO 由它導出）、招式倍率、攻擊表（V2）。 spKeyOf／statusOf／attacksFor 等函式在 nw-data.js。 | ATTACKS_V2、ATTACK_DMG、ATTACK_FROM、ELEM、MONSTERS、STATUS、TEST_TAGS | — | app/reward.js、core/board/rot-goal.js、core/board/rot.js、core/combat/elite.js、core/combat/monsters.js…（共 28） | nw1、nw7、nw12、nw13、nw14、nw15…（共 17）；unit:items |
| `data/notices.js` | 103 | 改版公告資料。 | NOTICES | — | nw-data.js、screens/notice-ui.js | nw1、nw7、nw12、nw13、nw14、nw15…（共 17） |
| `data/quest-cats.js` | 9 | 任務面板左邊的分類。要加一類：這裡加一列，再到 screens/quest-panel.js 的 BODY／BADGE 各加一個同 k 的函式。 side: true＝支線功能（SIDE_ON）關著時整類不出現 | QUEST_CATS | — | screens/quest-panel.js | nw1、nw7、nw12、nw13、nw14、nw15…（共 17） |
| `data/quests.js` | 77 | 主線任務的資料欄位（文字、獎勵、目標）。要讀存檔的判斷（test／hold／prog）留在 nw-data.js 的 MAIN_FN，以 id 對上； 解鎖任務（unlock）由 nw-data.js 的 unlockQuest 依這一列產生。 | CHAPTERS、MAIN_QUEST_ROWS、TESTER_MISSION_ROWS、TUT_LESSONS | — | app/reward.js、core/progress/quests.js、core/ranking/rank-lv.js、data/items.js、nw-data.js…（共 7） | nw1、nw7、nw12、nw13、nw14、nw15…（共 17） |
| `data/rank.js` | 9 | 榮譽碑與可疑偵測的門檻。 | RANK_MIN_ACC、SUS、SUS_WHY | — | core/ranking/sus.js、nw-data.js、screens/battle.js、screens/hunt-rec.js、screens/hunt.js | nw1、nw7、nw12、nw13、nw14、nw15…（共 17） |
| `data/regions.js` | 18 | 區域表：名稱、等級範圍、出現的魔物、世界地圖座標。regionLv 在 nw-data.js。 | MAP_POS、REGIONS、ZONE_STAR_MAX | — | app/reward.js、core/board/quests.js、core/board/regions.js、core/board/rot-goal.js、core/board/rot.js…（共 24） | nw1、nw7、nw12、nw13、nw14、nw15…（共 17） |
| `data/rewards.js` | 51 | 獎勵：字元與次數上限、圖紙掉落率，以及信箱禮物的種類（GIFT_KINDS）。 GIFT_KINDS 只放文字與數量範圍；下拉選項與檢查的函式（pick／big）在 teacher/gifts.js。學生端 newworld.js 的 REWARD 表要跟它同一批 type（新增種類要兩邊一起加）。 | BP_DUP_COINS、BP_PITY、BP_RATE、BUG_COINS、BUG_REWARD_MAX、FB_COINS、FB_MINLEN、GIFT_KINDS…（共 10） | data/balance.js、data/regions.js | app/reward.js、core/economy/rewards.js、core/gear/forge.js、core/progress/side.js、nw-data.js…（共 7） | nw1、nw7、nw12、nw13、nw14、nw15…（共 17） |
| `data/shop.js` | 12 | 道具定義與商店的價格、每日上限。normalizeShop 在 nw-data.js。 | ITEM_DEFS、SHOP | — | app/reward.js、data/items.js、nw-data.js、screens/bag.js、screens/pack.js…（共 7） | nw1、nw7、nw12、nw13、nw14、nw15…（共 17）；unit:items |
| `data/side.js` | 41 | 支線、每週任務的資料欄位，與菁英魔物參數（docs/SPEC-QUESTS-ELITE.md）。判斷函式（test／on／prog）留在 nw-data.js 的 SIDE_FN／WEEKLY_FN。 | ELITE、SIDE_KINDS、SIDE_QUEST_ROWS、SIDE_WEEKLY_ROWS | — | core/combat/elite.js、core/progress/side-data.js、data/items.js、nw-data.js、screens/guild.js…（共 8） | nw1、nw7、nw12、nw13、nw14、nw15…（共 17）；unit:core-combat |
| `data/std-secs.js` | 13 | 各區域、各魔物的標準時間與最快討伐下限（秒）。改血量、攻擊表、裝備數值後要用 tools/nw-sim/curves.mjs 重算。 | FASTEST_FLOOR、STD_SECS | — | core/combat/monsters.js、core/ranking/events.js、core/ranking/records.js、nw-data.js、svc/fast-records.js | nw1、nw7、nw12、nw13、nw14、nw15…（共 17） |
| `data/title-fx.js` | 8 | 稱號詞條的特效階級（0＝沒有特效，所以抓蟲新手不在表裡）。 放在 data/ 是因為 art/（畫特效）與 core/progress/title-fx.js（判斷）都要讀，而 art 只准依賴 data。 數字越大越華麗：1～3 是 glitch 由輕到重，4（職業除錯師）是「駭客任務」代碼雨。… | TITLE_FX_MAX、TITLE_FX_RANK | — | core/progress/title-fx.js | nw1、nw7、nw12、nw13、nw14、nw15…（共 17）；unit:core-title-fx |
| `data/versions.js` | 416 | 版本紀錄：首頁右下角那顆 v 按鈕點開看到的內容。 跟 CHANGELOG.md 是同一份資料，改一邊也要記得改另一邊。版本號本身在 config/version.js。 | VERSION_LOG | — | oldworld/verlog.js | nw1、nw7、nw12、nw13、nw14、nw15…（共 17） |
| `data/village.js` | 61 | 村莊 32×22 的格子、建築、裝飾與村民。doorTile、buildingOpen 等函式在 nw-data.js。 | VILLAGE | — | app/reward.js、core/progress/quests.js、core/progress/side-data.js、core/progress/unlocks.js、data/items.js…（共 13） | nw1、nw7、nw12、nw13、nw14、nw15…（共 17）；unit:core-progress |
| `data/weapons.js` | 23 | 武器資料表：初心武器、老師送的武器、打造才有的武器，以及還沒開放的武器預告。weaponInfo／weaponBase 在 nw-data.js。 | EXTRA_WEAPONS、GIFT_WEAPONS、LOCKED_WEAPONS、STARTERS | — | app/reward.js、core/gear/items.js、core/gear/legacy.js、core/gear/weapons.js、data/items.js…（共 14） | nw1、nw7、nw12、nw13、nw14、nw15…（共 17）；unit:core-gear-loot |
| `data/words.js` | 74 | 稱號詞條與短咒語。條件判斷（test）留在 nw-data.js 的 WORD_FN，以 id 對上；武器稱號用 wk／n 描述，由 wword() 產生。 | SHORT_CHANTS、WORD_GROUPS、WORD_ROWS | — | core/progress/title-fx.js、core/progress/words.js、data/items.js、nw-data.js、screens/bag.js…（共 7） | nw1、nw7、nw12、nw13、nw14、nw15…（共 17）；unit:core-title-fx |
| `data/schema/gear-loot.js` | 29 | 「只掉落」裝備（data/gear-loot.js）的 schema。獨立一個檔：data/schema/gear.js 是只減不增的舊大檔。 規則：沒有圖紙、沒有配方；鍵不跟打造／老師送／初心武器重複；品質區間在 GEAR_COLORS 裡由低到高；武器要有 base、不能寫 elem；… | validate | data/schema/kit.js | — | nw1、nw7、nw12、nw13、nw14、nw15…（共 17） |
| `data/schema/gear.js` | 55 | 武器與裝備的 schema。規則：每把武器要有名字／類型／說明；每件裝備的圖紙在 MAT_INFO、配方用的材料與顏色都存在、 一張圖紙只對一件裝備；表裡的每格數字齊全。 | validate | data/schema/kit.js | — | nw1、nw7、nw12、nw13、nw14、nw15…（共 17） |
| `data/schema/items.js` | 42 | 物品索引（data/items.js 的 buildItemIndex）的 schema：uid 唯一、種類與稀有度合法、 每個取得管道指到的魔物／任務／裝備／圖紙都存在、沒有人能取得的東西要提醒。 單元測試（tools/unit/items.test.mjs）與 validate-data 共用同一份，所以測試不會跟檢查各說各話。 | validate | data/schema/kit.js、data/items.js | — | nw1、nw7、nw12、nw13、nw14、nw15…（共 17）；unit:items |
| `data/schema/kit.js` | 39 | 資料表檢查的共用小工具。每張表一份 schema（data/schema/*.js），各自匯出 validate(D, bad)： D＝所有資料表組成的物件（tools/architecture/validate-data.mjs 組出來的）、bad(表名, 鍵, 訊息, 'error'\|'warn') 回報問題。… | checkFields、has、isNum、isObj、isStage、isStr、uniqueIds | config/stages.js | data/schema/gear-loot.js、data/schema/gear.js、data/schema/items.js、data/schema/monsters.js、data/schema/quests.js…（共 6） | nw1、nw7、nw12、nw13、nw14、nw15…（共 17） |
| `data/schema/monsters.js` | 71 | 魔物、區域、世界地圖、標準時間、材料的 schema。 規則：掉落的材料要在 MAT_INFO；每個開放的區域要有地圖座標、每隻魔物要有 5 個星級的標準秒數與地圖定位、區域要有圖示。 | validate | data/schema/kit.js | — | nw1、nw7、nw12、nw13、nw14、nw15…（共 17） |
| `data/schema/quests.js` | 79 | 任務、稱號、禮物種類的 schema（檢查的是資料欄位那一半：MAIN_QUEST_ROWS、SIDE_QUEST_ROWS…，函式那一半在 nw-data.js）。 規則：任務指到的魔物、區域、建築、材料、圖紙、稱號都要存在；解鎖任務要跟村莊建築的 lv／wip／uq 對得上。 | validate | data/schema/kit.js | — | nw1、nw7、nw12、nw13、nw14、nw15…（共 17） |
| `data/schema/shop.js` | 45 | 商店、道具、村莊、公告、開放階段、委託板、活動範本的 schema。 | validate | data/schema/kit.js | — | nw1、nw7、nw12、nw13、nw14、nw15…（共 17） |

## core/board

| 檔 | 行 | 說明（檔頭） | 對外 export | import | 被誰用 | 測試 |
|---|---|---|---|---|---|---|
| `core/board/quests.js` | 27 | @typedef {import('../save/types.js').NwSave} NwSave | boardQuests | data/regions.js、core/util/flags.js、core/combat/monsters.js、core/progress/zones.js | core/board/rot-goal.js、core/board/rot.js、nw-data.js、screens/board.js | nw1、nw7、nw8、nw9、nw11、nw12…（共 26）；unit:core-board |
| `core/board/regions.js` | 112 | 委託板「每個區域一塊」（老師 2026-12-12，docs/SPEC-BOARD-ROTATION.md §11）。 做法：不改 rot.js／rot-goal.js 的排板規則，只把「候選單子」限制在這一區——scopeNw 做一份淺拷貝，放上 boardRk（區域）與這一區的 board， cands() 看到 boardRk 就只… | afterRegionRun、boardRegions、ensureRegionBoard、regionBoardView、regionRefill、regionSwapState、scopeNw、setRegionBoard…（共 10） | data/regions.js、core/progress/zones.js、core/board/rot.js | screens/guild.js、screens/hunt.js | nw1、nw7、nw8、nw9、nw11、nw12…（共 26）；unit:core-board-regions |
| `core/board/rot-goal.js` | 257 | （rot.js 的前半：實力估計、目標單、角色、填單。拆檔只為了每檔 ≤400 行，對外一律從 rot.js 匯入） 委託板「一次 4 張、打贏直接撤下、只剩目標單與挑戰單就補滿 4 張」的規則（docs/SPEC-BOARD-ROTATION.md §1～§2，刷新與撤下改版見 docs/SPEC-SHOP-BOARD2.md B）。… | BOARD、Eof、ORDER、band、cands、fillOne、fits、frontier…（共 15） | data/regions.js、data/monsters.js、data/board.js、core/util/hash.js、core/util/time.js、core/combat/monsters.js…（共 8） | core/board/rot.js | nw1、nw7、nw8、nw9、nw11、nw12…（共 26）；unit:core-board-regions、core-board |
| `core/board/rot.js` | 294 | 委託板的排板、整理、打完一場、補滿、刷新、畫面資料（前半在 rot-goal.js：實力估計、目標單、填單）。 對外匯出名單與拆檔前的 rot.js 完全一樣，舊的 import 路徑不用改。 | BOARD、Eof、afterRun、allDone、band、boardView、cands、ctxOf…（共 26） | data/regions.js、data/monsters.js、core/board/rot-goal.js、core/util/time.js、core/board/quests.js | core/board/regions.js、core/combat/elite.js、core/progress/side.js、nw-board-rot.js、nw-data.js…（共 7） | nw1、nw7、nw8、nw9、nw11、nw12…（共 26）；unit:core-board-regions、core-board |

## core/combat

| 檔 | 行 | 說明（檔頭） | 對外 export | import | 被誰用 | 測試 |
|---|---|---|---|---|---|---|
| `core/combat/damage.js` | 16 | 魔物一個招式打到玩家的傷害：重壓沒擋住只扣一次但 ×1.5（以前三條線各扣一次＝×3，沒有時限後倒下變成唯一的輸法，太痛）； 盔甲「無條件進位」地減（低星的招式每下至少少 1 點）；-1e-9 擋浮點誤差：0.14 × 50 會算成 7.000000000000001 而進位成 8。… | strikeDamage | — | nw-data.js、screens/battle.js | nw1、nw7、nw8、nw9、nw11、nw12…（共 26）；unit:core-combat |
| `core/combat/elite.js` | 162 | 菁英魔物的純函式（docs/SPEC-QUESTS-ELITE.md §4）：實力估計、刷出、階梯、獎勵。不碰畫面、不存檔，呼叫的人自己 saveNw。 實力只看「不會變差」的紀錄：速度 φ̂＝fastMk 的中位數（phiHat）、防具＝擁有過的最好一件（不是穿著的），所以故意打爛、脫裝備都壓不低。 | eliteAfter、eliteAm、eliteArmor、eliteBase、eliteCard、eliteDay、eliteHm、eliteName…（共 12） | data/regions.js、data/monsters.js、data/side.js、data/gear.js、core/util/flags.js、core/util/hash.js…（共 12） | app/reward.js、nw-data.js、nw-elite.js、screens/guild.js、screens/hunt.js…（共 6） | nw1、nw7、nw8、nw9、nw11、nw12…（共 26）；unit:core-combat |
| `core/combat/lane-keys.js` | 24 | 換線鍵：左 Ctrl 往左一格、右 Ctrl 往右一格（戰鬥畫面與教學大樓共用）。規則是「手指按一次只移一格」。 為什麼不能每個 keydown 都算：學生回報按一下就衝到最左或最右、停不到中間。一次按壓可能收到兩個以上的 keydown（輸入法組字中重送、長按沒有標 e.repeat、舊鍵盤彈跳），所以自己記哪幾顆按著、什麼時候放開。… | laneRelease、laneStep | — | screens/academy.js、screens/battle.js | nw1、nw7、nw8、nw9、nw11、nw12…（共 26）；unit:core-lane-keys |
| `core/combat/monsters.js` | 171 | @typedef {import('../save/types.js').NwSave} NwSave | MAX_CHARS、atkInterval、attackMul、attacksFor、attacksOn、castTime、flowOf、hpPlayersMul…（共 19） | data/regions.js、config/flags.js、data/monsters.js、data/std-secs.js、data/balance.js、data/gear.js…（共 8） | app/reward.js、core/board/quests.js、core/board/rot-goal.js、core/combat/elite.js、core/progress/quests.js…（共 14） | nw1、nw7、nw8、nw9、nw11、nw12…（共 26）；unit:core-combat、hunt-rec |
| `core/combat/rec-power.js` | 15 | 組隊房間的「建議戰力」與加入門檻（GDD §17.2、§17.3：戰力低於建議戰力的一半不能加入）。 為什麼不用 GDD §6.3 的表：那張表（Lv1 就要 120）是照「五格都換成橘金裝」寫的，現在的裝備最高約 200 多，照表算全班都進不了房。… | powerOk、recPower | — | screens/party.js | nw1、nw7、nw8、nw9、nw11、nw12…（共 26）；unit:core-rec-power |

## core/economy

| 檔 | 行 | 說明（檔頭） | 對外 export | import | 被誰用 | 測試 |
|---|---|---|---|---|---|---|
| `core/economy/rewards.js` | 78 | @typedef {import('../save/types.js').NwSave} NwSave @typedef {import('../save/types.js').DayLedger} DayLedger | bugCoins、dayStep、giveRenameCard、huntCoins、huntExp、lessonCoins、rewardRatio | data/rewards.js、core/util/flags.js | core/combat/elite.js、core/progress/quests.js、nw-data.js、screens/feedback.js、screens/hunt-rec.js…（共 7） | nw1、nw7、nw8、nw9、nw11、nw12…（共 26）；unit:core-economy、hunt-rec |

## core/gear

| 檔 | 行 | 說明（檔頭） | 對外 export | import | 被誰用 | 測試 |
|---|---|---|---|---|---|---|
| `core/gear/fields.js` | 35 | 刷寶改版新增的三個裝備欄位（SPEC-GEAR-LOOP §2.5，老師 2026-12-12 同意）： lv＝裝備等級（整數 ≥1）、r＝骰到的數（0～100 整數）、af＝詞條 [{k, v}]（步驟 B 只定形狀，沒有任何地方讀它）。 為什麼 af 沒有就不補：舊裝備幾乎都沒有詞條，每件多寫一個空陣列只是讓存檔變大；有寫才整理。… | cleanAffix、gearFields | data/gear-loot.js | core/gear/forge.js、core/gear/legacy.js | nw1、nw7、nw8、nw9、nw11、nw12…（共 26）；unit:core-gear-loot |
| `core/gear/forge.js` | 246 | @typedef {import('../save/types.js').NwSave} NwSave | craftCheck、craftList、doCraft、doEquip、doUpgrade、forgeHint、gearPower、giftGearOk…（共 16） | data/rewards.js、data/gear.js、data/mats.js、data/monsters.js、core/gear/items.js、core/gear/stats.js…（共 9） | app/reward.js、app/store.js、nw-data.js、screens/bag.js、screens/creator.js…（共 13） | nw1、nw7、nw8、nw9、nw11、nw12…（共 26）；unit:core-gear-loot、core-gear |
| `core/gear/items.js` | 105 | @typedef {import('../save/types.js').NwSave} NwSave @typedef {import('../save/types.js').GearItem} GearItem @typedef {import('../save/types.js').GearDef} GearDef | colorRank、defColors、defTopColor、equippedItem、gearDef、gearItem、gearKeys、gearPowerOf…（共 14） | data/gear.js、data/weapons.js、data/gear-loot.js | app/reward.js、core/combat/elite.js、core/combat/monsters.js、core/gear/forge.js、core/gear/legacy.js…（共 15） | nw1、nw7、nw8、nw9、nw11、nw12…（共 26）；unit:core-gear-loot、core-gear |
| `core/gear/legacy.js` | 54 | @typedef {import('../save/types.js').NwSave} NwSave | cleanGear、syncLegacy | data/gear.js、data/weapons.js、core/gear/items.js、core/gear/fields.js | app/reward.js、core/gear/forge.js、core/save/migrations.js、core/save/normalize.js、nw-data.js…（共 6） | nw1、nw7、nw8、nw9、nw11、nw12…（共 26）；unit:core-gear-loot、core-gear |
| `core/gear/look.js` | 57 | @typedef {import('../save/types.js').NwSave} NwSave | gearLook、heroLook、shadeHex | data/look.js、data/mats.js、data/gear-loot.js、core/gear/items.js | nw-data.js、screens/creator.js | nw1、nw7、nw8、nw9、nw11、nw12…（共 26）；unit:core-gear-loot、core-gear |
| `core/gear/materials.js` | 56 | @typedef {import('../save/types.js').NwSave} NwSave @typedef {import('../save/types.js').GearDef} GearDef | bpKnown、isBpId、isMatId、pickAny、usedText | data/mats.js、core/gear/items.js | app/reward.js、core/gear/forge.js、core/progress/side.js、nw-data.js、screens/forge.js | nw1、nw7、nw8、nw9、nw11、nw12…（共 26）；unit:core-gear |
| `core/gear/stats.js` | 69 | @typedef {import('../save/types.js').NwSave} NwSave @typedef {import('../save/types.js').GearStats} GearStats | attackingMons、elemMulOf、gearMul、gearStats、monShortName、slotNote | config/flags.js、data/monsters.js、data/gear.js、core/util/flags.js、core/gear/items.js | core/gear/forge.js、nw-data.js、screens/battle.js、screens/forge.js | nw1、nw7、nw8、nw9、nw11、nw12…（共 26）；unit:core-gear |
| `core/gear/weapons.js` | 28 | @typedef {import('../save/types.js').NwSave} NwSave | curWeapon、weaponBase、weaponInfo | data/weapons.js、data/gear-loot.js、core/gear/items.js | nw-data.js、screens/bag.js、screens/battle.js、screens/creator.js、screens/hunt.js…（共 8） | nw1、nw7、nw8、nw9、nw11、nw12…（共 26）；unit:core-gear-loot、core-gear |

## core/progress

| 檔 | 行 | 說明（檔頭） | 對外 export | import | 被誰用 | 測試 |
|---|---|---|---|---|---|---|
| `core/progress/hr.js` | 31 | @typedef {import('../save/types.js').NwSave} NwSave | addHrExp、expTotal、hrNeed | data/balance.js | app/reward.js、core/progress/quests.js、core/progress/side.js、core/progress/unlocks.js、nw-data.js…（共 9） | nw1、nw7、nw8、nw9、nw11、nw12…（共 26）；unit:core-progress |
| `core/progress/quests.js` | 136 | @typedef {import('../save/types.js').NwSave} NwSave | MAIN_QUESTS、TESTER_MISSIONS、checkMissions、currentQuest、goalOf、qText、unlockTarget | data/gear.js、data/monsters.js、data/quests.js、data/regions.js、data/village.js、core/util/flags.js…（共 13） | app/reward.js、core/board/rot-goal.js、nw-data.js、screens/feedback.js、screens/guild.js…（共 9） | nw1、nw7、nw8、nw9、nw11、nw12…（共 26）；unit:core-progress |
| `core/progress/side-data.js` | 55 | ── 支線任務（docs/SPEC-QUESTS-ELITE.md §2）：文字給方向不給步驟；一次性的、隨時可做、不擋主線。 test＝看存檔就知道（收集、討伐、經濟、探索）；on.<事件>(e, nw) 回 true＝進度 +1、回 { bit: n }＝記一個位元（need 算幾個位元）、其他＝沒到。… | SIDE_QUESTS、SIDE_WEEKLY、popc | data/gear.js、data/monsters.js、data/regions.js、data/side.js、data/village.js、core/gear/items.js…（共 8） | app/reward.js、core/progress/side.js、nw-data.js、screens/quest-panel.js | nw1、nw7、nw8、nw9、nw11、nw12…（共 26）；unit:core-progress |
| `core/progress/side.js` | 189 | 支線與每週任務的純函式（docs/SPEC-QUESTS-ELITE.md §2、§3）。不碰畫面、不存檔：呼叫的人（newworld.js）自己 saveNw、跳通知。 獎勵發放（applyQuestReward）主線、支線、每週、老師補發共用，才不會四個地方各寫一份、數字不一樣。 | applyQuestReward、checkSide、greenChoices、leastGreen、moveGreen、sideEvent、sideNeedsZone、sideProg…（共 13） | data/monsters.js、data/regions.js、data/rewards.js、core/util/flags.js、core/util/hash.js、core/util/time.js…（共 12） | app/reward.js、nw-side.js、screens/guild.js、screens/hunt.js、screens/quest-panel.js…（共 6） | nw1、nw7、nw8、nw9、nw11、nw12…（共 26）；unit:core-progress |
| `core/progress/title-fx.js` | 57 | 稱號特效跟著哪個詞條走：稱號裡「特效階級最高」的詞條決定整個稱號的特效（階級表在 data/title-fx.js）。 純函式，教師頁、舊世界排行榜、之後的組隊酒館都呼叫同一份判斷。… | titleFxOf、titleFxOfText、titleIdsFromText | data/title-fx.js、data/words.js | oldworld/profile.js | nw1、nw7、nw8、nw9、nw11、nw12…（共 26）；unit:core-title-fx |
| `core/progress/unlocks.js` | 75 | @typedef {import('../save/types.js').NwSave} NwSave | buildingLocked、buildingOpen、doorTile、grantUnlock、lvBuildings、lvOk、nextLock、syncUnlocks…（共 9） | data/village.js、core/util/flags.js、core/progress/hr.js | app/reward.js、core/progress/quests.js、core/progress/side-data.js、core/save/normalize.js、nw-data.js…（共 10） | nw1、nw7、nw8、nw9、nw11、nw12…（共 26）；unit:core-progress |
| `core/progress/words.js` | 81 | @typedef {import('../save/types.js').NwSave} NwSave | WORDS、checkWords、setTitleParts、wordById、wordOpen | data/gear.js、data/monsters.js、data/words.js、core/util/flags.js | app/reward.js、app/store.js、core/progress/side.js、nw-data.js、screens/bag.js…（共 12） | nw1、nw7、nw8、nw9、nw11、nw12…（共 26）；unit:core-progress |
| `core/progress/zones.js` | 37 | @typedef {import('../save/types.js').NwSave} NwSave | newStarLocked、starOpen、zoneOpen | data/regions.js、core/util/flags.js | core/board/quests.js、core/board/regions.js、core/combat/elite.js、core/progress/quests.js、core/progress/side.js…（共 9） | nw1、nw7、nw8、nw9、nw11、nw12…（共 26）；unit:core-progress |

## core/ranking

| 檔 | 行 | 說明（檔頭） | 對外 export | import | 被誰用 | 測試 |
|---|---|---|---|---|---|---|
| `core/ranking/bug-calc.js` | 127 | 抓蟲榜的純計算（node 可以直接 import 測）。 mg_bugboard/{班級_座號} 的 score／n／firstAt 一律「從 reports＋bonus 重算」，不是累加： 所以重按、撤銷、補寫都不會算歪（重按不會重複加分）。 | BOARD_PUBLIC、PRIVATE_FIELDS、SEV_NAME、approvedCount、boardCalc、bugText、clampSev、dropReport…（共 11） | — | teacher/bug-calc.js | nw1、nw7、nw8、nw9、nw11、nw12…（共 26）；unit:core-ranking |
| `core/ranking/ev-calc.js` | 115 | 活動的純計算（不碰畫面、不碰 Firebase，node 可以直接 import 測）：排行榜名次、⚠ 標記、發獎的信。 名次與信件 ID 的規則（SPEC §4.2b、§4.4）： - 同分的人名次一樣（rank），決定拿哪一級獎品；… | TIER_NAME、buildSnapshot、clip、rankRows、rankingRows、snapshotMails、snapshotSummary、tierOf | core/ranking/events.js | teacher/ev-calc.js | nw1、nw7、nw8、nw9、nw11、nw12…（共 26）；unit:core-ranking |
| `core/ranking/events.js` | 361 | 活動（學生端，docs/SPEC-TEACHER-ADMIN.md §4）。 上半是純函式（不碰畫面、不碰 Firebase，可以在 node 直接 import 測）； 接 Firestore 的 createEvents() 在 svc/events-io.js（它用 Date.now 與 Firestore，不能進 core）。… | BOARD_SIZE、CACHE_MS、EV_TYPES、GRACE_MS、KEEP_MS、METRIC_NAME、METRIC_UNIT、RANK_METRICS…（共 35） | data/monsters.js、data/events.js、data/std-secs.js、core/util/name.js、core/util/time.js | core/ranking/ev-calc.js、nw-events.js、screens/events-ui.js、screens/notice.js、svc/events-io.js | nw1、nw7、nw8、nw9、nw11、nw12…（共 26）；unit:core-ranking |
| `core/ranking/rank-lv.js` | 19 | 榮譽碑即時榜（HR、戰力、主線完成、地圖探索）用的小工具：存檔時算排序欄位 levelStats、由班級名稱判斷年級 gradeOf。 純函式，不碰畫面與 Firebase。查詢本身在 svc/level-board.js。學生可以改自己的存檔，所以榜上只放前 10 名，擋不住的作弊靠老師看榜。 | gradeOf、levelStats | core/util/name.js、data/quests.js | app/store.js、screens/rank.js、svc/fast-records.js | nw1、nw7、nw8、nw9、nw11、nw12…（共 26）；unit:core-records |
| `core/ranking/records.js` | 33 | 魔物紀錄保持人（每個「魔物:星級」最快打贏的前三名）與破紀錄獎勵。純函式，學生端用。 榜單由老師端算好、全校（同年級）讀得到；學生端拿自己這場的秒數比對快取的榜，擠進前三名就發字元。 學生端驗不了真偽，所以：同一格只在名次變好時補差額、秒數低於 FASTEST_FLOOR（人做不到）不算、總量被「魔物×星級」格數限住。 | REC_WINS、recCoins、recPayout、recordRank | data/std-secs.js | screens/hunt-rec.js | nw1、nw7、nw8、nw9、nw11、nw12…（共 26）；unit:core-records |
| `core/ranking/sus.js` | 28 | 題目等級＝題目字數上限 × 詞庫難度（戰鬥的 tierIdx 不含「生氣」那一階）。同一個等級才比速度（進步榜） | qBand、susCheck | data/rank.js、core/combat/monsters.js | nw-data.js、screens/battle.js、screens/hunt.js | nw1、nw7、nw8、nw9、nw11、nw12…（共 26）；unit:core-ranking |

## core/save

| 檔 | 行 | 說明（檔頭） | 對外 export | import | 被誰用 | 測試 |
|---|---|---|---|---|---|---|
| `core/save/boards.js` | 57 | 委託板存檔的整理：normalizeBoard（一塊板子）、normalizeBoards（每區一塊：nw.boards）。 為什麼獨立成檔：normalize.js 行數只准降不准升；原本在那裡的 normalizeBoard 搬來這裡，normalize.js 再出口，舊的 import 路徑不用改。… | normalizeBoard、normalizeBoards | data/board.js、data/regions.js、core/progress/zones.js | core/save/normalize.js | nw1、nw7、nw8、nw9、nw11、nw12…（共 26）；unit:core-board-regions |
| `core/save/migrations.js` | 56 | @typedef {import('./types.js').NwSave} NwSave @typedef {{ id: string, done: (o: any) => boolean, run: ((o: any, d?: any) => void) \| null }} Migration | MIGRATIONS、pendingMigrations、runMigrations、schemaLevel | core/gear/legacy.js、core/save/normalize.js | — | nw1、nw7、nw8、nw9、nw11、nw12…（共 26）；unit:core-save-migrations |
| `core/save/normalize.js` | 148 | 搬到 boards.js（每區一塊板要加整理函式，這檔行數不能增加）；舊的 import 路徑照用 | defaultNw、fixPos、legacyUnlock、normalizeBoard、normalizeElite、normalizeNw、normalizeShop、normalizeSide | data/balance.js、core/save/boards.js、data/mats.js、core/gear/legacy.js、core/progress/unlocks.js | app/store.js、core/save/migrations.js、nw-data.js、screens/login.js、screens/pack.js…（共 6） | nw1、nw7、nw8、nw9、nw11、nw12…（共 26）；unit:_golden、core-board-regions、core-gear-loot、core-gear…（共 7） |
| `core/save/types.js` | 118 | 存檔物件（NW，存在 mg_scores 文件的 nw 欄位）與裝備的型別，只給 JSDoc／tsc 用，沒有執行期內容。 欄位以 normalize.js 的 defaultNw() 為準；改了 defaultNw 要同步改這裡（tools/unit/core-save.test.mjs 會比對鍵名）。… | — | — | — | nw1、nw7、nw8、nw9、nw11、nw12…（共 26）；unit:core-save |

## core/util

| 檔 | 行 | 說明（檔頭） | 對外 export | import | 被誰用 | 測試 |
|---|---|---|---|---|---|---|
| `core/util/flags.js` | 35 | 旗標的函式版：預設值在 config/flags.js，這裡只決定「現在開不開」。測試覆寫由 config 的 override() 讀（只在 localhost）， 所以這個檔本身不碰 window；core 裡其他檔要問旗標一律從這裡拿。 | NW_V2、boardRotOn、eliteOn、lvGateOn、openStages、saveDelKeysOn、sideOn、stageOpen…（共 9） | config/flags.js、data/balance.js | app/reward.js、app/store.js、core/board/quests.js、core/combat/elite.js、core/combat/monsters.js…（共 31） | nw1、nw7、nw8、nw9、nw11、nw12…（共 26）；unit:core-util |
| `core/util/hash.js` | 7 | 小雜湊：每週任務、菁英「同一天選同一隻」要全校一致，所以不用亂數 | hash32 | — | core/board/rot-goal.js、core/combat/elite.js、core/progress/side.js、nw-data.js | nw1、nw7、nw8、nw9、nw11、nw12…（共 26）；unit:core-board、core-util |
| `core/util/name-rule.js` | 15 | 改名時的名字規則：去空白、最多 10 字（跟登入一樣），不能全是數字、不能只有符號。 從 newworld.js 的 nameProblem 原樣搬來（只加型別），畫面在 screens/name.js。 | nameProblem | — | screens/name.js | nw1、nw7、nw8、nw9、nw11、nw12…（共 26）；unit:core-name-rule |
| `core/util/name.js` | 34 | 比對姓名前先統一：去掉空白（含全形空白）、全形英數標點轉半形、英文不分大小寫。 這道鎖只擋「隨手亂打名字」，打對同學的名字就過了（docs/SPEC-TEACHER-ADMIN.md §1.5）。 | NICK_EMPTY、clsShort、displayName、normName | — | core/ranking/events.js、core/ranking/rank-lv.js、nw-data.js、screens/name.js、screens/notice.js…（共 9） | nw1、nw7、nw8、nw9、nw11、nw12…（共 26）；unit:core-util |
| `core/util/time.js` | 11 | 台灣時間的日與週（固定 +8 小時，不看瀏覽器時區）。 | twDay、twWeek | config/time.js | app/reward.js、core/board/rot-goal.js、core/board/rot.js、core/combat/elite.js、core/progress/quests.js…（共 13） | nw1、nw7、nw8、nw9、nw11、nw12…（共 26）；unit:core-board-regions、core-board、core-combat、core-progress…（共 5） |

## svc

> 外部世界的唯一出入口：Firebase、路徑、存檔、時間、延遲載入

| 檔 | 行 | 說明（檔頭） | 對外 export | import | 被誰用 | 測試 |
|---|---|---|---|---|---|---|
| `svc/events-io.js` | 180 | 活動的 Firestore 接口（學生端）。為什麼不在 core/：要讀 mg_events／mg_scores、用 Date.now 當快取時鐘、對存檔 delete 鍵。 純函式（normalizeEvent、applyRun、composeBoard…）都在 core/ranking/events.js；… | createEvents | svc/paths.js、data/events.js、core/util/name.js、core/ranking/events.js | app/store.js、nw-events.js | nw8、nw9、nw11、nw36、nw42 |
| `svc/fast-records.js` | 37 | 為什麼有這個檔：委託板的「紀錄保持人」與破紀錄獎勵改成即時查 mg_scores 的 nw.fastMk（每隻「魔物:星級」自己最快的秒數）， 不再靠老師端算好的榮譽碑快取。同年級前三名：先查全校最快的 30 人（範圍條件跟排序同一個欄位，不用建索引）， 再留下同年級的；比 FASTEST_FLOOR 還快（人做不到）的在查詢就排除。… | clearFastRecords、fastRecords | svc/paths.js、core/util/name.js、core/ranking/rank-lv.js、data/std-secs.js | screens/board-rec.js、screens/hunt-rec.js | nw8、nw9、nw11、nw17、nw36、nw42；unit:hunt-rec |
| `svc/fb.js` | 82 | Firebase 轉接層：全專案唯一 import Firebase SDK 的地方（守門腳本會擋別處 import）。 為什麼要有它： ① 瀏覽器測試靠「攔截三個 gstatic 網址、換成假資料庫」運作，網址（11.0.1）一個字都不能改，也只能在這一處維護。 ② 路徑一律來自 svc/paths.js，呼叫端不再手寫 'mg_…'；… | BATCH_MAX、adminApp、appOf、authOf、batch、browserLocalPersistence、browserSessionPersistence、col…（共 34） | config/firebase.js | app/nw-bridge.js、oldworld/admin.js、oldworld/adminscores.js、oldworld/auth.js、oldworld/boot.js…（共 12） | nw5、nw7、nw8、nw9、nw11、nw13…（共 9） |
| `svc/lazy.js` | 40 | 大型第三方函式庫改成「用到才載」：學生進遊戲不用先下載 xlsx（約 900KB）、html2canvas、confetti。 版本與網址跟原本 index.html 的 <script> 一樣，只是改成第一次需要時才插進頁面。… | fireConfetti、loadConfetti、loadHtml2canvas、loadXlsx | — | oldworld/adminproof.js、oldworld/adminscores.js、oldworld/battledraw.js、oldworld/boss.js、oldworld/fx.js…（共 7） | nw8、nw9、nw11、nw36、nw42 |
| `svc/level-board.js` | 46 | 為什麼有這個檔：榮譽碑的獵人等級（HR）、戰力、主線完成、地圖探索榜改成即時查 mg_scores，不再靠老師按「更新榜單」。… | LEVEL_KEYS、LEVEL_TOP、SCOPES、readLevelBoard | svc/paths.js、core/util/name.js、data/balance.js | screens/rank.js、teacher/rank-levels.js | nw8、nw9、nw11、nw16、nw17、nw36…（共 7） |
| `svc/paths.js` | 71 | Firestore 集合與文件路徑的唯一出處（欄位與規則見 docs/architecture/FIREBASE-DATA.md）。 為什麼集中：以前 'mg_…' 字串散在 40 幾個檔，改一個集合名要全專案搜；現在只有這裡， 而且守門腳本會擋 svc/ 以外出現集合名。… | COLLECTIONS、LS、adminDoc、adminLog、adminLogCol、bugboard、bugboardCol、bugboardPrivate…（共 35） | — | app/nw-bridge.js、app/store.js、oldworld/admin.js、oldworld/adminscores.js、oldworld/auth.js…（共 39） | nw5、nw7、nw8、nw9、nw11、nw13…（共 9） |
| `svc/save.js` | 191 | 新世界存檔層：mg_scores/{docId}.nw（雲端）＋ localStorage（本機，鍵 LS.nwSave(docId)＝'mg_nw_{docId}'）。… | createSave、deletedPaths、keyTree、withDeletes | svc/paths.js | app/store.js | nw5、nw7、nw8、nw9、nw11、nw13…（共 9）；unit:save |

## oldworld

> 舊世界（個人戰績、排行、天賦、舊控制台）

| 檔 | 行 | 說明（檔頭） | 對外 export | import | 被誰用 | 測試 |
|---|---|---|---|---|---|---|
| `oldworld/admin-pw.js` | 16 | 舊世界教師控制台與新世界預告「老師模式」的密碼檢查。為什麼有這個檔：密碼原本明碼寫在 oldworld/fb.js（公開網站看原始碼就看得到）， CLAUDE.md 規定密碼只能存雜湊。這裡只放 SHA-256（前綴 'admin:'），比對時把輸入雜湊後再比。 注意：這只是畫面上的門；… | adminPwOk | nw-access.js | app/nw-bridge.js、oldworld/boot.js | seg0、nw、nw3、nw3b、nw6、ow1…（共 8） |
| `oldworld/admin.js` | 213 | 舊控制台：分頁切換、老師登入（admin app）、開戰／結束／回營地、序號、存設定、結算預覽。 | adminErr、closeAdminLogin、doAdminLogin、ensureAdmin、previewResult、resetRound、saveConfig、startRound…（共 14） | nw-access.js、oldworld/adminproof.js、oldworld/adminscores.js、oldworld/adminviz.js、oldworld/boss.js、oldworld/fb.js…（共 12） | app/main.js、app/nw-bridge.js、oldworld/adminscores.js、oldworld/boot.js | seg0、nw、nw3、nw3b、nw6、ow1…（共 8） |
| `oldworld/adminproof.js` | 88 | 舊控制台：注音校對台。 | buildProofreader、exportProofSheet、togglePolyFilter | svc/lazy.js、oldworld/questions.js、oldworld/result.js、oldworld/state.js、oldworld/ui.js | app/main.js、oldworld/admin.js | seg0、nw、nw3、nw3b、nw6、ow1…（共 8） |
| `oldworld/adminscores.js` | 321 | 舊控制台：成績管理。 | clearScores、exportScoresExcel、loadScores、renderScores | svc/lazy.js、oldworld/admin.js、oldworld/combat.js、oldworld/fb.js、svc/fb.js、svc/paths.js…（共 12） | app/main.js、oldworld/admin.js、oldworld/adminviz.js | seg0、nw、nw3、nw3b、nw6、ow1…（共 8） |
| `oldworld/adminviz.js` | 268 | 舊控制台：班級數據圖。 | VIZ、buildViz、renderViz | oldworld/adminscores.js、oldworld/state.js、oldworld/ui.js | app/main.js、oldworld/admin.js | seg0、nw、nw3、nw3b、nw6、ow1…（共 8） |
| `oldworld/assets.js` | 150 | 外部美術與題庫載入器：讀得到 assets/ 就用外部的，讀不到（例如 file:// 開啟）就用內建的。 | loadAssets、loadBanks | oldworld/battle.js、oldworld/bosses.js、oldworld/monsters.js、oldworld/state.js、oldworld/tuning.js | oldworld/boot.js | seg0、nw、nw3、nw3b、nw6、ow1…（共 8） |
| `oldworld/auth-history.js` | 36 | 登入畫面裡「舊世界紀錄」那一小塊（#lh-*）的繪製。從 auth.js 拆出來：auth.js 只剩登入邏輯， 舊世界之後要整塊移除時，這個檔連同畫面上的 #login-history 一起刪就好。 | paintLoginHistory | oldworld/rank.js、oldworld/profile.js、oldworld/tuning.js、oldworld/ui.js | oldworld/auth.js | seg0、nw、nw3、nw3b、nw6、ow1…（共 8） |
| `oldworld/auth.js` | 168 | 登入畫面：查歷史、登入、回登入頁。 | doLogin、gotoLogin、onLoginEvent、paintLoginNw、scheduleHistoryLookup | oldworld/battleui.js、oldworld/fb.js、svc/fb.js、svc/paths.js、oldworld/hist.js、oldworld/auth-history.js…（共 11） | app/main.js、oldworld/boot.js | seg0、nw、nw3、nw3b、nw6、ow1…（共 8） |
| `oldworld/banks.js` | 665 | 內建題庫（外部 assets/banks 讀不到時的備援）。 | BANK_COMMON_EPIC、BANK_COMMON_FINE、BANK_COMMON_LEGEND、BANK_COMMON_NORMAL、BANK_SPECIAL_STAFF | — | oldworld/state.js | seg0、nw、nw3、nw3b、nw6、ow1…（共 8） |
| `oldworld/battle.js` | 291 | 戰鬥迴圈：倒數、出題、輸入、送出攻擊。 | CHANT_TIER_BY_NAME、chantTierOf、nextQuestion、onInput、remainingSec、skipQuestion、submitAttack、tick | oldworld/battledraw.js、oldworld/battleui.js、oldworld/combat.js、oldworld/endbattle.js、oldworld/fx.js、oldworld/game.js…（共 13） | app/main.js、oldworld/assets.js、oldworld/battledraw.js、oldworld/battleui.js、oldworld/tutorial.js | seg0、nw、nw3、nw3b、nw6、ow1…（共 8） |
| `oldworld/battledraw.js` | 196 | 戰鬥畫面的怪物與數值繪製、擊中、解鎖提示。 | checkUnlock、drawMonster、fitMonsterArt、flashComboBreak、hitMonster、updateStats、updateWpm | svc/lazy.js、oldworld/battle.js、oldworld/fx.js、oldworld/game.js、oldworld/monsters.js、oldworld/profile.js…（共 10） | app/main.js、oldworld/battle.js、oldworld/battleui.js、oldworld/game.js、oldworld/tutorial.js | seg0、nw、nw3、nw3b、nw6、ow1…（共 8） |
| `oldworld/battleui.js` | 256 | 戰鬥畫面：品質選擇、爆擊條、注音鍵盤、視角，以及開一場戰鬥。 | buildQualityRack、fitViewmodel、paintGauge、paintLoadout、paintSpecialState、paintZhuyinPad、renderViewmodel、selectWeapon…（共 9） | oldworld/battle.js、oldworld/battledraw.js、oldworld/combat.js、oldworld/game.js、oldworld/icons.js、oldworld/loadout.js…（共 12） | app/main.js、oldworld/auth.js、oldworld/battle.js、oldworld/boot.js、oldworld/endbattle.js…（共 7） | seg0、nw、nw3、nw3b、nw6、ow1…（共 8） |
| `oldworld/boot.js` | 149 | 啟動：匿名登入、讀老師設定與比賽狀態、離線處理。 | boot、fbReason、tryAuth | oldworld/admin.js、oldworld/assets.js、oldworld/auth.js、oldworld/battleui.js、oldworld/endbattle.js、oldworld/fb.js…（共 17） | app/main.js、oldworld/result.js | seg0、nw、nw3、nw3b、nw6、ow1…（共 8） |
| `oldworld/boss.js` | 120 | 全班討伐動畫（BOSS 序列）。 | runBossSequence | svc/lazy.js、oldworld/endbattle.js、oldworld/result.js、oldworld/state.js、oldworld/ui.js | oldworld/admin.js、oldworld/endbattle.js | seg0、nw、nw3、nw3b、nw6、ow1…（共 8） |
| `oldworld/bosses.js` | 222 | 全班討伐的大 BOSS 資料表。 | BOSSES | — | oldworld/assets.js、oldworld/combat.js | seg0、nw、nw3、nw3b、nw6、ow1…（共 8） |
| `oldworld/combat.js` | 206 | 天賦資料、傷害計算、一場戰鬥的初始設定。 | TALENTS、TALENT_TREES、applyDamage、applyTalents、computeDamage、makeBossRun、standardWords | oldworld/bosses.js、oldworld/profile.js、oldworld/questions.js、oldworld/state.js、oldworld/tuning.js | oldworld/adminscores.js、oldworld/battle.js、oldworld/battleui.js、oldworld/endbattle.js、oldworld/loadout.js…（共 7） | seg0、nw、nw3、nw3b、nw6、ow1…（共 8） |
| `oldworld/endbattle.js` | 178 | 戰鬥結束：算分、存成績、取全班資料。 | endBattle、fetchClassData、sleep | oldworld/battleui.js、oldworld/boss.js、oldworld/combat.js、oldworld/fb.js、svc/fb.js、svc/paths.js…（共 13） | oldworld/battle.js、oldworld/boot.js、oldworld/boss.js、oldworld/lobby.js | seg0、nw、nw3、nw3b、nw6、ow1…（共 8） |
| `oldworld/fb.js` | 15 | 學生端 Firebase 入口：薄轉接，真正的 SDK 與介面在 svc/fb.js、路徑在 svc/paths.js。 讀寫一律用 svc/fb.js 的 fb（路徑版介面），這裡只留「開 app、拿 db 與 auth」與登入用的 SDK 函式。 | ADMIN_PASSWORD、adminAuth、adminDb、auth、browserLocalPersistence、browserSessionPersistence、db、onAuthStateChanged…（共 12） | svc/fb.js | app/nw-bridge.js、oldworld/admin.js、oldworld/adminscores.js、oldworld/auth.js、oldworld/boot.js…（共 10） | seg0、nw、nw3、nw3b、nw6、ow1…（共 8） |
| `oldworld/fx.js` | 96 | 打擊特效：傷害數字、斬擊、倒下、特殊攻擊橫幅。 | playDeath、playSlash、popDamage、showSpecialBanner | svc/lazy.js、oldworld/tuning.js | oldworld/battle.js、oldworld/battledraw.js | seg0、nw、nw3、nw3b、nw6、ow1…（共 8） |
| `oldworld/game.js` | 97 | 一場戰鬥的狀態、經驗與升級橫幅。 | freshGame、gainExp、paintExpBar、showChainKill | svc/lazy.js、oldworld/battledraw.js、oldworld/loadout.js、oldworld/state.js、oldworld/tuning.js、oldworld/ui.js | oldworld/admin.js、oldworld/battle.js、oldworld/battledraw.js、oldworld/battleui.js、oldworld/tutorial.js | seg0、nw、nw3、nw3b、nw6、ow1…（共 8） |
| `oldworld/hist.js` | 102 | 學生歷史紀錄：本機與雲端合併、取較新（較大）的那份。 | histFromDoc、mergeHist、readLocalHist、writeLocalHist | svc/paths.js、oldworld/punct.js、oldworld/tuning.js | app/nw-bridge.js、oldworld/auth.js、oldworld/endbattle.js、oldworld/punct.js、oldworld/talents.js…（共 6） | seg0、nw、nw3、nw3b、nw6、ow1…（共 8） |
| `oldworld/icons.js` | 139 | SVG 圖示與名次徽章。全部 24×24、stroke 用 currentColor；不用 emoji 是因為 Windows 10 缺 🪄 等字形。 | hydrateIcons、ico | — | oldworld/battleui.js、oldworld/boot.js、oldworld/loadout.js、oldworld/result.js、oldworld/talents.js | seg0、nw、nw3、nw3b、nw6、ow1…（共 8） |
| `oldworld/loadout.js` | 129 | 武器與品質的選擇、武器詳細。 | LOADOUT、buildBattleRack、buildWeaponRack、loadSavedLoadout、saveLoadout | svc/paths.js、oldworld/battleui.js、oldworld/combat.js、oldworld/icons.js、oldworld/profile.js、oldworld/punct.js…（共 10） | oldworld/battleui.js、oldworld/boot.js、oldworld/game.js、oldworld/lobby.js、oldworld/tutorial.js | seg0、nw、nw3、nw3b、nw6、ow1…（共 8） |
| `oldworld/lobby.js` | 72 | 營地：回營地、新世界之門、結算鍵（提早結束這一場）。 | escapeBattle、gotoLobby、paintNwButton | pixel.js、oldworld/endbattle.js、oldworld/loadout.js、oldworld/punct.js、oldworld/state.js、oldworld/talents.js…（共 9） | app/main.js、app/nw-bridge.js、oldworld/auth.js、oldworld/boot.js、oldworld/punct.js…（共 6） | seg0、nw、nw3、nw3b、nw6、ow1…（共 8） |
| `oldworld/monsters.js` | 303 | 個人小怪、區域對照、怪物血量與詞綴。血量是算出來的（見 monsterHp），不是表格裡的 hp 欄位。 | PERSONAL_MONSTERS、hasAffix、myTierKey、spawnMonster、tierFromWpm、tierOf、zoneForLevel | oldworld/profile.js、oldworld/state.js、oldworld/tuning.js | oldworld/adminscores.js、oldworld/assets.js、oldworld/battle.js、oldworld/battledraw.js、oldworld/battleui.js…（共 9） | seg0、nw、nw3、nw3b、nw6、ow1…（共 8） |
| `oldworld/profile.js` | 69 | 武器順序、四階品質與解鎖、新世界稱號小標，以及「最高等級」這類從歷史算出來的小工具。 | NW_TITLEN_BY_ID、NW_TITLE_BY_ID、QUALITIES、QUALITY_ORDER、WEAPON_ORDER、myBestLevel、nwTitleChip、paintWho…（共 12） | pixel.js、oldworld/state.js、oldworld/tuning.js、oldworld/ui.js、core/progress/title-fx.js | app/nw-bridge.js、oldworld/adminscores.js、oldworld/auth-history.js、oldworld/auth.js、oldworld/battle.js…（共 13） | seg0、nw、nw3、nw3b、nw6、ow1…（共 8） |
| `oldworld/punct.js` | 428 | 標點符號挑戰：三關教學、練習、打怪、通關。 | PT、PUNCT_TOTAL、closePtLesson、quitPunctDrill、skipPunct、startPunctDrill、submitPunct | pixel.js、oldworld/fb.js、svc/fb.js、svc/paths.js、oldworld/hist.js、oldworld/lobby.js…（共 9） | app/main.js、oldworld/endbattle.js、oldworld/hist.js、oldworld/loadout.js、oldworld/lobby.js | seg0、nw、nw3、nw3b、nw6、ow1…（共 8） |
| `oldworld/questions.js` | 221 | 題目的拆字、注音、渲染與判定。judge 也交給新世界用，所以改這裡要連新世界一起測。 | IS_PUNCT、canon、comboMultAt、committedInput、judge、paintProgress、questionUnits、renderQuestion…（共 9） | oldworld/profile.js、oldworld/state.js | app/nw-bridge.js、oldworld/adminproof.js、oldworld/battle.js、oldworld/battledraw.js、oldworld/battleui.js…（共 6） | seg0、nw、nw3、nw3b、nw6、ow1…（共 8） |
| `oldworld/rank.js` | 289 | 名次徽章圖、戰績分公式、成長點數、階級。分數公式的說明在 docs/BALANCE.md。 | battleGrade、battleScore、growthPointsOf、nextRankOf、rankOf、talentCost | oldworld/monsters.js、oldworld/state.js、oldworld/tuning.js | oldworld/adminscores.js、oldworld/auth-history.js、oldworld/endbattle.js、oldworld/ranking.js、oldworld/result.js…（共 6） | seg0、nw、nw3、nw3b、nw6、ow1…（共 8） |
| `oldworld/ranking.js` | 97 | 學生自己看得到的排行榜。 | RANKVIEW、loadRankRows、openRankBoard、renderRankBoard | oldworld/fb.js、svc/fb.js、svc/paths.js、oldworld/profile.js、oldworld/rank.js、oldworld/state.js…（共 8） | app/main.js | seg0、nw、nw3、nw3b、nw6、ow1…（共 8） |
| `oldworld/result.js` | 204 | 結算畫面與成績卡存圖。 | POOL_LABEL、POOL_LABEL_HTML、saveResultImage、showResult | svc/lazy.js、oldworld/boot.js、oldworld/combat.js、oldworld/icons.js、oldworld/monsters.js、oldworld/profile.js…（共 10） | app/main.js、oldworld/adminproof.js、oldworld/boss.js | seg0、nw、nw3、nw3b、nw6、ow1…（共 8） |
| `oldworld/state.js` | 48 | 舊世界的共享狀態。會被重新指派的變數放在 S（ES 模組的 import 是唯讀的）。 | BANK、CFG、DEFAULT_BANK、ME、POOL_KEYS、S | oldworld/banks.js | app/main.js、app/nw-bridge.js、oldworld/admin.js、oldworld/adminproof.js、oldworld/adminscores.js…（共 27） | seg0、nw、nw3、nw3b、nw6、ow1…（共 8） |
| `oldworld/talents.js` | 242 | 天賦面板與天賦介紹：花成長點數點亮節點，重置免費。 | closeTalentIntro、maybeShowTalentIntro、openTalentIntro、openTalentPanel、paintTalentDot、resetTalents、talentIntroStep | oldworld/combat.js、oldworld/fb.js、svc/fb.js、svc/paths.js、oldworld/hist.js、oldworld/icons.js…（共 9） | app/main.js、oldworld/lobby.js | seg0、nw、nw3、nw3b、nw6、ow1…（共 8） |
| `oldworld/tuning.js` | 350 | 武器、第一人稱視角、特效、平衡書 BALANCE。tools/balance-sim.mjs 與 tools/tier-sim.mjs 會用正規表示式從這支檔把 BALANCE 物件字面量抓出來，物件的宣告格式不要改。 | BALANCE、FX、VIEWMODEL、WEAPONS | — | app/nw-bridge.js、oldworld/admin.js、oldworld/adminscores.js、oldworld/assets.js、oldworld/auth-history.js…（共 23） | seg0、nw、nw3、nw3b、nw6、ow1…（共 8） |
| `oldworld/tutorial.js` | 215 | 新手教學：用一條線性腳本帶學生實際打過三把武器，量手速決定難度層級。 | advanceTutorial、replayTutorial、startTutorial、tutorialNext、tutorialSkip | oldworld/battle.js、oldworld/battledraw.js、oldworld/battleui.js、oldworld/fb.js、svc/fb.js、svc/paths.js…（共 14） | app/main.js、oldworld/auth.js、oldworld/battle.js、oldworld/loadout.js、oldworld/lobby.js | seg0、nw、nw3、nw3b、nw6、ow1…（共 8） |
| `oldworld/ui.js` | 43 | DOM 小工具（$、show、toast…）與字串工具。 | $、escHtml、fmt、normSeat、seatDocId、setTxt、show、toast…（共 9） | — | app/main.js、app/nw-bridge.js、oldworld/admin.js、oldworld/adminproof.js、oldworld/adminscores.js…（共 24） | seg0、nw、nw3、nw3b、nw6、ow1…（共 8） |
| `oldworld/verlog.js` | 36 | 版本紀錄視窗。 | openVerlog、paintVerlogButton | oldworld/ui.js、config/version.js、data/versions.js | app/main.js、oldworld/boot.js | seg0、nw、nw3、nw3b、nw6、ow1…（共 8） |

## app

> 啟動與新世界主控（ctx、store、reward）

| 檔 | 行 | 說明（檔頭） | 對外 export | import | 被誰用 | 測試 |
|---|---|---|---|---|---|---|
| `app/css.js` | 55 | 新世界共用的樣式（村莊卡片、色票、地圖圖釘等）。由 app/nw.js 在初始化時注入一次。 | CSS | — | app/nw.js | seg0、nw、nw1、nw2、nw3、nw3b…（共 32） |
| `app/ctx.js` | 179 | 新世界的兩份「合約」，只有 JSDoc 型別，沒有執行期程式（所以 screens/ 不用 import 它，型別用 import('../app/ctx.js') 引用）。 ① NwHost（C）：index.html 呼叫 initNewWorld(C) 傳進來的東西。新世界不直接碰舊世界的全域變數，要什麼都從這裡拿；… | — | — | — | seg0、nw、nw1、nw2、nw3、nw3b…（共 32） |
| `app/main.js` | 183 | 舊世界啟動點：綁定畫面事件，然後 boot()。 | wireEvents | oldworld/admin.js、oldworld/adminproof.js、oldworld/adminscores.js、oldworld/adminviz.js、oldworld/auth.js、oldworld/battle.js…（共 20） | index.html、oldworld/boot.js | seg0、nw、nw3、nw3b、nw6、ow1…（共 8） |
| `app/nw-bridge.js` | 61 | 舊世界與新世界的接合處：新世界預告／提名投票、以及交給 newworld.js 的合約物件（C）。 | initNw、initNwBridge | nw-preview.js、newworld.js、oldworld/admin.js、oldworld/fb.js、oldworld/admin-pw.js、oldworld/hist.js…（共 15） | app/main.js | seg0、nw、nw3、nw3b、nw6、ow1…（共 8） |
| `app/nw.js` | 147 | 新世界控制器：建立 context X（共享狀態都放在 X 的欄位上）、依序安裝各畫面、處理畫面切換與進出， 回傳給 index.html 的公開物件跟拆檔前完全一樣。畫面內容在 screens/，約定的欄位在 app/ctx.js。 | initNewWorld | screens/rank.js、app/store.js、app/reward.js、screens/access.js、screens/quests.js、screens/hub.js…（共 25） | newworld.js | seg0、nw、nw1、nw2、nw3、nw3b…（共 32） |
| `app/reward.js` | 218 | 禮物／信箱／序號共用的「獎勵種類表」REWARD：每一種一列（known 認得嗎、apply 加進存檔、label 信裡的標籤）。 要加新種類：這裡加一列，再到 teacher/gifts.js 加一列。 | installReward | data/weapons.js、core/gear/forge.js、core/gear/legacy.js、core/progress/hr.js、data/shop.js、core/gear/materials.js…（共 23） | app/nw.js | seg0、nw、nw1、nw2、nw3、nw3b…（共 32） |
| `app/store.js` | 107 | 存檔與雲端同步：讀寫 nw 存檔（本機 localStorage＋mg_scores 雲端文件，兩邊擇新）、伺服器時間差、抓蟲榜同步、名字對齊。 原本是 newworld.js 閉包最前面那段；X.nw 載入時整個換掉，所以任何畫面都要經 X.nw 取，不能留區域參照。… | installStore | core/save/normalize.js、core/util/flags.js、svc/save.js、core/gear/forge.js、core/ranking/rank-lv.js、svc/paths.js…（共 8） | app/nw.js | seg0、nw、nw1、nw2、nw3、nw3b…（共 32） |
| `app/wiki.js` | 61 | 冒險者圖鑑的入口（wiki.html）：把各區塊組成分頁，加上跨分頁搜尋。 為什麼是獨立頁：圖鑑只讀 data/ 與 core/，不登入、不讀存檔，放在遊戲外面學生隨時能開，也不用載入 Firebase。 | — | screens/wiki-mons.js、screens/wiki-guide.js、screens/wiki-items.js、screens/wiki-ui.js | — | seg0、nw、nw3、nw3b、nw6、ow1…（共 8） |

## screens

> 新世界各畫面（每檔 ≤400 行，除 battle／village／preview）

| 檔 | 行 | 說明（檔頭） | 對外 export | import | 被誰用 | 測試 |
|---|---|---|---|---|---|---|
| `screens/academy.js` | 332 | （缺說明） | openAcademy、tour | core/combat/lane-keys.js | nw-academy.js、screens/missions.js、screens/workshop.js | nw4 |
| `screens/access.js` | 82 | 進新世界的入口判斷與搶先體驗密語：gate()、通關密語視窗、標點挑戰通關提示。 進場開關（nwMode）與密語雜湊由 index.html 透過 C 傳進來，這裡不存任何明文密語。 | installAccess | nw-access.js、svc/paths.js | app/nw.js | nw1、nw2、nw4、nw5、nw7、nw8…（共 25） |
| `screens/bag.js` | 198 | 背包視窗：裝備、道具、材料、圖紙、圖鑑分頁，以及稱號編輯。按 B 開關背包的鍵盤監聽也在這裡。 plainRegion／monSp 是 R6 時留的本地複本（舊 Pages 快取混搭用），行為跟 core/combat/monsters.js 同名函式一樣，這裡維持原樣。 | installBag | core/gear/weapons.js、screens/forge.js、core/util/flags.js、data/shop.js、data/monsters.js、data/weapons.js…（共 10） | app/nw.js | nw1、nw2、nw4、nw5、nw7、nw8…（共 25） |
| `screens/battle-party.js` | 111 | 組隊戰鬥接進 battle.js 的接口（GDD §17.3、§23.3）。 為什麼獨立一檔：battle.js 有行數上限、只准減不准增；… | EMOTES、partyHooks | data/balance.js | screens/battle.js、screens/party.js | — |
| `screens/battle.js` | 794 | R6：nw-data.js 新增的 export 這版先不跨檔 import（Pages 快取讓新舊檔混搭），以下是 nw-data.js 同名函式的本地複本；下一版改回 import 並刪掉 | startBattle | data/balance.js、data/monsters.js、data/weapons.js、core/gear/weapons.js、core/combat/monsters.js、core/gear/stats.js…（共 14） | nw-battle.js、screens/guild.js | nw2、nw14、nw15、nw19、nw20、nw21…（共 8） |
| `screens/board-rec.js` | 25 | 委託板魔物資訊的「紀錄保持人」：同年級前三名。即時查 mg_scores 的 nw.fastMk（svc/fast-records.js），讀不到就不顯示、不擋選單。 | fillRecords、loadRecords | screens/rank.js、svc/fast-records.js、core/util/flags.js | screens/board.js、screens/guild.js | — |
| `screens/board-tabs.js` | 26 | 委託板的區域分頁（每區一塊板，docs/SPEC-BOARD-ROTATION.md §11）。獨立一檔：guild.js 是行數只准降不准升的舊大檔。 開放兩區以上才有分頁；目標任務的單子不在這一區時，提醒在哪一區的板子上。 | bindRegionTabs、regionTabsHtml | data/regions.js | screens/guild.js | — |
| `screens/board.js` | 333 | R6：nw-data.js 新增的 export 這版先不跨檔 import（Pages 快取讓新舊檔混搭），以下是 nw-data.js 同名函式的本地複本；下一版改回 import 並刪掉 | mountBoard | data/monsters.js、data/regions.js、data/mats.js、data/bigmap.js、data/board.js、core/board/quests.js…（共 7） | nw-board.js、screens/guild.js | nw25、nw27 |
| `screens/creator.js` | 134 | 角色造型與第一把武器的選擇畫面（含選武器時的動畫預覽）。 | installCreator | data/look.js、core/gear/look.js、core/gear/weapons.js、data/weapons.js、core/gear/forge.js | app/nw.js | nw1、nw2、nw4、nw5、nw7、nw8…（共 25） |
| `screens/events-ui.js` | 206 | 佈告欄裡的「活動」分頁與詳情頁、抓蟲大作戰頁（卡片、榜單、規則說明）。資料與領獎在 svc/events-io.js。 | installEventsUi | screens/notice.js、core/progress/words.js、core/ranking/events.js | app/nw.js | nw1、nw2、nw4、nw5、nw7、nw8…（共 25） |
| `screens/feedback.js` | 149 | 回報問題、我的回報、測試員手冊，以及打贏新手魔物後的測試回饋視窗。寫進 mg_nw_flags 的格式照舊。 | installFeedback | data/rewards.js、core/economy/rewards.js、core/progress/quests.js、data/monsters.js、svc/paths.js | app/nw.js | nw1、nw2、nw4、nw5、nw7、nw8…（共 25） |
| `screens/forge.js` | 390 | 鐵匠鋪（打造、強化）與背包裡的裝備／材料／圖紙分頁（docs/SPEC-STAGE2.md §3.6、§3.7、§3.11）。 這支只管畫面與按鈕；怎麼扣材料、強化成本、戰力都在 nw-data.js（純函式，node 測得到）。… | bpSources、bpTab、gearTab、matSources、matsTab、openForge、sortGear、spriteOf | core/util/flags.js、data/monsters.js、data/regions.js、data/mats.js、data/gear.js、data/weapons.js…（共 10） | nw-forge.js、screens/bag.js、screens/shop.js、screens/workshop.js | nw12、nw28、nw32、nw36、nw42 |
| `screens/frame.js` | 38 | 全螢幕面板的共用骨架：外框、標題列、左邊分類、只捲內容區、關閉鈕與 Esc。任務面板是第一個用的； 之後的全螢幕面板（佈告欄、測試員手冊…）也用它，不要各自再寫一套。 署名由 index.html 的 #made-by 統一顯示（z-index 100 在所有畫面之上），外框下緣留 18px 讓它不壓到內容。 | openFrame | screens/layout-css.js | screens/quest-panel.js | — |
| `screens/gift.js` | 88 | 收到禮物的彈窗、搶先體驗禮物、序號兌換視窗。序號只存雜湊，領取紀錄一人一份（mg_gift_used）。 | installGift | nw-access.js、svc/paths.js | app/nw.js | nw1、nw2、nw4、nw5、nw7、nw8…（共 25） |
| `screens/guild.js` | 189 | 冒險者公會：委託板、房間（mg_rooms）、菁英魔物詢問視窗、出發打怪。 | installGuild | core/util/flags.js、data/balance.js、core/board/rot.js、core/board/regions.js、core/combat/elite.js、core/progress/quests.js…（共 18） | app/nw.js | nw1、nw2、nw4、nw5、nw7、nw8…（共 25） |
| `screens/hub.js` | 152 | 獵人村主畫面：頂部資訊列（hud.js）與任務條（quest-panel.js）、進建築、等級不夠的提示、解鎖慶祝、施工中提示、進村後依序跳出的視窗（hubStart）。 | installHub | core/progress/unlocks.js、core/util/flags.js、core/progress/words.js、core/progress/hr.js、screens/hud.js、core/progress/quests.js…（共 11） | app/nw.js | nw1、nw2、nw4、nw5、nw7、nw8…（共 25） |
| `screens/hud.js` | 23 | 村莊上方的資訊列（HUD）：頭像、等級、資源、主要按鈕。主要按鈕（任務、背包、佈告欄）金色在前；次要的（序號、手冊、回報、舊世界）小一號在後。 data-act 的名字跟舊版一樣（測試與教學導覽 missions.js 都靠它們）。任務條在 quest-panel.js。 | hudHtml | core/progress/hr.js、data/balance.js | screens/hub.js | — |
| `screens/hunt-rec.js` | 27 | 破紀錄獎勵：打贏、擠進同年級榜單前三名就發字元。榜是即時查 mg_scores（svc/fast-records.js），學生端驗不了真偽， 所以只在名次變好時補差額（core/ranking/records.js）；老師端的待審（fast／sum）一樣不給。 | recordReward | data/monsters.js、core/util/flags.js、core/ranking/records.js、data/rank.js、screens/rank.js、svc/fast-records.js…（共 8） | screens/hunt.js | unit:hunt-rec |
| `screens/hunt.js` | 149 | 打完一場之後：算獎勵與存檔（finishHunt）、依序跳出的視窗（afterHunt）。獎勵數字的公式在 core/economy/rewards.js。 | installHunt | core/combat/monsters.js、data/monsters.js、core/gear/weapons.js、core/util/flags.js、core/board/rot.js、core/board/regions.js…（共 17） | app/nw.js | nw1、nw2、nw4、nw5、nw7、nw8…（共 25） |
| `screens/intro.js` | 56 | 第一次進各建築與功能的白話導覽視窗（INTROS 文字表＋introOnce）。看過就記在 nw.intro，不再跳。 | installIntro | — | app/nw.js | nw1、nw2、nw4、nw5、nw7、nw8…（共 25） |
| `screens/layout-css.js` | 83 | 寬版村莊、任務條、背包、委託板與全螢幕面板的版面 CSS。放在這裡是因為只蓋版面、不動各畫面自己的檔。 | LAYOUT_CSS、ensureLayoutCss | — | screens/frame.js、screens/quest-panel.js | — |
| `screens/loading.js` | 55 | 進新世界的載入畫面：整頁蓋一張傳送門動畫，讀完存檔才掀開，不讓學生看到舊世界跟新世界切來切去。 同時間只會有一張；讀失敗時退回舊世界營地（從登入頁直接進來時，後面什麼畫面都沒有）。 | throughPortal | — | app/nw.js | — |
| `screens/login-css.js` | 88 | 登入畫面的樣式。為什麼放 JS 字串而不是 game.css：跟 app/css.js 一樣，樣式跟著畫面走， 舊的 #screen-login／#login-form 規則已從 game.css 刪掉，這裡是唯一來源；色碼全部取自 UI-ART-SPEC §2 調色盤。 | LOGIN_CSS | — | screens/login.js | — |
| `screens/login.js` | 154 | 登入畫面（新世界優先）：像素場景＋登入卡。登入「邏輯」（查紀錄、固定姓名、進新世界的判斷） 留在 oldworld/auth.js，因為舊世界也要用；這裡只管畫面與事件，所以需要的東西都從 app/main.js 傳進來（L）， 不 import app/ 或 oldworld/（screens 不准往上依賴）。… | installLogin | core/gear/weapons.js、core/save/normalize.js、screens/login-css.js | app/main.js | — |
| `screens/mail.js` | 131 | 信箱：讀 mg_mail、領取（含多分頁防重領）、信箱視窗、背包與村莊的小紅點。 | installMail | data/gear.js、core/progress/words.js、svc/paths.js | app/nw.js | nw1、nw2、nw4、nw5、nw7、nw8…（共 25） |
| `screens/missions.js` | 65 | 測試員任務的完成通知、教學大樓入口與上完課的獎勵、換裝備導覽、抓蟲榜同步後的通知。 | installMissions | core/progress/quests.js、core/progress/words.js、screens/academy.js、core/util/flags.js、core/economy/rewards.js、core/gear/weapons.js…（共 7） | app/nw.js | nw1、nw2、nw4、nw5、nw7、nw8…（共 25） |
| `screens/name.js` | 72 | 名字：改名卡改名、第一次進新世界的名字說明。名字規則的判斷在 core/util/name-rule.js。 | installName | core/util/name.js、core/util/name-rule.js | app/nw.js | nw1、nw2、nw4、nw5、nw7、nw8…（共 25） |
| `screens/notice-ui.js` | 147 | 佈告欄視窗（公告｜活動｜抓蟲榜三分頁）與進村時自動跳出的公告、各分頁的紅點旗標。 | installNoticeUi | screens/notice.js、data/notices.js、svc/paths.js | app/nw.js | nw1、nw2、nw4、nw5、nw7、nw8…（共 25） |
| `screens/notice.js` | 107 | 佈告欄的資料（docs/SPEC-TEACHER-ADMIN.md §5、§7.3）。 上半是純函式（可以在 node 直接測）；下半 createNotice() 接 Firestore。畫面在 newworld.js 的 openNotice()。 mg_news/{ID}：{ title, body, pin, t }（老師公告；… | BUG_MILESTONES、BUG_TOP、CACHE_MS、bugCmp、bugGapText、composeBugBoard、createNotice、newsLatest…（共 10） | core/util/name.js、core/ranking/events.js、svc/paths.js | nw-notice.js、screens/events-ui.js、screens/notice-ui.js | nw4、nw5、nw9、nw11 |
| `screens/pack.js` | 107 | 新手禮包（每人一次）與武器兌換券視窗。 | installPack | core/save/normalize.js、core/progress/words.js、data/shop.js、data/weapons.js、data/gear.js、core/gear/forge.js…（共 7） | app/nw.js | nw1、nw2、nw4、nw5、nw7、nw8…（共 25） |
| `screens/party.js` | 238 | 組隊酒館（第 3a 段，GDD §17、§23.3）：加入房間、等待室、房主按開始。 為什麼獨立一檔：guild.js／board.js 有行數上限（baseline 只准降），組隊的新邏輯不能塞回去；兩邊只留幾個掛鉤。… | installParty | core/util/flags.js、core/progress/unlocks.js、core/progress/zones.js、core/util/time.js、data/village.js、data/regions.js…（共 13） | app/nw.js | — |
| `screens/preview.js` | 423 | （缺說明） | initNwPreview | data/village.js、svc/paths.js | nw-preview.js | nw |
| `screens/quest-panel.js` | 163 | 任務面板（全螢幕、自己的分類）與村莊上方的任務條。分類表在 data/quest-cats.js，各分類內容由 BODY[k] 畫、左欄數字由 BADGE[k] 算。 這裡只畫畫面：完成判斷與獎勵在 core/progress/quests.js（主線）、core/progress/side.js（支線、每週）。 | installQuestPanel、questStripHtml | core/progress/quests.js、core/progress/side.js、core/progress/side-data.js、core/progress/unlocks.js、core/util/flags.js、core/util/time.js…（共 13） | screens/hub.js、screens/quests.js | — |
| `screens/quests.js` | 89 | 任務：主線檢查（checkQuests）、支線事件入口（sideEv）、補算與自選綠材料的排隊視窗、任務面板在 quest-panel.js。 | installQuests | core/progress/quests.js、core/progress/unlocks.js、core/progress/side.js、core/util/flags.js、data/mats.js、screens/quest-panel.js | app/nw.js | nw1、nw2、nw4、nw5、nw7、nw8…（共 25） |
| `screens/rank.js` | 119 | 榮譽碑（2a）學生端：獵人等級（HR）、戰力、主線完成、地圖探索四個榜，範圍分班級／年級／全校。 榜單是即時查 mg_scores（svc/level-board.js；存檔時 app/store.js 多寫 nwGrade／nwHr／nwPw／nwMain／nwExp）， 不再靠老師按「更新榜單」。… | RANK_TABS、SCOPE_TABS、gradeOfClass、hrSpec、levelSpecOf、loadLevels、meKey、openNwRank…（共 9） | core/util/name.js、core/gear/forge.js、core/util/flags.js、svc/level-board.js、core/ranking/rank-lv.js | app/nw.js、nw-rank.js、screens/board-rec.js、screens/hunt-rec.js | nw1、nw17 |
| `screens/result.js` | 68 | 結算畫面：用時、正確率、獲得的材料與經驗、升級提示。 | installResult | data/monsters.js、data/mats.js、core/progress/hr.js、data/balance.js、core/util/flags.js、core/gear/forge.js | app/nw.js | nw1、nw2、nw4、nw5、nw7、nw8…（共 25） |
| `screens/runs.js` | 57 | 每場紀錄 mg_nw_runs 的組裝、排隊與補寫。 | installRuns | core/util/flags.js、svc/paths.js | app/nw.js | nw1、nw2、nw4、nw5、nw7、nw8…（共 25） |
| `screens/shop.js` | 195 | 商店（階段 '3s'，docs/SPEC-SHOP-BOARD2.md A）：用字元買灰、綠材料與改名卡。 前半是純函式（node 測得到）：shopList 列出能買什麼、shopBuy 試著買 1 個；後半是畫面（照 nw-forge.js 的寫法）。… | openShop、shopBuy、shopLeft、shopList | data/monsters.js、data/mats.js、data/shop.js、core/util/time.js、core/save/normalize.js、screens/forge.js | nw-shop.js、screens/workshop.js | nw26、nw28、nw32 |
| `screens/village.js` | 423 | （缺說明） | mountVillage | data/village.js、core/progress/unlocks.js、core/util/flags.js | nw-village.js、screens/hub.js | nw1、nw10、nw30、nw32 |
| `screens/wiki-guide.js` | 47 | 冒險者圖鑑：新手指南。 為什麼獨立一檔：這一頁是「操作與規則」的白話文字，不是資料表產生的；按鍵說明對照 screens/battle.js 的提示（Enter 送出、Esc 換題、 左右 Ctrl 換線、Alt 舉盾），武器說明直接讀 data/weapons.js 的 desc，題目長度讀 core/combat/monsters.j… | guideSection | data/weapons.js、core/combat/monsters.js、data/regions.js、screens/wiki-ui.js | app/wiki.js | — |
| `screens/wiki-items.js` | 142 | 冒險者圖鑑：武器、裝備、材料與圖紙、道具、稱號五個區塊。 為什麼一檔放五塊：它們都從 data/items.js 的 buildItemIndex() 來（uid、稀有度、取得管道已經反查好）， 只差數值怎麼寫成白話；拆開會各自重做一遍「沒開放就只顯示名字」。數字一律呼叫 core/gear 的公式，不手抄。… | gearSection、itemsSection、matsSection、titlesSection、weaponsSection | data/items.js、data/gear.js、data/weapons.js、data/shop.js、data/words.js、core/gear/items.js…（共 8） | app/wiki.js | — |
| `screens/wiki-mons.js` | 66 | 冒險者圖鑑：魔物、區域、村莊建築三個區塊。 為什麼放一起：三者互相指來指去（區域列魔物、魔物列出沒的區域、建築有獵人等級門檻），一起寫才能共用「哪些算開放」。 魔物招式用 core/combat/monsters.js 的 attacksFor（實際戰鬥用的那份），不直接讀 MONSTERS[].attacks，免得圖鑑和戰鬥不一致。 | buildingsSection、monstersSection、regionsSection | data/monsters.js、data/regions.js、data/village.js、core/combat/monsters.js、data/mats.js、screens/wiki-ui.js | app/wiki.js | — |
| `screens/wiki-ui.js` | 198 | 冒險者圖鑑（wiki.html）共用的小工具：樣式、卡片外框、像素圖的安全取法、取得管道的白話。 為什麼獨立一檔：武器／裝備／魔物／區域各區塊都要同一種卡片與「沒開放只顯示名字」的規則， 放在一起才不會各畫各的、漏掉某一區的未開放檢查。圖鑑不讀存檔、不登入，只讀 data/ 與 core/ 的純資料。 | ELEM_NAME、WIKI_CSS、badgeArt、box、card、dotArt、esc、gemArt…（共 22） | data/mats.js、data/monsters.js、data/quests.js、data/side.js、data/village.js、core/util/flags.js | app/wiki.js、screens/wiki-guide.js、screens/wiki-items.js、screens/wiki-mons.js | — |
| `screens/workshop.js` | 72 | 鐵匠鋪、商店、倉庫的入口：把存檔與同步函式包成 forge.js／shop.js 要的 ctx，並處理「做完／買完後」的任務與稱號檢查。 | installWorkshop | data/mats.js、core/progress/words.js、screens/shop.js、core/gear/forge.js、screens/forge.js、screens/academy.js | app/nw.js | nw1、nw2、nw4、nw5、nw7、nw8…（共 25） |

## teacher

> 教師頁

| 檔 | 行 | 說明（檔頭） | 對外 export | import | 被誰用 | 測試 |
|---|---|---|---|---|---|---|
| `teacher/bug-calc.js` | 3 | 轉接檔：抓蟲榜純計算已搬到 core/ranking/bug-calc.js。 | BOARD_PUBLIC、PRIVATE_FIELDS、SEV_NAME、approvedCount、boardCalc、bugText、clampSev、dropReport…（共 11） | core/ranking/bug-calc.js | teacher/export-bugs.js、teacher/migrate.js、teacher/tab-bugs.js | t2、t7 |
| `teacher/data.js` | 132 | 教師頁共用的資料讀取（有快取）。分頁之間會用到同一份資料（學生、抓蟲榜、回報…）， 所以集中在這裡讀一次；寫入之後呼叫 invalidate('board') 之類，下次再讀才是新的。 快取只活在這個分頁的記憶體，重新整理就沒了。 | audRecipients、audText、byClsSeat、idParts、invalidate、loadBoard、loadClassSizes、loadEvents…（共 15） | teacher/fb.js、svc/paths.js、teacher/nw.js、teacher/ids.js | teacher/tab-bugs.js、teacher/tab-events.js、teacher/tab-feedback.js、teacher/tab-mail.js、teacher/tab-overview.js…（共 8） | t1 |
| `teacher/ev-calc.js` | 3 | 轉接檔：活動純計算已搬到 core/ranking/ev-calc.js。 | TIER_NAME、buildSnapshot、clip、rankRows、rankingRows、snapshotMails、snapshotSummary、tierOf | core/ranking/ev-calc.js | teacher/tab-events.js | t2 |
| `teacher/export-bugs.js` | 363 | 🤖 匯出待審回報給 Claude 檢查（去識別化），再把 Claude 的建議匯入，在審核畫面預填。 邏輯（遮蔽、分組、驗證）都是純函式，node 可以直接測；… | DUP_THRESHOLD、FIELD_DOC、MASK、NOTE、NOTE_MAX、NO_MAP_MSG、REPLY_MAX、TASK…（共 24） | teacher/export-speed.js、teacher/bug-calc.js、teacher/ids.js | teacher/tab-bugs.js | t7 |
| `teacher/export-speed.js` | 229 | 📊 匯出打字速度（匿名）：把 mg_scores 去識別化後給老師下載，拿來校準 tools/nw-sim 的平衡模擬器。 這支刻意不 import 任何東西（包含 util.js／fb.js）： - 匯出邏輯要能在 node 直接測，fb.js 有 https import，node 載不進來（跟 migrate.js 同樣的理由）。… | FIELD_DOC、MIN_GRADE、MIN_SUMMARY、NOTE、buildSpeedExport、csvCell、dateStamp、gradeOf…（共 16） | — | teacher/export-bugs.js、teacher/tab-settings.js | t6 |
| `teacher/fb.js` | 19 | 教師頁的 Firebase：薄轉接，SDK 與介面在 svc/fb.js、設定在 config/firebase.js、路徑在 svc/paths.js。 只開具名 app 'admin'：跟學生機的匿名登入分開存，老師登入不會影響到學生機（SPEC §1.4）；… | BATCH_MAX、app、auth、browserLocalPersistence、browserSessionPersistence、commitAll、db、deleteField…（共 18） | svc/fb.js | teacher/data.js、teacher/main.js、teacher/rank-levels.js、teacher/tab-bugs.js、teacher/tab-events.js…（共 12） | t1 |
| `teacher/gift-ui.js` | 57 | 禮物列編輯器（活動的獎勵、排行榜的名次獎品都用）：一個容器、一個 items 陣列，改了就呼叫 onChange。 跟信箱分頁的禮物列同一套種類（gifts.js），信箱那邊有自己的重畫邏輯所以沒有共用。 事件掛在 el 上：呼叫端每次重畫整個畫面時換新的 el，舊的監聽跟著丟掉。… | mountItems | teacher/gifts.js、teacher/util.js | teacher/tab-events.js | t5 |
| `teacher/gifts.js` | 145 | 信箱禮物的種類。要跟學生端 newworld.js 的 REWARD 表（itemKnown／applyReward／itemLabel）一模一樣。 學生端加了新種類，這裡的 GIFT_TYPES 也要加一列，不然老師寄不出去。… | GIFT_TYPES、bigNorm、filterOpts、fixGear、gearFieldsHtml、giftType、hintText、isBigItem…（共 14） | data/rewards.js、teacher/nw.js、nw-data.js | teacher/gift-ui.js、teacher/pc.js、teacher/tab-events.js、teacher/tab-mail.js、teacher/tab-students.js…（共 7） | t5 |
| `teacher/ids.js` | 3 | 文件 ID「班級_座號」拆開。獨立一支是因為 migrate.js 要在 node 直接測，不能 import 有 https 的 fb.js。 | idParts | — | teacher/data.js、teacher/export-bugs.js、teacher/migrate.js、teacher/tab-bugs.js | — |
| `teacher/main.js` | 95 | 教師管理頁入口：登入（SPEC §1.4）、檢查老師身分、分頁切換。 | go | teacher/fb.js、svc/paths.js、nw-ui.js、teacher/tabs.js、teacher/util.js | teacher.html | t1 |
| `teacher/migrate.js` | 60 | 匯入舊回報（畫面上叫這個名字；程式與規格裡叫「一次搬移」，SPEC §1.8 第 4 步，v3.2 版）：舊程式把「已確認的回報」與「職業除錯師」記在 mg_nw_flags、 由學生進村時自己領（claimed）。… | MAIL_AWARD_TITLE、MAIL_BUG_TITLE、planMigration | teacher/nw.js、teacher/ids.js、teacher/bug-calc.js | teacher/tab-bugs.js、teacher/tab-settings.js | t1 |
| `teacher/nw.js` | 20 | 從遊戲本體的資料檔拿東西的唯一入口。教師頁各分頁都從這裡 import， 不要在教師頁重寫一份（班級短碼、暱稱、活動範本、獎勵種類都要跟學生端一模一樣）。 | BUG_COINS、BUG_REWARD_MAX、CARD_CSS、EQUIP_LEFT、EQUIP_RIGHT、EVENT_DEFAULTS、EVENT_TEMPLATES、FASTEST_FLOOR…（共 79） | nw-data.js、nw-events.js、nw-rankboard.js、nw-notice.js、nw-access.js、pixel.js…（共 7） | teacher/data.js、teacher/gifts.js、teacher/migrate.js、teacher/pc.js、teacher/tab-bugs.js…（共 14） | — |
| `teacher/pc.js` | 141 | 人物卡：老師在學生清單點名字跳出的視覺化卡片（像遊戲裡點好友）。 畫法跟學生背包左邊的人物卡共用（nw-card.js），老師看到的角色、武器、稱號徽章跟學生自己看到的一樣。 這支只負責畫與切換；寄信、隱藏暱稱、名字沒問題這些會寫資料的動作由 tab-students.js 傳進來（act）， 這裡不直接碰資料庫。 | openPersonCard | teacher/nw.js、teacher/util.js、teacher/gifts.js | teacher/tab-students.js | t4 |
| `teacher/rank-levels.js` | 27 | 為什麼有這個檔：教師頁榮譽碑的 HR／戰力分頁（即時查 mg_scores，不用按「更新榜單」）， 拆出來是因為 tab-rank.js 是舊大檔、行數只能減不能增。 | createLevels | svc/level-board.js、teacher/fb.js、teacher/util.js | teacher/tab-rank.js | nw16 |
| `teacher/tab-bugs.js` | 381 | 🐛 回報與抓蟲榜（SPEC §6.2、§7.4）。 回報（mg_nw_flags 裡 type == 'bug'）：待審核／已確認／不採用／重複，四區。status 存 'pending'\|'approved'\|'rejected'\|'dup'。… | default | teacher/fb.js、svc/paths.js、teacher/data.js、teacher/nw.js、teacher/bug-calc.js、teacher/export-bugs.js…（共 9） | teacher/tabs.js | t2、t3、t7 |
| `teacher/tab-events.js` | 484 | 🎪 活動（SPEC §4.4）：列表（排程中／進行中／已結束）、新增（選類型→範本預填→預覽→送出）、 開始後鎖欄位、提早結束／延長、刪除、再開一次、進行中的參加人數／各班達標率／前 10 名、ranking 發獎。 mg_events/{ID} 的欄位寫在 nw-events.js 檔頭，學生端怎麼算也看那裡。… | default | teacher/fb.js、svc/paths.js、teacher/data.js、teacher/nw.js、teacher/gifts.js、teacher/gift-ui.js…（共 8） | teacher/tabs.js | t2 |
| `teacher/tab-feedback.js` | 69 | 💬 回饋（SPEC §6.1）：測試魔物的回饋（mg_nw_flags 裡 type == 'feedback'）。 跟回報（bug）完全分開：回報要審核、有分數，回饋只是看、標已讀。 欄位：t 時間、cls／seat／name 學生、mk／mon 魔物、rate 評價（好玩／普通／太難）、text 內容；… | default | teacher/fb.js、svc/paths.js、teacher/data.js、teacher/nw.js、teacher/util.js | teacher/tabs.js | t2 |
| `teacher/tab-mail.js` | 230 | ✉ 信箱（SPEC §3.3）：寄信（三種收件人、禮物列、預約、有效期限、預覽摘要）、寄出紀錄、收回、領取狀況。 信的格式是 mg_mail/{ID}，學生端 fetchMail() 用 aud 陣列查。系統產生的信（活動、回報、頒獎）要用固定 ID， 手動寄的用自動 ID（uid('m')）。 | default | teacher/fb.js、svc/paths.js、teacher/data.js、teacher/nw.js、teacher/gifts.js、teacher/util.js | teacher/tabs.js | t1、t3、t5 |
| `teacher/tab-news.js` | 106 | 📢 公告（SPEC §5.2）：老師公告 mg_news 的新增、編輯、置頂、刪除，有預覽； 下面唯讀列出最近 3 則改版公告 NOTICES（程式裡寫，學生會看到什麼老師也看得到）。 mg_news/{ID} = { title(60 字內), body(1000 字內), pin, t }。… | default | teacher/fb.js、svc/paths.js、teacher/nw.js、teacher/util.js | teacher/tabs.js | t1 |
| `teacher/tab-overview.js` | 66 | 📊 總覽（SPEC §2.2）：數字卡、「今天要做的事」、三個捷徑。卡片點下去到對應的分頁（帶篩選）。 | default | teacher/data.js、teacher/nw.js、teacher/util.js | teacher/tabs.js | nw16 |
| `teacher/tab-rank.js` | 36 | 🏆 榮譽碑：獵人等級、戰力、主線完成、地圖探索四個榜，學生看到的就是這裡的即時榜單（不用按更新）。 資料是即時查 mg_scores（svc/level-board.js；教師頁與學生端共用），範圍只列年級與全校（班級榜學生才看得到）。 榜上的名字是登入名字；… | default | teacher/util.js、teacher/rank-levels.js | teacher/tabs.js | nw16 |
| `teacher/tab-settings.js` | 122 | ⚙ 設定（SPEC §2.2、§1.8 第 4 步）：一次搬移、班級人數覆寫、操作紀錄、回遊戲。 新世界開放方式、通關密語、序號禮物第一版還留在舊控制台（避免同一個設定兩個地方能改）。 班級人數：存在 mg_config/class_sizes = { sizes: { '五年級4班': 27, … }, t }。… | default | teacher/fb.js、svc/paths.js、teacher/data.js、teacher/nw.js、teacher/migrate.js、teacher/util.js…（共 7） | teacher/tabs.js | t1、t6 |
| `teacher/tab-students.js` | 257 | 👥 學生（SPEC §2.3）：整份 mg_scores 的表格（可篩選、排序、勾選）＋學生卡。 這一頁不直接改存檔：給東西一律寄信。寫入只有兩種：mg_bugboard（隱藏暱稱）， 與「改名字」（mg_scores 的 name／nwNick／nw.name0）。學生自己改名不用等老師，老師這裡隨時能看、能改。 | default | teacher/fb.js、svc/paths.js、teacher/data.js、teacher/nw.js、teacher/gifts.js、teacher/title-ui.js…（共 8） | teacher/tabs.js | t1、t4 |
| `teacher/tabs.js` | 17 | 分頁清單（SPEC §2.2）。要加分頁：在這裡加一筆、新增 teacher/tab-xxx.js，其他不用動。 load 用動態 import：一個分頁壞掉（語法錯誤）不會讓整個管理頁打不開。 每個分頁檔 export default async function mount(el, ctx, params)： el＝內容容器；… | TABS | teacher/tab-overview.js、teacher/tab-students.js、teacher/tab-mail.js、teacher/tab-events.js、teacher/tab-news.js、teacher/tab-feedback.js…（共 9） | teacher/main.js | t1 |
| `teacher/title-ui.js` | 81 | 🏷 頒稱號：學生卡、人物卡上的捷徑。選一個稱號詞條 → 寫一封信寄給他（學生到信箱領，領了就解鎖）。 信件用固定 ID `title_{詞條id}_{學生docId}`：同一個稱號對同一個學生只會有一封，重按、兩位老師同時按都不會寄兩次。 不直接改學生存檔（老師頁一律用寄信給東西，學生端領取時才寫進存檔，雙分頁、離線都不會壞）。 | awardTitle、titleMail、titleMailId、titleState | teacher/fb.js、svc/paths.js、teacher/data.js、teacher/nw.js、teacher/util.js、teacher/gifts.js | teacher/tab-students.js | t5 |
| `teacher/util.js` | 142 | 教師頁共用小工具：跳出視窗、提示、操作紀錄、數量防呆、信件預覽。 各分頁直接 import 這支，不用透過 ctx。 | $、$$、ask、bigItems、classLabel、confirmBig、errText、esc…（共 23） | teacher/fb.js、svc/paths.js、teacher/gifts.js、teacher/nw.js | teacher/gift-ui.js、teacher/main.js、teacher/pc.js、teacher/rank-levels.js、teacher/tab-bugs.js…（共 14） | t3 |

## 根目錄轉接檔（舊檔名）

> 只做 re-export，讓舊 import 路徑與快取裡的舊檔不壞（R6）；新程式不要 import 這些

| 檔 | 行 | 說明（檔頭） | 對外 export | import | 被誰用 | 測試 |
|---|---|---|---|---|---|---|
| `newworld.js` | 2 | 轉接檔：控制器搬到 app/nw.js，畫面在 screens/（R6 舊檔名保留） | initNewWorld | app/nw.js | app/nw-bridge.js | nw1、nw2、nw4、nw5、nw7、nw8…（共 25） |
| `nw-academy.js` | 2 | 轉接檔：搬到 screens/（R6 舊檔名保留） | * | screens/academy.js | — | nw4 |
| `nw-access.js` | 9 | （缺說明） | DEFAULT_CODE_HASH、cleanCode、sha256Hex | — | oldworld/admin-pw.js、oldworld/admin.js、screens/access.js、screens/gift.js、teacher/nw.js | nw4、nw5 |
| `nw-battle.js` | 2 | 轉接檔：搬到 screens/（R6 舊檔名保留） | * | screens/battle.js | — | nw2、nw14、nw15、nw19、nw20、nw21…（共 8） |
| `nw-board-rot.js` | 3 | 轉接檔：委託板純函式已搬到 core/board/rot.js。 | BOARD、Eof、afterRun、allDone、band、boardView、cands、ctxOf…（共 26） | core/board/rot.js | — | nw24、nw25、nw26、nw27、nw35 |
| `nw-board.js` | 2 | 轉接檔：搬到 screens/（R6 舊檔名保留） | * | screens/board.js | — | nw25、nw27 |
| `nw-card.js` | 2 | （缺說明） | * | — | teacher/nw.js | nw12、nw23、nw31、t4 |
| `nw-data.js` | 48 | 轉接檔（舊 import 路徑與名字一個都不變，R6：快取裡的舊 newworld.js 可能還在 import）。 資料表在 data/、config/，函式在 core/（工作包 D，依領域分檔）；新程式請直接從那邊 import。 | ATTACKS_OPEN、ATTACKS_V2、ATTACK_DMG、ATTACK_FROM、BAL、BIGMAP、BOARD、BOARD_ROT…（共 209） | config/flags.js、data/monsters.js、data/balance.js、data/bigmap.js、core/board/rot.js、data/rewards.js…（共 45） | teacher/gifts.js、teacher/nw.js | nw1、nw7、nw12、nw13、nw14、nw15…（共 17）；unit:_export-compare、save-snapshots |
| `nw-elite.js` | 3 | 轉接檔：菁英魔物的純函式已搬到 core/combat/elite.js。 | eliteAfter、eliteAm、eliteArmor、eliteBase、eliteCard、eliteDay、eliteHm、eliteRoll…（共 11） | core/combat/elite.js | — | nw35 |
| `nw-events.js` | 4 | 轉接檔：活動的純函式在 core/ranking/events.js，接 Firestore 的 createEvents 在 svc/events-io.js。 | BOARD_SIZE、CACHE_MS、EV_TYPES、GRACE_MS、KEEP_MS、METRIC_NAME、METRIC_UNIT、RANK_METRICS…（共 36） | core/ranking/events.js、svc/events-io.js | teacher/nw.js | nw8、nw9、nw11、nw36、nw42 |
| `nw-forge.js` | 2 | 轉接檔：搬到 screens/（R6 舊檔名保留） | * | screens/forge.js | — | nw12、nw28、nw32、nw36、nw42 |
| `nw-notice.js` | 2 | 轉接檔：搬到 screens/（R6 舊檔名保留） | * | screens/notice.js | teacher/nw.js | nw4、nw5、nw9、nw11 |
| `nw-preview.js` | 2 | 轉接檔：搬到 screens/（R6 舊檔名保留） | * | screens/preview.js | app/nw-bridge.js | nw |
| `nw-rank.js` | 2 | 轉接檔：搬到 screens/（R6 舊檔名保留） | * | screens/rank.js | — | nw1、nw17 |
| `nw-rankboard.js` | 2 | （缺說明） | * | — | teacher/nw.js | nw11、nw17 |
| `nw-shop.js` | 2 | 轉接檔：搬到 screens/（R6 舊檔名保留） | * | screens/shop.js | — | nw26、nw28、nw32 |
| `nw-side.js` | 3 | 轉接檔：支線與每週任務的純函式已搬到 core/progress/side.js。 | applyQuestReward、checkSide、greenChoices、leastGreen、moveGreen、sideEvent、sideNeedsZone、sideProg…（共 13） | core/progress/side.js | — | nw34 |
| `nw-ui.js` | 2 | （缺說明） | * | — | teacher/main.js | — |
| `nw-village.js` | 2 | 轉接檔：搬到 screens/（R6 舊檔名保留） | * | screens/village.js | — | nw1、nw10、nw30、nw32 |
| `pixel.js` | 2 | （缺說明） | PX | — | oldworld/lobby.js、oldworld/profile.js、oldworld/punct.js、teacher/nw.js | t4 |
