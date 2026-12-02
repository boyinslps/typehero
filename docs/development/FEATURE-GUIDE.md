# 新增功能的標準流程（8 步）

> 適用：新增武器、魔物、區域、任務、商店品項、公告、活動規則、教師頁分頁等。**行為不變的整理（重構）不用走這 8 步**，但要跑同樣的測試。
> 每一步都附「這個專案的實際做法」。先讀 [`AI-CONTEXT.md`](AI-CONTEXT.md)。

| 步 | 做什麼 | 這個專案的實際做法 |
|---|---|---|
| 1 | **確認需求與禁區** | 老師要什麼？會不會動到：Firestore 欄位語意、規則、遊戲數值、`OPEN_STAGES`、學生資料？有就先停下來問老師。新世界的提交**未經老師同意不推 main**。 |
| 2 | **查有沒有現成的食譜與規格** | 看下面「食譜」表；再查 `docs/SPEC-*.md`、`GDD-NEWWORLD.md`（用詞表 §2.3）、`RELEASE-STAGES.md`（這功能屬於哪一段、有沒有開放）。規格最後一節「與規格不同處」優先。 |
| 3 | **寫（或更新）規格，老師點頭** | 新功能在 `docs/SPEC-*.md` 加一節：要做什麼、資料長什麼樣、不做什麼、驗收怎麼測。改了企畫書規格要同步 `docs/GDD-NEWWORLD.md`。 |
| 4 | **先寫測試** | 純函式用 node 測（照 `nw13`、`nw18`、`nw24` 的做法，不開瀏覽器）；畫面用 `tools/browser-test/` 的假 Firebase（複製最接近的測試改，編號接在最大的後面，現在是 `nw37`）。**新測試一律開 `window.__RULES = true`**。階段、旗標用 `window.__NW_STAGES__`、`__BOARD_ROT__` 這類只在 localhost 有效的覆寫。 |
| 5 | **改程式：資料 → 純函式 → 畫面** | 先改 `nw-data.js` 的資料表（或對應的 `nw-*.js` 純函式），再改畫面（`nw-*.js`／`newworld.js`／`teacher/tab-*.js`）。畫面用 `px-*` 元件與 `PX` 像素圖（`docs/UI-ART-SPEC.md` 檢查表）。**不要 `delete` 存檔的鍵（歸 0）；不要往 Firestore 寫 `undefined`／巢狀陣列。** 新增 export 先上線一版，下一版才讓別的檔 import。 |
| 6 | **查影響、跑測試** | `node tools/architecture/impact.mjs <改的檔…>`（或 `--git`）→ 照它列的跑 `bash tools/run-tests.sh <測試…>`；再跑 `node tools/architecture/validate-data.mjs`、`check-boundaries.mjs`；碰到數值或 `nw-data.js` 函式就跑 `bash tools/golden/check.sh`。最後**完整跑一輪** `bash tools/run-tests.sh`。 |
| 7 | **更新文件** | 規格／GDD、`docs/HANDOFF.md`（進度）、`docs/architecture/MODULE-INDEX.md`（新增模組或 export）、`tools/architecture/map.json`（新測試或新模組的對應）。有規則變更另案。 |
| 8 | **發版（只有老師說要發才做）** | 照 `CLAUDE.md`「每次發版都要做」：`APP_VERSION`＋`VERSION_LOG`、`CHANGELOG.md`、`NOTICES`（有新世界改動）、pcclass `TYPEHERO_UPDATES`、測試全過、`docs/HANDOFF.md`。公告用白話，先讀 `docs/ANNOUNCEMENT-GUIDE.md`；對外只寫**已經上線**的功能。推 main 要老師明說。 |

## 食譜：常見功能要改哪幾張表

| 功能 | 改哪裡 | 圖 | 測試 |
|---|---|---|---|
| 新增武器 | `nw-data.js`：`STARTERS`／`GIFT_WEAPONS`／`EXTRA_WEAPONS`（外觀說明）、`GEAR_DEFS`（`slot wk bp ver` 配方）、`MAT_INFO`（圖紙 `bp_*`）、`MONSTERS.*.rare`（圖紙掉落）；外觀特例看 `nw-data.js` 的 `gearLook` | `pixel.js` `PX.W.*` | `nw12 nw13 nw14 nw18 t5` ＋ `validate-data` |
| 新增魔物 | `MONSTERS`（`elem fear resist attacks drops rare spKey`）、`FASTEST_FLOOR`、`ELITE.names`、`STD_SECS`（所屬區域，5 個星級）、`BIGMAP.spots`、`REGIONS.*.mons`、必要時 `ATTACKS_OPEN`／`ATTACKS_V2` | `pixel.js` 魔物圖、`nw-battle.js` 特殊技（`spKey`） | `nw2 nw14 nw20 nw24 nw25 nw35` ＋ `validate-data` ＋ golden |
| 新增區域 | `REGIONS`、`MAP_POS`、`BIGMAP`（`sites areas spots`）、`STD_SECS`、`MONSTERS`、主線任務；`nw-battle.js` 的 `forest` 特例、`tools/nw-sim/curves.mjs`／`board.mjs` 手抄的區域 | `pixel.js` `RG.*`、`bg()` | `nw24 nw25 nw27 nw34 nw35` ＋ `validate-data` |
| 新增主線／支線任務 | `MAIN_QUESTS`／`SIDE_QUESTS`（`id ch kind stage need reward rewardText`）；獎勵種類要是 `newworld.js` `REWARD` 認得的 | — | `nw34 nw32`（有解鎖）＋ `validate-data` |
| 新增商店品項 | `SHOP`（`price day`）、`ITEM_DEFS`；購買邏輯在 `nw-shop.js`；**每日計數歸 0 不刪鍵** | 物品圖 `pixel.js` | `nw26 nw28` |
| 新增信件禮物種類 | `newworld.js` 的 `REWARD`（學生端領取）**和** `teacher/gifts.js`（教師端清單）**兩邊要同步**；`index.html` 的 `TG_LABEL`（舊控制台序號） | — | `t5 nw7`（`t5` 驗「教師清單涵蓋所有學生端 type」） |
| 新增公告／版本紀錄 | `nw-data.js` `NOTICES` 最前面加；`index.html` `APP_VERSION`＋`VERSION_LOG`；`CHANGELOG.md`；先讀 `ANNOUNCEMENT-GUIDE.md` | — | `nw9`（公告排序、跳一次） |
| 新增活動類型／規則 | `nw-events.js`（`normalizeEvent applyRun saneScore`）、`teacher/tab-events.js`、`teacher/ev-calc.js`；排行發獎要 `confirmBig` | `nw-rankboard.js` | `nw8 nw9 nw11 t2` |
| 新增教師頁分頁 | `teacher/tab-xxx.js`（`export default async function mount(el)`）＋ `teacher/tabs.js` 加一列 | `nw-ui.js` `px-*` | 新增 `t8`，並確認 `t1` 仍過 |
| 新增存檔欄位 | `nw-data.js` `defaultNw()` 加預設值、`normalizeNw()` 加型別修正（舊存檔沒有這欄也要能讀）；新欄位用「歸 0 不刪」；**要老師同意**（Firestore 欄位語意） | — | `nw13 nw36` ＋ 舊存檔相容測試 |

> 每一列的「測試」是起點，實際以 `impact.mjs` 輸出為準。
