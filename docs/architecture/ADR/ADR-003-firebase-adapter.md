# ADR-003 Firebase 轉接層

- 狀態：採用（2026-12-03 老師：商用等級重建；C 選項提前採用，見 REBUILD-PLAN）

## 背景
Firestore 呼叫散在 `index.html`（21 處 `mg_*`）、`newworld.js`（17）、`nw-events.js`（6）、`nw-notice.js`（3）、`nw-preview.js`（2）、`nw-rank.js`（1）與教師頁。新世界經由 `C` 物件拿到 `C.setDoc/C.getDocs…`，等於半個轉接層。測試靠 Playwright 攔截 CDN 網址換成 `mock/`；模擬器完全碰不到存檔與信箱邏輯。

## 決定（建議）
1. 新增 `svc/fb.js`，介面只有本專案用到的：`get(path)`、`set(path, data, {merge})`、`query(col, …conds)`、`count`、`batch()`、`serverTs()`、`deleteField()`、`now()`。
2. 三個實作：正式（包 Firebase SDK 11.0.1，網址不變）、測試（現有 `mock/fs.js`，不改）、node（純記憶體，給模擬器與 node 測試）。
3. 集合名稱與文件 ID 規則集中在 `svc/paths.js`（例 `scoreDoc(docId)`、`runId(docId, ms)`），畫面不再寫 `'mg_…'` 字串。
4. 只搬呼叫位置，**不改任何欄位、ID 格式、merge 與否、逾時秒數**；驗收用 `window.__WRITES` 比對搬移前後的寫入路徑與內容完全相同。
5. 修刪鍵陷阱（送 `deleteField()`）是**行為改變**，用旗標 `SAVE_DELKEYS` 預設關、單獨發版、老師同意才開。

## 不做
- 不換 Firebase 版本、不換資料庫、不做離線佇列框架、不做 ORM。
- 不清除、不重建、不批次改寫正式資料。

## 後果
- `core/` 可以在 node 直接測完整的「結算→存檔→重新載入」。
- 學生頁不再需要 import `teacher/rank-io.js`（改共用 `svc/ranking-io.js`）。
