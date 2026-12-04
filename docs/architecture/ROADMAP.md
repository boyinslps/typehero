# 架構重建路線圖（怎麼讀、下一步、風險）

> 清單本體：[`ROADMAP.json`](ROADMAP.json)（44 項）。檢查：`node tools/architecture/roadmap-check.mjs`。選測試：[`TEST-STRATEGY.md`](TEST-STRATEGY.md)。
> 依據：[`MIGRATION-PLAN.md`](MIGRATION-PLAN.md)、[`TARGET-ARCHITECTURE.md`](TARGET-ARCHITECTURE.md)、[`ADR/`](ADR/)、[`../HANDOFF.md`](../HANDOFF.md)。更新 2026-12-04（架構重建 v2 完成，見下方「2026-12-04 狀態」）。

## 1. 怎麼讀 ROADMAP.json

- `items` 每一項是一件事：`id`、`phase`、`title`、`description`、`owner`、`depends_on`（前置）、`files`（預計動到的檔）、`acceptance`、`est_minutes`、`risk`、`needs_teacher_ok`（上線／推 main 要老師同意）、`status`、`blocked`、`done`、`verified_by`、`verified_at`。
- **phase**：`P0`～`P6` 架構階段；`H` 熱修；`X` 別的代理正在做（**不要重複做**）；`D` 等設計或老師決定；`S` 暫停的規格；`G` 關卡／治理；`O` 雜項。
- **owner**：`sonnet-medium` 實作與驗收；`opus` 只規劃；`teacher` 老師決定；`other-agent` 另一個代理。
- **acceptance 分兩層**：
  - `test_fast`：只跑這一項動到的模組（幾秒～幾分鐘），每一項都要過。
  - `test_full`：要不要跑全套（約 42 分鐘）、什麼時候、為什麼。多半是「發版前一次」或「動到共用核心時一次」。
  - `manual`：只能人做的（老師同意、真 Firebase 走一遍、看截圖）。
- **done 的規則**：做完而且 `test_fast`（需要時加 `test_full`）都跑過才改 `true`，同時填 `verified_by`、`verified_at`。沒做完不能先填；`roadmap-check.mjs` 會擋。
- **2026-12-04：20 項已驗收為 `done`**（`verified_by: "opus-review"`）。v2 重建（[`REBUILD-PLAN.md`](REBUILD-PLAN.md)）取代了原本的依賴順序，所以做完的項目已把「已被取代的前置」（`G-adr-decide`、`X-*`、`H-mats-delkey`、`P4-ctx-contract` 等）從 `depends_on` 拿掉；那些項目本身仍開著，各自照原狀態處理。

## 2. 2026-12-04 狀態與下一步

**已完成（done）**：P0 文件、P1 測試與守門工具、P2 資料與旗標單一來源（`config/`、`data/`、`data/schema/`、物品索引、守門會擋）、P3 純邏輯 `core/`（gear／board／progress／combat／ranking／economy）、P4 畫面與美術拆檔（`screens/`、`app/`、`art/`；舊世界拆成 `oldworld/`）、P5 存檔整理 `core/save/normalize.js`、P6 Firebase 轉接 `svc/fb.js`／`svc/paths.js`。

**下一項（`next`）**：`P5-svc-save`。`svc/save.js` 已有單元測試，F2 正在把 `app/store.js` 與畫面剩下的直接 Firestore／localStorage 呼叫接到 `svc/`。F2 合併並通過 `tools/browser-test/writes-baseline.mjs --check`、`nw36`、`nw7`、`nw13` 後，才能標 done；接著是 `P5-delkeys-flag`（`SAVE_DELKEYS` 現在預設開，只差接線與老師在真 Firebase 走一遍）與 `P6-callsites`。

**沒做、也不在這一輪範圍**：
- `P1x-*`（旗標預設值守門 `flags-check`、`docs-sync`）：工具沒另做；旗標改由 `check-boundaries.mjs` 擋「只准 `config/flags.js` 讀 `window.__*__`」。`P1x-save-snapshots` 的快照改放 `tools/unit/save-snapshots.test.mjs`。
- `P2-sim-import`（模擬器完全不手抄）、`P4-ctx-contract`（`C-CONTRACT.md`）：部分完成，沒收尾。
- `G-adr-decide`（老師決定 ADR）、`D-*`（等老師）、`S-*`（暫停）、`X-*`（別的代理）、`H-mats-delkey`、`T-impact-fast`、`O-test-hygiene`。

## 3. 別人正在做的（勿重複）

`X-flow-removal`（移除選打法，流派改由裝備決定）、`X-lane-fix`（戰鬥換線 nw37）、`X-real-monsters`（正式怪物）、`X-board-refresh`（委託刷新）、`X-rename-noreview`（改名免審）。它們動到 `nw-data.js`、`newworld.js`、`nw-battle.js`，**這些檔在它們落地前誰都不要碰**。

接在後面的設計：`D-gear-flow-design`（哪些裝備帶 flow，等老師設計）、`D-flow-quests-stopgap`（主線 2-4、支線 sx4、每週 w7 在沒有 flow 裝備前做不到，學生會卡主線，**要老師盡快決定**）。

暫停（`blocked:true`）：`S-enhance10`（強化 +10、保護石）、`S-item-db`（物品資料庫畫面）。資料層 `P2-items-index` 照常排。

## 4. 風險

| 風險 | 對策 |
|---|---|
| 兩個代理改同一個檔（`nw-data.js`、`newworld.js`） | `next` 一次一個；會改這些檔的項目都依賴 `G-wip-landed` 或對應的 `X-*` |
| 測試測到別人的工作樹 | 在 `git worktree` 跑、8765 埠獨佔（run-tests.sh 會沿用現成伺服器） |
| 棘輪已經紅：`nw-data.js` 1373→1382（舊況；`nw-data.js` 現在已是轉接檔） | 另一個代理的功能變更造成；`G-ratchet-policy` 定規則後更新 baseline |
| 全套太慢（42 分鐘）被跳過 | 每項有 `test_fast`；全套只在發版前或動到共用核心時（見 TEST-STRATEGY §3） |
| 主線 2-4 卡關 | `D-flow-quests-stopgap` 等老師決定 |
| P5、P6 存檔與 Firebase 轉接（高風險） | 放最後；先錄 `P1x-writes-baseline` 與 `P1x-save-snapshots` 當前後比對；老師在真 Firebase 走一遍 |
| 刪鍵：歸 0 只修材料 | `NW.esc／ev／bugLog` 留給 `P5-delkeys-flag`（旗標預設關） |
