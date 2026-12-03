# ADR-002 資料與規則單一來源

- 狀態：採用（2026-12-03 老師：商用等級重建；C 選項提前採用，見 REBUILD-PLAN）

## 背景
同一份東西多處定義：禮物種類 3 份（`newworld.js:846`、`teacher/gifts.js`、`index.html:7814`）、裝備數值 2 份（`nw-data.js` 與 `tools/nw-sim/curves.mjs`）、區域與魔物在模擬器重抄、Firebase 設定 2 份、台灣時區 2 份。註解要求「兩邊要一樣」，但沒有檢查。

## 決定（建議）
1. 內容放 `data/*.js`（JS 模組；**不** `Object.freeze`：`t5` 測試會動態塞假資料進表），一筆一個東西；舊匯出名字由轉接檔導出，**數值完全不變**。
2. 每張表一份 schema（`data/schema/`），`tools/architecture/validate-data.mjs` 檢查型別、列舉、交叉參照、圖存在、uid 唯一。
3. 模擬器、教師頁、測試一律 import 同一張表，禁止手抄（守門腳本 grep 魔物鍵與數字樣式）。
4. Firestore 規則仍以 `firestore-rules.txt` 為唯一來源；前端欄位白名單（例 `mg_nw_runs` 的 38 個鍵）抽成 `config/` 常數，**由測試比對**與規則檔一致（不自動產生規則，避免無人審的規則上線）。
5. 版本與公告：`APP_VERSION`、`VERSION_LOG[0]`、`CHANGELOG.md` 首筆由腳本核對一致；pcclass `TYPEHERO_UPDATES` 在另一個 repo，維持人工清單。

## 後果
- 新增內容＝改一張表＋（必要時）一個圖；validate 會指出漏了什麼。
- 平衡數字搬家時用「前後輸出快照相同」驗證，**不藉機調數值**。
