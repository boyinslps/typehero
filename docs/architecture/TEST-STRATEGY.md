# 測試策略：改了什麼，跑什麼

> 原則（老師 2026-12-04 定）：**只測改過的區塊與直接連動的項目。**用 `impact.mjs` 的「跑法（平常）」；改到共用核心才加跑間接那串；全套只在老師要求時跑（§3 以這條為準）。
> 這頁是「選哪些測試」的對照表；怎麼跑、怎麼判斷過了沒，看 [`TESTING-GUIDE.md`](../development/TESTING-GUIDE.md)。
> 不確定時先問工具：`node tools/architecture/impact.mjs <改過的檔…>`（或 `--git` 抓工作樹的改動），它會依 `tools/architecture/map.json` 列出「必跑的測試」。
> `impact.mjs --fast <檔…>` 直接印出一行 test_fast 指令（golden／validate-data／rules／sim＋要不要全套，ROADMAP `T-impact-fast` 已完成）。

## 1. 三種速度

| 層 | 內容 | 時間 | 什麼時候 |
|---|---|---|---|
| 秒級 | `node tools/architecture/roadmap-check.mjs`、`validate-data.mjs`、`check-boundaries.mjs`、`dependency-scan.mjs`；純 node 測試 `nw13 nw18 nw24` | 數秒 | 每次改完 |
| 局部 | 下表指定的幾支瀏覽器測試（`bash tools/run-tests.sh nw12 nw14 …`）、`tools/golden/check.sh`（約 18 秒）、規則測試（145 條，約 12 秒）、相關模擬器 | 1～10 分鐘 | 每個 ROADMAP 項目的 `test_fast` |
| 全套 | `bash tools/run-tests.sh --golden --arch` | 約 42 分鐘 | 只有第 3 節列的情況 |

瀏覽器測試大多 30～60 秒；最慢 `nw23`（約 3 分）、`nw2`（約 3 分）、`nw3`、`nw7`（約 2 分）。

## 2. 對照表

| 改了哪類檔 | 局部要跑（test_fast） | 另外 |
|---|---|---|
| 純文件（`docs/**`、`*.md`） | `node tools/architecture/roadmap-check.mjs`（有改 ROADMAP 時） | 不跑瀏覽器測試 |
| `docs/architecture/ROADMAP.json` | `roadmap-check.mjs` | — |
| `firestore-rules.txt` | `bash tools/run-tests.sh rules`（145 條） | 學生端流程 `nw5 nw15`；規則一律老師自己貼 |
| `nw-data.js` 的**數值／資料表** | `bash tools/golden/check.sh`、`validate-data.mjs`、`nw13 nw18 nw24`，再依資料種類加跑：裝備 `nw12 nw14`、魔物區域 `nw24 nw25 nw27 nw34 nw35`、任務 `nw34`、商店 `nw26` | 對應模擬器：裝備 `nw-sim/gear.mjs`、任務 `quest-route.mjs`、菁英 `elite.mjs`、解鎖 `unlock-route.mjs`；golden 有差異只能是刻意改數值（寫原因再 `--update`） |
| `nw-data.js` 的**函式簽名、匯出結構、`normalizeNw`** | 上一列＋`nw36 nw7 nw1 nw28` | 加跑 impact 列的「改了對外介面才加跑」 |
| `nw-battle.js` | `nw2 nw14 nw15 nw19 nw20 nw21 nw23 nw29 nw37` | `node tools/nw-sim/lanes.mjs`（換線、紅線、重壓）；動到傷害再加 `golden` |
| `nw-forge.js`、打造強化 | `nw12 nw14 nw28 nw32 nw36` | `nw-sim/gear.mjs` |
| `nw-shop.js` | `nw26 nw28 nw32` | — |
| `nw-board.js`、`nw-board-rot.js` | `nw24 nw25 nw27 nw28` | `node tools/nw-sim/board.mjs`（約 28 秒） |
| `nw-side.js`、`nw-elite.js` | `nw34 nw35` | `quest-route.mjs`、`elite.mjs`（golden 有 elite） |
| `nw-events.js`、`nw-notice.js` | `nw8 nw9 nw11 t2` | golden 的 `events` |
| `nw-village.js` | `nw10 nw30 nw32` | — |
| `nw-academy.js` | `nw23 nw29` | — |
| `nw-rank.js`、`teacher/rank-calc.js` | `nw16 nw17` | — |
| `teacher/*`（教師頁） | `t1`～`t7`、`nw16`；只改某一分頁時用 `impact.mjs` 縮小 | 禮物種類有動：`t5` 必跑 |
| `pixel.js`、`nw-ui.js`（美術） | `nw1 nw10 nw12 nw2 nw35 seg0` | 人工看截圖（像素風、`px-*`） |
| `newworld.js` | `impact.mjs` 列出的＋冒煙 `nw1 nw28`；動到存檔 `saveNw／loadNw` 再加 `nw13 nw36 nw7 nw12` | 動到存檔或結算：加跑 impact 的間接那串 |
| `index.html` 舊世界部分 | `seg0 nw3 nw3b nw6` | 覆蓋少，要手動玩一下 |
| `tools/browser-test/mock/*` | — | 加跑 impact 的間接那串（假 Firebase 變了） |
| `tools/nw-sim/*` | `bash tools/golden/check.sh` | 只改模擬器不需瀏覽器測試 |
| `tools/architecture/*` | 該腳本本身＋`roadmap-check.mjs` | — |
| 只改一支測試檔 | 那一支 | — |

## 3. 什麼時候跑全套：只在老師要求時（以下是「建議老師考慮」的情況）

1. **發版前、推 main 前**：一次（CLAUDE.md「每次發版都要做」第 4 條）。
2. **動到共用核心**：`nw-data.js` 的匯出結構或 `normalizeNw`、`newworld.js` 的存檔／結算（`finishHunt`、`applyReward`）、`pixel.js` 的 `PX` 介面、假 Firebase（`mock/`）、P5／P6 的存檔與 Firebase 轉接。
3. **重新建立基準**：別的代理的改動落地後（ROADMAP `G-wip-landed`）、重驗 `run-tests.sh` 本身（`P1-run-tests`）。
4. 局部測試出現看不懂的失敗、懷疑互相影響時。

其他情況：局部測試通過就可以交給下一步；發版也一樣，只測這版改過的區塊與連動項目。

## 4. 跑測試的注意

- 在乾淨的 worktree 跑（`git worktree add <暫存目錄> <commit>`），**8765 埠不能有別人的伺服器**：`run-tests.sh` 會沿用已在跑的伺服器，可能測到別人的工作樹。
- `nw4` 偶發逾時，單獨重跑過即可（記次數）；`seg0` 看最後一行 `no page errors`。
- 每個 ROADMAP 項目的 `acceptance.test_fast` 就是本表套到那一項的結果；`test_full.needed` 說明那一項要不要全套、為什麼。
