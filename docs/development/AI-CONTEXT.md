# AI 接手入口（打字勇者／TypeHero）

> 給 AI 與新接手的人：先讀這頁（約 2 分鐘），再依任務只開需要的檔。更新 2026-12-04（架構重建完成）。
> 想找「某功能在哪個檔」：先看 [`../architecture/MODULE-INDEX.md`](../architecture/MODULE-INDEX.md)（自動產生），**不要整個讀大檔**。

## 1. 專案一句話
國小中文打字遊戲：舊世界（個人戰績、排行、天賦）＋新世界（獵人村：委託板、戰鬥、鐵匠鋪、商店、任務、活動）。學生用瀏覽器玩，老師用教師頁管理；一位老師＋AI 維護，正式環境是 GitHub Pages＋Firebase（Auth 匿名登入＋Firestore）。學生端零建置（純 ES modules、沒有 runtime 依賴）；npm 只給開發端（TypeScript 型別檢查、Tailwind 預編）。

## 2. 必守規則（完整版 [`../../CLAUDE.md`](../../CLAUDE.md)，一條都不能省）
- **發版**：改 `config/version.js` 的 `APP_VERSION`＋`data/versions.js` 的 `VERSION_LOG`（最前面加）＋`CHANGELOG.md`＋（有新世界改動）`data/notices.js` 的 `NOTICES`＋pcclass 入口頁 `TYPEHERO_UPDATES`；跑 `npm run release:stamp`、`npm run release:check`、相關的瀏覽器測試通過才發（範圍見下面「測試範圍」）。
- **推送**：main 只在老師明說才推；新世界相關提交未經同意不上 main。通關密語、私鑰、學生姓名座號不進 repo。
- **對外只寫已上線**：公告、`TYPEHERO_UPDATES` 不寫預告；分段開放看 [`../RELEASE-STAGES.md`](../RELEASE-STAGES.md)。
- **文字**：給學生看的字用國小生看得懂的白話（用詞表 `GDD-NEWWORLD.md §2.3`；公告先讀 `ANNOUNCEMENT-GUIDE.md`）。
- **美術**：只用像素（`art/px.js` 的 `PX`），不放圖檔；新畫面用 `px-panel／px-btn／px-bar`（`UI-ART-SPEC.md`）。
- **存檔**：merge 寫入，不 `delete` 存檔的鍵（歸 0；真要消失走 `svc/save.js` 的刪鍵 diff）；Firestore 不收 `undefined` 與陣列裡的陣列。
- **數值**：不憑感覺調，用 `tools/nw-sim/` 模擬、`tools/golden/check.sh` 比對。
- **註解**寫「為什麼」；新增 export 先上線一版，下一版才讓別的檔 import（Pages 快取 R6），不刪舊 export。


> **測試範圍**（老師 2026-12-04）：只測改過的區塊與直接連動的項目，不跑全套。用 `node tools/architecture/impact.mjs <改的檔…>`（或 `--git`）印出的「跑法（平常）」那行，加上 `npm run check`。只有改到共用核心（存檔 `svc/save.js`、`core/save/`、Firebase 轉接 `svc/fb.js`、假 Firebase `tools/browser-test/mock/`、對外 export 名稱或簽名）才加跑 impact 列的「改了對外介面才加跑」；全套只在老師要求時跑。

## 3. 目錄分層
| 目錄 | 放什麼 |
|---|---|
| `config/` | 旗標與測試覆寫（`config/flags.js`）、段號格式、Firebase 設定、版本號、時間常數；不 import 別層 |
| `data/` | 純資料表＋`schema/`（validate-data 用）；只能 import `config/` 與 `data/` |
| `core/` | 純邏輯，分 `gear combat progress economy ranking board save util`；不碰 `window／document／localStorage／fetch／'mg_'／Date.now()` |
| `svc/` | 外部世界的唯一出入口：`svc/fb.js`（唯一 import Firebase SDK）、`svc/paths.js`（集合與文件路徑）、`svc/save.js`（存檔）、`svc/lazy.js`、`svc/events-io.js` |
| `art/` | 像素美術 `PX` 與 `px-*` UI 元件 |
| `oldworld/` | 舊世界（登入、出題戰鬥結算、排行、天賦、舊控制台），每檔 ≤600 行 |
| `app/` | 啟動與新世界控制器（`app/main.js`、`app/nw.js`、`app/ctx.js`、`app/store.js`、`app/reward.js`） |
| `screens/` | 新世界各畫面，每檔 ≤400 行（`battle／village／preview` 例外） |
| `teacher/` | 教師頁（`teacher/main.js`、`teacher/tab-*.js`；取學生端程式的入口 `teacher/nw.js`） |
| 根目錄 `*.js` | 舊檔名**轉接檔**（`nw-data.js newworld.js pixel.js nw-*.js`），只 re-export，新程式不要 import |
| `tools/` | 測試與守門：`architecture browser-test unit golden nw-sim rules-test release css` |

**依賴方向**：`screens → svc → core → data → config`；`art → data`；`app` 組裝 `screens`、`screens` 不 import `app/`（只用 `app/ctx.js` 的型別）；學生端不 import `teacher/`；無循環。`npm run check` 會擋。目標與例外見 [`../architecture/TARGET-ARCHITECTURE.md`](../architecture/TARGET-ARCHITECTURE.md)。

**Firebase／localStorage 一律經 `svc/fb.js`、`svc/paths.js`、`svc/save.js`**：其他檔不直接碰 `setDoc／getDoc／writeBatch`、`'mg_…'` 字串、`localStorage`（守門只准 `svc/`）。（F2 把 `app/store.js` 與各畫面剩下的直接呼叫改接 `svc`，這是目標狀態。）

## 4. 東西現在放哪
| 要找 | 位置 |
|---|---|
| 版本號 `APP_VERSION` | `config/version.js` |
| 版本紀錄 `VERSION_LOG` | `data/versions.js` |
| 佈告欄 `NOTICES` | `data/notices.js` |
| 開放階段 `OPEN_STAGES`、旗標（`BOARD_ROT／SIDE_ON／ELITE_ON／LV_GATE／SAVE_DELKEYS`） | `config/flags.js`（測試覆寫 `window.__NW_*__` 只在 localhost 有效，也只准在這裡讀） |
| Firebase 設定（公開前端設定，非密鑰） | `config/firebase.js`；規則本體 `firestore-rules.txt` |
| 武器／裝備／魔物／區域／任務／商店／禮物 | `data/weapons gear monsters regions quests side shop rewards.js`（物品索引 `data/items.js`） |
| 存檔欄位預設與整理 | `core/save/normalize.js`（`defaultNw／normalizeNw`）、`core/save/migrations.js` |
| 預編 CSS | `assets/app.css`（`node tools/css/build.mjs` 產生，改 class 後要重編並提交） |
| 教師頁禮物清單 | `teacher/gifts.js`（要和 `data/rewards.js` 的禮物種類同步） |

## 5. 怎麼測試（完整版 [`TESTING-GUIDE.md`](TESTING-GUIDE.md)）
```bash
npm run check                              # 語法、邊界、相依、validate-data、題庫、型別檢查、單元測試、戳記（平常開發先跑這個）
npm run unit                               # tools/unit 單元測試（core、save、items…，node --test）
npm run typecheck                          # tsc --checkJs（core/ data/ config/ svc/）；npm run check 已含，單獨跑是只想看型別時
npm run docs:index                         # 重產 MODULE-INDEX.md（加 -- --check 只檢查）
bash tools/run-tests.sh [nw12 t1 …]        # 瀏覽器測試（假 Firebase）＋規則測試；TH_PORT=8801 換埠；結尾「FAIL 0」是通過
node tools/architecture/impact.mjs <檔…>   # 改了這些檔，該跑哪幾支、牽動誰（--git 用工作區變更）
bash tools/golden/check.sh                 # 模擬器黃金輸出（動了數值或 data/ 後跑）
node tools/browser-test/writes-baseline.mjs --check   # Firestore 寫入基準（動了 svc/、存檔、各畫面寫入後跑）
npm run release:stamp                      # 新增／改名模組、發版時蓋 importmap 戳記
npm run release:check                      # 發版前總檢查
```
- 瀏覽器測試全套約 50 分鐘，**只在老師要求時跑**；跑的時候不要改檔案；`seg0` 看有沒有 `no page errors`；`nw4` 偶發逾時，單獨重跑。
- 新測試一律開 `window.__RULES = true`；純函式優先寫 node 單元測試。

## 6. 禁區（違反會出事）
- 不改 Firestore 欄位語意、ID 格式、規則（要改就單獨提案＋規則測試，老師自己貼規則）；不清除、重建、批次改寫正式資料。
- 不動遊戲數值、`OPEN_STAGES`、教師流程，除非老師要求。
- 不改 `tools/architecture/baseline.json`（行數與違規棘輪只准下降）、不為了過守門而放寬 `check-boundaries.mjs`。
- 不手改 `docs/architecture/MODULE-INDEX.md`（改檔頭註解後重產）；不手改 `assets/app.css`、importmap 戳記（用工具產）。
- 不把個資放進 repo；可對回個人的資料放 `data-private/`（git 忽略）。

## 7. 想做事先看哪
| 任務 | 文件 |
|---|---|
| **開工前**：怎麼分工、何時請教 advisor、測哪些、何時開子代理 | [`WORKFLOW.md`](WORKFLOW.md) |
| 新增武器／魔物／區域／任務／商店／禮物／公告／發版（要改哪些表、圖、測試） | [`FEATURE-GUIDE.md`](FEATURE-GUIDE.md) |
| 找模組、export、被誰用、對應測試 | [`../architecture/MODULE-INDEX.md`](../architecture/MODULE-INDEX.md) |
| 改完要檢查什麼、牽動誰 | [`CHANGE-IMPACT.md`](CHANGE-IMPACT.md) |
| 怎麼跑測試、怎麼判定通過 | [`TESTING-GUIDE.md`](TESTING-GUIDE.md) |
| 碰存檔或 Firestore | [`../architecture/FIREBASE-DATA.md`](../architecture/FIREBASE-DATA.md)、[`../architecture/DATA-FLOW.md`](../architecture/DATA-FLOW.md) |
| 架構決策、重建過程 | [`../architecture/TARGET-ARCHITECTURE.md`](../architecture/TARGET-ARCHITECTURE.md)、[`../architecture/REBUILD-PLAN.md`](../architecture/REBUILD-PLAN.md)、`../architecture/ADR/` |
| 進度與歷史 | [`../HANDOFF.md`](../HANDOFF.md)；雲端只讀 GitHub：[`../HANDOFF-CLOUD.md`](../HANDOFF-CLOUD.md) |
| 規格、企畫、UI | `docs/SPEC-*.md`（最後一節「與規格不同處」優先）、`GDD-NEWWORLD.md`、`UI-ART-SPEC.md`、`CODING-STANDARDS.md` |

## 8. 已知問題與後續
見 [`../HANDOFF.md`](../HANDOFF.md) 最上面「2026-12-04 架構重建完成」的「後續」。`mg_scores` 規則（任何登入者可寫任何學生存檔）是已知取捨，另案評估。
