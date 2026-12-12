# Firestore 資料與規則現況

> 專案 `school-4c9bf`。規則全文 `firestore-rules.txt`（200 行）、測試 `tools/rules-test/`（145 條）。**本文件只描述，不提議改欄位語意或規則**；要改要另案、老師貼規則。
> 規則欄：🟢 有欄位／身分檢查　🟡 只檢查登入　🔴 任何登入者可寫任何文件　🔒 只有老師。

## 1. 集合總表

| 集合 | 文件 ID | 主要欄位 | 誰寫 | 誰讀 | 規則 |
|---|---|---|---|---|---|
| `mg_scores` | `{年級班級}_{座號}號`（例 `五年級4班_1號`） | 舊世界：`className seat name bestScore bestWpm bestAcc bestLevel tier plays byWeapon growthPts scoreVer balanceVer lastPlayedAt…`（`index.html:7100-7140`）；新世界：`nw`（整包存檔）、`nwTitle nwTitleN nwCls nwEvDone nwNick`（`newworld.js:230`） | 學生（舊世界 `index.html:6534,7137`；新世界 `newworld.js:230`）；老師刪除 | 所有登入者（學生端排行讀全集合 `index.html:5218`） | 🔴 `firestore-rules.txt:78-83`：create/update 只要登入，不檢查本人、不檢查欄位 |
| `mg_config/settings` | 固定 | `nwMode`、題庫、班級人數、時長… | 老師（舊控制台 `index.html:7864`、`tab-settings`） | 登入者 | 🔒 寫 |
| `mg_config/gift_codes` | 固定 | `codes.{hash}: {reward,max,label,t}` | 老師（`index.html:7840`） | 登入者 | 🔒 寫 |
| `mg_config/nw_vote` | 固定 | `v`、`noms` | 學生 | 登入者 | 🟡 只限鍵名 |
| `mg_rooms/{班級_座號}`＋`members/` | 開房者 docId | `t`、星級、魔物… | 學生 | 登入者 | 🔴 `:85-91` |
| `mg_nw_runs/{docId}_{毫秒}` | 每場一筆 | 38 個白名單欄位；`q` 平陣列每 4 個一題、≤480；`ts==request.time`；`uid==auth.uid` | 學生 create（`newworld.js:2306`） | 🔒 | 🟢 `:98-129`，不能改不能刪 |
| `mg_nw_flags/{type}_{…}` | `bug_*`、`feedback`、`namechg_{docId}_{hash8}`、`run_{rid}` | `type status docId cat text did what view mk star rate cls seat name oldName t runId why` | 學生 create（pending）、老師判決 | 🔒（含真名） | 🟢 `:135-153` 鍵名、長度、狀態 |
| `mg_nw_board/{年級}` | `4`/`5`/`6` | 榜單（無 docId、無真名） | 老師端彙總 | 登入者 | 🔒 寫 |
| `mg_nw_board_private/{年級}` | 同上 | 累積狀態、先不上榜 | 老師 | 🔒 | 🔒 |
| `mg_mail/{id}` | 固定 ID 防重寄（`bug_{flag}`、`bugr_{flag}`…） | `aud`（陣列：`all`／班級／docId）、`type`、獎勵、`at`、`exp`、body ≤200 字 | 老師 | 登入者 | 🔒 寫 |
| `mg_events/{id}` | 老師取 | `type`（boost/hunt/classwar/ranking）、`startAt endAt cls metric goalPct…` | 老師 | 登入者 | 🔒 寫 |
| `mg_news/{id}` | — | 公告 `t`、置頂 | 老師 | 登入者 | 🔒 寫 |
| `mg_bugboard/{docId}` | 學生 docId | `score n hideNick nameH…`（不放回報內容、不放真名） | 老師 | 登入者 | 🔒 寫 |
| `mg_bugboard_private/{docId}` | 同上 | 理由、備註 | 老師 | 🔒 | 🔒 |
| `mg_gift_used/{hash}_{docId}` | 一人一份 | `h id t` | 學生 create | 登入者 | 🟢 只能 create（伺服器端擋重領） |
| `mg_clock/{…}` | — | `t`（serverTimestamp） | 學生 | 登入者 | 🟡 只限鍵 `t` |
| `mg_round/current` | 固定 | 同步開戰狀態 | 老師 | 登入者 | 🔒 寫 |
| `mg_bank/*` | — | — | 老師 | 登入者 | 🔒 寫 |
| `mg_admins/{uid}` | 老師 uid | `ok` | 只能從主控台建 | 本人 get | 🔒 |
| `mg_admin_log/{id}` | — | 操作紀錄 | 老師 create | 🔒 | 🔒 |
| `competition/*`、`scores/*` | 舊站 | — | — | — | 🔴 `:40-46`（舊站遺留） |

## 2. 存檔版本與相容（`nw` 欄位內）

| 機制 | 位置 | 做什麼 |
|---|---|---|
| `v: 1` | `core/save/normalize.js` 的 `defaultNw` | 從未遞增，**不是真的版本號** |
| `normalizeNw(d)` | `core/save/normalize.js`（一次性搬移在 `core/save/migrations.js`） | 以 `defaultNw()` 為底 `Object.assign`，逐欄型別修正；丟 `nick/nickAt`；子物件各有 `normalizeBoard/Shop/Side/Elite` |
| `gearV` | `core/gear/legacy.js` 的 `cleanGear` | 0→1：`equip/gw/starter` 搬成 `gear/eq`；舊欄位繼續寫（`syncLegacy`）給舊分頁與教師頁 |
| `unlV` | `core/save/migrations.js`（`legacyUnlock` 在 `core/save/normalize.js`） | 一次性：用過或等級夠的建築直接解開 |
| `nw.boards`（委託板每區一塊，步驟 C） | `core/save/boards.js` | `{ 區域鍵: 板子 }`，板子格式同 `nw.board`（SPEC-BOARD-ROTATION §5.1）。`nw.board` 留著不再寫；`boards` 沒有任何一塊時，把 `board` 整塊搬進最高的開放區域，只做一次。見 SPEC-BOARD-ROTATION §11 |
| `nw.gear[]` 的 `lv`、`r`、`af`（刷寶改版步驟 B，老師 2026-12-12 同意） | `core/gear/fields.js`（`cleanGear` 結尾、`doCraft`／`giveGear`／`setStarter` 都經它） | 見下方「裝備一件的欄位」；`normalizeNw` 補預設，舊頁面存回來也不會洗掉 |
| `nw.bpDry` 的 `g:{魔物}` 鍵（掉裝備保底，旗標 `__NW_LOOT__` 開了才寫） | `core/gear/loot.js` 的 `lootAfterWin` | `bpDry` 原本是「圖紙保底」`{ 魔物鍵: 連續沒掉幾場 }`；掉裝備用同一個物件、鍵前面加 `g:`（例 `g:coo`），兩種計數互不影響。旗標關時不會出現 `g:` 鍵；`cleanGear` 整包保留，舊頁面不會洗掉 |
| `nw.rec`（魔物紀錄名次獎勵，2026-12-09） | `core/save/normalize.js`、`core/ranking/records.js` | `{ "魔物:星級": 1～3 }`，領過的最好名次；`normalizeNw` 只留格式合法的鍵 |
| `posV` | `core/save/migrations.js`、`normalize.js` 的 `fixPos` | 不是 2 就丟座標（地圖改大） |
| `questV` | `core/save/normalize.js`、`screens/quests.js`（補發視窗） | 第 2、3 章新任務補發視窗只跑一次 |
| `scoreVer`、`balanceVer` | `mg_scores` 頂層（舊世界） | 新舊公式分數並存、排行預設只列新公式（`seg0`） |
| `savedAt` | `svc/save.js`（`save` 蓋時間、`load` 比較） | 選雲端或本機（較新者；相等選雲端） |

### 裝備一件的欄位（`nw.gear[]`，每件一個物件；整包 `nw` 在 `mg_scores/{docId}` 裡）

| 欄位 | 型別 | 說明 |
|---|---|---|
| `id` `k` `c` `p` `t` | 字串、字串、字串、整數 0～5、毫秒 | 舊欄位，語意不變。`k`＝`GEAR_DEFS`／`LOOT_DEFS`／老師送的武器的鍵（不認得就整件丟掉）；`c`＝`gray／green／blue／purple／orange／gold`（存檔**認得**六色，但步驟 D 之前**拿得到**的只有前三色，見 `OBTAIN_COLORS`） |
| `s` | 1（可省略） | 初心武器 |
| `lv` | 整數 1～99 | 裝備等級。**新**。沒有或不合法：照顏色估（灰 1、綠 3、藍 6；紫 8、橙 10、金 12 是起點） |
| `r` | 整數 0～100 | 骰到的數（品質區間內的位置）。**新**。沒有或不合法：50；數字會四捨五入、夾在 0～100 |
| `af` | `[{k: 字串, v: 數字}]`，最多 3 個 | 詞條。**新**，步驟 B 只定形狀、沒有任何程式讀它、也沒有任何路徑會寫它。**沒有就不寫這個鍵**（不補空陣列）；有的話整理成合法項目 |

- 寫入規則照舊：不寫 `undefined`、不放陣列裡的陣列（詞條用「物件陣列」而不是 `[[k, v]]`）、不 `delete` 鍵。
- 舊版頁面不會把新欄位洗掉：舊 `cleanGear` 只檢查 `id／k／c／p`，整件原樣留著（所以才先發這一版再開始掉紫橙金與新裝備）。
- `firestore-rules.txt` **沒有**裝備欄位的白名單（`mg_scores` 只要求登入、規則不看欄位），這次不需要改規則。
- 單文件 1 MB 的影響：每件多約 20 位元組（`lv`、`r`），60 件最多多約 1.2 KB。

## 3. 合併寫入的刪鍵陷阱

`pushCloud`＝`setDoc(ref, {…, nw: NW}, {merge:true})`（`newworld.js:228-231`）。Firestore 語意：

| 本機動作 | 雲端結果 |
|---|---|
| 改值 | ✅ 更新 |
| 新增鍵 | ✅ 新增 |
| **`delete obj[k]`** | ❌ **雲端保留舊值**（物件往下合併） |
| 陣列縮短 | ✅ 整個陣列換掉 |
| 欄位改成 `undefined` | 💥 寫入失敗（Firestore 不收 undefined） |
| 陣列裡放陣列 | 💥 寫入失敗（`mg_nw_runs.q` 因此是平陣列） |

假 Firebase（`mock/fs.js:122 deepMerge`）有照這個語意做，但**沒有任何測試走「刪鍵→存→重新載入」**。受影響位置見 [CURRENT-STATE.md §3](CURRENT-STATE.md)。正確寫法二選一：歸 0 不刪（團隊慣例），或送 `deleteField()`。

**F 包（2026-12-03）後的狀態**：
- 所有 Firestore 路徑都在 `svc/paths.js`、所有讀寫走 `svc/fb.js`（唯一 import SDK 的地方）；`oldworld/`、`teacher/`、`svc/events-io.js` 已搬完，`newworld.js` 與 `nw-*.js` 畫面檔等 G 包合併後再搬（守門 baseline 記著還剩多少處）。
- 新世界存檔層 `svc/save.js` 已備好並有單元測試（`tools/unit/save.test.mjs`），**F2（2026-12-03）已接進 `app/store.js`**（`tools/browser-test/nw42.test.js` 驗證：材料用光、舊活動紀錄存檔後雲端也刪掉，換電腦不復活；`window.__NW_DELKEYS__=false` 可在 localhost 還原舊行為）。它的「刪鍵 diff」（旗標 `SAVE_DELKEYS`，預設開）會把本機消失的 map 鍵改送 `deleteField()`，修掉上表「`delete obj[k]` 雲端保留舊值」那一列。
- 已修一個同類 bug：舊世界「重置天賦」以前送 `talents: {}`＋merge，雲端舊天賦鍵留著，換電腦會連同已退的點數一起復活；現在送 `deleteField()`（`oldworld/talents.js resetTalents`，測試在 `ow1`）。

## 4. 客戶端不可信資料的影響

| 結果 | 依據的資料 | 伺服器端保護 | 只靠客戶端 |
|---|---|---|---|
| 字元、材料、裝備、經驗、稱號 | `mg_scores.nw` | 無（🔴） | 全部 |
| 信件只領一次 | `nw.mail[id]` | 無 | 是（改存檔可重領） |
| 序號只領一次 | `mg_gift_used` | 🟢 只能 create | 否 |
| 舊世界排行、戰績分 | `mg_scores` 頂層 | 無 | 是 |
| 活動排行與發獎 | `mg_scores.nw.ev.{id}.s` | 無；查詢時 `saneScore` 過濾（`nw-events.js:143,384`） | 大部分 |
| 2a 榮譽碑 | `mg_nw_runs` | 🟢 欄位範圍、`ts` 伺服器時間、`uid`、不可改刪；老師審核 | 每題數字仍是客戶端產生，靠 `susCheck` 與人工 |
| 抓蟲榜 | `mg_bugboard` | 🔒 老師寫 | 否 |
| 冒名 | `mg_nw_flags/namechg_*` | 🟢 | 判斷在客戶端 |
| 別人的存檔被改 | 任何人可寫任何 `mg_scores/{id}` | 無 | — |

結論：國小課堂情境下這是已知取捨（匿名登入、換電腦要能接著玩），**改規則一定牽動「學生換電腦」流程**，列入老師決定事項，不在架構遷移中處理。

## 5. Firestore 限制（假 Firebase 不會擋）

單文件 1 MB（`nw` 整包；`gear` 上限 60 件 `nw-data.js:591`、`runQ` 5 筆、`bugLog` 20 筆—但刪鍵不傳到雲端）；不能存 `undefined`；不能巢狀陣列；`in` 查詢最多 30 個值（`nw-events.js:391`、`nw-notice.js:90` 用 10 個）。

## 6. 提案中的新欄位（**還沒加**，要老師決定）

> 程式現在**沒有**寫、也沒有讀這些欄位；`defaultNw`／`normalizeNw` 沒動。老師同意後才加，加的那一版照 §2 的規矩（舊存檔沒有這欄也要能讀、不 `delete` 鍵、不寫 `undefined`）。

| 欄位 | 型別 | 為什麼需要 | 整理規則（`normalizeNw`，同意後才加） | 大小 |
|---|---|---|---|---|
| `nw.starLit`（2026-12-13 已加進 `defaultNw`／`normalizeNw`，沒有畫面接它，第 5 段才開） | 字串陣列，例 `['power1','power2','guard1']`，最多 46 個 | 星圖台（第 5 段，GDD §19）要記「亮了哪些星」。現有的 `nw.stars` 只是「拿到幾顆」（`core/progress/hr.js` 升級 +1），沒有地方記點了哪些 | `cleanLit(d.starLit, d.stars)`（`core/progress/starmap.js`）：只留認得的 id、不重複、連得回起點、總數不超過 `nw.stars`；沒有這欄＝`[]` | 每顆約 8 位元組，滿了約 0.4 KB |

- 為什麼不放「已花幾顆」：重置免費（GDD §19.2），花掉的就是 `starLit.length`，多存一個數字只會跟陣列對不上。
- 不需要改 `firestore-rules.txt`（`mg_scores` 規則不看欄位）。
- 兩個分頁同時改星圖：整個陣列一起寫（不是 map），後寫的蓋掉先寫的；星圖隨時免費重來，蓋掉不會讓學生損失東西，所以不做成 map。
