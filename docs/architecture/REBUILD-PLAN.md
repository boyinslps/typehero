# 架構重建計畫 v2：商用等級（2026-12-03）

> 取代 [MIGRATION-PLAN.md](MIGRATION-PLAN.md) 的「保守版」。老師 2026-12-03 指示：**現在沒有學生在線上、材料刪鍵沒有觸發（不需熱修）、先處理系統架構、模組化、輕量化、要有企圖心，做到可以商用的架構**。分工：Opus 規劃與審查合併，Sonnet 實作。
> 基準：`e7abacb`（v3.18.0）。開發分支 `ccr-cc2cff7f-80cbtu`；**不推 main**，等老師看過再說。

## 0. 跟保守版比，改了哪些決定

| 保守版 | v2（本計畫） | 為什麼可以 |
|---|---|---|
| 舊世界 `index.html` 不拆 | **拆**：CSS、HTML 範本、6,880 行 inline module 全部搬成模組，`index.html` 只剩殼（目標 ≤ 300 行） | 沒人在線；先補舊世界特徵測試再拆 |
| 不用 npm | **開發端用 npm**（只在 `package.json` devDependencies）：`typescript`（`--checkJs` 只檢查不產出）、`tailwindcss`（預先編好 CSS）。學生端仍零建置 | 學生端不變；型別檢查是 AI 改錯的最後防線 |
| Tailwind 走 CDN | **預先編譯成 `assets/app.css`**（commit 進 repo），拿掉 `cdn.tailwindcss.com` | CDN 版每次開頁在瀏覽器裡 JIT 編譯，慢又會閃版；學校電腦最受益 |
| xlsx、html2canvas、confetti 開頁就載 | **用到才載**（`svc/lazy.js`） | 學生端首頁少下載約 1 MB |
| 快取靠「舊檔名轉接兩版」 | **import map 版本戳**（ADR-004）：`index.html` 內產生的 import map 把每個模組對到 `?v=版本`；舊檔名轉接只留一版 | 一次解決 R6，不用永遠背轉接檔 |
| 存檔刪鍵長期解旗標預設關 | 做進 `svc/save.js`，**旗標預設開**（材料改歸 0 已無觸發，刪鍵 diff 是通用保護） | 沒人在線可完整驗證 |
| 守門只報告 | P2 起**會擋**；加 GitHub Actions CI（只檢查，不部署） | |

不變的紅線：**不改遊戲數值、平衡、開放階段（`OPEN_STAGES`）、Firestore 欄位語意與規則、學生看得到的文字與 UI 外觀**。每一包都必須「行為不變」，由測試證明。

## 1. 目標結構

```text
index.html            殼：<link app.css>、importmap（產生）、<div id=app>、一行 import './app/main.js'
teacher.html          殼：同上，import './teacher/main.js'
assets/app.css        預先編好的 Tailwind＋原本 index.html 的 <style>（tools/css/build.mjs 產生）
config/   flags.js（所有旗標＋override）stages.js firebase.js version.js(APP_VERSION) time.js
data/     regions monsters weapons gear mats quests side shop rewards village words notices versions items(索引) + schema/
core/     gear/ combat/ progress/ economy/ ranking/ board/ save/(normalize, migrations) util/
svc/      fb.js(唯一 import Firebase SDK) paths.js save.js clock.js mail.js runs.js lazy.js
art/      px.js(組裝 PX) weapons monsters regions village hero ui(nw-ui) card(nw-card)
oldworld/ 舊世界：auth.js game.js(出題戰鬥結算) ranking.js talents.js admin.js(舊控制台) templates.js ...（每檔 ≤ 600 行）
screens/  新世界畫面：village board battle forge shop bag quests notice rank academy mail room ...
app/      main.js(啟動、登入後分流) nw.js(新世界控制器，原 newworld.js 閉包的薄外殼) ctx.js(C 合約)
teacher/  維持，改 import svc/ core/ data/
nw-*.js pixel.js newworld.js   轉接檔（export * from 新位置），保留一個版本後刪
tools/    architecture/ browser-test/ unit/(node:test) css/ release/ rules-test/ nw-sim/ golden/
```

依賴方向（會擋）：`app → screens/oldworld → svc → core → data → config`；`art → data`；`teacher → svc/core/data/art`；`core` 不碰 DOM／window／localStorage／Firestore／`Date.now()`。

## 2. 工作包（Sonnet 執行；每包一個 worktree、一個分支，Opus 審查後合併）

每包共通規則：
- 開工前讀：本檔、`CLAUDE.md`、`docs/development/AI-CONTEXT.md`、包內列出的檔。
- **純搬家不改邏輯**：函式本體逐字搬，只改 import/export。要改行為的地方停下來寫在回報裡。
- 測試用自己的埠：`TH_PORT=<包指定>`（W0 完成後才有）。不要用 8765。
- 完成條件：包的「驗收」全過；`node tools/architecture/check-boundaries.mjs`、`dependency-scan.mjs` 不出新錯；commit 在自己分支。
- 回報：改了哪些檔、行數前後、跑了哪些測試與結果（貼 PASS/FAIL 摘要）、有疑慮的地方。

| 包 | 波次 | 內容 | 擁有的檔（只能改這些） | 驗收 | 埠 |
|---|---|---|---|---|---|
| **W0 測試基礎建設** | 0 | ①所有瀏覽器測試的 `http://localhost:8765` 改讀 `process.env.TH_BASE`（預設不變），`run-tests.sh` 支援 `TH_PORT`；②`package.json`（devDeps：typescript、tailwindcss@3.4.17、playwright 不裝—用環境內建）＋`npm run check`（語法、守門、unit、tsc）；③`tools/unit/` 用 `node:test`，先放 nw13/nw18/nw24 的純 node 部分移植或包裝；④存檔快照 `tools/unit/save-snapshots.test.mjs`（≥20 種存檔 → `normalizeNw` → 快照 JSON 存 `tools/unit/__snap__/`）；⑤`window.__WRITES` 寫入基準錄製腳本 `tools/browser-test/writes-baseline.mjs`（登入、打一場、打造、買、領信、回報）→ `tools/browser-test/__writes__/*.json`；⑥`.github/workflows/check.yml`（node 檢查＋unit；瀏覽器測試選做 job） | `tools/**`、`package.json`、`.github/**`、`.gitignore` | `TH_PORT=8801 bash tools/run-tests.sh nw12 seg0 t1` 過；`npm run check` 過；快照與寫入基準產生且重跑一致 | 8801 |
| **A 資料與設定單一來源** | 1 | `nw-data.js` 的資料表與旗標搬到 `config/`、`data/`（照 ROADMAP P2-*）；`nw-data.js` 變成 re-export；`tools/nw-sim/*` 改 import `data/`；`data/items.js` 物品索引；`data/schema/*`＋`validate-data.mjs` 會擋 | `nw-data.js`、`config/**`、`data/**`、`tools/nw-sim/**`、`tools/architecture/validate-data.mjs`、`teacher/gifts.js` | golden 全同；快照全同；`nw12 nw13 nw14 nw18 nw24 nw26 nw34 nw35 t5` 過 | 8811 |
| **B 輕量化與樣式** | 1 | Tailwind 預編 `assets/app.css`（`tools/css/build.mjs`，掃描所有 html/js）；`index.html` 與 `teacher.html` 的 `<style>` 搬進 css 檔；拿掉 tailwind CDN；xlsx／html2canvas／confetti 改 `svc/lazy.js` 用到才載（測試的假 confetti/html2canvas 仍要能注入）；測試的 `tw.js` 改用 `assets/app.css` | `index.html`（只動 `<head>`、`<style>`、CDN `<script>` 與呼叫這三個函式庫的地方）、`teacher.html`、`assets/**`、`svc/lazy.js`、`tools/css/**`、`tools/browser-test/tw.js`、`teacher/export-*.js` | `seg0 nw1 nw3 nw6 nw12 t1 t3 t6` 過；人工比對 3 張截圖（登入、村莊、教師頁）與基準一致 | 8812 |
| **C 美術拆檔** | 1 | `pixel.js` 依種類拆到 `art/`，`PX` 介面不變（`art/px.js` 組裝）；`nw-ui.js`、`nw-card.js`、`nw-rankboard.js` 搬到 `art/`；舊檔轉接 | `pixel.js`、`nw-ui.js`、`nw-card.js`、`nw-rankboard.js`、`art/**` | `nw1 nw2 nw10 nw12 nw35 seg0 t4` 過；`PX` 每個函式在新舊輸出 canvas 像素相同（寫一支 node／瀏覽器比對腳本） | 8813 |
| **D 純邏輯 core** | 2（A 後） | `nw-data.js` 的函式、`nw-board-rot`、`nw-side`、`nw-elite`、`nw-events` 純函式、`teacher/rank-calc`、`teacher/bug-calc`、`ev-calc` → `core/*`；每個 core 模組有 `tools/unit/*.test.mjs`；JSDoc 型別，`tsc --checkJs` 對 `core/ data/ config/` 開嚴格 | `core/**`、上列舊檔（變轉接）、`tools/unit/**` | golden、快照全同；`nw12 nw13 nw14 nw18 nw24 nw25 nw27 nw34 nw35 nw8 nw9 nw11 nw16 nw17 t2 t7` 過；core 單元測試覆蓋每個 export | 8821 |
| **E 舊世界拆檔** | 2（B 後） | 先補特徵測試（登入、出題、打一場、結算、天賦、排行、舊控制台、密碼登入、記住這台電腦）；再把 `index.html` inline module 拆成 `oldworld/*`、`app/main.js`；HTML 大段範本搬 `oldworld/templates.js` 或保留在 html（選小改動者） | `index.html`、`oldworld/**`、`app/main.js`、新增測試 | `seg0 nw nw3 nw3b nw4 nw5 nw6 nw33` 與新特徵測試過；寫入基準相同 | 8822 |
| **F Firebase 轉接與存檔層** | 3（D、E 後） | `svc/fb.js`（唯一 import Firebase SDK；介面 `get set update query batch del now serverTs deleteField onSnap`）、`svc/paths.js`；所有呼叫點改用；`core/save/normalize.js`＋`migrations.js`、`svc/save.js`（本機/雲端擇新、刪鍵 diff 送 `deleteField()`、旗標 `SAVE_DELKEYS` 預設開） | `svc/**`、`core/save/**`、所有 import Firebase 的檔 | 寫入基準：路徑與鍵集合相同（刪鍵 diff 造成的 `deleteField` 差異要列出並說明）；快照同；`nw7 nw13 nw36 nw5 nw15` 與全套過 | 8831 |
| **G 新世界畫面拆檔** | 3（C、D 後；可與 F 並行但 F 先合併） | `newworld.js` 閉包拆 `app/nw.js`＋`screens/*`＋`app/ctx.js`（C 合約，JSDoc 型別）；每檔 ≤ 400 行 | `newworld.js`、`nw-village/board/battle/forge/shop/rank/academy/notice/preview.js`、`screens/**`、`app/nw.js`、`app/ctx.js` | 全套瀏覽器測試過 | 8832 |
| **H 快取與發版工具** | 4 | ADR-004 import map：`tools/release/stamp.mjs` 產生 importmap 寫進兩個 html、`docs-sync` 檢查版本一致；刪除舊檔名轉接（保留一版的那批）；`tools/release/checklist.mjs` 把 CLAUDE.md 發版清單變成可跑的檢查 | `tools/release/**`、兩個 html 的 importmap 區塊、轉接檔 | 全套；手動：模擬「舊 js 快取＋新 html」不壞 | 8841 |
| **I 文件與守門收尾** | 4 | 更新 AI-CONTEXT、MODULE-INDEX（腳本產生）、FEATURE-GUIDE 食譜改成新路徑、HANDOFF、ROADMAP；守門全部改擋；行數上限 400（core/svc/data）、600（screens/oldworld） | `docs/**`、`tools/architecture/**` | `npm run check` 過；文件提到的路徑都存在 | — |

## 3. 合併與驗證流程（Opus）

1. 每包完成 → Opus 看 diff（抽查「純搬家」是否真的逐字）→ 合併到開發分支 → 跑該包驗收＋相鄰包的測試。
2. 每一波結束 → 全套（`bash tools/run-tests.sh --golden --arch`）一次，結果與基準比對 → 推開發分支、打 tag `arch2-wN`。
3. 任一包失敗兩次 → Opus 自己接手或縮小範圍，不硬合。
4. 全部完成 → 發版清單（CLAUDE.md）準備好但**不推 main**，交老師決定。

## 4. 風險

| 風險 | 對策 |
|---|---|
| 搬家時順手改邏輯 | 規則寫死「逐字搬」；Opus 用 `git diff --color-moved` 抽查 |
| 舊世界測試覆蓋少 | E 包先寫特徵測試再拆 |
| Tailwind 預編漏 class（動態組字串的 class） | `tools/css/build.mjs` 用 safelist；截圖比對；測試本來就用預編 CSS，等於已驗證過 |
| 多包同時改 `index.html` | B 只動 head/style；E 在 B 合併後才開工 |
| 快取混搭 | H 包 import map；H 之前轉接檔保留 |
| 全套 42 分鐘 | 每包只跑局部；每波一次全套；埠分開可並行 |
