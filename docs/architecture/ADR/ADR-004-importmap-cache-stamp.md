# ADR-004 用 import map 版本戳解決 Pages 快取混搭

- 狀態：採用（2026-12-03，老師指示「商用等級」重建）

## 背景
GitHub Pages 對 `index.html` 與各 `*.js` 分開快取（R6）。發版瞬間學生可能拿到「新 html＋舊 js」，舊做法是舊檔名永久保留轉接、export 只加不改，模組一多就背不動。

## 決定
`tools/release/stamp.mjs` 掃描所有學生端與教師端模組，產生 `<script type="importmap">`，把每個模組的網址對到 `網址?v=APP_VERSION`，寫進 `index.html`、`teacher.html` 的標記區塊。import map 依「解析後網址」比對，所以模組之間的相對 import 也會被改寫，不必改任何原始碼。發版只要重跑 stamp。

## 後果
- 新 html 一定配新 js；舊 html（10 分鐘內）配舊 js（舊網址仍在快取或伺服器）。
- 轉接檔只需保留一個版本給還開著的舊分頁。
- `docs-sync` 檢查 importmap 版本＝`APP_VERSION`，忘了 stamp 會擋。
