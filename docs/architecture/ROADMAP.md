# 架構重建路線圖（怎麼讀、下一步、風險）

> 清單本體：[`ROADMAP.json`](ROADMAP.json)（44 項）。檢查：`node tools/architecture/roadmap-check.mjs`。選測試：[`TEST-STRATEGY.md`](TEST-STRATEGY.md)。
> 依據：[`MIGRATION-PLAN.md`](MIGRATION-PLAN.md)、[`TARGET-ARCHITECTURE.md`](TARGET-ARCHITECTURE.md)、[`ADR/`](ADR/)、[`../HANDOFF.md`](../HANDOFF.md)。更新 2026-12-03。

## 1. 怎麼讀 ROADMAP.json

- `items` 每一項是一件事：`id`、`phase`、`title`、`description`、`owner`、`depends_on`（前置）、`files`（預計動到的檔）、`acceptance`、`est_minutes`、`risk`、`needs_teacher_ok`（上線／推 main 要老師同意）、`status`、`blocked`、`done`、`verified_by`、`verified_at`。
- **phase**：`P0`～`P6` 架構階段；`H` 熱修；`X` 別的代理正在做（**不要重複做**）；`D` 等設計或老師決定；`S` 暫停的規格；`G` 關卡／治理；`O` 雜項。
- **owner**：`sonnet-medium` 實作與驗收；`opus` 只規劃；`teacher` 老師決定；`other-agent` 另一個代理。
- **acceptance 分兩層**：
  - `test_fast`：只跑這一項動到的模組（幾秒～幾分鐘），每一項都要過。
  - `test_full`：要不要跑全套（約 42 分鐘）、什麼時候、為什麼。多半是「發版前一次」或「動到共用核心時一次」。
  - `manual`：只能人做的（老師同意、真 Firebase 走一遍、看截圖）。
- **done 的規則**：做完而且 `test_fast`（需要時加 `test_full`）都跑過才改 `true`，同時填 `verified_by`、`verified_at`。沒做完不能先填；`roadmap-check.mjs` 會擋。
- **現在全部是 `false`**，包含已 commit 的 P0（`5a80bc2`）與 P1（`235b2b4`）：它們要照新規則重驗，不憑印象算完成。

## 2. 下一步：`P0-docs`（一次只派一個）

**為什麼是它**：它是相依圖的根（沒有前置），驗收只有讀檔、`grep`、`git diff`，約 2 分鐘，不需要 8765 埠，也不碰另一個代理正在改的遊戲程式。

之後的順序（每做完一項，把 `next` 改成下一項再跑 `roadmap-check`）：

1. `P1-golden`、`P1-arch-tools`（純 node，各 1 分鐘）→ `P1-nw36`（1 分鐘）
2. `P1-run-tests`：要全套一次（驗 run-tests.sh 本身），**先跟另一個代理協調好 8765 埠**，在乾淨 worktree 跑。
3. 等 `G-wip-landed`（另一個代理的變更 commit）→ `G-ratchet-policy`、`P1x-*` 補缺口、`T-impact-fast`
4. `H-mats-delkey`（老師同意就插隊）→ P2 → P3 → P4 → P5 → P6

## 3. 別人正在做的（勿重複）

`X-flow-removal`（移除選打法，流派改由裝備決定）、`X-lane-fix`（戰鬥換線 nw37）、`X-real-monsters`（正式怪物）、`X-board-refresh`（委託刷新）、`X-rename-noreview`（改名免審）。它們動到 `nw-data.js`、`newworld.js`、`nw-battle.js`，**這些檔在它們落地前誰都不要碰**。

接在後面的設計：`D-gear-flow-design`（哪些裝備帶 flow，等老師設計）、`D-flow-quests-stopgap`（主線 2-4、支線 sx4、每週 w7 在沒有 flow 裝備前做不到，學生會卡主線，**要老師盡快決定**）。

暫停（`blocked:true`）：`S-enhance10`（強化 +10、保護石）、`S-item-db`（物品資料庫畫面）。資料層 `P2-items-index` 照常排。

## 4. 風險

| 風險 | 對策 |
|---|---|
| 兩個代理改同一個檔（`nw-data.js`、`newworld.js`） | `next` 一次一個；會改這些檔的項目都依賴 `G-wip-landed` 或對應的 `X-*` |
| 測試測到別人的工作樹 | 在 `git worktree` 跑、8765 埠獨佔（run-tests.sh 會沿用現成伺服器） |
| 棘輪已經紅：`nw-data.js` 1373→1382 | 另一個代理的功能變更造成；`G-ratchet-policy` 定規則後更新 baseline |
| 全套太慢（42 分鐘）被跳過 | 每項有 `test_fast`；全套只在發版前或動到共用核心時（見 TEST-STRATEGY §3） |
| 主線 2-4 卡關 | `D-flow-quests-stopgap` 等老師決定 |
| P5、P6 存檔與 Firebase 轉接（高風險） | 放最後；先錄 `P1x-writes-baseline` 與 `P1x-save-snapshots` 當前後比對；老師在真 Firebase 走一遍 |
| 刪鍵：歸 0 只修材料 | `NW.esc／ev／bugLog` 留給 `P5-delkeys-flag`（旗標預設關） |
