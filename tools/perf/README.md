# 首屏載入量測（batch-2 E）

學生打開 `index.html`、登入畫面能用之前，瀏覽器要抓多少東西，用這支量：

```bash
node tools/perf/measure.mjs            # 文字報告（含本機抓取計時）
node tools/perf/measure.mjs --json     # JSON，給比對或貼 PR 用
node tools/perf/measure.mjs --no-time  # 只算位元組，不計時
```

算法：學生端是純 ES modules，首屏 JS 就是 `index.html` 往下「靜態 import」能到的全部檔案
（圖的解析重用 `tools/architecture/dependency-scan.mjs`）。`dynamic import()` 的檔案第一次用到才抓，
算在「延後載入」欄。Firebase SDK 走 CDN、不在 repo 裡，只報支數、沒算進位元組。
載入時間是本機 http server 併發 6、無快取抓完同一批檔案的時間，只用來比前後，
不是學生在學校網路的真實時間（本機數字浮動大，看中位數就好）。

## batch-2 E 前後對比（2026-12-18，分支 muse/batch-2）

| 項目 | 優化前 | 優化後 | 差 |
|---|---:|---:|---:|
| 首屏 JS 模組數 | 197 個 | 191 個 | −6 |
| 首屏 JS | 1,339,986 B（1,308.6 KB） | 1,185,301 B（1,157.5 KB） | −154,685 B（−11.5%） |
| 首屏 JS（gzip） | 581,350 B | 527,061 B | −54,289 B |
| 首屏合計（HTML+CSS+JS） | 1,465,125 B（1,430.8 KB） | 1,310,438 B（1,279.7 KB） | −154,687 B（−10.6%） |
| 首屏合計（gzip） | 613,567 B | 559,283 B | −54,284 B |
| 本機抓取（中位數，3 次） | 459 ms（200 請求） | 363 ms（194 請求） | −96 ms（本機浮動大，僅供參考） |
| 延後載入 | 0 個檔 | 6 個檔、159,543 B | 第一次用到才抓 |

延後載入了什麼（都是第一次用到才抓，滑鼠移上去的會先偷抓）：

| 檔 | 大小 | 什麼時候才載 |
|---|---:|---|
| `oldworld/banks.js` | 57,500 B | 外部題庫 `assets/banks/*.json` 有池讀不到、要用內建題庫補時（全讀到就永遠不載） |
| `data/versions.js` | 36,178 B | 點右下角版本鈕看版本紀錄時（滑鼠移上去先偷抓） |
| `screens/preview.js` | 31,297 B | 點「新世界預告・投票」時（滑鼠移上去／focus 先偷抓） |
| `oldworld/adminscores.js` | 16,541 B | 老師切到「成績管理」分頁時 |
| `oldworld/adminviz.js` | 14,166 B | 老師切到「班級數據圖」分頁時 |
| `oldworld/adminproof.js` | 3,861 B | 老師切到注音校對分頁時 |

另外：進新世界的載入畫面（`screens/loading.js`）加了進度條與白話步驟
（「正在讀你的存檔…」→「正在看今天有什麼活動…」→「快好了…」），進度只往前、不倒退。

## 快取（旗標後面，預設關）

`config/flags.js` 的 `CACHE_ON` 預設 `false`：關著時完全不註冊 service worker，
跟沒有快取時一模一樣。老師確認後改 `true` 重新發版才會開（localhost 測試可用
`window.__TH_CACHE__ = true`）。註冊在 `svc/cache.js`，worker 本體是根目錄 `sw.js`，規則：

- `index.html` 與所有頁面一律先抓新的，抓不到才用快取——新版 importmap 版本戳不會被舊快取蓋掉。
- 只有帶目前版本戳 `?v=APP_VERSION` 的 js／css 先用快取；舊戳或沒戳的一律先抓新的。
- 快取名帶版本（`typehero-<版本>`），新 worker 啟用時刪掉其他版本的快取。
- 跨站請求（Firebase、CDN）完全不碰。

延後載入的模組都在 importmap 裡（發版戳記工具會走 dynamic import 的字串常值），
所以第一次抓時一樣帶 `?v=` 版本戳，不會抓到舊版混搭。

## 還沒做的（下次可評估）

首屏最大的還是新世界畫面群（`screens/battle.js` 53.6 KB、`forge.js`、`board.js`…）：
`app/nw-bridge.js` 啟動時就把整個新世界裝好（`S.NWG.gate()/refresh()` 在登入與營地就要用），
要延後得先把 gate／refresh 這類小介面拆出來，是另一個工作包，不在這次範圍。
