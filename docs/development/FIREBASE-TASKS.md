# 榮譽碑即時化：Firebase 與後續任務清單（2026-12）

分支 `ccr-4dd3b17d-a3bzuf` 已把榮譽碑改成即時查 `mg_scores`（HR、戰力、主線完成、地圖探索；班級／年級／全校），
委託板「紀錄保持人」改查 `nw.fastMk`，並拆掉進步／最快／神準榜、待審核、「更新榜單」、舊控制台背景更新。
這份文件是**要在 Firebase 主控台做的事**，加上**給本地 AI 的任務提示詞**。

---

## A. 要老師在 Firebase 主控台做的（程式不能代做）

### A1. 建 8 個複合索引（上線前必做，不然班級榜、年級榜顯示「讀不到」）
主控台 → Firestore Database → 索引 → 複合 → 新增索引。集合 ID 填 `mg_scores`，查詢範圍選「集合」。

| # | 欄位 1 | 欄位 2 | 用在 |
|---|---|---|---|
| 1 | `nwGrade` 升冪 | `nwHr` 降冪 | 年級 獵人等級 |
| 2 | `nwGrade` 升冪 | `nwPw` 降冪 | 年級 戰力 |
| 3 | `nwGrade` 升冪 | `nwMain` 降冪 | 年級 主線完成 |
| 4 | `nwGrade` 升冪 | `nwExp` 降冪 | 年級 地圖探索 |
| 5 | `nwCls` 升冪 | `nwHr` 降冪 | 班級 獵人等級 |
| 6 | `nwCls` 升冪 | `nwPw` 降冪 | 班級 戰力 |
| 7 | `nwCls` 升冪 | `nwMain` 降冪 | 班級 主線完成 |
| 8 | `nwCls` 升冪 | `nwExp` 降冪 | 班級 地圖探索 |

- 懶人法：部署後用學生帳號打開榮譽碑，切到班級／年級各分頁，瀏覽器 console（或教師頁榮譽碑的紅字）會出現
  `The query requires an index. You can create it here: https://console.firebase.google.com/...`，點連結一鍵建好。
- 全校榜（單欄位 `nwHr`／`nwPw`／`nwMain`／`nwExp`）與委託板紀錄保持人（`nw.fastMk.<魔物>:<星級>`）用**單欄位索引**，Firestore 自動建，不用管。
- 索引建置要幾分鐘（資料多更久），狀態變成「已啟用」才有用。

### A2. 規則（`firestore-rules.txt`）
- 榮譽碑即時榜**不需要改規則**：`mg_scores` 本來就是登入的人都能讀；`mg_bugboard` 的 `in` 查詢（讀 `hideNick`）本來就在用。
- 只有下面 B 的「停止每場送 `mg_nw_runs`」若連規則一起瘦身（見 B3），才需要貼新規則。**貼規則前先複製舊規則存檔。**

### A3. 舊資料（可不處理；要清再清）
| 路徑 | 現況 | 建議 |
|---|---|---|
| `mg_nw_board/{4,5,6}` | 已沒有程式讀寫 | 確認新版上線穩定後可刪 |
| `mg_nw_board_private/{4,5,6}` | 已沒有程式讀寫，內含全年級真名與累積狀態 | 同上，可刪（個資，建議早點刪） |
| `mg_nw_flags` 中 `type == 'run'` 的文件 | 待審核流程拆了，沒人看 | 可刪；`bug`／`feedback`／`namechg` 不要動 |
| `mg_nw_runs/*` | 已沒有程式讀它；只剩平衡校準（`tools/nw-sim`）可能用 | **先不要刪**，校準資料收完（或 B 做完）再決定 |

### A4. 同學要再存檔一次才會上榜
新欄位 `nwGrade`／`nwHr`／`nwPw`／`nwMain`／`nwExp` 是存檔時才寫的，沒更新過的同學要等下次存檔（打一場、領東西都算）。
上線後前幾天榜會比較空，這是正常的。

---

## B. `mg_nw_runs`（狩獵每場紀錄）影響評估與建議

### 影響評估
- **現在沒有任何程式讀 `mg_nw_runs`。** 原本唯一的讀者是教師頁榮譽碑（進步／最快／神準榜、待審核），已經拆除。
- 教師端的「場次」＝已不存在；教師頁沒有任何畫面依賴它。
- 還在用它的只有：離線的平衡校準（`tools/nw-sim/calib.mjs`、`gear.mjs` 的註解，要等 V2 遙測資料）。
- 學生端**每場**都寫一筆（含 `q` 最多 480 個數字、V2 遙測欄位）＋可疑時再多寫一筆 `mg_nw_flags`（`type:'run'`），
  失敗時還塞在存檔的 `nw.runQ`（最多 5 筆）一起送，**白白佔寫入與流量**。
- 破紀錄判斷靠 `nw.fastMk`（存檔本身），不靠 `mg_nw_runs`。

### 建議（老師的決定：只在「破紀錄」時送那一場）
- 只有 `screens/hunt-rec.js` 的 `recordReward` 發出破紀錄獎勵（`pay > 0`）那一場，才組裝並寫一筆 `mg_nw_runs`（當作破紀錄的證據，`ts` 仍是伺服器時間）。
- 其他場次不寫、不排隊（`nw.runQ` 不再累積）、不寫 `mg_nw_flags` 的 `type:'run'`。
- 代價（要先讓老師知道）：V2 平衡校準用的每場遙測（`frac`／`flow`／`guards`／`vines`／`dodgeReal`／`idle`／`react`）以後只有破紀錄的場次才有，
  樣本會少很多、而且偏向「打得好的人」。若之後還要校準，可另外加「抽樣」（例如每人每天最多 1 場），這次先不做。

---

## C. 給本地 AI 的任務提示詞

> 把下面整段貼給本地 AI。它會讀 repo、改程式、跑測試，**不要讓它推 main**，推送前先問老師。

```text
你在 boyinslps/typehero 倉庫工作，分支 ccr-4dd3b17d-a3bzuf（已經有榮譽碑即時化的提交）。
先讀 CLAUDE.md、docs/development/AI-CONTEXT.md、docs/development/WORKFLOW.md、docs/development/FIREBASE-TASKS.md（本文件）。
規則：只測改到的節點（impact.mjs 的「跑法（平常）」＋ npm run check）；版本號只加最後一碼；不要推 main；
不要改 Firestore 欄位語意與 ID 格式；改 firestore-rules.txt 前先把「實際 diff」貼給老師、取得同意；不要把個資放進 repo。

任務一：停止每場送 mg_nw_runs，只在「破紀錄」時送那一場
1. 現況：screens/hunt.js 約 123 行每場呼叫 X.queueRun(res, sum)；screens/runs.js 組 run 文件、排進 nw.runQ，flushRuns 逐筆寫
   mg_nw_runs，可疑時再寫 mg_nw_flags（type 'run'）。mg_nw_runs 目前沒有任何程式讀取（教師頁榮譽碑的場次/待審核已拆）。
2. 目標：只有 screens/hunt-rec.js recordReward 真的發出破紀錄獎勵（pay > 0）的那一場，才呼叫 queueRun 並 flushRuns；
   其他場次不寫、不入 runQ。不要再寫 mg_nw_flags 的 type 'run'（runs.js 的 flag 那段整個拿掉）。
3. 注意順序：hunt.js 目前在 afterHunt 裡先 queueRun、再 recordReward（約 30 行）；請把 queueRun 的呼叫移到 recordReward 確定發獎之後，
   且 res／sum 要同一份。舊存檔裡殘留的 nw.runQ 要能照舊補寫完（不要直接丟掉，最多 5 筆）。
4. 保留 V2 遙測欄位（v2On 開時照舊帶），只是只有破紀錄的場次才有。
5. 測試：以下用「每場都有 mg_nw_runs」為前提的測試要改成「只有破紀錄才有」：nw15、nw19、nw21、nw23、nw29、nw37
   （用 grep -l "mg_nw_runs" tools/browser-test/*.js 找；nw35 看一下）；另外跑 tools/unit 的 hunt-rec 與 writes-baseline
   （node tools/browser-test/writes-baseline.mjs 重錄基準，差異應該只是少了每場的 mg_nw_runs 寫入）。
   新增測試：沒破紀錄的場次 mg_nw_runs 是 0 筆、runQ 是空的；破紀錄的那一場有 1 筆、ts 是伺服器時間、沒有 mg_nw_flags run。
6. 跑：node tools/architecture/impact.mjs --git 印出的「跑法（平常）」，挑重點（超過 10 支請照 WORKFLOW §4 人工挑）＋ npm run check。

任務二（要老師同意才做）：規則瘦身
- firestore-rules.txt 的 mg_nw_flags create 白名單裡 'run' 與欄位 runId／why 已不再被學生端使用，可以移除；
  mg_nw_runs 的 create 規則保留（破紀錄仍會寫）。先把 diff 貼給老師，等老師說好再改，並同步 tools/rules-test/rules.test.mjs 與 tools/browser-test/mock/fs.js。
- 注意舊版分頁還開著的學生可能還會寫 type 'run'：規則改完之後那些寫入會被擋（permission-denied），runs.js 對 permission-denied 本來就當成「已寫」，不會卡住。

任務三：檢查榮譽碑即時榜上線後的 Firebase 索引
- 見 docs/development/FIREBASE-TASKS.md 的 A1。程式端不用改；請在本機（有假 Firebase）確認 svc/level-board.js 的查詢條件與表內 8 個索引一致
  （where nwGrade|nwCls ==、where 欄位 >0 與 <=上限、orderBy 欄位 desc），若查詢條件改了要同步更新這份文件。

任務四：發版（老師說可以才做）
- config/version.js 的 APP_VERSION 加最後一碼；data/versions.js 的 VERSION_LOG 最前面加一筆（寫法照 docs/ANNOUNCEMENT-GUIDE.md，白話、國小生看得懂）；
  CHANGELOG.md 同步；data/notices.js 需不需要新公告問老師；pcclass 的 games/index.html 的 TYPEHERO_UPDATES 加一則（20 字內，只寫已上線功能，例如「榮譽碑多了主線和探索榜！」）。
- npm run release:stamp、npm run release:check。
- 同步文件：docs/SPEC-STAGE2.md、docs/HANDOFF.md、docs/GDD-NEWWORLD.md 裡榮譽碑舊設計（老師手動更新榜單、進步／最快／神準榜、待審核）改成即時榜。

完成後回報：改了哪些檔、哪些測試通過／失敗（原樣貼輸出）、哪些沒做。
```

---

## D. 對照：這次程式端已改的重點（給接手的人）

| 項目 | 位置 |
|---|---|
| 排序欄位（存檔時多寫） | `app/store.js`（extra）、`svc/save.js`（deps.extra）、`core/ranking/rank-lv.js`（`levelStats`、`gradeOf`） |
| 即時榜查詢 | `svc/level-board.js`（`readLevelBoard`，範圍 class／grade／school） |
| 學生端榮譽碑 | `screens/rank.js`（四個分頁×三個範圍，快取 1 分鐘） |
| 教師頁榮譽碑 | `teacher/tab-rank.js`、`teacher/rank-levels.js` |
| 委託板紀錄保持人／破紀錄獎勵 | `svc/fast-records.js`、`screens/board-rec.js`、`screens/hunt-rec.js`（查 `nw.fastMk`，先取全校最快 30 人再留同年級） |
| 已刪除 | `teacher/rank-io.js`、`teacher/rank-calc.js`、`core/ranking/rank-calc.js`、`core/ranking/rank-run.js` |
| 座號是字串 | 存檔的 `seat` 是登入時輸入的字串，查詢端一律 `Number(x.seat)` |

---

## E. 用憑證（指令列）建索引，不用在主控台一個一個點

可以。repo 已放 `firestore.indexes.json`（上面 8 個索引）、`firebase.json`（**只**指向索引檔，沒有 rules，所以 deploy 不會動到規則）、`.firebaserc`（專案 `school-4c9bf`）。
**憑證檔絕對不要進 repo**（`.gitignore` 已擋 `service-account*.json`、`credentials.json`、`token*.json`；金鑰檔放 repo 外面，例如 `~/secrets/`）。

兩種登入方式擇一：
1. **個人登入（最簡單）**：`npx firebase-tools login`（瀏覽器登入有權限的 Google 帳號）→ `npx firebase-tools deploy --only firestore:indexes --project school-4c9bf`
2. **服務帳戶金鑰（無人值守）**：主控台 → 專案設定 → 服務帳戶 → 產生新的私密金鑰（JSON）。服務帳戶要有「Cloud Datastore 索引管理員」（roles/datastore.indexAdmin）或「Firebase Admin」。
   `export GOOGLE_APPLICATION_CREDENTIALS=/絕對路徑/不在repo裡/key.json` → `npx firebase-tools deploy --only firestore:indexes --project school-4c9bf`
   用完把金鑰刪掉或在主控台停用。

另一條路（gcloud，等價）：`gcloud firestore indexes composite create --project=school-4c9bf --collection-group=mg_scores --query-scope=COLLECTION --field-config=field-path=nwGrade,order=ascending --field-config=field-path=nwHr,order=descending`（8 個各跑一次）。

注意：`deploy --only firestore:indexes` 若主控台已有別的索引、但檔案裡沒有，會問你要不要刪掉（預設不刪，不要加 `--force`）。

### 給本地 AI 的提示詞（建索引）
```text
在 boyinslps/typehero 倉庫，分支 ccr-4dd3b17d-a3bzuf。任務：把 Firestore 複合索引部署到專案 school-4c9bf。
規則：絕對不要把任何憑證／金鑰／token 放進 repo、commit 或貼到對話；金鑰路徑只用環境變數 GOOGLE_APPLICATION_CREDENTIALS（檔案在 repo 外面）。
不要加 --force、不要刪主控台上現有的索引；不要 deploy rules（只 deploy firestore:indexes）；不要推 main。
步驟：
1. 讀 docs/development/FIREBASE-TASKS.md 的 A1 與 E，確認 firestore.indexes.json 的 8 個索引與 svc/level-board.js 的查詢條件一致
   （where nwGrade|nwCls ==、where 欄位 >0 與 <=上限、orderBy 欄位 desc）。不一致就先停下來回報。
2. 問老師用哪種登入（個人登入或服務帳戶金鑰路徑）。拿到後執行：
   npx firebase-tools deploy --only firestore:indexes --project school-4c9bf
   若出現「要不要刪除未列在檔案裡的索引」一律回答 No。
3. 用 npx firebase-tools firestore:indexes --project school-4c9bf 列出線上索引，確認 8 個都在、狀態是 READY（建置中就等，每分鐘看一次，最多 15 分鐘）。
4. 驗證：打開教師頁榮譽碑（teacher.html）切年級榜，或學生端榮譽碑切班級／年級，不再出現「讀不到／需要索引」。
5. 完成後提醒老師：刪除或停用服務帳戶金鑰；回報 8 個索引的最終狀態（原樣貼輸出）。
```
