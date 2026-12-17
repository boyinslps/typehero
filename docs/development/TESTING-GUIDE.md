# 測試指南

> 對象：改完程式要確認沒壞的人（含 AI）。細節在 [`tools/browser-test/README.md`](../../tools/browser-test/README.md)（每支測試在測什麼）與 [`tools/rules-test/README.md`](../../tools/rules-test/README.md)。

## 1. 有哪幾種測試
| 種類 | 在哪 | 數量 | 需要 |
|---|---|---|---|
| 瀏覽器測試（假 Firebase） | `tools/browser-test/*.test.js`（`seg0 nw*`、`t1`～`t7`、舊世界特徵測試 `ow1 ow2`） | 53 支 | Playwright（`NODE_PATH=$(npm root -g)`）、靜態伺服器（`TH_PORT`，預設 8765） |
| 單元測試（純 node） | `tools/unit/*.test.mjs`（`core-*`、`save`、`save-snapshots`、`items`、`nw13 nw18 nw24`） | 17 檔，`npm run unit` | 只要 node；存檔快照在 `tools/unit/__snap__/`，刻意改邏輯才 `UPDATE_SNAP=1` 更新 |
| 型別檢查 | `npm run typecheck`（`tsc --checkJs`，範圍見 `tools/tsconfig.json`：`core/ data/ config/ svc/`）；`npm run check` 已含 | — | `npm install`（只有開發端要） |
| 規則測試 | `tools/rules-test/rules.test.mjs` | 145 條 | Java 11+、`cd tools/rules-test && npm install` |
| 存檔往返／刪鍵特徵測試 | `tools/browser-test/nw36.test.js` | 36 項 | 同瀏覽器測試 |
| Firestore 寫入基準 | `node tools/browser-test/writes-baseline.mjs --check`（基準在 `tools/browser-test/__writes__/`） | 多個代表流程 | Playwright；動了 `svc/`、存檔、畫面寫入後跑 |
| 模擬器黃金輸出 | `tools/golden/check.sh` | 5 組 | 只要 node |
| 架構守門 | `tools/architecture/`：`syntax-check validate-data check-boundaries dependency-scan roadmap-check`；`npm run check` 一次跑完（含單元測試與發版戳記提醒） | — | 只要 node |

## 2. 跑法
**跑哪幾支**：只測改到的節點，全套只在老師要求時跑；挑法與這台 Windows 的已知狀況見 [`WORKFLOW.md`](WORKFLOW.md) §4。
```bash
npm run check                           # 平常開發先跑：守門＋型別檢查＋單元測試（數十秒）
npm run unit                            # 只跑單元測試
npm run typecheck                       # 只跑型別檢查（check 已含）
TH_PORT=8801 bash tools/run-tests.sh nw12   # 多個工作區同時跑時換埠
bash tools/run-tests.sh                 # 全部瀏覽器測試＋規則測試
bash tools/run-tests.sh nw12 nw14 t5    # 只跑指定的
bash tools/run-tests.sh --list          # 列出名稱（含 rules、golden、arch）
bash tools/run-tests.sh --no-rules      # 不跑規則測試
bash tools/run-tests.sh --golden --arch # 另外跑黃金輸出比對、架構守門報告
bash tools/run-tests.sh --retry 1       # 失敗的自動重跑 N 次（nw4 預設就重跑 1 次，表格備註會標「重跑」）
```
- 它會自己啟動 8765 伺服器（已經有在跑就沿用，結束只關自己起的）；每支測試的完整輸出在 `/tmp/typehero-test-logs/<名稱>.log`（可用 `TH_LOGS` 改），截圖放 `TH_OUT`（預設 `/tmp`）。
- 輸出一張表（名稱／結果／PASS 行數／真正的 FAIL 行數／秒數／備註）和一行總結；**任何失敗退出碼 1**；沒有 Java 時規則測試標 `SKIP`（不算失敗）。
- 沒給參數＝全部瀏覽器測試＋規則測試；只給 `rules`＝只跑規則測試。
手動跑單支：
```bash
cd /path/to/typehero && python3 -m http.server 8765 &              # 靜態伺服器（測試走 localhost:8765）
NODE_PATH=$(npm root -g) node tools/browser-test/nw12.test.js /tmp   # 最後一個參數是截圖／tw.css 的資料夾
cd tools/rules-test && npm test                                      # 規則測試（起模擬器、跑完自動關）
```
- 雲端連不到 CDN：測試自動把 Firebase 換成 `tools/browser-test/mock/` 的記憶體版。Tailwind 已預編成 `assets/app.css`（`node tools/css/build.mjs` 產生，改了 class 要重編並提交），測試直接用它，不再現場編。
- 手動跑單支改用 `TH_BASE=http://localhost:<TH_PORT>`（所有測試都讀 `TH_BASE`）。
- **跑的時候不要同時改檔案**（測試直接讀工作目錄）；要邊改邊跑，複製一份 repo 改埠號。
- 全跑一輪的時間見 §6。`nw4` 偶發逾時（已知），單獨重跑過即可，並記錄次數。

## 3. 怎麼看「過了沒」：結尾的「FAIL 0」是通過，不是失敗
測試的判斷方式不一致，**不要用 `grep FAIL` 判斷**：
| 測試 | 通過時的最後一行 | 失敗時 | 正確的判斷 |
|---|---|---|---|
| 多數（`nw*`、`t*`） | `全部通過`／`FAIL 0（全部通過）`／`FAIL 0` | `N 項失敗`／`FAIL N` ，且中間有 `FAIL <說明>` 行 | **退出碼 0**，而且沒有「開頭是 `FAIL ` 但不是 `FAIL 0`」的行 |
| `nw29 nw30 nw31 nw33 nw34 nw35 nw36` | `FAIL 0（全部通過）`或 `FAIL 0` | `FAIL N` | 同上——總結行本身就叫「FAIL 0」，用 `grep FAIL` 會誤判成有失敗 |
| `seg0` | `no page errors` | 逐行印出 page error，**退出碼仍是 0** | 看**最後一行是不是** `no page errors` |
| `nw16`（後半要 Playwright） | 沒有 Playwright 時印 `SKIP 瀏覽器那一半` | — | SKIP 不算失敗，但代表後半沒跑 |
| 規則測試 | `# pass 145`、`# fail 0` | `# fail N` | 退出碼 0 且 `# fail 0` |

`tools/run-tests.sh` 就是照這張表判斷的。

## 4. 哪些測試對應哪些模組
每個檔對應哪些測試：看 [`MODULE-INDEX.md`](../architecture/MODULE-INDEX.md) 該檔的「測試」欄，或直接 `node tools/architecture/impact.mjs <檔>`（資料來源 `tools/architecture/map.json`，人維護）；只要一行 test_fast 指令用 `--fast <檔…>`。常用的：
| 改了… | 至少跑 |
|---|---|
| `data/*.js`（資料表）、`core/*`（純函式） | `npm run unit`、`node tools/architecture/validate-data.mjs`、`nw13 nw18 nw24`（純 node，幾秒）＋用到那份資料的畫面測試；`bash tools/golden/check.sh` |
| `screens/battle.js`、`core/combat/` | `nw2 nw14 nw15 nw19～nw23 nw29` |
| `screens/forge.js`、`core/gear/`（打造強化） | `nw12 nw28 nw32 nw36` |
| `screens/shop.js` | `nw26 nw28 nw32` |
| 委託板（`screens/board.js`、`core/board/`） | `nw24 nw25 nw27` |
| 支線／菁英（`core/progress/side.js`、`core/combat/elite.js`） | `nw34 nw35` |
| 活動、公告（`svc/events-io.js`、`screens/events-ui.js`、`screens/notice.js`） | `nw8 nw9 nw11 t2` |
| 存檔（`svc/save.js`、`app/store.js`、`core/save/`） | `npm run unit`（`core-save*`、`save*`）、`nw13 nw36 nw12 nw7`、`writes-baseline --check`，再加 `impact.mjs` 列的「改了對外介面才加跑」 |
| 村莊（`screens/village.js`） | `nw10 nw30 nw32` |
| 榮譽碑（`core/ranking/`、`screens/rank.js`） | `nw16 nw17` |
| 教師頁（`teacher/*`） | `t1`～`t7`、`nw16` |
| `firestore-rules.txt` | 規則測試；學生端流程 `nw5 nw15` |
| 舊世界（`oldworld/`、`app/main.js`、`index.html`） | `seg0 nw3 nw3b nw6 nw33 ow1 ow2`（`ow1` 登入／教學／練習戰／天賦／排行，`ow2` 老師設定／舊控制台／開戰） |

## 4b. 存檔往返與刪鍵特徵測試（`nw36`）
> 架構重建後存檔改由 `svc/save.js` 處理，刪鍵 diff 旗標 `SAVE_DELKEYS`（`config/flags.js`）預設開；下面的 KNOWN-ISSUE 描述是 nw36 當初的設計，**以 `nw36.test.js` 目前的斷言為準**。
- **A. 存檔往返**：假資料（`gear eq mats items zone dex quest side elite shop unl unlV…` 都有值）→ 打一場（觸發存檔）→ 「換電腦」（只讀雲端）與「同一台重新整理」兩種重新載入 → 主要欄位逐欄相同、雲端存的跟本機記憶體相同、存檔裡沒有 `undefined`／巢狀陣列。
- **B. 刪鍵（特徵測試）**：材料（打造用光）、`NW.esc`（打贏）、`NW.ev`（30 天清除）、`NW.bugLog`（只留 20 筆）各一項。**現況：全部重現**——本機鍵被 `delete`，雲端還留著，重新載入又回來（`ev` 的雲端舊紀錄一直留著；材料復活時成品也在，等於複製）。
- 這些項目名稱帶 `KNOWN-ISSUE`，**斷言的是目前（有問題的）行為，所以現在會 PASS**，並印出 `⚠⚠ 已知問題：…` 警示。修好之後（歸 0 不刪或 `deleteField()`）那幾項會變 FAIL，這是預期的：把斷言反過來、名稱拿掉 `KNOWN-ISSUE`。
- 不改遊戲程式；用 `window.__NWG.finishHunt()`（`nw34` 同款）觸發存檔，用鐵匠鋪畫面打造，用「回報問題」表單送回報。

## 4c. 黃金輸出（`tools/golden/`）
`bash tools/golden/check.sh` 跑 5 支確定性的模擬器（`gear.mjs --n 300 --md`、`unlock-route.mjs`、`elite.mjs --n 30 --fights 14`、`events.mjs`、`v2-afk.mjs --n 200`），輸出跟 `tools/golden/*.txt` 逐字比對；有差異就顯示 diff、exit 1。**搬 `nw-data.js` 或改數值前後都跑**：行為不變的整理必須全部相同；刻意改數值才 `check.sh --update` 並在 commit 說明原因。這些腳本沒有 `Math.random`／時間，連跑兩次相同。沒列入：`board.mjs`（最後一行是耗時、要 28 秒）、`curves.mjs`（約 80 秒）、`tiers.mjs`（現況會丟例外）。`gear.mjs`／`unlock-route.mjs` 有 `data-private/profiles.json` 時會改用它（輸出就會不同，腳本會警告）。

## 5. 寫新測試的慣例
- 編號接在最大的後面（現在下一個是 `nw45`；教師頁是 `t8`）；開頭註解寫「測什麼、對應哪份規格」。
- 用假姓名；開 `window.__RULES = true`；階段與旗標用 `window.__NW_STAGES__` 等覆寫；`localStorage.clear()` 後自己設需要的 key。
- 結尾 `process.exit(fails ? 1 : 0)`，拋例外也要非 0（`.catch(e => { …; process.exit(1) })`）。
- 假 Firebase 沒有的函式要補在 `tools/browser-test/mock/fs.js`／`tools/browser-test/mock/auth.js`（先確認是否影響既有測試）。
- 特徵測試（記錄「現在的行為」）：名稱帶 `KNOWN-ISSUE`，註解寫「修好後要把斷言改成什麼」。範例 `nw36`。

## 6. 實測時間
2026-12-02 在雲端環境（同時還有別的測試在跑）用 `bash tools/run-tests.sh --golden --arch` 全跑：**46 支瀏覽器測試＋規則測試 145 條＋黃金輸出 5 組＋架構守門，全部通過，共 2499 秒（約 42 分鐘）**。最慢的：`nw23` 186 秒、`nw2` 175 秒、`nw3` 126 秒、`nw7` 123 秒；`nw13`、`nw18`、`nw24` 不到 1 秒；規則測試 12 秒；`nw36` 約 48 秒。機器較快或沒有同時跑別的東西時會短很多。
`run-tests.sh` 的判斷邏輯另外用故意失敗的假測試驗過：退出碼 1＋FAIL 行、退出碼 0 但有 FAIL 行、`FAIL 0` 總結行、不存在的名稱（退出碼 2）。
