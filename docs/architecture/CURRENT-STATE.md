# 現況盤點與問題清單（2026-12-02，v3.17.0，分支 `claude/gracious-pasteur-773n2t`）

> 只描述現況，不改程式。行號以這個 commit 為準（`f086e3d`）。圖在 [DEPENDENCY-GRAPH.md](DEPENDENCY-GRAPH.md)、[DATA-FLOW.md](DATA-FLOW.md)。

## 1. 檔案與大小

| 區塊 | 檔案 | 行數 | 位元組 | 說明 |
|---|---|---:|---:|---|
| 舊世界＋殼 | `index.html` | 8,549 | 467 KB | CSS 12–749、HTML 750–1700、**單一 `<script type="module">` 1701–8547（約 6,850 行、228 個頂層函式）** |
| 新世界主控 | `newworld.js` | 2,396 | 190 KB | `initNewWorld(C)`（81 行起）是**一個 2,300 行的閉包**，30+ 個閉包內可變變數 |
| 新世界資料＋邏輯 | `nw-data.js` | 1,372 | 112 KB | 資料表、旗標、存檔整理、裝備／任務／防作弊純函式、公告 `NOTICES` 全在一起；被 17 個檔 import |
| 像素美術 | `pixel.js` | 1,177 | 88 KB | `PX` 單例；武器、魔物、區域背景、村莊、角色 |
| 戰鬥 | `nw-battle.js` | 775 | 53 KB | — |
| 其他新世界畫面 | `nw-*.js` ×16 | 8–421 | — | village 420、preview 421、events 410、academy 367、forge 379、board-rot 368、board 317、rank 265、shop 190、rankboard 136、side 113、notice 106、elite 89、card 64、ui 32、access 8 |
| 教師頁 | `teacher.html`＋`teacher/*.js` ×27 | 149＋4,387 | — | 最大 `tab-events.js` 482、`rank-calc.js` 441；分頁動態 `import()`（`teacher/tabs.js`） |
| 測試 | `tools/browser-test/*.test.js` ×45 | 11,926 | — | 假 Firebase `mock/fs.js` 211、`auth.js` 41 |
| 規則測試 | `tools/rules-test/rules.test.mjs` | 388 | — | 145 條（HANDOFF） |
| 模擬器 | `tools/nw-sim/*.mjs` ×22 | 3,686 | — | 12 支 import `nw-data.js`，10 支自帶數字 |
| 文件 | `docs/*.md` ×24＋`research/` ×7 | 12,493 | — | GDD 1,809、SPEC-STAGE2 981、BALANCE-CURVES 893 |

**上下文成本**：前 5 大檔合計約 910 KB（≈ 30 萬 token），`index.html` 單檔就超過一般 AI 一次能讀的量；`newworld.js` 有 152 行、`nw-data.js` 有 57 行超過 200 字元（grep 結果被截斷、diff 難讀）。

## 2. 優點（要保留）

| 優點 | 證據 |
|---|---|
| 無建置、純 ES modules，部署＝推上 Pages | `index.html:1701`、`teacher.html:147` |
| 教師頁已經是小檔案＋動態載入，且有「唯一入口」轉接 | `teacher/tabs.js:7-15`、`teacher/nw.js:1-2` |
| 純函式多數已集中且可在 node 測 | `nw13`、`nw18` 純 node 測試；`nw-events.js`、`teacher/rank-calc.js` |
| 靜態 import 無循環 | 掃描 47 個檔：0 個循環（見 DEPENDENCY-GRAPH） |
| 測試文化強：45 支瀏覽器測試＋145 條規則測試＋模擬器 | `tools/browser-test/README.md`、`tools/rules-test/` |
| 舊存檔相容有意識地設計（一次性旗標） | `nw-data.js:496-555`（`gearV`、`unlV`、`posV`、`questV`） |
| 文件與決策紀錄完整 | `docs/HANDOFF.md`、`SPEC-*.md` 都寫了「與規格不同處」 |

## 3. 風險清單（依 嚴重度 × 機率 排序）

| # | 風險 | 嚴重 | 機率 | 證據 |
|---|---|---|---|---|
| R1 | **合併寫入刪鍵陷阱造成材料復活（疑似正式環境 bug）**：打造／強化把用完的材料 `delete nw.mats[id]`，但存檔是 `setDoc(…,{merge:true})`，雲端舊值留著；下次載入 `cloud.savedAt >= local.savedAt` 選雲端 → 材料回來 | 高 | 高 | `nw-data.js:804`、`:833`；`newworld.js:230`（merge）、`:108`（選雲端）；假 Firebase 同樣深合併 `mock/fs.js:122` |
| R2 | `mg_scores` 規則：任何登入者（含匿名）可 create/update **任何**學生文件、無欄位檢查；且全體可讀（含姓名） | 高 | 中 | `firestore-rules.txt:78-83`；學生端讀整個集合 `index.html:5218` |
| R3 | 超大檔＋閉包狀態：改一個功能要讀上千行，AI 易誤改無關區塊 | 高 | 高 | `index.html` 6,850 行 inline script；`newworld.js:81-2396` 單閉包 |
| R4 | 同一資料多處手動同步（禮物種類 3 份、裝備數值 2 份、區域資料在模擬器重抄） | 中 | 高 | 見 §5 |
| R5 | 兩分頁／兩台電腦互蓋：`nw` 整包最後寫入者贏（陣列整個換、數字覆蓋） | 中 | 中 | `newworld.js:221-239`；已緩解：信件改物件 `nw-data.js:515`、`saveNwNow` |
| R6 | Pages 快取：`index.html` 與各 `*.js` 分開快取，發版瞬間可能新舊混搭（新 import 找不到舊 export → 整頁壞） | 中 | 低-中 | 無版本參數的 `import './nw-data.js'`（`index.html:1702-1706`） |
| R7 | 存檔沒有真正的版本號：`v:1` 從未遞增，相容靠散落旗標 | 中 | 中 | `nw-data.js:465`、`:531`、`:542`、`cleanGear :903` |
| R8 | 學生頁直接載入教師程式碼 | 低-中 | 低 | `index.html:7745` `import('./teacher/rank-io.js')` |
| R9 | 舊控制台與教師頁功能重疊（序號、設定兩套 UI） | 低 | 中 | `index.html:7453-8255`、`7814 TG_LABEL` vs `teacher/tab-settings.js` |
| R10 | 文件過期造成 AI 照舊規則做事 | 中 | 中 | 見 §7 |

### 刪鍵陷阱完整清單（merge 寫入時本機 `delete` 不會傳到雲端）

| 位置 | 被刪的鍵 | 後果 |
|---|---|---|
| `nw-data.js:804`、`:833` | `nw.mats[id]` | **材料用完後重新載入又出現（可複製材料）**，需老師同意後做重現測試 |
| `newworld.js:2191` | `NW.esc[k]` | 打贏後「試試藤蔓流」提示計數不清，提示可能誤出現 |
| `newworld.js:1484` | `NW.bugLog` 舊鍵 | 雲端不會只留 20 筆，文件緩慢變大 |
| `nw-events.js:281`、`newworld.js:1109` | `NW.ev[id]` | 30 天清除只在本機，雲端一直留 |
| `nw-card.js:16` | `look.wfx` | 換武器後火焰特效可能殘留 |
| `nw-data.js:520`、`:531`、`:537` | `nick`、`pos`、`day` | 每次載入重刪，無害但白做 |

團隊已知這個陷阱（`nw-shop.js:59`、`nw-side.js:47`、`nw-elite.js:40`、`nw-data.js:539/573/1352` 都寫「歸 0 不刪鍵」），但**只靠註解，沒有守門檢查**。

## 4. 職責混雜與全域狀態

| 問題 | 證據 |
|---|---|
| `nw-data.js` 同時是資料表、旗標、存檔遷移、商業邏輯、公告；還因「放別處會循環」把常數塞進來 | `nw-data.js:1331-1333` 註解、`:1270 NOTICES`、`:496 normalizeNw`、`:800 doCraft` |
| `newworld.js` 包辦存檔、時鐘、信箱、房間、任務、結算、背包、教學 | `:221 saveNw`、`:122 clockSkew`、`:1671 claimMail`、`:2013 openRoom`、`:318 checkQuests`、`:2156 finishHunt` |
| 頁面與新世界雙向耦合：`C` 物件傳 30+ 個能力（含回呼 `onRename`、`setTitle`、`gotoLobby`） | `index.html:7475-7500`；`newworld.js` 用 `C.online` 23 次、`C.withTimeout` 20 次 |
| 測試覆寫旗標散在 5 檔，各自判斷 `location.hostname` | `nw-data.js:240,1099,1106,1336`、`nw-battle.js:68,74,459`、`newworld.js:244,2076` |
| 測試掛鉤寫到 `window` | `window.__NWV`（`newworld.js:476`）、`__NWB`（`nw-battle.js:770`）、`__NWG`（`index.html:7500`） |
| `nwMode` 語意繞：舊值 `'off'` 等於「全開」 | `index.html:4987`、`:7492` |

## 5. 重複資料來源（權威來源在哪）

| 資料 | 權威來源 | 重複／手抄處 | 建議 |
|---|---|---|---|
| 新世界武器 | `nw-data.js:27 STARTERS`、`:34 GIFT_WEAPONS`、`:638 EXTRA_WEAPONS`、`:620 GEAR_DEFS` | 同一把武器分 2～3 表；外觀特例 `nw-data.js:18,24`（`flame_dagger`）；圖 `pixel.js:73-131` | 資料化成一張表＋圖鍵 |
| 舊世界武器／數值 | `index.html:2370 WEAPONS`、`:2583 BALANCE`、`:4374 TALENTS` | 無 | 抽成 `data/` 檔，不改邏輯 |
| 裝備數值 V2 | `nw-data.js:598 GEAR_TB` 等 | `tools/nw-sim/curves.mjs GEAR_V2`（靠 `nw18` 比對同步） | 模擬器改 import |
| 區域／魔物 | `nw-data.js:53 REGIONS`、`:70 MONSTERS`、`:63 MAP_POS`、`:1205 BIGMAP`、`:1248 FASTEST_FLOOR`、`:277 STD_SECS` | `curves.mjs`（30 處 forest）、`board.mjs`、`nw-battle.js` 兩處 forest 特例、`pixel.js:240-256,1163` 背景特例 | 一個區域＝一筆資料＋一個圖鍵 |
| 信箱禮物種類 | `newworld.js:846 REWARD` | `teacher/gifts.js:1-7`（註解要求手動同步）、`index.html:1529,7814 TG_LABEL`（序號） | 抽成 `data/rewards.js`＋純函式 `applyReward` |
| 開放階段 | `nw-data.js:1098 OPEN_STAGES` | 建築 `wip`、區域 `wip`（`:57-61`）、文件 `RELEASE-STAGES.md` | 保持單一；文件由腳本核對 |
| 排行計算 | 2a：`teacher/rank-calc.js`；活動：`nw-events.js:92 applyRun`、`:143 saneScore`；舊世界：`index.html:5191-5280` | 「進步」定義兩套（rank-calc 最好 3 場平均 vs 活動 `fastMk`） | 先文件化，不合併（規則不同是設計） |
| 台灣時區 | `nw-data.js:1000 TW_OFFSET_MS` | `nw-events.js:195` 手寫 `8*3600*1000` | 共用常數 |
| Firebase 設定 | `index.html:4654` | `teacher/fb.js:13` | 一份 `config/firebase.js` |
| 版本與公告 | `index.html:2736 APP_VERSION`、`:2737 VERSION_LOG` | `CHANGELOG.md`、`nw-data.js:1270 NOTICES`、pcclass `TYPEHERO_UPDATES` | 腳本核對版本一致 |

**該資料化**：武器、裝備、魔物、區域、任務、商店、獎勵種類、建築、階段、詞條、公告、版本紀錄。
**該留在程式**：傷害公式、`susCheck`、委託板排單、菁英階梯、存檔整理（是演算法，不是內容；只把「參數」放資料表）。

## 6. 缺乏測試的核心

| 功能 | 現況 |
|---|---|
| 存檔 merge 語意（刪鍵後重新載入） | 沒有任何測試走「刪鍵→存→重新載入」 |
| 舊世界戰鬥、天賦、結算 | 只有 `seg0`（戰績分與天賦按鈕） |
| 兩台電腦（不同 localStorage）互蓋 | `nw12` 只測同機雙分頁 |
| 真 Firebase 行為 | 只有假 Firebase；規則測試要 Java，已跑過 145 條 |
| 模擬器與遊戲數字一致 | 只有 `nw18` 比對 `GEAR_V2`；區域、魔物沒比 |
| 沒有測試總指令 | `RELEASE-STAGES.md:47` 寫的 `run-tests.sh` **不存在** |

## 7. 文件與實作不一致（P0 已處理的標「已修」，2026-12-02）

| 文件 | 寫的 | 實際 | 處理 |
|---|---|---|---|
| `CLAUDE.md:20`、`RELEASE-STAGES.md:6` | `OPEN_STAGE` | 已改名 `OPEN_STAGES`（`nw-data.js:1098`） | **已修**（P0）；`SPEC-STAGE2.md:89`、`SPEC-TEACHER-ADMIN.md:22,206` 是當時規格的歷史文字，保留 |
| `tools/browser-test/README.md`（nw12 段） | 「預設 `OPEN_STAGES` 只有 `'1'`」 | 預設 `['1','2b','3s']` | **已修**（P0）；同時補上 46 支的總數、`run-tests.sh` 用法、nw19～nw36 一覽 |
| `HANDOFF-CLOUD.md:15` | 2b 沒開放 | 已開放（檔內自己加了更正橫幅） | 橫幅已足夠，未動 |
| `HANDOFF.md:111`、`HANDOFF-CLOUD.md:63` | 測試 24 個檔 | 46 個（`seg0`、`nw`～`nw36`、`t1`～`t7`；P1 新增 `nw36`） | **已修**（P0） |
| `RELEASE-STAGES.md:47` | `bash run-tests.sh` | 檔案不存在 | **已修**（P0 改成 `bash tools/run-tests.sh …`；腳本由 P1 新增） |
| `RELEASE-STAGES.md` 第 1 段檢查 | 「輸入通關密語」 | 2026-12-02 起全開 | **已修**（P0） |
| `README.md:348` | 教師密碼是 `teacher` | 仍是，但寫入已改走 email 登入（`nw6`） | 未動（要不要拿掉是老師的決定，見 OVERVIEW 決定 5） |
| `HANDOFF.md:32` | 「物品資料庫的規範還沒寫」 | 確實沒有；TARGET §5 設計 | 未動（P2 實作） |
| `tools/browser-test/nw29.test.js` 開頭註解 | 「平衡 V2 第 9 步：流派…編號 nw23」（跟 `nw23` 一字不差） | 實際測戰鬥反擊特效與停格 | **只報告**（P0／P1 不改既有測試檔）；README 已註明 |
| `docs/architecture/MODULE-INDEX.md`（第一階段草案） | `nw-data.js` ~150 個 export、17 檔 import 它等 | 200 個、18 檔；教師頁幾個直接 import | **已修**（P0 重寫成依掃描的可用版，更正清單在其 §I） |
| 缺：開發入口 | 沒有統一入口，AI 要讀 HANDOFF＋grep 大檔 | — | **已補**（P0 `docs/development/AI-CONTEXT.md`；`CLAUDE.md` 最前面指向它） |

## 8. 公開 repo 敏感資訊掃描（只列位置，不貼值）

| 項目 | 位置 | 判斷 | 需老師處理？ |
|---|---|---|---|
| Firebase web config（apiKey 等） | `index.html:4654-4659`、`teacher/fb.js:13-18` | 本來就公開，不是機密；安全靠規則 | 建議到 GCP 確認 API key 有限制網域（選做） |
| 舊控制台密碼常數 | `index.html:4671`（`README.md:348` 也寫了） | 只擋畫面；寫入要 email 登入（`nw6`） | 決定是否拿掉（低） |
| 通關密語 | `nw-access.js:1` 只有 SHA-256 雜湊 | 符合規範；無鹽，短密語可被暴力猜 | 新世界已全開，影響小 |
| 服務帳號／金鑰檔 | 無；`.gitignore` 擋 `*.key`、`service-account*.json`、`token*.json`、`.env` | git 歷史也沒有這類檔名 | 否 |
| `data-private/` | `.gitignore` 有；git 沒追蹤 | 正確 | 否 |
| `data-public/typehero-speed-20261120.json` | 315 列、隨機 id、白名單欄位 | 符合老師 11-24 同意 | 否 |
| 班級＋座號（無姓名） | `nw-data.js:1298-1301`（NOTICES 致謝）、`docs/HANDOFF.md:85-89`（回報內容對到座號）、`CHANGELOG.md:66` | 準識別資料；搭配學校情境可對到個人 | **是**（見 OVERVIEW 決定 5） |
| email | 掃描只找到測試用 `example.test` | — | 否 |
| 測試資料 | `tools/browser-test/*` 全是假姓名 | — | 否 |
