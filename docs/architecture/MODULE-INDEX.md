# 模組索引（草案，依現有檔案）

> 給 AI 的「先查這裡再開檔」表。欄位：職責｜對外 API（主要 export）｜依賴｜被誰用｜主要資料｜測試｜文件。
> 之後由 `tools/architecture/module-index.mjs`（設計見 [MIGRATION-PLAN.md §5](MIGRATION-PLAN.md)）從各檔開頭的「模組說明卡」自動產生；手寫版只是起點。
> 「目標」欄＝在 [TARGET-ARCHITECTURE.md](TARGET-ARCHITECTURE.md) 的去處。

## A. 學生端：殼與舊世界

| 模組 | 職責 | 對外 API | 依賴 | 被誰用 | 資料 | 測試 | 文件 | 目標 |
|---|---|---|---|---|---|---|---|---|
| `index.html` | 舊世界全部、登入、Firebase 初始化、舊控制台、新世界橋接 | 無（inline module）；`initNewWorld(C)` 的 `C` 物件 `:7475` | pixel、newworld、nw-preview、nw-access、nw-data(`stageOpen`)、Firebase CDN、`teacher/rank-io`(動態) | 使用者 | `mg_scores` 頂層、`mg_config`、`mg_round`、`mg_gift_used`、題庫 `assets/banks` | seg0、nw3、nw3b、nw6、nw2 | META-GROWTH、BALANCE | 保留殼；只抽出資料表與 Firebase 設定 |

## B. 新世界（根目錄 `nw-*.js`）

| 模組 | 職責 | 對外 API | 依賴 | 被誰用 | 測試 | 文件 | 目標 |
|---|---|---|---|---|---|---|---|
| `newworld.js` | 新世界主控：載入/存檔、時鐘、信箱、房間、任務、結算、背包、教學、畫面切換 | `initNewWorld(C)` | 19 個 nw 模組 | index.html | 幾乎全部 nw* | GDD、HANDOFF | 拆成 `svc/save`、`svc/mail`、`svc/runs`、`core/reward`、`screens/*`；`initNewWorld` 留作組裝點 |
| `nw-data.js` | 資料表＋旗標＋存檔整理＋裝備/任務/防作弊純函式＋公告 | ~150 個 export：`MONSTERS REGIONS STARTERS GIFT_WEAPONS EXTRA_WEAPONS GEAR_DEFS MAIN_QUESTS SIDE_QUESTS SHOP VILLAGE NOTICES OPEN_STAGES stageOpen normalizeNw gearStats doCraft doUpgrade susCheck qBand…` | 無 | 17 檔＋12 支模擬器 | nw12–nw35、t1–t5 | GDD、SPEC-* | 拆成 `data/*`、`config/flags`、`core/*`；本檔留作**轉接（re-export）** |
| `nw-battle.js` | 戰鬥迴圈、出題、攻擊型態、裝備加成、畫面 | `startBattle` | nw-data | newworld | nw14、nw18–23、nw29、nw35 | SPEC-BALANCE-V2 | 純計算抽 `core/combat`，畫面留著 |
| `nw-village.js` | 村莊地圖、走路、碰撞、小地圖 | `mountVillage` | nw-data | newworld | nw10、nw30 | UI-ART-SPEC §4 | 不拆 |
| `nw-board.js` | 委託板畫面、大地圖定位 | `mountBoard` | nw-data | newworld | nw25、nw27 | SPEC-BOARD-ROTATION | 不拆 |
| `nw-board-rot.js` | 委託板排單純函式 | `afterRun refillAll postGoal normalizeBoard pHat band…` | nw-data | newworld、elite、side、sim board.mjs | nw24、nw27 | SPEC-BOARD-ROTATION | 搬 `core/board` |
| `nw-forge.js` | 鐵匠鋪畫面 | `openForge sortGear matSources bpSources …Tab` | nw-data、nw-card | newworld、shop | nw12、nw28、nw32 | SPEC-STAGE2 | 不拆 |
| `nw-shop.js` | 商店畫面＋每日上限 | `openShop shopList shopBuy shopLeft` | nw-data、forge、card | newworld | nw26、nw28 | SPEC-SHOP-BOARD2 | 每日上限邏輯搬 `core/economy` |
| `nw-side.js` | 支線、每週任務、獎勵共用 | `sideRoll weeklyList applyQuestReward greenChoices…` | nw-data、board-rot | newworld | nw34 | SPEC-QUESTS-ELITE | 搬 `core/progress` |
| `nw-elite.js` | 菁英魔物實力估計與階梯 | `eliteRoll eliteStrength eliteHm eliteAm eliteDay…` | nw-data、board-rot | newworld | nw35 | SPEC-QUESTS-ELITE §4 | 搬 `core/combat` |
| `nw-events.js` | 活動規則純函式＋活動讀取 | `normalizeEvent applyRun saneScore composeBoard createEvents(C,h)` | nw-data | newworld、notice、teacher/nw | nw8、nw9、nw11 | SPEC-TEACHER-ADMIN | 純函式→`core/events`；`createEvents` 讀取→`svc/` |
| `nw-notice.js` | 佈告欄三分頁、抓蟲榜讀取 | `createNotice(C,h) normalizeNews sortNews bugCmp` | nw-data、events | newworld、teacher/nw | nw9 | — | 讀取→`svc/` |
| `nw-rank.js` | 2a 榮譽碑學生端（未開放） | `loadBoard cleanBoard meKey gradeOfClass…` | nw-data、rankboard、pixel | newworld | nw16、nw17 | SPEC-STAGE2 §2 | 不拆 |
| `nw-rankboard.js` | 通用排行榜 HTML 模板 | `rankBoardHtml` | pixel | rank、newworld、teacher/nw | nw11 | — | `art/` 或 `screens/shared` |
| `nw-academy.js` | 教學大樓課程 | `openAcademy tour` | 無 | newworld | nw4 | — | 不拆 |
| `nw-card.js` | 人物卡、裝備格 HTML（學生背包與教師頁共用） | `heroOf equipSlotHtml CARD_CSS…` | nw-data | forge、shop、newworld、teacher/nw | nw23、t4 | — | `screens/shared` |
| `nw-preview.js` | 預告＋提名投票 | `initNwPreview` | pixel、nw-data | index.html | nw | — | 不拆（將來可移除） |
| `nw-access.js` | 通關密語雜湊 | `DEFAULT_CODE_HASH sha256Hex cleanCode` | 無 | index、newworld、teacher/nw | nw4、nw5 | — | `config/` |
| `nw-ui.js` | `px-*` 元件 CSS | `UI_CSS injectUi` | 無 | newworld、teacher/main | — | UI-ART-SPEC §3 | `art/` |
| `pixel.js` | 像素畫：武器、魔物、區域背景、村莊、角色 | `PX`（`W.*` 武器、`RG.*` 區域、`bg()`…） | 無 | newworld、preview、rank、rankboard、teacher/nw | nw10、t4 截圖 | UI-ART-SPEC | 依種類拆 `art/weapons.js`、`art/monsters.js`、`art/regions.js`、`art/village.js`；`PX` 留作組裝 |

## C. 教師頁（`teacher/`，已接近目標形狀）

| 模組 | 職責 | 依賴 | 測試 | 目標 |
|---|---|---|---|---|
| `main.js`、`tabs.js` | 登入、路由、9 個分頁動態載入 | fb、nw-ui、util | t1 | 不動 |
| `fb.js` | Firebase 初始化（第 2 份設定） | CDN | 全部 t* | 設定改讀 `config/firebase.js` |
| `nw.js` | **唯一入口**：re-export 學生端資料與函式 | nw-data、events、notice、rankboard、access、pixel、card | — | 改 re-export `data/`、`core/` |
| `data.js`、`util.js`、`ids.js` | 讀取快取、共用工具、ID 規則 | fb、nw、rank-io | t1–t3 | 不動 |
| `rank-calc.js` | 2a 彙總純函式 | nw-data | nw16、nw17 | 搬 `core/ranking`（學生端也要用） |
| `rank-io.js` | 2a 讀寫 | rank-calc | nw16 | 搬 `svc/ranking`（解除學生頁載教師碼） |
| `bug-calc.js`、`ev-calc.js`、`export-*.js` | 純計算與匯出 | — | t2、t6、t7 | 不動 |
| `gifts.js`、`gift-ui.js`、`title-ui.js`、`pc.js` | 禮物清單（手抄學生端 REWARD）、頒稱號、人物卡 | nw、util | t4、t5 | `gifts.js` 改讀 `data/rewards.js` |
| `tab-*.js` ×9 | 各分頁畫面 | fb、data、nw、util | t1–t7、nw16 | 不動 |
| `migrate.js` | 一次搬移 | nw、ids | t1 | 不動 |

## D. 工具

| 模組 | 職責 | 備註 |
|---|---|---|
| `tools/browser-test/` | 45 支 Playwright 測試＋假 Firebase（`mock/fs.js` 211 行支援 where/orderBy/batch/merge/規則簡化版 `__RULES`） | 沒有總指令；`nw29` 開頭註解與 `nw23` 相同（疑似複製未改） |
| `tools/rules-test/` | 145 條規則測試（需 Java） | — |
| `tools/nw-sim/` | 22 支模擬器；12 支 import `nw-data.js`、10 支自帶數字 | `curves.mjs GEAR_V2` 手抄，靠 `nw18` 比對 |
| `tools/*.py`、`balance-sim.mjs`、`tier-sim.mjs` | 舊世界美術產生、舊平衡 | 不動 |
