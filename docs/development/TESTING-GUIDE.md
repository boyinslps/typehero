# 測試指南

> 對象：改完程式要確認沒壞的人（含 AI）。細節在 [`tools/browser-test/README.md`](../../tools/browser-test/README.md)（每支測試在測什麼）與 [`tools/rules-test/README.md`](../../tools/rules-test/README.md)。

## 1. 有哪幾種測試
| 種類 | 在哪 | 數量 | 需要 |
|---|---|---|---|
| 瀏覽器測試（假 Firebase） | `tools/browser-test/*.test.js` | 46 支（含 P1 新增的 `nw36`） | Playwright（`NODE_PATH=$(npm root -g)`）、靜態伺服器 8765 |
| 純 node 測試 | `nw13`、`nw18`、`nw24`（全程）；`nw8 nw9 nw11 nw16 nw17 nw26 nw27`（前半） | — | 只要 node |
| 規則測試 | `tools/rules-test/rules.test.mjs` | 145 條 | Java 11+、`cd tools/rules-test && npm install` |
| 模擬器黃金輸出 | `tools/golden/`（P1 新增） | 5 組 | 只要 node |

## 2. 跑法
```bash
bash tools/run-tests.sh                 # 全部瀏覽器測試＋規則測試（P1 新增的單一指令）
bash tools/run-tests.sh nw12 nw14 t5    # 只跑指定的
bash tools/run-tests.sh --list          # 列出名稱
```
手動跑單支：
```bash
cd /path/to/typehero && python3 -m http.server 8765 &              # 靜態伺服器（測試走 localhost:8765）
NODE_PATH=$(npm root -g) node tools/browser-test/nw12.test.js /tmp   # 最後一個參數是截圖／tw.css 的資料夾
cd tools/rules-test && npm test                                      # 規則測試（起模擬器、跑完自動關）
```
- 雲端連不到 CDN：測試自動把 Firebase 換成 `mock/` 的記憶體版、Tailwind 換成 `OUT/tw.css`（第一次會用 `npx tailwindcss` 編）。
- **跑的時候不要同時改檔案**（測試直接讀工作目錄）；要邊改邊跑，複製一份 repo 改埠號。
- 全跑一輪的時間見 §6。`nw4` 偶發逾時（已知），單獨重跑過即可，並記錄次數。

## 3. 怎麼看「過了沒」：結尾的「FAIL 0」是通過，不是失敗
測試的判斷方式不一致，**不要用 `grep FAIL` 判斷**：
| 測試 | 通過時的最後一行 | 失敗時 | 正確的判斷 |
|---|---|---|---|
| 多數（`nw*`、`t*`） | `全部通過`／`FAIL 0（全部通過）`／`FAIL 0` | `N 項失敗`／`FAIL N` ，且中間有 `FAIL <說明>` 行 | **退出碼 0**，而且沒有「開頭是 `FAIL ` 但不是 `FAIL 0`」的行 |
| `nw29 nw30 nw31 nw33 nw34 nw35 nw36` | `FAIL 0（全部通過）`或 `FAIL 0` | `FAIL N` | 同上——總結行本身就叫「FAIL 0」，用 `grep FAIL` 會誤判成有失敗 |
| `seg0` | `no page errors` | 逐行印出 page error，**退出碼仍是 0** | 看**最後一行是不是** `no page errors` |
| `nw16`（後半要 Playwright） | 沒有 Playwright 時印 `SKIP 瀏覽器那一半` | — | SKIP 不算失敗，但代表後半沒跑 |
| 規則測試 | `# pass 145`、`# fail 0` | `# fail N` | 退出碼 0 且 `# fail 0` |

`tools/run-tests.sh` 就是照這張表判斷的。

## 4. 哪些測試對應哪些模組
完整對照（種類、測什麼、涵蓋的模組）在 [`architecture/MODULE-INDEX.md` §H](../architecture/MODULE-INDEX.md)（資料來源 `tools/architecture/map.json`）。常用的：
| 改了… | 至少跑 |
|---|---|
| `nw-data.js`（資料表／純函式） | `nw13 nw18 nw24`（純 node，幾秒）→ 再全跑；模擬器黃金輸出 |
| `nw-battle.js` | `nw2 nw14 nw15 nw19～nw23 nw29` |
| `nw-forge.js`／打造強化 | `nw12 nw28 nw32 nw36` |
| `nw-shop.js` | `nw26 nw28 nw32` |
| 委託板（`nw-board*.js`） | `nw24 nw25 nw27` |
| 支線／菁英（`nw-side.js`、`nw-elite.js`） | `nw34 nw35` |
| 活動（`nw-events.js`、`nw-notice.js`） | `nw8 nw9 nw11 t2` |
| 存檔（`newworld.js` 的 `saveNw`／`loadNw`、`normalizeNw`） | `nw13 nw36 nw12 nw7`，再全跑 |
| 村莊（`nw-village.js`） | `nw10 nw30 nw32` |
| 榮譽碑（`teacher/rank-calc.js`、`nw-rank.js`） | `nw16 nw17` |
| 教師頁（`teacher/*`） | `t1`～`t7`、`nw16` |
| `firestore-rules.txt` | 規則測試；學生端流程 `nw5 nw15` |
| 舊世界（`index.html` 舊世界部分） | `seg0 nw3 nw3b nw6`（覆蓋很少，要手動玩） |

## 5. 寫新測試的慣例
- 編號接在最大的後面（現在下一個是 `nw37`；教師頁是 `t8`）；開頭註解寫「測什麼、對應哪份規格」。
- 用假姓名；開 `window.__RULES = true`；階段與旗標用 `window.__NW_STAGES__` 等覆寫；`localStorage.clear()` 後自己設需要的 key。
- 結尾 `process.exit(fails ? 1 : 0)`，拋例外也要非 0（`.catch(e => { …; process.exit(1) })`）。
- 假 Firebase 沒有的函式要補在 `mock/fs.js`／`auth.js`（先確認是否影響既有測試）。
- 特徵測試（記錄「現在的行為」）：名稱帶 `KNOWN-ISSUE`，註解寫「修好後要把斷言改成什麼」。範例 `nw36`。

## 6. 實測時間
（P1 完成後填入）
