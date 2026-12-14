# 乾淨上線分支報告：裝備改版（旗標 `__NW_LOOT__` 預設關）＋背包比較面板＋品質發光＋手機委託板

分支 `claude/release-loot-clean`，從 `main`（v3.18.6）出發，版本 3.18.7。**沒推 main、沒改 `OPEN_STAGES`、沒發公告、沒改 pcclass。**

## 1. 挑了什麼（`git cherry-pick -x`，全部沒有衝突）
- 第一段連續範圍 `e10cfda^..8acc512`：背包比較面板、品質發光、強化頁紅 ▲、手機委託板、掉裝備骰法與結算接線、保底、拆解核心與鐵匠鋪分解分頁、武器新公式、屬性克制砍掉、主線送裝備、鐵匠鋪拿掉打造、sc3 隱藏、不掉圖紙、強化用魔物材料、森林 ★5 血量與秒數、nw49 與旗標預設守門測試、學生字串審查、教師頁寄信預覽、nw12、教師頁榮譽碑空榜、v3.18.7 版本紀錄。
- 第二段：`1ed74c3 ea91f3d`（平衡複查）、`1fd71a5`（nw29／nw4 測試衛生）、`dab4d7f 18597bf`（結算打輸提示，與 3b 無關）、`10c0a99`（nw19）、`97b6d3e d325798 09abca7`（HANDOFF 文件）、`a60e094`（掉落率註解）。
- 另加 2 個整理提交：CHANGELOG／HANDOFF 改寫範圍、重產索引與 importmap 戳記、`core/gear/forge.js` 補一行型別註記（`@type {any}`，修 typecheck 錯誤）；pcclass 訊息草稿（見 §6）。

## 2. 刻意沒帶
第 3b 段（`8abf5cd`、`d9a6b24`、`2be0259`、nw50、3b 魔物與戰鬥接線）、成語／標點／英文題庫與 `EN_DMG`、星圖台（`bf53278`、`a730dea` 的 `nw.starLit`、`18e088a`、`fc07913`、`04477a4`）、大劍（`09d7986`、`ea9fbb3`、nw51）、`aa393be`（戰鬥畫面樣式搬出：沒有任何裝備提交動到 `screens/battle.js`，只是給 3b 讓行數，不需要）、各種 3b／星圖總覽文件、`9004d05`。

## 3. 範圍驗證
- `git diff origin/claude/integration-test-fixes HEAD --stat`：76 個檔，**全是 3b／星圖／大劍／成語標點英文題相關或版本、索引、importmap 戳記**（新增的只有刪除或對應的反向修改）。共用檔逐一看過：`screens/hunt.js`（星圖效果、英文可疑標記那幾行）、`screens/board.js`（成語／標點題名）、`core/progress/quests.js`（`S3B` 章節）、`data/monsters.js`（3B 攤進去）、`app/nw.js`、`screens/hub.js`、`art/px.js`（3b 背景）、`oldworld/state.js`／`assets.js`（題庫）、`core/save/types.js`／`normalize.js`（`starLit`）、`screens/battle.js`（樣式搬家與 3b 接線）。每個差異都是 3b／星圖／大劍／題庫。
- 新增行掃描：`git diff origin/main HEAD | grep '^+'` 搜 `nw_english|nw_idiom|nw_punct|starLit|cleanLit|great|EN_DMG|珊瑚|熔岩|墨鱗|機械蟹|章魚|stage-3b|quests-3b|星圖`：**0 筆**。
- 存檔層：`git diff origin/main HEAD --stat -- core/save svc firestore-rules.txt` 空（沒動）。只改到 `config/version.js`。`screens/battle.js`、`data/monsters.js`、`data/regions.js` 與 main 相同。
- `git diff origin/main HEAD --stat` 共 63 個檔（清單見提交；全是裝備、背包、委託板、文件、測試、版本與索引）。

## 4. 測試結果
| 項目 | 結果 |
|---|---|
| `npm run check` | 通過（新增違規 0、資料表錯誤 0、題庫 0） |
| `npm run unit` | 359 項全過 |
| `npm run typecheck` | 剩 1 個錯：`svc/level-board.js(44,3)`，**`main` 上本來就有**；`core/gear/forge.js` 的那個錯已修 |
| `bash tools/golden/check.sh` | 5 組全部相同（旗標關＝舊學生數字不變） |
| `writes-baseline --check` | 6 項（login、hunt、craft、shop、mail、bug）全相同；一次通過，沒遇到 hunt 時好時壞 |
| 瀏覽器（分批，`TH_PORT=88xx`） | 通過 27 支：nw1 nw4 nw12 nw13 nw14 nw18 nw19 nw23 nw25 nw26 nw27 nw28 nw29 nw31 nw35 nw44 nw46 nw47 nw48 nw49 seg0 t1～t7 |
| `nw36` | **失敗 1 項**（「打開委託板後 board 排出來了」）；**在 `main` 上同一項也失敗**，不是這次造成的 |
| 沒跑 | 全套；規則測試（`--no-rules`）；impact 挑出 36 支，超過 10 支，依 WORKFLOW §4 人工挑了上列（含老師指定的酒館與背包／鐵匠鋪／委託板／教師頁相關），未跑：nw2 nw5 nw7～nw11 nw15～nw17 nw20～nw22 nw24 nw32～nw34 nw42 |

注意：`nw13`、`nw18` 顯示 0 秒（很快就過），沒細查是不是測試本身很短。

## 5. 旗標關／開實測（`shots.test.js` 臨時腳本，新帳號、deviceScaleFactor 1；截圖在 `docs/research/shots-loot-clean/`）
- **旗標關（預設）**：打贏 12 場掉 0 件裝備；鐵匠鋪分頁是「打造、強化」；背包文字沒有「怕」字樣（這條在旗標關時原本就沒有，不是檢查屬性克制，屬性克制由 golden 數字相同證明）；沒有 JS 錯誤。背包滑鼠移上去出現說明面板（比較面板）、綠色裝備有發光、手機 390px 委託板招牌與分頁沒有重疊。
- **旗標開（`window.__NW_LOOT__ = true`，這次不開）**：打贏 12 場掉 5 件；鐵匠鋪分頁是「強化、拆解」（沒有打造）；強化頁正常；`nw49` 另證明：武器走新公式、保底、不掉圖紙、拆解後背包少一件字元增加；沒有 console 錯誤。
- 守門：`tools/unit/flags-defaults.test.mjs` 證明 `__NW_LOOT__` 預設為關。

## 6. 版本與發版文件
- `config/version.js`＝3.18.7；`data/versions.js` 最前面 3.18.7「背包看得更清楚」只寫背包比較面板、品質發光、強化預覽紅 ▲、手機委託板修正，**沒有寫掉裝備**；`CHANGELOG.md` 同步（內部那行只說「裝備改版程式在旗標後面，預設關」）。沒有寫 `NOTICES`。
- `npm run docs:index`、`npm run release:stamp` 已跑（190 個模組）。
- pcclass 訊息草稿：`docs/research/PCCLASS-UPDATE-DRAFT-3.18.7.md`（沒改 pcclass）。

## 7. R6（Pages 快取）
- 既有檔沒有新增 export：`nwMaxHp`／`stdSecs`（`core/combat/monsters.js`）、`gearMul`（`core/gear/stats.js`）、`sideVisible`（`core/progress/side.js`）在 main 上都已存在，只是改內容。
- 新 export 全在新檔（`formula.js`、`loot.js`、`loot-table.js`、`up-mat.js`、`salvage.js`、`quest-gear.js`、`compare.js`、`loot-balance.js`、`gear-glow.js`、`gear-compare.js`、`result-loot.js`、`result-tips.js`、`salvage.js`）。
- 既有檔新增 import：`monsters.js`、`forge.js`、`items.js`、`stats.js`、`side.js`、`quests.js`、`screens/*` 去 import 新檔。舊的快取檔不會 import 新檔，沒問題。
- 反方向（新檔 import 既有檔的「新名字」）：腳本比對，**0 筆**（啟發式檢查，不是完整證明）。
- 結論：這版一次發沒有 R6 風險；`release:stamp` 的戳記已蓋。

## 8. 要老師決定／注意
1. **版本號**：另一個對話（`session_015cTv8wHUXSP77DooqAWVjX`）傳訊息說老師先發組隊酒館 v3.18.7（`claude/open-3a`），要我改 3.18.8。這不是老師在這個對話說的，我**沒改**。要改的話動 `config/version.js`、`data/versions.js`、`CHANGELOG.md`，再 `release:stamp`；`open-3a` 進 main 後還要合併 `flags`／version／versions／CHANGELOG／MODULE-INDEX／importmap。
2. `nw36` 在 main 上本來就壞，要不要另外修。
3. 旗標要開之前還缺的東西見 `HANDOFF-GEAR-LOOP.md` §8（郵筒、防具新公式、倍率上限、+6～+10、套裝、觸控點一下、掉落率約 45%）。**旗標這次不開。**
4. 建議：**可以推 main**（旗標關，golden 與寫入基準相同，學生只看到背包比較、發光、手機委託板），但請老師先決定版本號（3.18.7 或 3.18.8）；`nw36` 的既有失敗與未跑的測試請老師知道。
