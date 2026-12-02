# 漸進式遷移計畫、安全守則、AI 協作系統與守門設計

> 第二階段才動手；本文件只設計。每階段：**行為不變、測試先行、可獨立上線、可單獨回滾**。不改遊戲數值、平衡、開放階段、規則、UI 規範、教師流程。

## 1. 階段總表

| 階段 | 範圍 | 受影響功能 | 學生端風險 | 估工 | 回復點 tag |
|---|---|---|---|---|---|
| **P0 文件與索引** | `docs/architecture/`（本次）、`docs/ai/AI_CONTEXT.md`、修正 CURRENT-STATE §7 的過期文件、各檔頂端加「模組說明卡」註解 | 無（只有註解與文件） | 零 | 0.5–1 天 | `arch-p0` |
| **P1 測試基準與守門** | 測試總指令 `tools/browser-test/run-all.mjs`（可選子集、複製到暫存目錄跑，不寫工作目錄）；特徵測試：存檔快照往返（20 種存檔 → `normalizeNw` → JSON 快照）、刪鍵陷阱重現測試（預期失敗，標 `KNOWN`）、純函式黃金輸出（gearStats、strikeDamage、susCheck、board-rot、quest 獎勵）；守門腳本**只報告不擋** | 無 | 零（不出貨） | 2–3 天 | `arch-p1` |
| **P2 資料表單一來源** | 建 `data/`、`config/`；`nw-data.js` 改 re-export；模擬器改 import；`teacher/gifts.js` 讀 `data/rewards.js`；`data/items.js` 物品索引；validate-data 改成**會擋** | 全部讀資料表的畫面 | 低（數值以快照驗證；舊名字不變） | 3–5 天 | `arch-p2` |
| **P3 純邏輯 core** | `nw-data.js` 的函式、`nw-board-rot`、`nw-side`、`nw-elite`、`nw-events` 純函式、`teacher/rank-calc` → `core/*`；`newworld.js` 的 `applyReward`、`finishHunt` 計算部分抽成純函式 | 結算、打造、任務、活動、排行 | 中（用黃金輸出與 nw12–nw35 守住） | 5–8 天 | `arch-p3` |
| **P4 畫面與模組介面** | `newworld.js` 閉包拆成 `screens/*`（每個畫面拿明確的 `ctx`）；`pixel.js` 依種類拆；`C` 物件寫成文件化合約 | 新世界所有畫面 | 中（瀏覽器測試全跑＋截圖比對） | 5–8 天 | `arch-p4` |
| **P5 存檔層** | `svc/save.js`、`core/save/migrations.js`（版本由旗標算出、不加欄位）；刪鍵修正放旗標 `SAVE_DELKEYS` 預設關 | 存檔、雙分頁 | **高**（要老師在真 Firebase 走一遍） | 3–5 天 | `arch-p5` |
| **P6 Firebase 轉接** | `svc/fb.js`、`svc/paths.js`；搬呼叫點；學生頁改用 `svc/ranking-io` | 所有讀寫 | 中-高（`__WRITES` 前後比對） | 4–6 天 | `arch-p6` |
| **H 熱修（獨立於架構）** | 材料刪鍵（R1）：先寫重現測試→老師確認→改成「歸 0 不刪」或送 `deleteField()` | 鐵匠鋪 | 低（小改動） | 0.5 天 | `hotfix-mats` |

建議順序：P0 → P1 →（H，老師同意就插隊）→ P2 → P3 → P4 → P5 → P6。P0～P2 都不改執行行為；**存檔與 Firebase 最後動**。

## 2. 每階段驗收條件（全部要過）

| 項目 | 標準 |
|---|---|
| 既有瀏覽器測試 | 45 支全過（`seg0` 看最後一行 `no page errors`；`nw4` 已知偶發逾時→單獨重跑過即可，記錄次數） |
| 規則測試 | 145 條全過（有 Java 的環境）；規則檔**未修改**（`git diff --stat firestore-rules.txt` 為空） |
| 存檔快照往返 | 20 種舊存檔 `normalizeNw` 輸出與 P1 快照逐字相同 |
| Firestore 欄位不變 | 用 `window.__WRITES` 錄下代表性流程（登入、打一場、打造、買東西、領信、回報）的寫入路徑＋鍵集合，與基準相同 |
| 模擬器 | `node tools/nw-sim/gear.mjs --n 1000 --md`、`board.mjs`、`unlock-route.mjs`、`elite.mjs` 輸出與基準相同（同種子） |
| 守門 | 依賴無循環、無新增越層、行數棘輪不增 |
| 旗標預設 | `OPEN_STAGES`、`BOARD_ROT`、`SIDE_ON`、`ELITE_ON`、`LV_GATE` 值不變（腳本比對） |

## 3. 安全與正式環境守則

| 守則 | 內容 |
|---|---|
| 分支 | 只在 `claude/…` 分支；**main 只在老師明說「推」才推**；每階段一個 tag（`arch-pN-YYYYMMDD`），上 main 時另打 `release-vX.Y.Z` |
| 回滾 | Pages 回滾＝`git revert` 該階段的合併 commit 後推 main（不 force push）；因為舊檔名轉接保留兩版，回滾不會讓已開著的分頁壞 |
| 規則與欄位 | 不改 Firestore 欄位語意、ID 格式、規則；必須改時**單獨提案**（含規則測試），老師自己貼規則、先備份 |
| 正式資料 | 絕不清除、重建、批次改寫正式資料庫；遷移只在讀取時（`normalizeNw`）做 |
| 學生資料 | `data-private/` 不進 repo；測試只用假姓名；文件不寫班級座號（現有的見決定 5） |
| 舊存檔 | 每次動到存檔相關程式都要跑「20 種舊存檔」快照與 `nw13` |
| 功能旗標 | 新行為一律旗標包起來、預設＝舊行為；開旗標是另一次發版 |
| 快取 | 不改檔名、不刪 export；新增 export 先上線一版，下一版才讓 `index.html` 用它 |
| 上線前清單 | CLAUDE.md「每次發版都要做」＋本表＋手機 390 寬＋真 Firebase 走一遍（P5、P6 必做） |
| 事故回應 | ①老師回報 → ②`git revert` 推 main（5 分鐘內）→ ③佈告欄說明（白話）→ ④重現測試 → ⑤修好走正常發版；資料若被寫壞，**只用 `normalizeNw` 讀取時修正**，不跑批次腳本 |

## 4. 明確不做

- 不換框架、不引入打包工具、不上 TypeScript 編譯（見 ADR-001）。
- 不做 Event Bus、Module Registry、全域 Store、Logging 框架。
- 不拆舊世界 `index.html` 的遊戲邏輯（只抽資料表與 Firebase 設定）。
- 不合併三套排行算法（規則不同是設計）；只文件化。
- 不改數值、平衡、開放階段、UI 規範、教師流程、Firestore 規則。
- 不建 Party／Competition 模組（功能未做）。
- 不做 CI 自動部署（推 main 仍是人工）。

## 5. AI 協作系統設計（先設計，不建立）

| 文件 | 內容大綱 | 產生方式 |
|---|---|---|
| `docs/ai/AI_CONTEXT.md`（≤150 行） | ①一段話專案介紹 ②必守規則（摘 CLAUDE.md）③目錄地圖（一層一行）④現在開放什麼（由 `config/flags.js` 產生）⑤禁區（main、規則、數值、學生資料）⑥要查什麼去哪（指向下面四份） | 手寫骨架＋腳本填 ④ |
| `MODULE_INDEX.md` | 每模組一列：職責、API、依賴、被誰用、資料、測試、文件（本次 [MODULE-INDEX.md](MODULE-INDEX.md) 是手寫草案） | `module-index.mjs` 讀各檔頂端說明卡＋import 掃描 |
| `API_CONTRACTS.md` | 每個 `core/`、`svc/` 模組的 export：簽名、輸入輸出、是否純函式、會不會改參數（例 `doCraft(nw,…)` 會改 `nw`） | 腳本讀 export＋JSDoc 一行說明 |
| `CHANGE_IMPACT.md` | 給定改動檔案 → 反向依賴、要跑的測試、相關文件、碰到的旗標與 Firestore 集合 | `change-impact.mjs <files…>`（git diff 名單輸入），**按需產生不入庫** |
| `FEATURE_GUIDE.md` | 食譜：新增武器／防具／魔物／區域／主線任務／支線／商店品項／信件禮物類型／公告／發版；每份列「改哪幾張表、要畫哪個圖、跑哪些測試、更新哪份文件」 | 手寫；食譜步驟由 validate-data 的錯誤訊息反向驗證 |

模組說明卡（每檔開頭 ≤10 行註解）：
```js
/* @module core/gear  —  裝備數值、打造、強化（純函式）
   @owns   nw.gear nw.eq nw.mats nw.forge      @reads data/gear data/weapons
   @flags  v2On                                  @fs     無
   @tests  nw12 nw13 nw14 nw18                   @docs   SPEC-STAGE2 §3、SPEC-BALANCE-V2 §9
   @why    鐵匠鋪與戰鬥共用同一套數字，模擬器也 import 這裡 */
```

「最少上下文改對一個功能」：AI_CONTEXT（150）→ FEATURE_GUIDE 一份食譜（40）→ 模組卡（10）→ 只開被點名的檔（各 ≤400）→ `change-impact` 告訴它跑哪些測試。

## 6. 自動化守門設計（`tools/architecture/`，node 內建模組即可）

| 檢查 | 腳本 | 做什麼 | 階段 |
|---|---|---|---|
| JS 語法 | `syntax-check.mjs` | 每個 `*.js` `node --check`；`index.html` 抽出 inline module 到暫存目錄再檢查 | P1 |
| 依賴與循環 | `dependency-scan.mjs` | 掃 `import`/`import()`，輸出圖（mermaid）、循環、越層、學生端 import `teacher/` | P1 報告、P2 起擋 |
| 邊界 | `check-boundaries.mjs` | `core/` 禁用字（window/document/location/localStorage/`'mg_`/`Date.now`/`delete x.y`）、只有 `svc/` 呼叫 Firestore、旗標只在 `config/flags.js` 讀 window、行數棘輪 | 同上 |
| 資料格式 | `validate-data.mjs` | 各表 schema、交叉參照（掉落材料存在、任務目標存在、區域有圖有座標有標準秒數、uid 唯一、`stage` 合法） | P2 |
| 文件同步 | `docs-sync.mjs` | `APP_VERSION`＝`VERSION_LOG[0]`＝CHANGELOG 首筆；`NOTICES` 日期遞減；文件提到的旗標／檔名真的存在（抓 `OPEN_STAGE` 這類過期名字）；學生文字禁用詞（GDD §2.3：死亡、弱點、抗性…）grep | P1 |
| 模擬器一致 | `sim-parity.mjs` | `tools/nw-sim/` 不得出現手寫的魔物數值表（偵測 `coo:` 等鍵＋數字），必須 import `data/` | P2 |
| 既有瀏覽器測試 | `run-all.mjs` | 複製 repo 到暫存目錄、起伺服器、跑全部或子集、彙總結果 | P1 |
| Firebase 模擬 | `tools/rules-test` | 145 條；有 Java 才跑 | 每次改規則 |
| 平衡模擬 | `nw-sim` | 固定種子輸出對照 | P2 起 |

無法自動化、要人工：像素風與 `px-*` 外觀（看截圖）、白話程度（禁用詞之外）、pcclass `TYPEHERO_UPDATES`（另一個 repo）、真 Firebase 走一遍、手機真機、對外訊息只寫已上線功能。
