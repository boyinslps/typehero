# AI 接手入口（打字勇者／TypeHero）

> 給 AI 與新接手的人：先讀這頁（約 2 分鐘），再依任務只開需要的檔。更新日期 2026-12-02（v3.17.0，架構重建 P0）。

## 1. 專案一句話
國小中文打字遊戲：舊世界（個人戰績、排行、天賦）＋新世界（獵人村：委託板、戰鬥、鐵匠鋪、商店、任務、活動），學生用瀏覽器玩，老師用教師頁管理；一位老師＋AI 維護，正式環境是 GitHub Pages＋Firebase，**學生正在玩**。

## 2. 技術堆疊
- 零建置純 ES modules，推上 GitHub Pages 就是部署（[ADR-001](../architecture/ADR/ADR-001-no-build-es-modules.md)）；沒有打包、沒有框架、沒有 TypeScript。
- Firebase 11.0.1 由 CDN 載入（Auth 匿名登入＋Firestore，專案 `school-4c9bf`）；Tailwind 由 CDN 載入。雲端開發環境連不到 CDN，測試用假 Firebase。
- 美術全部用 `pixel.js` 的 `PX` 畫像素，沒有圖檔。

## 3. 入口檔
| 檔 | 是什麼 |
|---|---|
| `index.html` | 學生端殼＋舊世界全部＋登入＋Firebase 初始化，**6,850 行 inline module**（用 `grep -n` 找函式，不要整個讀） |
| `newworld.js` | 新世界主控，`initNewWorld(C)` 是約 2,300 行的閉包；`C` 在 `index.html` 的 `wireEvents()` 組出來 |
| `nw-data.js` | 資料表＋旗標＋存檔整理＋裝備／任務／防作弊純函式＋公告（200 個 export，node 可直接 import） |
| `teacher.html` → `teacher/main.js` | 教師頁；`teacher/nw.js` 是教師頁取學生端程式的**唯一入口** |

## 4. 先讀哪些（依序，夠用就停）
1. 本頁 → 2. [`CLAUDE.md`](../../CLAUDE.md)（發版清單、文字與美術規範，必守）→ 3. [`architecture/OVERVIEW.md`](../architecture/OVERVIEW.md)（結論與風險）
4. 依任務：改程式前看 [`architecture/MODULE-INDEX.md`](../architecture/MODULE-INDEX.md)；碰存檔或 Firestore 前必讀 [`architecture/FIREBASE-DATA.md`](../architecture/FIREBASE-DATA.md)
5. 做功能照 [`FEATURE-GUIDE.md`](FEATURE-GUIDE.md)；改完照 [`CHANGE-IMPACT.md`](CHANGE-IMPACT.md) 查影響、[`TESTING-GUIDE.md`](TESTING-GUIDE.md) 跑測試
6. 進度與歷史：[`../HANDOFF.md`](../HANDOFF.md)；雲端只讀 GitHub：[`../HANDOFF-CLOUD.md`](../HANDOFF-CLOUD.md)

## 5. 模組索引與契約位置
- 每個檔的職責、export、依賴、被誰用、資料、測試、文件：[`architecture/MODULE-INDEX.md`](../architecture/MODULE-INDEX.md)（依賴與 export 由 `tools/architecture/dependency-scan.mjs` 掃出）。
- Firestore 集合、欄位、誰能寫、規則強度：[`architecture/FIREBASE-DATA.md`](../architecture/FIREBASE-DATA.md)；規則本體 `firestore-rules.txt`＋`tools/rules-test/`。
- 存檔 `nw` 欄位：`nw-data.js` 的 `defaultNw()`；讀取時整理：`normalizeNw()`；資料流圖：[`architecture/DATA-FLOW.md`](../architecture/DATA-FLOW.md)。
- 新世界與頁面的介面：`index.html` 的 `wireEvents()` 傳給 `initNewWorld` 的 `C` 物件；教師頁與學生端的介面：`teacher/nw.js`。
- 規格：`docs/SPEC-*.md`（每份最後寫「與規格不同處」，以那段為準）；企畫 `docs/GDD-NEWWORLD.md`；UI 與美術 `docs/UI-ART-SPEC.md`；階段開放 `docs/RELEASE-STAGES.md`。

## 6. 開發規範（完整版 [`CODING-STANDARDS.md`](CODING-STANDARDS.md)）
- 註解寫「為什麼」；給學生看的字用國小生看得懂的白話（用詞表 `GDD-NEWWORLD.md §2.3`）；美術只用 `PX`；新畫面用 `nw-ui.js` 的 `px-panel／px-btn／px-bar`。
- **存檔是 merge 寫入：不要 `delete` 存檔裡的鍵，用「歸 0」；Firestore 不收 `undefined`、不收陣列裡的陣列。**
- 新增 export 先上線一版，下一版才讓別的檔 import（Pages 快取 R6）；不刪舊 export。
- 數值用 `tools/nw-sim/` 模擬，不憑感覺調。每次發版的步驟看 `CLAUDE.md`「每次發版都要做」。

## 7. 測試方式（完整版 [`TESTING-GUIDE.md`](TESTING-GUIDE.md)）
```bash
bash tools/run-tests.sh                  # 46 支瀏覽器測試＋145 條規則測試，輸出表格，失敗 exit 1
bash tools/run-tests.sh nw12 t1          # 只跑指定的
node tools/architecture/impact.mjs nw-shop.js   # 改了這個檔，該跑哪幾支？
bash tools/golden/check.sh               # 模擬器黃金輸出（改了數值或 nw-data.js 函式後跑）
```
- 全跑約 25～30 分鐘；跑的時候不要改檔案（測試直接讀工作目錄）。**結尾有「FAIL 0」不代表有失敗**，那是通過時的總結行。
- `seg0` 看有沒有 `no page errors`；`nw4` 偶發逾時，單獨重跑過即可。

## 8. 安全限制（違反會出事）
- **main 只在老師明說「推」才推**；平常只推 `claude/…` 分支。未經同意不要把新世界相關提交推上 main。
- **不改 Firestore 欄位語意、ID 格式、規則**；一定要改就單獨提案（含規則測試），老師自己貼規則。絕不清除、重建、批次改寫正式資料。
- **不放個資**：學生姓名座號、通關密語、私鑰都不能進 repo；測試只用假姓名；可對回個人的資料放 `data-private/`（git 忽略）。
- 不改遊戲數值、開放階段（`OPEN_STAGES`）、教師流程，除非老師要求；對外訊息（公告、`TYPEHERO_UPDATES`）只寫已上線的功能。

## 9. 已知問題（2026-12-02）
| 問題 | 狀態 |
|---|---|
| **材料刪鍵會復活**：打造／強化用光材料 `delete nw.mats[id]`（`nw-data.js:804,833`），merge 存檔不會刪雲端的鍵，重新載入材料又回來。同類：`NW.esc`、`NW.ev`、`NW.bugLog` | 已用 `nw36` 特徵測試重現（斷言目前行為，名稱帶 `KNOWN-ISSUE`）；等老師決定後單獨熱修（H），修好要把 `nw36` 的斷言反過來 |
| `mg_scores` 規則：任何登入者可寫任何學生存檔、全體可讀姓名 | 已知取捨，另案評估（會牽動「換電腦接著玩」） |
| 超大檔：`index.html` 6,850 行、`newworld.js` 單一閉包 | 靠 `MODULE-INDEX` 與 `grep`；P4 才拆 |
| `nw29.test.js` 開頭註解誤抄 `nw23`；`nw4` 偶發逾時 | 只記錄，沒改測試 |
| 手抄資料：禮物種類（`newworld.js` `REWARD` ↔ `teacher/gifts.js`）、`curves.mjs` 的 `GEAR_V2` | 靠 `t5`、`nw18` 比對 |
| 兩分頁／兩台電腦整包互蓋；`mg_scores` 無真正版本號 | 已知，P5 處理 |

## 10. 常見任務對應檔案（完整 8 步流程見 [`FEATURE-GUIDE.md`](FEATURE-GUIDE.md)）
**新增武器**
- 資料：`nw-data.js` 的 `STARTERS`／`GIFT_WEAPONS`／`EXTRA_WEAPONS`（外觀、說明）＋`GEAR_DEFS`（打造配方、圖紙 `bp_*` 要在 `MAT_INFO`）＋掉落圖紙在 `MONSTERS.*.rare`。
- 畫：`pixel.js` 的 `PX.W.*`（像素圖）；戰鬥特殊行為在 `nw-battle.js`（只有「用法跟別把不同」才要改）。
- 教師頁禮物清單由資料表自動長出來（`t5` 會驗）。測試：`nw12 nw13 nw14 nw18 t5`；跑 `node tools/architecture/validate-data.mjs`。
**改排行榜**（先分清是哪一套）
- 2a 榮譽碑（進步、最快討伐）：`teacher/rank-calc.js`（純函式）＋`teacher/rank-io.js`＋`nw-rank.js`；測試 `nw16 nw17`。
- 活動排行：`nw-events.js` 的 `applyRun／saneScore`＋`teacher/ev-calc.js`；測試 `nw8 nw9 nw11 t2`。舊世界戰績排行：`index.html` 的 `openRankBoard`／`renderRankBoard`（約 5200–5280 行）；測試 `seg0`。
**新增區域**
- `nw-data.js`：`REGIONS`、`MAP_POS`、`MONSTERS`、`BIGMAP`（`sites／areas／spots`）、`STD_SECS`（每隻 5 個星級秒數）、`FASTEST_FLOOR`、`ATTACKS_OPEN`、`ELITE.names`、主線任務。
- `pixel.js` 的 `RG.*` 區域背景與魔物圖；`nw-battle.js` 兩處 `forest` 特例；`tools/nw-sim/curves.mjs`、`board.mjs` 有手抄的區域資料。
- 測試 `nw24 nw25 nw27 nw34 nw35`；`validate-data.mjs` 會抓漏標準秒數與大地圖座標；最後確認 `OPEN_STAGES` 沒被動到。
