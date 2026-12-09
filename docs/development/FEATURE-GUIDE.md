# 新增功能的標準流程（8 步）

> 適用：新增武器、魔物、區域、任務、商店品項、公告、活動規則、教師頁分頁等。**行為不變的整理（重構）不用走這 8 步**，但要跑同樣的測試。
> 每一步都附「這個專案的實際做法」。先讀 [`AI-CONTEXT.md`](AI-CONTEXT.md)。

| 步 | 做什麼 | 這個專案的實際做法 |
|---|---|---|
| 1 | **確認需求與禁區** | 老師要什麼？會不會動到：Firestore 欄位語意、規則、遊戲數值、`OPEN_STAGES`、學生資料？有就先停下來問老師。新世界的提交**未經老師同意不推 main**。 |
| 2 | **查有沒有現成的食譜與規格** | 看下面「食譜」表；再查 `docs/SPEC-*.md`、`GDD-NEWWORLD.md`（用詞表 §2.3）、`RELEASE-STAGES.md`（這功能屬於哪一段、有沒有開放）。規格最後一節「與規格不同處」優先。 |
| 3 | **寫（或更新）規格，老師點頭** | 新功能在 `docs/SPEC-*.md` 加一節：要做什麼、資料長什麼樣、不做什麼、驗收怎麼測。改了企畫書規格要同步 `docs/GDD-NEWWORLD.md`。 |
| 4 | **先寫測試** | 純函式用 node 測（照 `nw13`、`nw18`、`nw24` 的做法，不開瀏覽器）；畫面用 `tools/browser-test/` 的假 Firebase（複製最接近的測試改，編號接在最大的後面，現在是 `nw41`）。**新測試一律開 `window.__RULES = true`**。階段、旗標用 `window.__NW_STAGES__`、`__BOARD_ROT__` 這類只在 localhost 有效的覆寫。 |
| 5 | **改程式：資料 → 純函式 → 畫面** | 先改 `data/*.js` 的資料表，再改 `core/` 純函式（有新機制才要），最後改畫面（`screens/*.js`、`teacher/tab-*.js`）；存檔與 Firestore 只經 `svc/`。畫面用 `px-*` 元件與 `PX` 像素圖（`docs/UI-ART-SPEC.md` 檢查表）。**不要 `delete` 存檔的鍵（歸 0）；不要往 Firestore 寫 `undefined`／巢狀陣列。** 新增 export 先上線一版，下一版才讓別的檔 import。 |
| 6 | **查影響、跑測試** | `node tools/architecture/impact.mjs <改的檔…>`（或 `--git`）→ 照它列的跑 `bash tools/run-tests.sh <測試…>`；再跑 `npm run check`（含 validate-data、邊界、單元測試）；碰到數值或 `data/`、`core/` 就跑 `bash tools/golden/check.sh`。最後**完整跑一輪** `bash tools/run-tests.sh`。 |
| 7 | **更新文件** | 規格／GDD、`docs/HANDOFF.md`（進度）、`npm run docs:index`（重產模組索引，並在新檔檔頭寫一句「為什麼有這個檔」）、`tools/architecture/map.json`（新測試或新模組的對應）。有規則變更另案。 |
| 8 | **發版（只有老師說要發才做）** | 照 `CLAUDE.md`「每次發版都要做」：`config/version.js` 的 `APP_VERSION`＋`data/versions.js` 的 `VERSION_LOG`、`CHANGELOG.md`、`NOTICES`（有新世界改動）、pcclass `TYPEHERO_UPDATES`、測試全過、`docs/HANDOFF.md`。公告用白話，先讀 `docs/ANNOUNCEMENT-GUIDE.md`；對外只寫**已經上線**的功能。推 main 要老師明說。 |

## 食譜：常見功能要改哪幾個檔

> 路徑都是新分層（舊檔名 `nw-data.js`、`pixel.js` 等只是轉接檔，不要改它們）。表一律在 `data/`，圖在 `art/`，機制在 `core/`。每項做完都跑 `node tools/architecture/validate-data.mjs`（`npm run check` 也會跑）。

| 功能 | 改哪些表（`data/`） | 圖（`art/`） | 機制（`core/`、`screens/`，有新機制才改） | 測試 |
|---|---|---|---|---|
| 新增武器 | `data/weapons.js`（`STARTERS`／`GIFT_WEAPONS`／`EXTRA_WEAPONS`；**非初心武器一定要寫 `base`＝屬於哪一種武器類型**（`staff／bow／dagger／crossbow`），圖鑑照類型分組、validate-data 會擋。老師 2026-12-09）、`data/gear.js`（`GEAR_DEFS` 配方：`slot wk bp ver`）、`data/mats.js`（圖紙 `bp_*` 進 `MAT_INFO`）、`data/monsters.js`（`rare` 圖紙掉落） | `art/weapons.js`（`W.*`） | 外觀特例 `core/gear/look.js`（`gearLook`）；用法跟別把不同才改 `screens/battle.js` | `nw12 nw13 nw14 nw18 t5`、`npm run unit`、golden |
| 新增裝備（頭盔／盔甲／護手／護腳） | `data/gear.js`（`GEAR_DEFS`、`CLOTH_BPS`）、`data/mats.js`、`data/monsters.js`（掉落） | `art/hero.js`、`art/icons.js`（看現有裝備畫在哪） | `core/gear/stats.js`（算數字）、`core/gear/forge.js`（打造強化） | `nw12 nw13 nw18 nw28 nw32`、單元 `core-gear`、golden |
| 新增魔物 | `data/monsters.js`（`MONSTERS`：`elem fear resist attacks drops rare spKey`、`ATTACKS_V2`）、`data/std-secs.js`（`STD_SECS` 5 個星級、`FASTEST_FLOOR`）、`data/side.js`（菁英名）、`data/bigmap.js`（`spots`）、`data/regions.js`（`REGIONS.*.mons`） | `art/monsters.js`（`M.*`） | 特殊技看 `core/combat/monsters.js`（`spKeyOf`）與 `screens/battle.js` | `nw2 nw14 nw20 nw24 nw25 nw35`、單元 `core-combat`、golden |
| 新增區域 | `data/regions.js`（`REGIONS`、`MAP_POS`）、`data/bigmap.js`（`sites areas spots`）、`data/std-secs.js`、`data/monsters.js`、`data/quests.js`（主線）；`config/flags.js` 的 `ATTACKS_OPEN` 要不要開 | `art/regions.js`（`RG.*`）、`art/bg.js` | `screens/battle.js` 的 `forest` 特例（背景）；`tools/nw-sim/curves.mjs`、`board.mjs` | `nw24 nw25 nw27 nw34 nw35`、單元 `core-board`、golden；**不要動 `OPEN_STAGES`** |
| 新增主線任務 | `data/quests.js`（`MAIN_QUEST_ROWS`：`id ch stage need reward rewardText`；章名 `CHAPTERS`） | — | 要讀存檔的判斷寫在 `core/progress/quests.js` 的 `MAIN_FN`（以 id 對上）；獎勵種類要是 `app/reward.js` 的 `REWARD` 認得的 | `nw34 nw32`、單元 `core-progress` |
| 新增支線／每週任務 | `data/side.js`（`SIDE_QUEST_ROWS`、`SIDE_WEEKLY_ROWS`、`SIDE_KINDS`） | — | 判斷函式在 `core/progress/side.js`（`SIDE_FN`／`WEEKLY_FN`） | `nw34 nw35`、單元 `core-progress` |
| 新增商店品項 | `data/shop.js`（`SHOP` 的 `price day`、`ITEM_DEFS`） | 物品圖 `art/icons.js`（`pixel` 鍵） | 購買在 `screens/shop.js`（`shopBuy`）；每日計數歸 0，不刪鍵 | `nw26 nw28 nw32`、單元 `items` |
| 新增信件禮物種類 | `data/rewards.js`（`GIFT_KINDS` 文字與數量範圍，**單一來源**） | — | `app/reward.js` 的 `REWARD`（學生端領取）**和** `teacher/gifts.js` 的 `GIFT_FN`（教師端清單）兩邊要同步；`oldworld/admin.js` 的 `TG_LABEL`（舊控制台序號） | `t5 nw7`（`t5` 驗教師清單涵蓋學生端所有 type）、`nw18` |
| 新增打字題目 | `assets/banks/*.json`（遊戲抽題）**和** `oldworld/banks.js`（後備）逐題一樣、加在最後面；規則看 `assets/banks/README.txt`（共用池無標點、普通／精良 2 字、史詩 3～4 字、傳奇 5～14 字），字數分布照原比例 | — | — | `node tools/banks/verify.mjs --readings`（同步、注音數、重複，並列出多讀音的字給人工核對）、`npm run check`；golden 會因為模擬器讀真實題長而變，菁英勝率用 `elite.mjs --n 150` 比新舊，差 ±5% 內是雜訊 |
| 新增公告 | `data/notices.js`（`NOTICES` 最前面加）；先讀 `ANNOUNCEMENT-GUIDE.md` | — | — | `nw9`（公告排序、跳一次）、`npm run release:check` |
| 發版 | `config/version.js`（`APP_VERSION`）、`data/versions.js`（`VERSION_LOG` 最前面加）、`CHANGELOG.md`、`data/notices.js`（有新世界改動）、pcclass `TYPEHERO_UPDATES` | — | `npm run release:stamp` 蓋 importmap 戳記 | `npm run release:check`、完整 `bash tools/run-tests.sh`；推 main 要老師明說 |
| 新增活動類型／規則 | `data/events.js` | `art/rankboard.js` | `svc/events-io.js`、`core/ranking/`（`applyRun saneScore`）、`teacher/tab-events.js`、`teacher/ev-calc.js` | `nw8 nw9 nw11 t2`、單元 `core-ranking` |
| 新增教師頁分頁 | — | `art/ui.js`（`px-*`） | `teacher/tab-<名>.js`（`export default async function mount(el)`）＋ `teacher/tabs.js` 加一列 | 新增 `t8`，並確認 `t1` 仍過 |
| 新增存檔欄位 | — | — | `core/save/normalize.js`（`defaultNw` 加預設、`normalizeNw` 補型別，舊存檔沒有這欄也要能讀）、必要時 `core/save/migrations.js`；歸 0 不刪；**要老師同意**（Firestore 欄位語意） | `nw13 nw36`、單元 `core-save` `save-snapshots`、`writes-baseline --check` |

> 「測試」是起點，實際以 `impact.mjs` 輸出為準。模組職責與 export 查 [`../architecture/MODULE-INDEX.md`](../architecture/MODULE-INDEX.md)。
