# 目標架構

## 達成狀況（2026-12-04，架構重建完成）

> 本文是**設計時**的目標，保留原文作為決策紀錄；實際結果看 [`MODULE-INDEX.md`](MODULE-INDEX.md)（自動產生）與 [`REBUILD-PLAN.md`](REBUILD-PLAN.md)。以下是跟原目標不同或尚未完成的地方。

| 項目 | 結果 |
|---|---|
| 分層 `config → data → core → svc → screens`、`art → data` | **達成**，`check-boundaries.mjs` 與 `dependency-scan.mjs` 擋；循環 0 |
| 單一資料來源、`data/schema/`、物品索引 `data/items.js` | **達成**；模擬器改 import `data/` |
| 旗標集中 `config/flags.js` | **達成**（`SAVE_DELKEYS` 預設開） |
| `core/` 六個領域＋`save`、`util` | **達成**，硬規則（不碰全域、不寫 `mg_`、不呼叫 `Date.now()`）要 0 |
| `svc/fb.js`、`svc/paths.js`、`svc/save.js` | **達成**：Firebase SDK 與集合名只在 `svc/`；存檔層接線由 F2 完成（見 HANDOFF 後續） |
| **偏離：多了 `oldworld/` 與 `app/`** | 原案「舊世界不拆大」改成拆（`index.html` 7,852→約 1,100 行，`oldworld/` 約 36 檔、每檔 ≤600 行）；`app/` 放啟動與新世界控制器（`main nw ctx store reward`）。理由：REBUILD-PLAN §0（沒有學生在線，先補特徵測試 `ow1 ow2` 再拆） |
| **偏離：`svc/` 比原案少** | 目前只有 `fb paths save lazy events-io`；`clock.js mail.js runs.js ranking-io.js` 沒另立（用例短，併在 `app/store.js`、各畫面） |
| **偏離：`art/` 檔名** | 依種類拆成 `core hero grid bg weapons monsters regions village icons ui card rankboard world px`，`art/px.js` 組裝 `PX`；沒有叫 `pixel.js` 的檔 |
| 畫面檔 ≤400 行 | **達成，三個例外**：`screens/battle.js`（約 790）、`screens/village.js`（約 420）、`screens/preview.js`（約 420），列在 `baseline.json` 的行數棘輪，只准減不准增 |
| 根目錄舊檔名轉接 | 保留（R6 快取）：`nw-data.js newworld.js pixel.js nw-*.js` 只 re-export；import map 戳記（ADR-004）後可在之後的版本再評估移除 |
| 型別檢查 | `npm run typecheck` 目前只涵蓋 `core/ data/ config/ svc/`；`screens/`、`oldworld/` 還沒納入 |
| Tailwind | 改為預編 `assets/app.css`（`node tools/css/build.mjs`），不再連 CDN |

下面各節維持原文，其中舊路徑（`nw-data.js`、`pixel.js`、`docs/ai/…`、`API_CONTRACTS`）是設計當時的名稱，現行位置以 `AI-CONTEXT.md` 與 `MODULE-INDEX.md` 為準。


> 原則：**照這個專案的大小設計**（約 2.2 萬行、一位老師＋AI 維護、零建置、學生正在玩）。不引入框架、不做全域管理器、不改 Firestore 欄位語意、不改遊戲數值與開放階段。

## 1. 分層取捨（老師提的六層 → 本專案採用）

| 老師提的層 | 採用？ | 本專案的形狀 | 理由 |
|---|---|---|---|
| Presentation | ✅ | `screens/`（新世界畫面）、`teacher/tab-*`、`index.html`、`art/`（`pixel.js`、`nw-ui.js`） | 已存在，只需把邏輯抽走 |
| Application | ➖ 併入 | 併進 `svc/`（存檔、信箱、場次、活動讀取）與各畫面的薄控制器 | 用例少且都很短，獨立成層只會多一層轉手 |
| Domain（13 個子域） | ✅ 但**合併成 6 個** | `core/combat`（戰鬥、菁英、Typing 判定）、`core/gear`（Weapon＋Equipment＋Inventory）、`core/progress`（Quest＋Achievement/稱號＋解鎖＋HR）、`core/economy`（商店、獎勵、信件套用）、`core/ranking`（防作弊、榮譽碑、活動計分）、`core/board`（委託板） | Character 只有外觀與 HR，併進 progress；Village 是畫面；Party／Competition 尚未實作（房間只有開房），**等真的做再建** |
| Infrastructure | ✅ | `svc/fb.js`（Firebase 轉接）、`svc/save.js`（存檔）、`svc/clock.js` | 唯一能碰 Firestore／localStorage 的地方 |
| Shared Core | ➖ 縮成 `config/` | `config/flags.js`（旗標＋測試覆寫）、`config/stages.js`、`config/firebase.js`、`config/time.js` | **不做** Event Bus、Module Registry、Logging 框架：ES module import 就是註冊表；事件用現有直接呼叫；log 用 `console.warn` 已夠 |
| Developer Infrastructure | ✅ | `tools/architecture/`（守門腳本）、既有 `browser-test`、`rules-test`、`nw-sim` | 投資報酬最高的一層 |
| （新增）Data | ✅ | `data/`：純資料表，零邏輯 | 本專案最大的痛點是資料散落與手抄 |

舊世界（`index.html`）：**不拆大**。它穩定、改動少；只抽出資料表（`WEAPONS`、`BALANCE`、`TALENTS`、`RANKS`、`VERSION_LOG`）與 Firebase 設定，邏輯原地不動。

## 2. 目錄結構（目標；舊檔名保留為轉接）

```text
index.html  teacher.html            # 進入點不改名、不改網址
config/  flags.js stages.js firebase.js time.js
data/    weapons.js gear.js monsters.js regions.js quests.js shop.js rewards.js
         village.js words.js notices.js versions.js items.js(由其他表組出的索引)
         schema/*.js                 # 每張表的欄位規格（validate-data 用）
core/    combat/ gear/ progress/ economy/ ranking/ board/ save/(normalize+migrate)
svc/     fb.js save.js clock.js mail.js runs.js ranking-io.js events-io.js
art/     pixel.js(組裝) weapons.js monsters.js regions.js village.js hero.js ui.js
screens/ village board battle forge shop bag quests notice rank academy …
teacher/ （維持現狀；nw.js 改 re-export data/ core/）
nw-data.js newworld.js nw-*.js pixel.js   # 轉接檔：export * from 新位置（至少保留兩個版本）
tools/   architecture/ browser-test/ rules-test/ nw-sim/
docs/    architecture/ ai/ …
```

為什麼保留轉接檔：Pages 的 `index.html` 與 `*.js` 分開快取（R6），發版瞬間可能「新 html＋舊 js」或反過來；舊檔名繼續 export 舊名字，混搭也不會壞。

## 3. 依賴規則（守門腳本會檢查）

| 規則 | 檢查方式 |
|---|---|
| 方向：`screens → svc → core → data → config`；`art → data`；不能反向 | `dependency-scan.mjs` |
| 無循環（含動態 `import()`） | `dependency-scan.mjs` |
| `data/` 只能 import `config/` | `check-boundaries.mjs` |
| `core/` 禁止：`window` `document` `location` `localStorage` `fetch` `'mg_` 字串、`Date.now()`（時間由參數傳入） | `check-boundaries.mjs`（正規式；例外清單寫在檔案頂） |
| `core/` 對存檔物件禁止 `delete x.y`（刪鍵陷阱） | `check-boundaries.mjs` |
| 只有 `svc/` 出現 `setDoc/getDoc/getDocs/writeBatch` 與 `'mg_` | `check-boundaries.mjs` |
| 學生端不 import `teacher/` | `dependency-scan.mjs` |
| 新檔 ≤ 400 行；舊大檔「只減不增」（棘輪：記錄目前行數，超過就失敗） | `check-boundaries.mjs` |
| 旗標只在 `config/flags.js` 讀 `window.__*__` | `check-boundaries.mjs` |

## 4. 單一資料來源

| 原則 | 做法 |
|---|---|
| 一個東西只在一張表定義一次 | 武器＝`data/weapons.js` 一筆（含 `base`、`slot`、`bp`、`art` 鍵），`STARTERS/GIFT_WEAPONS/EXTRA_WEAPONS/GEAR_DEFS` 變成由它**導出的檢視**（名字不變，給舊程式用） |
| 表用 JS 模組，不用 JSON | 無建置下 JSON 要 `fetch`（多一次請求、非同步）；JS 可寫註解、node 與瀏覽器都能直接 import（不 freeze：`t5` 會動態塞資料進表） |
| 每張表一份 schema | `data/schema/weapons.js`：欄位、型別、必填、列舉、交叉參照（例「`drops` 的材料要在 `mats` 裡」） |
| 模擬器不准手抄 | `tools/nw-sim/*` 一律 import `data/`；`curves.mjs GEAR_V2` 改 import（`nw18` 比對變成多餘但保留） |
| 演算法留在程式 | 傷害公式、排單、菁英階梯、`susCheck` 在 `core/`；只有**參數**進資料表 |

## 5. 物品資料庫（老師要求：圖、數值、類型、稀有度、取得管道、uid，可用 uid 贈送）

```mermaid
flowchart LR
  W["data/weapons.js"] --> IDX["data/items.js<br/>buildItemIndex()"]
  G["data/gear.js"] --> IDX
  M["data/monsters.js（掉落）"] --> IDX
  S["data/shop.js"] --> IDX
  R["data/rewards.js（信箱類型）"] --> IDX
  IDX --> WIKI["教師頁「📚 物品資料庫」分頁<br/>用 PX 即時畫圖、可搜尋"]
  IDX --> GIFT["教師頁「給東西」：選 uid"]
  IDX --> VAL["validate-data：uid 唯一、圖存在、管道存在"]
  IDX --> DOC["tools 產生 docs/ITEMS.md（選做）"]
```

| 欄位 | 說明 |
|---|---|
| `uid` | `種類:鍵`，例 `w:flame_dagger`、`g:cloth_hat`、`m:wolf_fang`、`bp:bp_flame_dagger`、`i:potion`、`t:exact`（稱號詞條）。**由現有鍵組出，不新增存檔欄位** |
| `kind` `name` `rarity`（`gray/green/blue/purple`） `slot` | 從原表帶出 |
| `stats` | 由 `core/gear` 的公式即時算（不重抄數字） |
| `sources` | `drop:{mk,star}` `craft:{bp}` `shop` `mail` `event` `quest:{id}`，由各表反查自動得出 |
| `art` | `PX` 的圖鍵；validate 檢查一定畫得出來 |
| `stage` | 哪一段開放才顯示（沒開放的東西教師頁可看、學生端不洩漏） |

贈送：教師頁選 uid → 轉成**現有** `mg_mail` 禮物格式（`weapon`、`gear`、`bp`、`mat`…，`REWARD` 表已支援的 type）。**不新增信件 type、不改規則**；要新增 type 必須先讓學生端認得（舊分頁收到不認得的信會整封不領，`t5` 已測）。

## 6. 旗標集中

`config/flags.js` 一個檔：`OPEN_STAGES`、`BOARD_ROT`、`SIDE_ON`、`ELITE_ON`、`LV_GATE`、`ATTACKS_OPEN`，以及唯一的 `override(name)`（只在 `localhost` 讀 `window.__NW_*__`）。`nw-data.js` 轉接 re-export 原名字，**值與預設行為完全不變**。旗標清單（名稱、預設、誰能改、對應文件段落）由腳本產生到 `docs/ai/FLAGS.md`。

## 7. 存檔：版本化與遷移層、Firebase 轉接

| 元件 | 設計 | 不變的東西 |
|---|---|---|
| `core/save/normalize.js` | 現在的 `normalizeNw` 原封搬過來 | 輸出完全相同（快照測試） |
| `core/save/migrations.js` | 有序清單 `[{id:'gear', done:o=>o.gearV===1, run:cleanGear}, {id:'unl',…}, {id:'pos',…}, {id:'quest',…}]`；`schemaLevel(o)` 由既有旗標**算出**版本 | **不新增 `nw.sv` 欄位**（要加要老師同意） |
| `svc/save.js` | `load()`（本機/雲端擇新）、`save()`、`saveNow()`；`save` 前比對「上次送出的鍵」與現在，**消失的鍵改送 `deleteField()`**（修 R1 的長期解，需老師同意才啟用，旗標預設關） | `mg_scores` 欄位名與 `merge:true` |
| `svc/fb.js` | 一個介面 `{ get, set, query, batch, now, serverTs, deleteField }`；正式實作包 Firebase SDK，測試實作包 `mock/fs.js`，模擬器實作是純記憶體 | 寫入路徑與資料完全相同（用 `window.__WRITES` 比對） |

## 8. 圖：⑦ 新增功能的標準流程、⑧ AI 接手與上下文檢索

```mermaid
flowchart TB
  A["老師提需求"] --> B["AI 讀 docs/ai/AI_CONTEXT.md（≤150 行）"]
  B --> C["查 FEATURE_GUIDE 有沒有食譜（新增武器/魔物/區域/任務/公告/發版）"]
  C --> D["寫/更新規格 docs/SPEC-*.md，老師點頭"]
  D --> E["先寫測試（資料表 schema、core 單元、必要時瀏覽器）"]
  E --> F["改 data/ → core/ → screens/（依賴方向）"]
  F --> G["跑 change-impact：列出受影響模組、測試、文件、旗標、集合"]
  G --> H["跑守門：語法、依賴、邊界、資料、相關瀏覽器測試、模擬器"]
  H --> I{"全過？"}
  I -- 否 --> F
  I -- 是 --> J["旗標預設關 → claude/ 分支 → 老師試 → 發版清單（CLAUDE.md）"]
```

```mermaid
flowchart LR
  S["新 AI 接手"] --> R1["CLAUDE.md（必守）"] --> R2["docs/ai/AI_CONTEXT.md<br/>地圖＋現況＋禁區"]
  R2 --> Q{"任務類型？"}
  Q -- 內容 --> F1["FEATURE_GUIDE 食譜 → data/*.js 一張表＋schema"]
  Q -- 邏輯 --> F2["MODULE_INDEX → 模組說明卡 → API_CONTRACTS 該模組"]
  Q -- bug --> F3["CHANGE_IMPACT 反查 → 對應測試 → 只開相關檔"]
  F1 & F2 & F3 --> V["守門腳本＋相關測試"]
```

## 9. 三個情境：上下文成本（現在 vs 目標）

| 情境 | 現在要改的檔 | 現在至少要讀 | 目標要改的檔 | 目標要讀 | 降幅 |
|---|---|---|---|---|---|
| ① 新增一把可打造武器（如炎牙刀） | `nw-data.js`（`EXTRA_WEAPONS :638`、`GEAR_DEFS :620`、魔物掉落 `:110`、外觀特例 `:18,24`）、`pixel.js`（`W.* :73-131`、手持 `:586`）、`nw-battle.js`（新機制才要）、`tools/nw-sim/curves.mjs`、`gear.mjs`、測試 `nw12/14/18`、GDD §14 | nw-data 1,372＋pixel 1,177＋battle 775＋newworld 相關段 ~300＋curves 889 ≈ **4,500 行** | `data/weapons.js` 一筆、`data/monsters.js` 掉落一筆、`art/weapons.js` 一個圖；新機制才動 `core/combat/weapons.js` | 食譜 40＋兩張表 ~300＋art ~200＋（機制 ~250） ≈ **550–800 行** | **~85%** |
| ② 修改排行榜計算（2a 進步） | `teacher/rank-calc.js`；可能 `nw-data.js`（`qBand :985`、`susCheck :988`、`RANK_MIN_ACC :981`、`FASTEST_FLOOR :1248`）；要先分清楚和活動排行 `nw-events.js`、舊世界排行 `index.html:5191-5280` 的差別；`rank-io` 200、`tab-rank` 356、`nw-rank` 265、`newworld queueRun` | ≈ **2,200 行**＋要知道有三套排行 | `core/ranking/*.js`（rank-calc＋sus＋qBand 參數） | 說明卡 30＋API 合約 40＋core/ranking ~500 ≈ **600 行** | **~70%** |
| ③ 新增一個區域（如珊瑚海岸＋魔物） | `nw-data.js`（`REGIONS :53`、`MAP_POS :63`、`MONSTERS :70`、`BIGMAP :1205`、`STD_SECS :277`、`FASTEST_FLOOR`、`ATTACKS_OPEN :121`、主線）、`nw-board-rot.js`、`nw-board.js`、`pixel.js`（`RG.* :240-256`、`bg() :1163` 的 forest 特例、魔物圖）、`nw-battle.js`（2 處 forest）、`curves.mjs`（30 處）、`board.mjs`、測試 nw24/25/27/34/35 | ≈ **6,000 行** | `data/regions.js`、`data/monsters.js`、`art/regions.js`、`art/monsters.js`；validate-data 會抓漏（沒有圖、沒有標準秒數、沒有大地圖座標） | ≈ **900 行** | **~85%** |

估法：「要讀」＝為了不改壞而必須打開的檔案行數（不是全部改動）。目標值假設第二階段 P2～P4 完成。
