# ADR-001 維持無建置工具的純 ES modules

- 狀態：採用（2026-12-03 老師：商用等級重建；C 選項提前採用，見 REBUILD-PLAN）

## 背景
學生端是 GitHub Pages 靜態站，`index.html` 直接 `import './nw-data.js'`；Firebase、Tailwind 走 CDN。部署＝推 main。開發環境常連不到 CDN，測試用 Playwright 攔截。

## 選項
| 選項 | 好處 | 成本／風險 |
|---|---|---|
| A. 維持零建置（本提議） | 部署沒有新失敗點；老師看得懂；任何環境 `python -m http.server` 就能跑 | 無型別檢查；大檔靠紀律拆 |
| B. 引入打包（Vite/esbuild） | 合併檔案、可加 hash 解快取 | 學生端產物變成看不懂的檔；發版多一步、可能忘了建置；回滾變難；**增加學生端載入風險** |
| C. 零建置＋開發端 JSDoc＋`tsc --checkJs`（只檢查、不產出） | 學生端完全不變；AI 改錯型別能提早發現 | 要 `npm` 裝 typescript（只在 `tools/`）；JSDoc 註解成本 |

## 決定（建議）
採 **A**；**C 延到第二階段 P3 之後再評估**（屆時 `core/` 已是小檔純函式，型別註解最划算）。B 不採用。

## 後果
- 快取問題用「舊檔名保留轉接＋只加不改 export」處理，不靠 hash。
- 守門腳本只用 node 內建模組（不需 `npm install`），雲端與老師電腦都能跑。
