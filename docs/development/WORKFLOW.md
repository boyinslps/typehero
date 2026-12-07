# 工作流程規範（AI 開發）

> 每個任務照這頁走。規則本體（發版、推送、測試範圍、文字美術）在 [`../../CLAUDE.md`](../../CLAUDE.md)，這裡講**怎麼分工、什麼時候停下來想、怎麼少花時間和 token**。
> 依據：[Claude Code advisor 說明](https://code.claude.com/docs/en/advisor)（實驗功能，行為與計費可能改）、[`RETRO-2026-12-07.md`](RETRO-2026-12-07.md)。建立 2026-12-07。

## 1. 模型分工：主模型做事，advisor 把關

- **主模型 Sonnet** 做日常的讀檔、改程式、跑測試。
- **advisor Opus** 只在關鍵時刻看整段對話、給意見。專案的 [`.claude/settings.json`](../../.claude/settings.json) 已設 `"advisorModel": "opus"`，新開的對話就會啟用。
- 在對話裡可用 `/advisor` 看目前設定、`/advisor off` 關掉。主模型換得比 advisor 強時，advisor 不會啟用。
- advisor 會多花 token（算在方案用量裡），而且**每次都把整段對話重讀一遍、沒有快取**：對話越長，問一次越貴。

## 2. 什麼時候請教 advisor

| 時機 | 例子 |
|---|---|
| **動手前**：讀完相關檔、要定做法時 | 改版面或畫面架構、存檔／Firestore、跨多層的改動、數值規則 |
| **卡住時**：同一個錯誤出現第 2 次，或測試失敗看不出原因 | 偶發失敗、跟日期或環境有關的失敗 |
| **說「完成」前**：改了遊戲程式、準備發版或推 main | 檢查有沒有漏掉的影響、沒驗證的地方 |

- 一個任務大約 **1～3 次**。小事不問：改字、單一資料列、照 [`FEATURE-GUIDE.md`](FEATURE-GUIDE.md) 加內容、查「在哪個檔」。
- 系統沒有「強制呼叫」或「次數上限」的設定，靠這一節；老師想要時直接說「先問 advisor」。
- advisor 的建議跟實際證據衝突（照做卻失敗、檔案內容不是那樣）時，講出衝突，不照單全收。
- 這個對話沒有 advisor 可用時，照流程往下做，不要自己開子代理代替。

## 3. 一個任務的步驟

1. **一個任務一個對話**。修 bug、改版面、回顧分開開；上一件做完就換新對話（對話長了每一步都要整段重讀，advisor 也更貴）。
2. 讀 `CLAUDE.md` → [`AI-CONTEXT.md`](AI-CONTEXT.md) → 用 [`MODULE-INDEX.md`](../architecture/MODULE-INDEX.md) 或 `grep` 找檔，**不整個讀大檔**。
3. 定做法（需要時請教 advisor）。
4. 改。新功能優先另開小檔；守門（行數、依賴方向）擋下時改寫法，不放寬守門。
5. 測（§4）。
6. 同步文件（[`CHANGE-IMPACT.md`](CHANGE-IMPACT.md) §3 檢查表），需要時請教 advisor。
7. 回報：做了什麼、測了哪幾支與結果、沒驗證什麼。commit／推送照 `CLAUDE.md`，推 main 要老師明說。

## 4. 測試：只測改到的節點

1. `npm run check`。
2. `node tools/architecture/impact.mjs --git` 看建議清單。**它目前常挑出 40 支以上（等於全套）**：超過 10 支就改成人工挑「真的會開到這次改的畫面或函式」的那幾支，加冒煙組 `nw1 nw28 seg0`，並在回報寫明挑了哪些。
3. 改到共用核心（存檔、Firebase 轉接、假 Firebase、對外 export）才照 `CLAUDE.md`「測試範圍」加跑。**全套只在老師要求時跑**，也不要叫子代理跑全套。
4. **前置條件直接寫進度**：用 `window.__FS` 塞存檔、`window.__NWG.finishHunt(假結果)` 跳過戰鬥；只有在測登入、教學、戰鬥流程本身時才照流程打。
5. 重跑只跑失敗的那幾支。

這台 Windows 的已知狀況（不是這次改壞的，不用每次回舊版重驗）：

| 狀況 | 處理 |
|---|---|
| `python3` 是商店空殼，`run-tests.sh` 起不了伺服器（整批假失敗） | 先自己開 `python -m http.server 8801 --bind 127.0.0.1`，再 `TH_PORT=8801 bash tools/run-tests.sh …` |
| `t7`「複製成文字」那一項失敗 | Windows 剪貼簿換行造成 |
| `npm run release:check` 最後一項「npm run check 通過」顯示 ✗ | 它在 Windows 叫不到 `npm`；自己跑一次 `npm run check` 看退出碼 |
| 黃金輸出有差異 | 有 `data-private/profiles.json` 時本來就不同；比「改動前後」是否相同 |

## 5. 子代理

advisor 解決「需要更強的模型想一下」；子代理是另開一個從零開始的工作者（實測開工前就要約 5 萬 token，還會重讀同樣的檔）。

- 只在**老師要求**、或工作本身獨立且很大（例如看大量截圖做版面設計）時用。
- 交代清楚：要改哪些檔、完成標準、**測試只跑哪幾支**、不 commit／push。設計規格控制在 200 行內。
- 長時間的測試不要讓子代理在背景空等（實測空等 50 分鐘後快取過期，整段要重讀）：先交回結果，測試由主對話收。
