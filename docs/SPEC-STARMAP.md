# 星圖台（第 5 段）規格：先做好資料與規則，不開放

> 來源：GDD §19（獵人等級與星圖天賦）、RELEASE-STAGES「5」。建立 2026-12-12。狀態：**骨架**（資料、純函式、單元測試、畫面骨架），沒接村莊、沒存檔、沒接戰鬥。

## 1. 做好了
| 東西 | 檔案 |
|---|---|
| 47 顆星（起點 1＋六個區塊各 7＋皇冠 4）、位置、說明、效果數字 | `data/starmap.js` |
| 能不能點（`whyNot`）、點亮（`lightStar`）、重置（`resetStars`）、整理存檔（`cleanLit`）、效果加總（`starEffects`） | `core/progress/starmap.js` |
| 畫面骨架：星圖、滑過看說明、會閃的「可以點」、皇冠星點之前確認、免費重來 | `screens/starmap.js`（`renderStarmap(host, { have, lit, esc, onChange, confirm })`，沒有任何檔 import 它） |
| 單元測試 | `tools/unit/core-starmap.test.mjs` |

## 2. 規則（照 GDD §19.2、§19.3）
- 每顆花 1 顆星；星星來自 HR 升級（`nw.stars`）。只能點跟亮著的星連在一起的；隨時免費重置。
- 小星＝一點點數值；大星＝新能力；皇冠星＝很強但有代價（點之前跳確認）。
- 銅牆鐵壁（不能換線）跟風之子（不能舉盾）不能一起點；拿拳套時銅牆鐵壁變灰、拿大劍時風之子變灰（`CROWN_DEAD`）。
- 現在的戰鬥是「換線＝閃避、Alt 舉盾＝防禦」，GDD 的「閃避／防禦有效時間」在說明裡改寫成「換線更好躲」「舉盾多 0.3 秒」。

## 3. 開放前還要做（要老師決定的有 ★）
1. 存檔欄位 `nw.starLit` **已加**（2026-12-13，`core/save/normalize.js` 用 `cleanLit` 整理；老師同意「權限都給你」後自己做的，沒改 Firestore 規則；寫入基準與快照已更新）。
2. ★ 畫面樣子：老師看過骨架再定（村莊建築 `star` 已經在 `data/village.js`，`wip: '5'`、Lv12）。
3. 效果接戰鬥：**已接三項（2026-12-13）：`dmgPct`（打字傷害）、`coinPct`（字元）、`expPct`（經驗）**，沒點亮＝一個數字都不變；其餘鍵還沒接（要先模擬）。原本寫的：`starEffects` 的鍵（`dmgPct dodgeNextPct guardHeal shieldSec coinPct…`）逐項接進 `screens/battle.js`／`app/reward.js`；**接之前用 `tools/nw-sim` 模擬**（現在的數字是 GDD 的起點，沒驗過）。
4. 第一次升 HR 帶進星圖的教學（GDD §19.4）、村莊頂列 ⭐ 閃光。
