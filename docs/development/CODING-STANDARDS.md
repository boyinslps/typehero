# 程式與資料規範

> 來源：[`CLAUDE.md`](../../CLAUDE.md)、`docs/UI-ART-SPEC.md`、`docs/ANNOUNCEMENT-GUIDE.md`、`docs/architecture/ADR/`。這頁只整理「寫程式時最容易踩到」的，衝突時以 `CLAUDE.md` 為準。

## 1. 註解與命名
- **註解寫「為什麼」，不寫「做了什麼」**；沒必要的不寫。好的例子（`nw-shop.js`）：`/* 換日把每個鍵歸 0、不刪鍵：存檔是 merge 寫入，本機刪掉的鍵雲端刪不掉 */`。
- 註解與介面文字用繁體中文；識別字用英文。
- 單一檔案新檔 ≤ 400 行；舊大檔（`index.html`、`newworld.js`、`nw-data.js`、`pixel.js`）只減不增（`check-boundaries.mjs` 會警告）。

## 2. 存檔與 Firestore（最重要）
| 規則 | 為什麼 |
|---|---|
| **存檔是 `setDoc(..., { merge: true })`：不要 `delete obj[k]`，改成「歸 0」（`obj[k] = 0`）或維持鍵但清空值** | merge 寫入不會把刪除傳到雲端，下次載入選雲端（`savedAt` 相等選雲端）被刪的鍵會回來。材料用光 `delete nw.mats[id]` 就是這個 bug（`nw36` 重現）。要真的刪鍵須送 `deleteField()`，且要老師同意 |
| 陣列要整個換（縮短陣列是安全的）；物件要用歸 0 | 陣列在 merge 時整個被取代，物件才會往下合併 |
| **Firestore 不收 `undefined`** | 寫入會丟錯；用 `null`、`0`、`''` 或根本不放這個鍵 |
| **Firestore 不收「陣列裡的陣列」** | 寫入失敗。`mg_nw_runs.q` 因此是平陣列（每 4 個一題）；委託板 `board` 用物件 |
| 單文件 1 MB、`in` 查詢 ≤ 30 個值 | `nw` 整包存檔要控制大小（`gear` ≤ 60、`runQ` ≤ 5、`bugLog` ≤ 20） |
| 不改欄位語意、ID 格式、集合名 | 舊存檔、教師頁、規則都依賴；要改單獨提案＋規則測試 |
| 舊存檔相容放在 `normalizeNw`（讀取時整理）；新欄位沒有也要能讀 | 絕不跑批次腳本改正式資料 |
| 新行為用旗標包起來，預設＝舊行為；開旗標是另一次發版 | 回滾安全；`OPEN_STAGES`、`BOARD_ROT`、`SIDE_ON`、`ELITE_ON`、`LV_GATE` 不要隨手動 |
| 客戶端不可信：字元、材料、裝備都只靠客戶端 | 規則是已知取捨；防作弊靠 `susCheck`、`saneScore` 與人工 |

## 3. 模組與依賴
- 靜態 import 不可循環（現在是 0 個，`dependency-scan.mjs` 會報）。
- 教師頁只經 `teacher/nw.js` 取學生端的程式與資料（現有例外：`teacher/gifts.js`、`teacher/rank-calc.js`、`teacher/main.js`，已列入 `check-boundaries` baseline，不要再增加）。學生端不 import `teacher/`（例外：`index.html` 動態載入 `teacher/rank-io.js`）。
- 純邏輯（`nw-data.js`、`nw-board-rot.js`、`nw-side.js`、`nw-elite.js`、`teacher/rank-calc.js`…）不碰 `window`／`document`／`localStorage`、不呼叫 `Date.now()`（時間由參數傳入），這樣才能在 node 直接測。
- **新增 export 先上線一版，下一版才讓別的檔 import；不刪舊 export；不改檔名**（Pages 快取讓 `index.html` 與 `*.js` 可能新舊混搭，R6）。
- 測試掛鉤（`window.__NWG／__NWV／__NWB`、`__NW_STAGES__` 等）只在 `localhost` 生效，不要讓正式環境讀到。
- 資料一處定義：武器、魔物、區域不要在模擬器或教師頁另外手抄一份（現有手抄處見 `CURRENT-STATE.md §5`，靠測試比對）。

## 4. 介面與美術
- 美術一律像素風，用 `pixel.js` 的 `PX` 畫，不另外放圖檔；新增建築、魔物、武器照 `docs/UI-ART-SPEC.md` 的檢查表。
- 新世界新畫面用 `nw-ui.js` 的 `px-panel／px-btn／px-bar`，不要用一般網頁卡片。
- 手機 390 寬不得橫向捲動；整數倍縮放；`prefers-reduced-motion` 要關動態。
- 給學生看的字：國小四～六年級看得懂的白話；用詞表 `docs/GDD-NEWWORLD.md §2.3`（「倒下」不用「死亡」、「怕／不怕」不用「弱點／抗性」）；寫公告先讀 `docs/ANNOUNCEMENT-GUIDE.md`。

## 5. 測試與發版
- 新功能先寫測試；測試只用假姓名、假資料；新測試開 `__RULES`。
- 不為了讓測試通過去改既有測試或放寬判斷；測試錯了要單獨說明並提交。
- 發版清單看 `CLAUDE.md`；對外訊息只寫已上線的功能；通關密語、私鑰、真名座號不進 repo。
- commit 只 `git add` 自己改的檔案；繁體中文訊息；`main` 只在老師明說才推。
