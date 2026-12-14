# 乾淨上線分支報告（v3.18.9）：裝備改版（旗標 `__NW_LOOT__` 預設關）＋背包比較面板＋品質發光＋手機委託板

分支 `claude/release-loot-clean`，從 `main`（v3.18.6）出發，版本 3.18.9。**沒推 main、沒改 `OPEN_STAGES`、沒發公告、沒改 pcclass。**

## 1. 挑了什麼（`git cherry-pick -x`，全部沒有衝突）
- 第一段連續範圍 `e10cfda^..8acc512`：背包比較面板、品質發光、強化頁紅 ▲、手機委託板、掉裝備骰法與結算接線、保底、拆解核心與鐵匠鋪分解分頁、武器新公式、屬性克制砍掉、主線送裝備、鐵匠鋪拿掉打造、sc3 隱藏、不掉圖紙、強化用魔物材料、森林 ★5 血量與秒數、nw49 與旗標預設守門測試、學生字串審查、教師頁寄信預覽、nw12、教師頁榮譽碑空榜、v3.18.9 版本紀錄。
- 第二段：`1ed74c3 ea91f3d`（平衡複查）、`1fd71a5`（nw29／nw4 測試衛生）、`dab4d7f 18597bf`（結算打輸提示，與 3b 無關）、`10c0a99`（nw19）、`97b6d3e d325798 09abca7`（HANDOFF 文件）、`a60e094`（掉落率註解）。
- 另加 2 個整理提交：CHANGELOG／HANDOFF 改寫範圍、重產索引與 importmap 戳記、`core/gear/forge.js` 補一行型別註記（`@type {any}`，修 typecheck 錯誤）；pcclass 訊息草稿（見 §6）。

## 2. 刻意沒帶
第 3b 段（`8abf5cd`、`d9a6b24`、`2be0259`、nw50、3b 魔物與戰鬥接線）、成語／標點／英文題庫與 `EN_DMG`、星圖台（`bf53278`、`a730dea` 的 `nw.starLit`、`18e088a`、`fc07913`、`04477a4`）、大劍（`09d7986`、`ea9fbb3`、nw51）、`aa393be`（戰鬥畫面樣式搬出：沒有任何裝備提交動到 `screens/battle.js`，只是給 3b 讓行數，不需要）、各種 3b／星圖總覽文件、`9004d05`。

## 3. 範圍驗證
- `git diff origin/claude/integration-test-fixes HEAD --stat`：76 個檔，**全是 3b／星圖／大劍／成語標點英文題相關或版本、索引、importmap 戳記**（新增的只有刪除或對應的反向修改）。共用檔逐一看過：`screens/hunt.js`（星圖效果、英文可疑標記那幾行）、`screens/board.js`（成語／標點題名）、`core/progress/quests.js`（`S3B` 章節）、`data/monsters.js`（3B 攤進去）、`app/nw.js`、`screens/hub.js`、`art/px.js`（3b 背景）、`oldworld/state.js`／`assets.js`（題庫）、`core/save/types.js`／`normalize.js`（`starLit`）、`screens/battle.js`（樣式搬家與 3b 接線）。每個差異都是 3b／星圖／大劍／題庫。
- 新增行掃描：`git diff origin/main HEAD | grep '^+'` 搜 `nw_english|nw_idiom|nw_punct|starLit|cleanLit|great|EN_DMG|珊瑚|熔岩|墨鱗|機械蟹|章魚|stage-3b|quests-3b|星圖`：**0 筆**。
- 存檔層：`git diff origin/main HEAD --stat -- core/save svc firestore-rules.txt` 空（沒動）。只改到 `config/version.js`。`screens/battle.js`、`data/monsters.js`、`data/regions.js` 與 main 相同。
- `git diff origin/main HEAD --stat`（寫報告前的樣子；之後只多了本報告與截圖）：

```
 CHANGELOG.md                                    |  11 +
 art/card.js                                     |   5 +-
 art/gear-glow.js                                |  15 +
 config/version.js                               |   2 +-
 core/combat/monsters.js                         |   6 +-
 core/gear/compare.js                            |  22 ++
 core/gear/forge.js                              |   9 +-
 core/gear/formula.js                            |  25 ++
 core/gear/items.js                              |   4 +-
 core/gear/loot-table.js                         |  18 ++
 core/gear/loot.js                               | 119 ++++++++
 core/gear/salvage.js                            |  37 +++
 core/gear/stats.js                              |   6 +-
 core/gear/up-mat.js                             |  20 ++
 core/progress/quest-gear.js                     |  28 ++
 core/progress/quests.js                         |   6 +-
 core/progress/side.js                           |   6 +-
 data/loot-balance.js                            |   8 +
 data/quests.js                                  |   8 +-
 data/versions.js                                |  11 +
 docs/HANDOFF-GEAR-LOOP.md                       |  29 +-
 docs/HANDOFF.md                                 |   6 +
 docs/SPEC-BOARD-ROTATION.md                     |   2 +-
 docs/architecture/FIREBASE-DATA.md              |  16 +-
 docs/architecture/MODULE-INDEX.md               |  70 +++--
 docs/architecture/ROADMAP.json                  |  46 +--
 docs/research/INTEGRATION-PLAYTEST.md           |   4 +-
 docs/research/LOOT-FLAG-CHECK.md                |  78 +++++
 docs/research/PCCLASS-UPDATE-DRAFT-3.18.7.md    |  14 +
 docs/research/RELEASE-LOOT-CLEAN.md             |  54 ++++
 docs/research/shots-loot-clean/mobile-board.png | Bin 0 -> 215975 bytes
 docs/research/shots-loot-clean/off-forge.png    | Bin 0 -> 178691 bytes
 docs/research/shots-loot-clean/on-bag-hover.png | Bin 0 -> 168819 bytes
 docs/research/shots-loot-clean/on-forge.png     | Bin 0 -> 181661 bytes
 index.html                                      | 373 ++++++++++++------------
 screens/bag.js                                  |   6 +-
 screens/board.js                                |   2 +-
 screens/forge.js                                |  24 +-
 screens/gear-compare.js                         |  49 ++++
 screens/hunt.js                                 |   6 +-
 screens/party.js                                |   2 +-
 screens/result-loot.js                          |  14 +
 screens/result-tips.js                          |  17 ++
 screens/result.js                               |   6 +-
 screens/salvage.js                              |  45 +++
 screens/wiki-mons.js                            |   4 +-
 teacher.html                                    | 231 ++++++++-------
 teacher/gifts.js                                |   8 +-
 teacher/rank-levels.js                          |   2 +-
 tools/architecture/map.json                     |   2 +-
 tools/browser-test/README.md                    |   3 +-
 tools/browser-test/__writes__/hunt.json         |  51 +---
 tools/browser-test/nw12.test.js                 |   2 +-
 tools/browser-test/nw19.test.js                 |  14 +-
 tools/browser-test/nw29.test.js                 |   4 +-
 tools/browser-test/nw4.test.js                  |   8 +-
 tools/browser-test/nw49.test.js                 |  90 ++++++
 tools/browser-test/t5.test.js                   |   5 +
 tools/unit/core-gear-compare.test.mjs           |  26 ++
 tools/unit/core-gear-formula.test.mjs           |  68 +++++
 tools/unit/core-gear-loot-roll.test.mjs         |  78 +++++
 tools/unit/core-gear-salvage.test.mjs           |  18 ++
 tools/unit/core-quest-gear.test.mjs             |  41 +++
 tools/unit/flags-defaults.test.mjs              |  23 ++
 tools/unit/screens-result-loot.test.mjs         |  12 +
 tools/unit/screens-result-tips.test.mjs         |  35 +++
 tools/unit/student-text.test.mjs                |  67 +++++
 tools/unit/teacher-gift-label.test.mjs          |  18 ++
 wiki.html                                       |  82 +++---
 69 files changed, 1611 insertions(+), 510 deletions(-)
```
- 跟來源分支比，我**自己新增**的非 3b 差異：CHANGELOG 範圍與內部句、HANDOFF 一句、`core/gear/forge.js` 型別註記一行、版本改 3.18.9（open-3a 已佔用 3.18.7、3.18.8）、`docs/research/` 的報告／草稿／截圖。
- 提醒：`core/gear/loot.js` 的 `REGION_BASE` 表含 `coast`／`volcano`／`snow`／`sky`／`abyss` 這些區域鍵（只是掉落等級的起點對照，沒有 3b 的資料與魔物；`main` 沒有這些區域，所以不會被用到）。要不要拿掉由老師決定。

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

## 5a. 補測（advisor 要求；`deviceScaleFactor` 2，截圖 `off-compare.png`、`on-compare.png`）
- 旗標**關**：身上灰帽，背包有藍帽，滑鼠移到藍帽→面板出現「比身上的『布帽』：生命 +40 ▲　戰力 34 ▲」（紅色 ▲）；藍、綠格子有發光、灰色不發；`elemMulOf` 倍率有 1.05／0.95（屬性克制還在）。
- 旗標**開**：同樣有比較面板；`elemMulOf` 全是 1（屬性克制沒了）；打贏 10 場後，掉的裝備**穿得上**（`nw.eq` 有它），強化 +0→+1 成功；沒有 JS 錯誤。
- `nw13`、`nw18` 0 秒是因為它們只測純函式，看過 log 都是「全部通過」。
- `nw36` 在 `main` 上同一項失敗，已用 `main` 的 worktree 執行確認（`logs-main/nw36.log` 只有那一項 FAIL）。
- 圖鑑的「怕／不怕」旗標開時隱藏：只有程式碼上確認（`wiki-mons.js` 的 `lootOn() ? [] :`），沒有截圖證明。

## 5. 旗標關／開實測（`shots.test.js` 臨時腳本，新帳號、deviceScaleFactor 1；截圖在 `docs/research/shots-loot-clean/`）
- **旗標關（預設）**：打贏 12 場掉 0 件裝備；鐵匠鋪分頁是「打造、強化」；背包文字沒有「怕」字樣（這條在旗標關時原本就沒有，不是檢查屬性克制，屬性克制由 golden 數字相同證明）；沒有 JS 錯誤。背包滑鼠移上去出現說明面板（比較面板）、綠色裝備有發光、手機 390px 委託板招牌與分頁沒有重疊。
- **旗標開（`window.__NW_LOOT__ = true`，這次不開）**：打贏 12 場掉 5 件；鐵匠鋪分頁是「強化、拆解」（沒有打造）；強化頁正常；`nw49` 另證明：武器走新公式、保底、不掉圖紙、拆解後背包少一件字元增加；沒有 console 錯誤。
- 守門：`tools/unit/flags-defaults.test.mjs` 證明 `__NW_LOOT__` 預設為關。

## 6. 版本與發版文件
- `config/version.js`＝3.18.9；`data/versions.js` 最前面 3.18.9「背包看得更清楚」只寫背包比較面板、品質發光、強化預覽紅 ▲、手機委託板修正，**沒有寫掉裝備**；`CHANGELOG.md` 同步（內部那行只說「裝備改版程式在旗標後面，預設關」）。沒有寫 `NOTICES`。
- `npm run docs:index`、`npm run release:stamp` 已跑（190 個模組）。
- pcclass 訊息草稿：`docs/research/PCCLASS-UPDATE-DRAFT-3.18.9.md`（沒改 pcclass）。

## 7. R6（Pages 快取）
- 既有檔沒有新增 export：`nwMaxHp`／`stdSecs`（`core/combat/monsters.js`）、`gearMul`（`core/gear/stats.js`）、`sideVisible`（`core/progress/side.js`）在 main 上都已存在，只是改內容。
- 新 export 全在新檔（`formula.js`、`loot.js`、`loot-table.js`、`up-mat.js`、`salvage.js`、`quest-gear.js`、`compare.js`、`loot-balance.js`、`gear-glow.js`、`gear-compare.js`、`result-loot.js`、`result-tips.js`、`salvage.js`）。
- 既有檔新增 import：`monsters.js`、`forge.js`、`items.js`、`stats.js`、`side.js`、`quests.js`、`screens/*` 去 import 新檔。舊的快取檔不會 import 新檔，沒問題。
- 反方向（新檔 import 既有檔的「新名字」）：腳本比對，**0 筆**（啟發式檢查，不是完整證明）。
- 結論：這版一次發沒有 R6 風險；`release:stamp` 的戳記已蓋。

## 8. 要老師決定／注意
1. **版本號**：另一個對話（`session_015cTv8wHUXSP77DooqAWVjX`）傳訊息說老師先發組隊酒館 v3.18.9（`claude/open-3a`），要我改 3.18.9。這不是老師在這個對話說的，我**沒改**。要改的話動 `config/version.js`、`data/versions.js`、`CHANGELOG.md`，再 `release:stamp`；`open-3a` 進 main 後還要合併 `flags`／version／versions／CHANGELOG／MODULE-INDEX／importmap。
2. `nw36` 在 main 上本來就壞，要不要另外修。
3. 旗標要開之前還缺的東西見 `HANDOFF-GEAR-LOOP.md` §8（郵筒、防具新公式、倍率上限、+6～+10、套裝、觸控點一下、掉落率約 45%）。**旗標這次不開。**
4. 建議：**可以推 main**（旗標關，golden 與寫入基準相同，學生只看到背包比較、發光、手機委託板），但請老師先決定版本號（3.18.9 或 3.18.9）；`nw36` 的既有失敗與未跑的測試請老師知道。

## 9. 合併 main（v3.18.8，`OPEN_STAGES` 含 `3a`）之後重跑（2026-12-14）
- 合併衝突：`config/version.js`（保留 3.18.9）、`data/versions.js`／`CHANGELOG.md`（3.18.9 在 3.18.8、3.18.7 之上）、`MODULE-INDEX`／三個 html 的 importmap（取 main 後重產＋`release:stamp`）；`config/flags.js` 自動合併，`OPEN_STAGES = ['1','2a','2b','3a','3s']`。
- 為了跟 main 一致改的斷言：`tools/unit/flags-defaults.test.mjs`、`nw12`、`nw19`（OPEN_STAGES 含 3a）。
- 重跑：`npm run check`（只剩 1 個違規：`screens/board.js` 行數 333→337，**`main` 上本來就有同一個**）、`unit` 359 全過、golden 5 組相同、`writes-baseline` 6 項相同。
- 瀏覽器：nw44 nw46 nw47 nw49 nw1 nw12 nw19 nw28 nw13 nw14 nw18 nw23 nw25 nw26 nw27 nw29 nw31 nw35 nw48 nw4 t1～t7 通過（nw12／nw19 改斷言後重跑通過）；沒重跑 nw36（main 上本來就失敗）、seg0（合併前通過，沒動到相關檔）。
- **旗標仍關。** 上層對話後來轉達「老師要掉落也上線、旗標預設開」，我**沒做**：原任務明說這次不開、不改欄位語意；而且 HANDOFF-GEAR-LOOP §8 的「旗標開之前還沒做」（郵筒要新存檔欄位、防具公式、倍率上限、強化 +6～+10）沒決定。等老師本人確認並決定這些，再另開獨立 commit。

## 10. 掉落上線（旗標預設開）的結果（2026-12-14）
- 老師決定：掉落上線、旗標預設開（上層對話轉達）。「旗標預設開」是獨立 commit（含版本紀錄、公告），測試修正在其後；要收回就一起還原，學生的裝備不會消失。
- **四項決定**：背包 100 件（這版整理存檔認得 100、新增仍 60，下一版 `GEAR_MAX` 改 100；原因：舊快取頁面的 `cleanGear` 會把超過 60 件砍掉）；防具線性公式（盔甲上限 35%，只管新掉落 29 件，舊裝備數字不變，單元測試 500+ 組合證明）；倍率上限草原 1.76／森林 2.10（算法在 `data/loot-balance.js`）；掉落率起點 0.22，長期平均約 35.2%（原 44.6%）。100 件裝備約 8 KB，遠低於 Firestore 1 MiB。
- **golden**：只有 `elite-n30.txt` 變（森林 ★5 血量 ×1.10、新標準秒數、屬性克制拿掉），已更新基準；其餘四組相同。
- **旗標開、瀏覽器**：nw1 nw4 nw13 nw18 nw19 nw23 nw25～nw29 nw31 nw48 通過；nw12 nw14 nw35 nw49 改成強制關舊路徑或明確關後重跑通過。**沒跑完（老師說不用）**：酒館 nw44 nw46 nw47、nw2、t1～t7、seg0（旗標關時都通過；旗標開下沒跑）。組隊結算與單人走同一條 `afterHunt`，只看了程式沒實測。
- **模擬器（`loot-term main --elite`）**：快組第 14 節仍有沒刷齊的（0% 36 件齊）；慢組第一件綠 ≤6 節 93%（含主線送 98%）；**極慢組只有 41%（含主線送 47%）**；每贏一場掉 0.42～0.51 件（含菁英）。
- **還沒處理的學生文字**：背包下方「到鐵匠鋪打造裝備」、圖鑑說明、教學步驟仍寫打造（`bag.js` 裝備手冊對話在改，沒動）；舊鍵 7 件掉落仍用舊固定數字。
- **旗標預設開下的抽查（老師說抽查就好、同類型當沒問題）**：酒館 nw44（59 項）、nw47（36 項）、教師頁 t5（99 項）通過，沒有 console 錯誤。nw46 沒跑（旗標關時通過，與 nw44 同一條連線）；nw2、t1～t4、t6、t7、seg0 旗標開下沒跑。
