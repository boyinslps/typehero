# 發版工具

學生端沒有建置步驟，所以版本戳記是「發版時」才蓋上去的一個 import map（見 `docs/architecture/ADR/ADR-004-importmap-cache-stamp.md`）。

## 什麼時候跑什麼

| 時機 | 指令 | 說明 |
|---|---|---|
| 平常開發 | `npm run check` | 戳記過期只會印 ⚠，不會擋（開發中沒蓋戳記很正常） |
| 新增／刪除／改名了模組檔 | `npm run release:stamp` | 重新掃模組圖。沒收進 import map 的模組會被載入兩次，單例會壞 |
| 發版：改完 `APP_VERSION`、`VERSION_LOG`、`CHANGELOG` 之後 | `npm run release:stamp` | 把兩個 html 的 `?v=` 換成新版本 |
| 發版：推送前 | `npm run release:check` | 自動檢查版本一致、公告順序、戳記、`npm run check`；pcclass 與完整瀏覽器測試只會提醒 |
| 懷疑戳記漏模組 | `NODE_PATH=$(npm root -g) node tools/release/verify-browser.mjs` | 真瀏覽器、掛在 `/typehero/` 子路徑，檢查每個本機請求都帶 `?v=`、每個模組只抓一次 |

## 注意

- 只會掃「字串常值」的 `import`、`export … from`、`import('…')`。`import(變數)` 掃不到，請用字串常值，否則 `verify-browser` 會抓到。
- 外部網址（Firebase、CDN）不動。
- `fetch('./data/x.json')` 之類的非模組資源不在 import map 範圍，要自己處理快取。
