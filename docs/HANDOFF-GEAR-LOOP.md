# 交接：刷寶掉裝備（武器與防具循環）施工

> 寫給下一個接手施工的 AI。建立 2026-12-12。規格是 [`SPEC-GEAR-LOOP.md`](SPEC-GEAR-LOOP.md) **第 4 版**，以它為準；這份只講「怎麼做、照什麼順序、哪裡會踩坑」。
> 設計討論的白板（老師看的圖）：https://claude.ai/artifact/MuHSWvvmGDgSNZGrrizt2s
> 審查意見：分支 `claude/review-gear-loop` 的 `docs/REVIEW-GEAR-LOOP.md`（第 2 版時寫的，部分已被老師後來的決定取代，以規格為準）。

## 0. 先讀（照順序）
1. `CLAUDE.md`、`docs/development/AI-CONTEXT.md`、`docs/development/WORKFLOW.md`
2. `docs/SPEC-GEAR-LOOP.md`（整份）
3. `docs/SPEC-ENHANCE-10.md`（強化 +6～+10，已定案、還沒實作）
4. `docs/architecture/MODULE-INDEX.md` 查檔；`node tools/architecture/impact.mjs <檔>` 查影響

## 1. 一段話講清楚要做什麼
鐵匠鋪**不再打造**。裝備只從**打魔物掉**和**主線送**。掉一件裝備分三步：**骰品質**（全部魔物共用一張品質表，看星級，灰～橙）→ **骰裝備**（共用裝備表，挑這隻魔物會掉、這個品質會出現的；還沒有的優先）→ **骰數值**（等級 × 品質倍率 × 骰到的數）。裝備等級＝區域起點＋星級（草原 Lv1～5、森林 Lv6～10）。**金色不會掉**，只從特殊管道。材料改成**強化物資**（+1～+4、+6～+9 用那隻魔物的普通材料；+5、+10 是節點，用稀有一點／稀有材料）。鐵匠鋪只剩**強化**與**拆解**（學生自己勾，不自動）。**屬性克制砍掉**（屬性只剩外觀，魔物的怕／不怕不再顯示）。學生**看不到骰到的數**，滑鼠移上去（觸控點一下）才出現完整裝備面板，每項後面標 ▲紅（比身上好）▼綠（比身上差）。委託板**每區一塊**。

## 2. 已定案（老師 12-10～12-12，不要再改）
- 照魔物獵人的「刷」，但改成刷寶掉裝備；裝備途徑＝主線＋打怪。
- 品質＝顏色；**品質跟區域無關**，每區都掉灰～橙；星級決定機會；金色只從特殊管道。
- 骰品質 → 骰裝備 → 骰數值；不是每件都有橙色，每件寫明品質區間。
- 等級要進公式，森林一定比草原高；草原的橙色會比原本的武器強。
- 沒有另外的「品相」星星；品質高的會發光（灰不發光 → 金最亮）。
- 每隻魔物固定掉 1～2 套＋主題武器；泡泡蛙只住草原、只有 1 套（第 2 段 6 套 24 件＋12 把主題武器）。
- 強化節點 +5、+10；強化不升品質。
- 不自動拆解；到鐵匠鋪拆解換材料＋字元；背包滿了先放郵筒。
- 稀有材料與掉裝備的保底：每隻魔物各自算、不顯示、累進機率。
- 掉裝備**不限一天前 4 場**。
- 屬性克制砍掉；屬性留外觀；魔物怕／不怕一起拿掉；魔物招式的燃燒、中毒、寒冰照舊。
- 數字不直接顯示；滑鼠移上去看完整面板＋紅升綠降比較；**全遊戲統一紅升綠降**。
- 委託板每區一塊、彼此獨立；組隊（3a）開了以後可以加入同學的房間補魔物。
- 學生進森林後不回草原不是問題；慢組缺字元由老師的活動補；老師另外提供材料自選、商店。

## 3. 還沒定（規格 §9）：**動到這些之前先問老師，不要自己決定**
- 0a. 公式與數字範圍、**每件裝備多存「等級」「骰到的數」兩個欄位**（Firestore 欄位語意，必須老師同意）。
- 0. 金色從哪些特殊管道拿、各給哪一件。
- 2. 掉裝備機率起點 35%、還沒有的優先 7 成。
- 3. 各星級的顏色機率表。
- 4. +5 用稀有一點、+10 用稀有材料。
- 5. 主線送裝備的表（§3.3）。
- 6. 套裝效果（2 件小數值、4 件只給外觀與稱號）。
- 還有：觸控「點一下」也開面板（我建議要，老師還沒回）。

第 A 步（模擬）可以先用規格裡的起點數字做，結果給老師看了再定。

## 4. 施工順序（一步一個分支或一組提交，每步做完回報老師）

**從 `main` 開新分支**（例 `claude/gear-loop-impl`）。**不要**接在 `claude/new-gear-sets` 上做：那條分支有暫停的 3.18.6（版本號、`NOTICES`、`VERSION_LOG` 都寫了已經作廢的 7 件藍裝）。要用的東西從那條分支拿：
- `docs/SPEC-GEAR-LOOP.md`、這份交接（`git checkout origin/claude/new-gear-sets -- docs/SPEC-GEAR-LOOP.md docs/HANDOFF-GEAR-LOOP.md`）
- 7 件的像素圖可以參考 commit `5ce6406` 的 `art/weapons.js`（`recolor` 換色做法）、`art/icons.js`（`GR.wolf_helm` 等）

### A. 模擬與數字（不改遊戲程式）
- 在 `tools/nw-sim/` 做新的學期代理人（可以從 `bal2b-term.mjs` 複製改）：每場照規格掉裝備（三步）、強化（新材料規則）、拆解、穿最好的；**沒有打造、沒有屬性**；不限一天前 4 場。
- 代理人要會切區域回去打（現在的 `pickTarget` 進森林就不回草原）。
- 算出並交給老師：掉落率、顏色表、等級公式的實際分布；**魔物血量、標準秒數（`data/std-secs.js`）、`GEAR_CAP` 與防具上限要怎麼重算**（新公式森林橙 +10 約 200，現在最強 130）。
- 驗收（規格 §10 最後一條）：快組第 14 節仍有沒刷齊的；慢組第一件綠 ≤ 第 6 節；每一套至少 X% 的中組湊到 2 件；每個獎勵條件 P25 做得到；快慢差距的數字列出來給老師看（不限 4 場的取捨）。
- 結果寫成 `docs/research/BALANCE-GEAR-LOOP.md`。**老師點頭才進 B。**

### B. 第一次發版：「認得」新東西，但還不掉落（R6 兩段發版）
- 為什麼要先發這一版：`core/gear/legacy.js` 的 `cleanGear` 會**丟掉顏色不在 `GEAR_COLORS`、或 `k` 不認得的裝備**。如果直接開始掉紫、橙或新裝備，還開著舊頁面的學生一存檔，那件就不見。
- 這版做：`GEAR_COLORS`／`GEAR_TB`／`POWER_BASE`／`COLOR_MUL` 加紫、橙、金；全部新裝備的資料列（名字、部位、品質區間、主題屬性）與像素圖；`normalizeNw` 補「等級」「骰到的數」的預設（舊裝備：等級照顏色估、骰到的數取中間）。**這時還沒有任何路徑會掉出新東西。**
- 新增 export 這一版只出、下一版才給別的檔 import（Pages 快取 R6）。
- `data/gear.js`、`data/weapons.js` 是「舊大檔只減不增」（`check-boundaries --strict` 會擋）：新資料放新檔（像 `data/gear-blue.js` 那樣攤進去）。

**B 的實作記錄（分支 `claude/gear-loop-stepB`，內部分支、未發版）**：
- 新檔：`data/gear-loot.js`（29 件新裝備、`OBTAIN_COLORS`、`LV_BY_COLOR`）、`core/gear/fields.js`（`gearFields`／`cleanAffix`）、`data/schema/gear-loot.js`。
- 存檔認得六色（`GEAR_COLORS`）；「現在拿得到」只有灰綠藍（`OBTAIN_COLORS`），schema 擋打造配方用紫橙金。紫橙金的 `GEAR_TB`／`POWER_BASE`／`COLOR_MUL` 是**佔位**，步驟 D 照新公式重算。
- 新裝備**不**放進 `GEAR_DEFS`／`EXTRA_WEAPONS`（見 `docs/research/GEAR-KEY-MAP.md`）。步驟 D 要讓它們可掉落、可送時，從 `LOOT_DEFS` 讀品質區間 `q`。
- 新欄位 `lv`、`r`、`af` 見 `docs/architecture/FIREBASE-DATA.md`。`firestore-rules.txt` 沒有裝備欄位白名單，不用改。
- R6：新 export 都在新檔裡；`legacy.js`／`forge.js`／`items.js`／`weapons.js`／`look.js` 只 import 新檔。**下一版**才可以讓其他既有檔 import `data/gear.js` 新增的東西（這次沒有新增）。發版時記得 `npm run release:stamp`（新增了 3 個模組）。

### C. 委託板每區一塊
- `core/board/rot-goal.js`、`screens/board.js`、`nw.board`（每區一組；舊存檔那組放進最高區域）；`SPEC-BOARD-ROTATION.md` 一起改。測試照 `impact.mjs`。

**C 的實作記錄（同一個分支）**：核心做完（`core/board/regions.js`、`core/save/boards.js`、`nw.boards`），規格寫在 `SPEC-BOARD-ROTATION.md` §11。**畫面 2026-12-12 做完了（v3.18.6 已上 main）**：`screens/board-tabs.js`（開兩區以上才有分頁、目標不在這區時提示），測試 `nw48`。下面是當時的待辦，已作廢：`screens/guild.js` 現在只開「最高的開放區域」那塊；區域分頁、鎖住區域的提示、「任務單在迷霧森林的板子上」這類提示，要先給老師看樣稿再做（WORKFLOW §3）。待老師決定：刷新次數合算還是每區各算（預設合算）、先開哪一塊、分頁版面、`nw.boards` 新欄位。

### D. 第二次發版：開始掉裝備
- 掉裝備（`screens/hunt.js` 結算）、保底（`bpDry` 的 `g:魔物` 鍵）、背包滿了走郵筒（`app/reward.js`）。
- 鐵匠鋪：拿掉打造分頁；強化改成「那隻魔物的材料」（`upCheck` 現在用 `pickAny`；初心武器、布套維持任意同色）；新增拆解。
- 屬性克制：`core/gear/stats.js` 的 `gearMul`／`elemMulOf` 不乘屬性；委託板、圖鑑、戰鬥畫面拿掉怕／不怕（資料欄位 `fear`／`resist` 先留著）。
- 裝備面板：滑鼠移上去（觸控點一下）、紅升綠降；全遊戲找出所有「變好／變差」的顏色統一。
- 主線與支線改寫：1-5（打造一件）、1-6、2-3（做出藍色）、3-3（三格綠以上）、圖紙獎勵（1-4、2-2、3-2）、菁英給圖紙（`core/combat/elite.js` `eliteWinReward`）、支線 `sc3`（學會 3 張圖紙）。舊存檔的 `nw.bp` 留著不刪。
- 教師頁「給東西」的裝備清單（`teacher/gifts.js`、`data/rewards.js` 的 gear）要能選等級。

### E. 美術
- 6 套 24 件＋12 把主題武器的像素圖（`docs/UI-ART-SPEC.md` §7 檢查表；用 `PX`，不放圖檔）；依顏色的光暈（背包、人物身上 `core/gear/look.js`、結算）。

## 5. 每一步都要守的
- **不推 `main`、不改 `OPEN_STAGES`、不發公告**，老師明說才做。版本號只加最後一碼。
- 測試範圍：`node tools/architecture/impact.mjs <改的檔>` 的「跑法（平常）」＋`npm run check`；動到存檔（`core/save/`、`svc/save.js`）要加跑「改了對外介面才加跑」那列，並跑 `node tools/browser-test/writes-baseline.mjs --check`。
- 給學生看的字白話（`GDD-NEWWORLD.md` §2.3）；寫「材料」不寫「素材」；倒下不說死亡。
- 存檔不 `delete` 鍵；不寫 `undefined`、巢狀陣列；Firebase／localStorage 只經 `svc/`。
- 數值一律用模擬器定，不憑感覺。

## 6. 已知的坑（這次 session 踩過）
- `npm run check` 的 `check-boundaries --strict` 會擋 `data/gear.js`、`data/weapons.js` 行數增加（行數算法比 `wc -l` 多 1）。
- 新增或改檔頭要 `npm run docs:index`；新增模組要 `npm run release:stamp`。
- 改了魔物 `rare`／掉落，`tools/unit/__snap__/core-combat.json`、`core-gear.json` 的快照會變（`UPDATE_SNAP=1 node --test tools/unit/core-*.test.mjs`），每一個差異都要說得出原因。
- `tools/browser-test/nw13.test.js` 寫死每隻魔物的圖紙張數；`t5.test.js` 檢查教師頁圖紙清單。拿掉圖紙時這兩支要一起改。
- `nw12` 在 `main` 上本來就失敗（它還檢查 `OPEN_STAGES` 不含 `2a`），不是你造成的；要修請另外說。
- 瀏覽器測試用 `TH_PORT=88xx bash tools/run-tests.sh <名稱…>`，一次跑太多會超過 15 分鐘逾時，分批跑。
- 雲端沒有 `data-private/profiles.json`，模擬器會自動改用 `data-public/` 的匿名匯出（284 人），結果可以用。

## 7. 回報給老師
做了什麼（分支、提交）、模擬或測試結果（哪幾支、通過幾項，沒跑的老實說）、老師要做或要決定的事。


## 8. 進度更新（2026-12-12 整合試玩後；v3.18.6 已上 main，v3.18.8 在分支上）
- **B、C 都已上線**（存檔認得新東西、委託板每區一塊＋分頁）。報告：[`research/INTEGRATION-PLAYTEST.md`](research/INTEGRATION-PLAYTEST.md)。
- **D、E 先做掉不用等老師決定的部分**（分支 `claude/integration-test-fixes`，v3.18.6 之後的提交；沒上 main、沒發版）：
  - 背包滑鼠移到裝備上＝完整說明＋跟身上同一格比，**紅升綠降**（`core/gear/compare.js`、`screens/gear-compare.js`）。觸控「點一下開面板」老師還沒決定，現在觸控點一下仍是直接穿上。「全遊戲統一紅升綠降」其他畫面（強化頁、結算…）還沒統一。
  - 背包格子、人物卡裝備格依品質發光（`art/gear-glow.js`）。人物身上、結算畫面的光暈還沒做。
- **步驟 D 的「旗標開才生效」部分都做了：`window.__NW_LOOT__ = true`（`core/gear/formula.js` 的 `lootOn()`，正式站預設關，關著時所有人的數字與畫面一個都不變，`tools/unit/flags-defaults.test.mjs` 守著）**。旗標開時：
  - 打贏掉裝備（`core/gear/loot.js`：骰品質→骰裝備→骰數值；35%＋每沒掉一場 +10%、還沒有的優先 7 成、顏色表、降一級再找、降到底往上找；`screens/hunt.js`、結算 `screens/result-loot.js`）。
  - 武器攻擊力走新公式（`core/gear/formula.js` 的 `weaponAtk`，橙 ×1.32）；**防具仍用舊表**（公式要老師選線性換算或規格字面）。
  - 屬性克制沒了（`gearMul`／`elemMulOf`）、倍率上限先放寬到 2.2（**佔位**，每區 1.77／2.00 要模擬後定）、圖鑑與背包的「怕／不怕」文字隱藏。
  - 主線送裝備（`core/progress/quest-gear.js`；1-4、1-7、2-2、3-2；原本的圖紙不再送）。
  - 鐵匠鋪沒有「打造」分頁、多「分解」分頁（程式裡仍叫 salvage／拆解）（`screens/salvage.js`、`core/gear/salvage.js`；退多少是起點數字）；主線 1-5、2-3 先隱藏。
  - 測試：單元 `core-gear-loot-roll`、`core-gear-formula`、`core-gear-salvage`、`core-quest-gear`；瀏覽器 `nw49`。
  - 森林 ★5 血量 ×1.10、森林 ★5 的新標準秒數（`data/loot-balance.js`，`core/combat/monsters.js` 的 `nwMaxHp`／`stdSecs`；BALANCE-GEAR-LOOP §6 的建議值）。
  - 強化用「那隻魔物的材料」：+1～+4 用牠的第 1 種材料、+5 用第 2 種（稀有一點的）（`core/gear/up-mat.js`；掉落表搬到 `core/gear/loot-table.js` 避免循環）。初心武器、布套、老師送的仍是「同色以上任意材料」。
  - 不再掉圖紙（一般魔物與菁英都不掉；菁英打贏一定掉一件裝備，走 `lootAfterWin`）；支線 `sc3`（學會 3 張圖紙）隱藏（`core/progress/side.js`）。
  - 測試另有：`core-gear-formula`（血量、秒數、強化材料）、`core-quest-gear`（`sc3`）、`nw49`（不掉圖紙）。
- **旗標開之前還沒做（所以現在不能開）**：背包滿了放郵筒（現在滿了那件不發，結算寫「背包滿了」；郵筒要新的存檔欄位，等老師同意）、圖紙清單／圖鑑來源／教師頁圖紙的改寫（舊存檔的 `nw.bp` 留著不刪）、套裝效果、防具新公式（仍用舊表 `GEAR_TB`，不看等級）、倍率上限（`gearMul` 旗標開時是佔位 2.2，模擬裡沒有人碰得到，等於沒有上限；建議每區 1.77／2.00）、強化 +6～+10（`GEAR_MAX_P` 還是 5）、觸控「點一下開面板」、人物身上與結算的光暈。
- **平衡複查（2026-12-12，[`research/LOOT-FLAG-CHECK.md`](research/LOOT-FLAG-CHECK.md)）**：模擬器是自己重寫的規則，逐項對過程式；程式只到 +5，模擬改成只到 +5 重跑，期末攻擊力幾乎不變（快組多剩約 100 字元）。快組 14 節仍刷不齊、慢組第一件綠 ≤6 節 94%；**極慢組（≤4 字/分）只有一半做得到**，要老師決定怎麼補。
- **D 還卡在 §3 的老師決定**（欄位 `r`／`af` 的用法、掉落機率與顏色表、金色管道、強化材料、主線送裝備表、套裝效果、拆解退多少、`GEAR_CAP` 與防具公式）。程式都已經照「起點數字」做在旗標後面；**老師點頭前旗標不能開**（正式站一直是關的，學生看不到）。
- 其他：`writes-baseline --check` 的 `hunt` 流程有時失敗、有時通過（2026-12-12 晚上 23 點前後失敗，凌晨重跑全部通過），疑似跟台灣時間的日期交界（`nw.day`、`mg_nw_runs` 是否破紀錄）有關；失敗時先重跑一次再判斷，不要直接重錄基準。

## 9. 旗標開啟的冒煙結果（2026-12-13）
- 新帳號用 `__NW_LOOT__ = true` 打 41 場（都在草原）：沒有任何 console 錯誤；掉了 22 件（背包、強化、存檔的 `lv`／`r` 都正常）；鐵匠鋪沒有打造分頁、強化走新材料。
- **實際每場掉落率約 45%**（`rollLoot`：起點 35%＋每連續沒掉一場 +10%，穩態 1/E，跟 `tools/nw-sim` 的 `loot-agent.mjs` 同一個算法），不是 35%。老師要「平均約 35%」的話，要把 `DROP_BASE` 往下調（約 0.22）或把 `DROP_PITY` 調小，並重跑模擬。
- 一直打同一區同一隻，40 場可以塞滿 22 件，背包 60 件很快會滿；拆解（旗標開才有）是唯一的出口，郵筒還沒做。
