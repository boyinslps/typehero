# 改動影響評估

> 改任何檔之前，先回答：誰 import 它？哪些測試會碰到它？哪份文件寫了它？有沒有碰旗標或 Firestore？下面是手動做法；P1 的 `tools/architecture/impact.mjs` 會自動做前三件。

## 1. 手動查（沒有腳本也做得到）
```bash
grep -rn "from './nw-forge.js'" *.js teacher/ index.html          # 誰 import 這個檔
grep -rn "doCraft" --include=*.js --include=*.html . | grep -v node_modules   # 這個函式誰在用
grep -rln "nw-forge" tools/browser-test/*.test.js docs/            # 哪些測試與文件提到它
grep -n "OPEN_STAGES\|__NW_STAGES__" -r nw-data.js newworld.js tools/browser-test | head   # 旗標與測試覆寫
```
- 依賴方向：`screens（nw-*.js、newworld.js）→ nw-data.js`；教師頁 → `teacher/nw.js` → 學生端。沒有循環（`node tools/architecture/dependency-scan.mjs` 確認）。
- 被最多檔 import 的：`nw-data.js`（18）、`teacher/nw.js`（16）、`teacher/util.js`（13）、`teacher/fb.js`（12）。改它們的 export 簽名＝大範圍影響。

## 2. 手動檢查表（改完逐項打勾）
| 項目 | 問自己 |
|---|---|
| **import 與 export** | 我改名、刪除、改簽名的 export 有誰在用？（不要刪舊 export；新增先上線一版） |
| **存檔欄位** | 有沒有新增／改欄位？舊存檔讀得進來嗎（`normalizeNw`）？有沒有 `delete` 存檔的鍵（改成歸 0）？有沒有寫 `undefined`／巢狀陣列？ |
| **Firestore** | 會不會碰到新的集合或欄位？規則允許嗎（`firestore-rules.txt`、`FIREBASE-DATA.md`）？學生端有沒有讀到只有老師能讀的集合？ |
| **旗標與階段** | 動到 `OPEN_STAGES`、`BOARD_ROT`、`SIDE_ON`、`ELITE_ON`、`LV_GATE`、`v2On` 嗎？（沒有老師同意不能動；新行為用旗標包、預設＝舊行為） |
| **手抄的資料** | 這個資料有別處手抄嗎？（禮物種類 `REWARD`↔`teacher/gifts.js`、`curves.mjs GEAR_V2`、區域魔物在模擬器） |
| **教師頁** | 學生端函式改了，`teacher/nw.js` re-export 的名字還在嗎？教師頁讀的欄位（`mg_scores.nw.*`）有變嗎？ |
| **數值** | 動到平衡數字嗎？用 `tools/nw-sim/` 重算、跑黃金輸出；不憑感覺調 |
| **測試** | 相關測試跑過了嗎（`TESTING-GUIDE.md §4`）？有新行為就有新測試嗎？ |
| **文字與美術** | 給學生看的字是白話嗎？新畫面用 `px-*`、`PX` 嗎？手機 390 寬不橫向捲動？ |
| **文件** | 規格／GDD／HANDOFF／MODULE-INDEX／`map.json` 要同步嗎？發版要做 `CLAUDE.md` 的清單嗎？ |
| **快取** | 發版瞬間新舊 html／js 混搭會壞嗎（R6）？ |

## 3. 高風險區（動之前先停一下）
| 區域 | 為什麼 | 先讀 |
|---|---|---|
| `newworld.js` 的 `saveNw`／`pushCloud`／`loadNw` | 正式存檔路徑；merge 語意；雙分頁 | `FIREBASE-DATA.md §3`、`DATA-FLOW.md` |
| `normalizeNw`／`cleanGear` | 舊存檔相容；改壞所有舊玩家都受影響 | `nw13`、`nw36` |
| `firestore-rules.txt` | 老師自己貼到主控台；要有規則測試 | `FIREBASE-DATA.md §1` |
| `nw-data.js` 的 export | 18 個檔＋12 支模擬器依賴 | `MODULE-INDEX.md` |
| `index.html` 舊世界 | 6,850 行、幾乎沒測試 | `META-GROWTH.md`、`BALANCE.md` |
| `OPEN_STAGES` 與對外訊息 | 對外只寫已上線的功能 | `RELEASE-STAGES.md` |
