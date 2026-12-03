# 模組索引（可用版；P0，2026-12-02）

> 「先查這裡再開檔」表。**依賴、被誰用、對外 API 是用 `tools/architecture/dependency-scan.mjs` 掃實際 `import`／`export` 得到的**（49 個檔：根目錄 `*.js`、`teacher/*.js`、兩個 html 的 inline module），不是憑印象寫的。職責、資料、文件欄是手寫。
> 重新核對：`node tools/architecture/dependency-scan.mjs --json`（依賴與 export）、`node tools/architecture/impact.mjs <檔案>`（改了它會牽動誰、該跑哪些測試）。測試與文件的對應表在 `tools/architecture/map.json`（人維護）。
> 「目標」去處（要搬去哪）見 [TARGET-ARCHITECTURE.md](TARGET-ARCHITECTURE.md)。欄位裡 `t/` ＝ `teacher/`。

## 怎麼用

| 想做的事 | 看哪裡 |
|---|---|
| 找「這功能在哪個檔」 | 下面表格的「職責」欄；再用 `grep -n` 在該檔找函式（大檔不要整個讀） |
| 改了一個檔，要跑哪些測試 | 「測試」欄，或 `node tools/architecture/impact.mjs <檔案>` |
| 要碰 Firestore 或存檔欄位 | 「資料結構」欄 → [FIREBASE-DATA.md](FIREBASE-DATA.md)、[DATA-FLOW.md](DATA-FLOW.md) |
| 想知道某個 export 誰在用 | 「被誰用」欄；細的用 `grep -rn "名字" *.js teacher/` |
| 新增 export | 先上線一版，下一版才讓別的檔 import（Pages 快取，R6） |

## A. 學生端：殼、新世界主控、畫面

| 模組 | 職責 | 對外 API（實際 export） | 依賴（import） | 被誰用 | 資料結構 | 測試 | 文件 |
|---|---|---|---|---|---|---|---|
| `index.html` | 舊世界全部（出題、戰鬥、結算、排行、天賦、舊控制台）、登入、Firebase 初始化、新世界橋接。6,850 行 inline module，用 grep 找函式 | 無 export；`initNewWorld(C)` 的 `C` 物件（約 30 個能力）在 `wireEvents()`；測試掛鉤 `window.__NWG`（localhost） | `pixel.js`、`newworld.js`、`nw-preview.js`、`nw-access.js`、`nw-data.js`、`t/rank-io.js` | — | `mg_scores` 頂層（`bestScore bestWpm tier plays growthPts scoreVer balanceVer…`）、`mg_config/settings`、`mg_round/current`、`mg_gift_used`、`mg_admins`；localStorage `mg_me mg_loadout mg_hist_*` | seg0 nw3 nw3b nw6 nw33（另外所有新世界測試都經過它登入） | META-GROWTH、BALANCE、DATA |
| `teacher.html` | 教師頁外殼（載入 `teacher/main.js`、Tailwind CDN） | — | `t/main.js` | — | — | t1～t7 | SPEC-TEACHER-ADMIN |
| `newworld.js` | 新世界主控：載入／存檔（`loadNw` `saveNw` `pushCloud`）、伺服器時鐘、信箱、房間、任務檢查、結算 `finishHunt`、背包、教學、畫面切換。**`initNewWorld(C)` 是一個約 2,300 行的閉包** | `initNewWorld(C)` → 回傳 `{ enter gate leave now events notice finishHunt afterHunt checkQuests sideEv eventsCheck nameLocked nw … }` | `pixel.js`、`nw-data.js`、`nw-ui.js`、`nw-board-rot.js`、`nw-elite.js`、`nw-side.js`、`nw-forge.js`…共 18 | `index.html` | `mg_scores/{id}.nw` 整包存檔；寫 `mg_nw_runs`、`mg_nw_flags`、`mg_rooms`、`mg_gift_used`、`mg_clock`；讀 `mg_mail`、`mg_bugboard`；localStorage `mg_nw_{docId}`（本機存檔）`mg_nw_code mg_nw_fast mg_nw_ntab` | nw1 nw2 nw4 nw5 nw7 nw8 nw9 nw10 nw12 nw15 nw19 nw21 nw22 nw23 nw25 nw27 nw28 nw31 nw32 nw33 nw34 nw35 t5 nw36 | GDD-NEWWORLD、HANDOFF、architecture/DATA-FLOW |
| `nw-battle.js` | 戰鬥迴圈、出題、攻擊型態、裝備加成、V2 流派、畫面 | `startBattle` | `nw-data.js` | `newworld.js` | 不碰 Firestore；結果交給 `newworld.js` 的 `finishHunt`；測試掛鉤 `window.__NWB` | nw2 nw14 nw15 nw19 nw20 nw21 nw23 nw29 | SPEC-BALANCE-V2、BALANCE-GEAR-2B |
| `nw-village.js` | 村莊地圖（32×22 格）、走路、碰撞、鏡頭、小地圖 | `mountVillage` | `nw-data.js` | `newworld.js` | 讀 `VILLAGE`、`nw.pos/posV`；測試掛鉤 `window.__NWV` | nw1 nw10 nw30 nw32 | UI-ART-SPEC §4、SPEC-UNLOCK-ROUTE |
| `nw-board.js` | 委託板畫面、大地圖定位 | `mountBoard` | `nw-data.js` | `newworld.js` | 讀／寫 `nw.board`（透過 `nw-board-rot`） | nw25 nw27 | SPEC-BOARD-ROTATION、SPEC-SHOP-BOARD2 |
| `nw-forge.js` | 鐵匠鋪畫面（打造、強化）、倉庫／材料／圖紙分頁 | `bpSources` `bpTab` `gearTab` `matSources` `matsTab` `openForge` `sortGear` `spriteOf` | `nw-data.js`、`nw-card.js` | `newworld.js`、`nw-shop.js` | `nw.gear nw.eq nw.mats nw.bp nw.forge`；呼叫 `doCraft`／`doUpgrade`（會改傳入的 `nw`） | nw12 nw28 nw32 nw36 | SPEC-STAGE2、SPEC-ENHANCE-10 |
| `nw-shop.js` | 商店畫面＋每日上限（`shopBuy` 回新的 `nw`，不改原物件） | `openShop` `shopBuy` `shopLeft` `shopList` | `nw-data.js`、`nw-forge.js`、`nw-card.js` | `newworld.js` | `nw.shop {day buy spent n}`、`nw.mats`、`nw.items.renameCard` | nw26 nw28 nw32 | SPEC-SHOP-BOARD2 |
| `nw-rank.js` | 2a 榮譽碑學生端（讀 `mg_nw_board/{年級}`，10 分鐘快取） | `RANK_CACHE_MS` `RANK_TABS` `accSpec` `cleanBoard` `clearRankCache` `fastDefault` `fastKeyOk` `fastOptions` `fastSpec` …共 15 | `nw-data.js`、`nw-rankboard.js`、`pixel.js` | `newworld.js` | 讀 `mg_nw_board`；不碰 `mg_scores`／`mg_nw_runs` | nw17 | SPEC-STAGE2 §2 |
| `nw-academy.js` | 教學大樓課程、第一次進村導覽 | `openAcademy` `tour` | — | `newworld.js` | `nw.tut`、`nw.intro` | nw4 | — |
| `nw-preview.js` | 新世界預告（16 頁）＋提名投票 | `initNwPreview` | `pixel.js`、`nw-data.js` | `index.html` | `mg_config/nw_vote` | nw | — |
| `nw-card.js` | 人物卡、裝備格 HTML（學生背包與教師頁共用） | `CARD_CSS` `EQUIP_LEFT` `EQUIP_RIGHT` `chibiOf` `darkDots` `equipSlotHtml` `flowText` `heroOf` `hrProgress` …共 13 | `nw-data.js` | `newworld.js`、`nw-forge.js`、`nw-shop.js`、`t/nw.js` | 讀 `nw.gear nw.eq nw.look` | nw12 nw23 nw31 t4 | UI-ART-SPEC |
| `nw-rankboard.js` | 通用排行榜 HTML 模板（活動榜、榮譽碑、抓蟲榜共用） | `fmtScore` `mountRankBoard` `rankBoardHtml` `rankCell` | `pixel.js` | `newworld.js`、`nw-rank.js`、`t/nw.js` | 純顯示 | nw11 nw17 | — |
| `nw-notice.js` | 佈告欄三分頁（公告｜活動｜抓蟲榜）、抓蟲榜讀取 | `BUG_MILESTONES` `BUG_TOP` `CACHE_MS` `bugCmp` `bugGapText` `composeBugBoard` `createNotice` `newsLatest` `normalizeNews` …共 10 | `nw-data.js`、`nw-events.js` | `newworld.js`、`t/nw.js` | 讀 `mg_news`、`mg_bugboard`；`nw.seenNotice seenNews seenBug` | nw4 nw5 nw9 nw11 | SPEC-TEACHER-ADMIN、ANNOUNCEMENT-GUIDE |

## B. 學生端：資料與純邏輯（沒有畫面）

這幾個檔可以直接在 node 載入測試（`nw13`、`nw18`、`nw24` 就是這樣測的）。

| 模組 | 職責 | 對外 API（實際 export） | 依賴（import） | 被誰用 | 資料結構 | 測試 | 文件 |
|---|---|---|---|---|---|---|---|
| `nw-data.js` | **資料表＋旗標＋存檔整理＋裝備／任務／防作弊純函式＋公告**全擠在一起（要拆，見 TARGET-ARCHITECTURE）。node 可直接 import | 共 200 個 export。存檔：`defaultNw normalizeNw normalizeBoard normalizeShop normalizeSide normalizeElite cleanGear syncLegacy`；裝備：`gearStats gearPower doCraft doUpgrade craftCheck craftList giveGear doEquip slotValue strikeDamage`；任務與解鎖：`currentQuest qText checkMissions buildingOpen buildingLocked syncUnlocks`；防作弊與排行：`susCheck qBand RANK_MIN_ACC SUS SUS_WHY`；時間：`twDay twWeek TW_OFFSET_MS`；旗標：`stageOpen openStages boardRotOn sideOn eliteOn lvGateOn v2On`；戰鬥數字：`BAL monMaxHp monDmg attacksFor`；其他：`hash32 normName clsShort displayName` | — | `index.html`、`newworld.js`、`nw-battle.js`、`nw-board-rot.js`、`nw-board.js`、`nw-card.js`、`nw-elite.js`…共 18 | `defaultNw()` 就是存檔欄位清單；表：`MONSTERS REGIONS MAIN_QUESTS SIDE_QUESTS SHOP VILLAGE GEAR_DEFS STARTERS GIFT_WEAPONS EXTRA_WEAPONS MAT_INFO ITEM_DEFS WORDS NOTICES BIGMAP STD_SECS FASTEST_FLOOR ELITE BAL`；旗標：`OPEN_STAGES BOARD_ROT SIDE_ON ELITE_ON LV_GATE` | nw12 nw13 nw14 nw15 nw18 nw22 nw24 nw26 nw32 nw34（幾乎全部）；node 直接測：nw13 nw18 nw24 | GDD-NEWWORLD、RELEASE-STAGES、SPEC-STAGE2、SPEC-BALANCE-V2 |
| `nw-board-rot.js` | 委託板排單純函式（依實力估計排 4 張、打贏撤下、補滿、刷新） | `BOARD` `Eof` `afterRun` `allDone` `band` `boardView` `cands` `ctxOf` `dayOf` …共 26 | `nw-data.js` | `newworld.js`、`nw-elite.js`、`nw-side.js` | `nw.board {slots …}`；Firestore 限制（無巢狀陣列）由 `normalizeBoard` 守 | nw24 nw25 nw26 nw27 nw35 | SPEC-BOARD-ROTATION、SPEC-SHOP-BOARD2 |
| `nw-side.js` | 支線、每週任務、獎勵共用（`applyQuestReward`） | `applyQuestReward` `checkSide` `greenChoices` `leastGreen` `moveGreen` `sideEvent` `sideNeedsZone` `sideProg` `sideRoll` …共 13 | `nw-data.js`、`nw-board-rot.js` | `newworld.js` | `nw.side {done p wk wq wp wd wb}` | nw34 | SPEC-QUESTS-ELITE |
| `nw-elite.js` | 菁英魔物：實力估計、出現規則、階梯 | `eliteAfter` `eliteAm` `eliteArmor` `eliteBase` `eliteCard` `eliteDay` `eliteHm` `eliteRoll` `eliteStrength` …共 11 | `nw-data.js`、`nw-board-rot.js` | `newworld.js` | `nw.elite {d on b hm am s sm n wk wn won ent}` | nw35 | SPEC-QUESTS-ELITE §4 |
| `nw-events.js` | 活動規則純函式（`applyRun`、`saneScore`、`composeBoard`）＋活動讀取 `createEvents(C,h)` | `BOARD_SIZE` `CACHE_MS` `EV_TYPES` `GRACE_MS` `KEEP_MS` `METRIC_NAME` `METRIC_UNIT` `RANK_METRICS` `TIER_LABEL` …共 36 | `nw-data.js` | `newworld.js`、`nw-notice.js`、`t/nw.js` | 讀 `mg_events`；個人進度在 `nw.ev.{id}`、`nw.evDone`；排行讀 `mg_scores` 的 `nw.ev` | nw8 nw9 nw11 nw36 | SPEC-TEACHER-ADMIN |
| `nw-access.js` | 通關密語雜湊（只存 SHA-256） | `DEFAULT_CODE_HASH` `cleanCode` `sha256Hex` | — | `index.html`、`newworld.js`、`t/nw.js` | `DEFAULT_CODE_HASH` | nw4 nw5 | — |

## C. 學生端：像素與樣式

| 模組 | 職責 | 對外 API（實際 export） | 依賴（import） | 被誰用 | 資料結構 | 測試 | 文件 |
|---|---|---|---|---|---|---|---|
| `pixel.js` | 像素畫：武器、魔物、區域背景、村莊、角色（`PX` 單例） | `PX` | — | `index.html`、`newworld.js`、`nw-preview.js`、`nw-rank.js`、`nw-rankboard.js`、`t/nw.js` | 純繪圖 | nw10、t4（截圖）；沒有專屬測試 | UI-ART-SPEC |
| `nw-ui.js` | `px-panel／px-btn／px-bar` 元件 CSS | `UI_CSS` `injectUi` | — | `newworld.js`、`t/main.js` | 純樣式 | —（沒有專屬測試） | UI-ART-SPEC §3 |

## D. 教師頁：基礎、計算、匯出

| 模組 | 職責 | 對外 API（實際 export） | 依賴（import） | 被誰用 | 資料結構 | 測試 | 文件 |
|---|---|---|---|---|---|---|---|
| `t/bug-calc.js` | 抓蟲榜計算純函式（去識別化、`publicBoard`） | `BOARD_PUBLIC` `PRIVATE_FIELDS` `SEV_NAME` `approvedCount` `boardCalc` `bugText` `clampSev` `dropReport` `planBulk` …共 11 | — | `t/export-bugs.js`、`t/migrate.js`、`t/tab-bugs.js` | 輸出 `mg_bugboard`（不含真名與內文） | t2 t7 | SPEC-TEACHER-ADMIN |
| `t/data.js` | 讀取快取（學生、榜、回報、信、活動）、名字警示 | `audRecipients` `audText` `byClsSeat` `idParts` `invalidate` `loadBoard` `loadClassSizes` `loadEvents` `loadFlags` …共 16 | `t/fb.js`、`t/nw.js`、`t/ids.js`、`t/rank-io.js` | `t/pc.js`、`t/tab-bugs.js`、`t/tab-events.js`、`t/tab-feedback.js`、`t/tab-mail.js`、`t/tab-overview.js`、`t/tab-rank.js`…共 10 | 讀 `mg_scores mg_nw_flags mg_mail mg_events mg_config mg_bugboard(_private)` | t1 t2 t3 | — |
| `t/ev-calc.js` | 活動排行發獎計算 | `TIER_NAME` `buildSnapshot` `clip` `rankRows` `rankingRows` `snapshotMails` `snapshotSummary` `tierOf` | `t/nw.js` | `t/tab-events.js` | — | t2 | SPEC-TEACHER-ADMIN |
| `t/export-bugs.js` | 「請 Claude 檢查待審回報」匯出與匯入（去識別化、遮蔽） | `DUP_THRESHOLD` `FIELD_DOC` `MASK` `NOTE` `NOTE_MAX` `NO_MAP_MSG` `REPLY_MAX` `TASK` `VERDICT_NAME` …共 24 | `t/export-speed.js`、`t/bug-calc.js`、`t/ids.js` | `t/tab-bugs.js` | `sessionStorage` 對照表 | t7 | SPEC-TEACHER-ADMIN |
| `t/export-speed.js` | 匿名匯出打字速度（洗牌、白名單欄位） | `FIELD_DOC` `MIN_GRADE` `MIN_SUMMARY` `NOTE` `buildSpeedExport` `csvCell` `dateStamp` `gradeOf` `mountSpeedExport` …共 16 | — | `t/export-bugs.js`、`t/tab-settings.js` | 輸出 `data-public/` 格式 | t6 | `data-public/README` |
| `t/fb.js` | 教師頁 Firebase 初始化（第 2 份 Firebase 設定）、轉出 Firestore 函式 | `BATCH_MAX` `app` `arrayRemove` `arrayUnion` `auth` `browserLocalPersistence` `browserSessionPersistence` `collection` `commitAll` …共 31 | — | `t/data.js`、`t/main.js`、`t/tab-bugs.js`、`t/tab-events.js`、`t/tab-feedback.js`、`t/tab-mail.js`、`t/tab-news.js`…共 12 | — | 所有 t* | LAUNCH-TEACHER |
| `t/gift-ui.js` | 禮物表單元件 | `mountItems` | `t/gifts.js`、`t/util.js` | `t/tab-events.js` | — | t5 | — |
| `t/gifts.js` | 禮物種類清單（**手抄學生端 `newworld.js` 的 `REWARD`，要同步**）；直接 import `../nw-data.js`（邊界例外） | `GIFT_TYPES` `bigNorm` `filterOpts` `fixGear` `gearFieldsHtml` `giftType` `hintText` `isBigItem` `itemError` …共 14 | `t/nw.js`、`nw-data.js` | `t/gift-ui.js`、`t/pc.js`、`t/tab-events.js`、`t/tab-mail.js`、`t/tab-students.js`、`t/title-ui.js`、`t/util.js` | `mg_mail` 信件格式（`aud type 獎勵 at exp`） | t5 | — |
| `t/ids.js` | docId 解析 `idParts` | `idParts` | — | `t/data.js`、`t/export-bugs.js`、`t/migrate.js`、`t/tab-bugs.js`、`t/tab-rank.js` | `{年級班級}_{座號}號` | — | FIREBASE-DATA |
| `t/main.js` | 教師頁入口：登入、路由 | `go` | `t/fb.js`、`nw-ui.js`、`t/tabs.js`、`t/util.js` | `teacher.html` | `mg_admins/{uid}` | t1 | SPEC-TEACHER-ADMIN |
| `t/migrate.js` | 一次性搬移（回報 → 新格式） | `MAIL_AWARD_TITLE` `MAIL_BUG_TITLE` `planMigration` | `t/nw.js`、`t/ids.js`、`t/bug-calc.js` | `t/tab-bugs.js`、`t/tab-settings.js` | `mg_mail`／`mg_bugboard` | t1 | LAUNCH-TEACHER |
| `t/pc.js` | 人物卡（共用 `nw-card.js`） | `openPersonCard` | `t/nw.js`、`t/util.js`、`t/data.js`、`t/gifts.js` | `t/tab-students.js` | — | t4 nw23 | — |
| `t/rank-calc.js` | 2a 榮譽碑彙總純函式（進步、最快討伐、排除、週切換） | `GRADES` `RANK` `checkDoc` `cursorOf` `gradeOf` `ingest` `isBlocked` `normalizeRun` `publish` …共 15 | `nw-data.js` | `t/rank-io.js`、`t/tab-rank.js` | `mg_nw_runs` 欄位；輸出 `mg_nw_board` 內容 | nw16 nw17 | SPEC-STAGE2 §2 |
| `t/rank-io.js` | 2a 讀寫（讀 runs／flags、寫 board）；**學生頁 `index.html:7745` 也動態載入它** | `BG_GAP_MS` `READ_MAX_PAGES` `READ_PAGE` `STALE_DAYS` `boardPeople` `commitBoards` `countNew` `dropEntry` `entryOf` …共 24 | `t/rank-calc.js` | `index.html`、`t/data.js`、`t/tab-overview.js`、`t/tab-rank.js` | 讀寫 `mg_nw_board(_private) mg_nw_runs mg_nw_flags mg_admin_log` | nw16 | SPEC-STAGE2 |
| `t/tabs.js` | 9 個分頁清單（動態 `import()`） | `TABS` | `t/tab-overview.js`、`t/tab-students.js`、`t/tab-mail.js`、`t/tab-events.js`、`t/tab-news.js`、`t/tab-feedback.js`、`t/tab-bugs.js`…共 9 | `t/main.js` | — | t1 | — |
| `t/title-ui.js` | 頒稱號（信件固定 ID 不重複） | `awardTitle` `titleMail` `titleMailId` `titleState` | `t/fb.js`、`t/data.js`、`t/nw.js`、`t/util.js`、`t/gifts.js` | `t/tab-students.js` | 寫 `mg_mail` | t5 | — |
| `t/util.js` | 共用 UI 工具（modal、toast、confirmBig、log 操作紀錄…） | `$` `$$` `ask` `bigItems` `classLabel` `confirmBig` `errText` `esc` `fmtD` …共 23 | `t/fb.js`、`t/gifts.js`、`t/nw.js` | `t/gift-ui.js`、`t/main.js`、`t/pc.js`、`t/tab-bugs.js`、`t/tab-events.js`、`t/tab-feedback.js`、`t/tab-mail.js`…共 13 | 寫 `mg_admin_log` | t3 | — |
| `t/nw.js` | **唯一入口**：re-export 學生端資料與函式給教師頁 | re-export 79 個名字（`MONSTERS REGIONS GIFT_WEAPONS ITEM_DEFS WORDS PX gearPower normalizeEvent saneScore rankBoardHtml sha256Hex heroOf …`） | `nw-data.js`、`nw-events.js`、`nw-rankboard.js`、`nw-notice.js`、`nw-access.js`、`pixel.js`、`nw-card.js` | `t/data.js`、`t/ev-calc.js`、`t/gifts.js`、`t/migrate.js`、`t/pc.js`、`t/tab-bugs.js`、`t/tab-events.js`…共 16 | — | 所有 t* | — |

## E. 教師頁：分頁（`tabs.js` 用動態 `import()` 載入，每個分頁一個檔）

| 模組 | 職責 | 對外 API（實際 export） | 依賴（import） | 被誰用 | 資料結構 | 測試 | 文件 |
|---|---|---|---|---|---|---|---|
| `t/tab-bugs.js` | 回報與抓蟲榜、手動加分、Claude 檢查 | `default`／`mount`（由 `tabs.js` 動態載入） | `t/fb.js`、`t/data.js`、`t/nw.js`、`t/bug-calc.js`、`t/export-bugs.js`、`t/migrate.js`、`t/ids.js`…共 8 | `t/tabs.js` | 見「依賴」欄用到的 `data.js` 讀取函式與 `fb.js` 寫入 | t2 t3 t7 | SPEC-TEACHER-ADMIN |
| `t/tab-events.js` | 活動管理：四種活動、發獎 | `default`／`mount`（由 `tabs.js` 動態載入） | `t/fb.js`、`t/data.js`、`t/nw.js`、`t/gifts.js`、`t/gift-ui.js`、`t/ev-calc.js`、`t/util.js` | `t/tabs.js` | 見「依賴」欄用到的 `data.js` 讀取函式與 `fb.js` 寫入 | t2 | SPEC-TEACHER-ADMIN |
| `t/tab-feedback.js` | 回饋統計 | `default`／`mount`（由 `tabs.js` 動態載入） | `t/fb.js`、`t/data.js`、`t/nw.js`、`t/util.js` | `t/tabs.js` | 見「依賴」欄用到的 `data.js` 讀取函式與 `fb.js` 寫入 | t2 | SPEC-TEACHER-ADMIN |
| `t/tab-mail.js` | 信箱：三種收件人、排程、預覽、收回 | `default`／`mount`（由 `tabs.js` 動態載入） | `t/fb.js`、`t/data.js`、`t/nw.js`、`t/gifts.js`、`t/util.js` | `t/tabs.js` | 見「依賴」欄用到的 `data.js` 讀取函式與 `fb.js` 寫入 | t1 t3 t5 | SPEC-TEACHER-ADMIN |
| `t/tab-news.js` | 公告 | `default`／`mount`（由 `tabs.js` 動態載入） | `t/fb.js`、`t/nw.js`、`t/util.js` | `t/tabs.js` | 見「依賴」欄用到的 `data.js` 讀取函式與 `fb.js` 寫入 | t1 | SPEC-TEACHER-ADMIN |
| `t/tab-overview.js` | 總覽（待審、待發獎、榮譽碑更新） | `default`／`mount`（由 `tabs.js` 動態載入） | `t/data.js`、`t/nw.js`、`t/rank-io.js`、`t/util.js` | `t/tabs.js` | 見「依賴」欄用到的 `data.js` 讀取函式與 `fb.js` 寫入 | t1 | SPEC-TEACHER-ADMIN |
| `t/tab-rank.js` | 榮譽碑：更新、放行、先不上榜 | `default`／`mount`（由 `tabs.js` 動態載入） | `t/fb.js`、`t/nw.js`、`t/rank-calc.js`、`t/rank-io.js`、`t/data.js`、`t/ids.js`、`t/util.js` | `t/tabs.js` | 見「依賴」欄用到的 `data.js` 讀取函式與 `fb.js` 寫入 | nw16 | SPEC-TEACHER-ADMIN |
| `t/tab-settings.js` | 設定：搬移、班級人數、匯出打字速度、操作紀錄 | `default`／`mount`（由 `tabs.js` 動態載入） | `t/fb.js`、`t/data.js`、`t/nw.js`、`t/migrate.js`、`t/util.js`、`t/export-speed.js` | `t/tabs.js` | 見「依賴」欄用到的 `data.js` 讀取函式與 `fb.js` 寫入 | t1 t6 | SPEC-TEACHER-ADMIN |
| `t/tab-students.js` | 學生列表、學生卡、寄信 | `default`／`mount`（由 `tabs.js` 動態載入） | `t/fb.js`、`t/data.js`、`t/nw.js`、`t/gifts.js`、`t/title-ui.js`、`t/pc.js`、`t/util.js` | `t/tabs.js` | 見「依賴」欄用到的 `data.js` 讀取函式與 `fb.js` 寫入 | t1 t4 t5 | SPEC-TEACHER-ADMIN |

## F. 工具與資料夾（不是遊戲程式）

| 路徑 | 做什麼 | 備註 |
|---|---|---|
| `tools/run-tests.sh` | 單一指令跑全部瀏覽器測試＋規則測試 | P1 新增；用法見 [TESTING-GUIDE](../development/TESTING-GUIDE.md) |
| `tools/browser-test/` | 47 支 Playwright 測試＋假 Firebase（`mock/fs.js`、`auth.js`、`app.js`） | 測試對照表在下面 |
| `tools/rules-test/` | 145 條 Firestore 規則測試（需 Java 11+、`npm install`） | 規則檔 `firestore-rules.txt` |
| `tools/nw-sim/` | 22 支戰鬥／平衡模擬器；12 支 import `nw-data.js`、其餘自帶數字 | `curves.mjs` 的 `GEAR_V2` 手抄，靠 `nw18` 比對 |
| `tools/golden/` | 5 組確定性模擬輸出的黃金檔＋`check.sh` | P1 新增 |
| `tools/architecture/` | 相依掃描、邊界檢查、資料驗證、影響分析（只報告） | P1 新增 |
| `tools/*.py`、`balance-sim.mjs`、`tier-sim.mjs` | 舊世界美術產生、舊平衡 | 不動 |
| `data-public/`、`data-private/` | 匿名匯出（公開）／可對回學生的資料（不進 repo） | 見 CLAUDE.md |

## G. 存檔 `nw` 的欄位（`defaultNw()` 實際欄位）

`v savedAt look starter swaps hunts hr hrExp stars coins mats items bp zone dex fastest quest title titleParts words used wwin stat flags fb gw equip gifts giftedEarly tm bugLog bugs bugsSent tut intro awards seenNotice seenNews seenEv seenBug name0 bugScore evDone nameFlagged mail nameLog nameSet ev fastMk cpmHist runQ gearV gear eq bpDry forge board shop unl unlV side elite questV flow esc`

存檔是 `mg_scores/{docId}.nw` 一整包，用 `setDoc(..., { merge: true })` 寫入：**改值、加鍵會傳上去；`delete` 一個鍵不會**（見 [CURRENT-STATE §3](CURRENT-STATE.md)、[FIREBASE-DATA §3](FIREBASE-DATA.md)）。`normalizeNw` 在讀取時逐欄修正型別、補預設值；沒有真的版本號，相容靠 `gearV`／`unlV`／`posV`／`questV` 這幾個一次性旗標。

## H. 測試 → 涵蓋的模組（`tools/architecture/map.json` 的 `tests`）

| 測試 | 種類 | 測什麼 | 主要涵蓋的模組 |
|---|---|---|---|
| `seg0` | browser | 舊世界第 0 段：戰績分、天賦按鈕、排行榜新舊公式（結尾是 no page errors，不是 FAIL 行） | `index.html` |
| `nw` | browser | 新世界預告＋提名投票 | `nw-preview.js`、`index.html` |
| `nw1` | browser | 進新世界：入口、造型、選初心武器、進獵人村 | `newworld.js`、`nw-village.js`、`nw-data.js` |
| `nw2` | browser | 戰鬥：四把初心武器各自的行為 | `nw-battle.js`、`newworld.js` |
| `nw3` | browser | 標點符號挑戰（舊世界） | `index.html` |
| `nw3b` | browser | 標點符號挑戰進度記錄 | `index.html` |
| `nw4` | browser | 禮物、回饋、序號、教學大樓、回報問題（偶發逾時，單獨重跑） | `newworld.js`、`nw-academy.js`、`nw-notice.js`、`nw-access.js` |
| `nw5` | browser | A 版：房間、序號、回報、抓蟲榜同步、冒名鎖、時差 | `newworld.js`、`nw-notice.js`、`nw-access.js` |
| `nw6` | browser | 舊控制台老師登入（admin app） | `index.html` |
| `nw7` | browser | 信箱、暱稱、班級短碼 | `newworld.js`、`nw-data.js` |
| `nw8` | mixed | 活動學生端（boost/hunt/classwar/ranking） | `nw-events.js`、`newworld.js` |
| `nw9` | mixed | 佈告欄三分頁、抓蟲榜 | `nw-notice.js`、`nw-events.js`、`newworld.js` |
| `nw10` | browser | 村莊 32×22、小地圖、熱區、posV | `nw-village.js`、`newworld.js` |
| `nw11` | mixed | 通用排行榜模板、活動詳情、抓蟲大作戰 | `nw-rankboard.js`、`nw-events.js`、`nw-notice.js` |
| `nw12` | mixed | 2b 鐵匠鋪＋倉庫＋背包 | `nw-forge.js`、`nw-data.js`、`newworld.js`、`nw-card.js` |
| `nw13` | node | 舊存檔搬移與裝備資料（gearV） | `nw-data.js` |
| `nw14` | browser | 戰鬥吃裝備（屬性、盔甲、護手、護腳） | `nw-battle.js`、`nw-data.js` |
| `nw15` | browser | 每場紀錄 mg_nw_runs 與可疑偵測 | `newworld.js`、`nw-data.js`、`nw-battle.js` |
| `nw16` | mixed | 2a 榮譽碑：教師端彙總 rank-calc（node）＋教師頁 tab-rank | `teacher/rank-calc.js`、`teacher/rank-io.js`、`teacher/tab-rank.js`、`teacher/tab-overview.js` |
| `nw17` | mixed | 2a 榮譽碑學生端 nw-rank.js | `nw-rank.js`、`nw-rankboard.js`、`teacher/rank-calc.js` |
| `nw18` | node | V2 裝備數值、strikeDamage、GEAR_V2 與模擬器同步 | `nw-data.js`、`tools/nw-sim/curves.mjs` |
| `nw19` | browser | V2 遙測欄位寫進 mg_nw_runs | `nw-battle.js`、`newworld.js`、`nw-data.js` |
| `nw20` | browser | V2 拿掉層級、攻擊表 | `nw-battle.js`、`nw-data.js` |
| `nw21` | browser | V2 時間：倒下 3 次、600 秒逃走、獎勵比例 | `nw-battle.js`、`newworld.js` |
| `nw22` | browser | V2 獎勵：每日前 4 場、快手、勤勞 | `newworld.js`、`nw-data.js` |
| `nw23` | browser | V2 流派：守護、藤蔓、防掛機、人物卡 | `nw-battle.js`、`nw-card.js`、`newworld.js` |
| `nw24` | node | 委託板純函式與存檔格式（對照 tools/nw-sim/board.mjs） | `nw-board-rot.js`、`nw-data.js` |
| `nw25` | browser | 委託板畫面、撤下、刷新、手機 | `nw-board.js`、`nw-board-rot.js`、`newworld.js` |
| `nw26` | mixed | 商店 3s | `nw-shop.js`、`nw-board-rot.js`、`nw-data.js` |
| `nw27` | mixed | 委託板改版（打贏撤下、補滿 4 張、刷新付費） | `nw-board-rot.js`、`nw-board.js`、`newworld.js` |
| `nw28` | browser | 預設開放階段下學生實際看到的畫面 | `newworld.js`、`nw-data.js`、`nw-shop.js`、`nw-forge.js` |
| `nw29` | browser | 戰鬥反擊特效與停格（開頭註解誤抄 nw23） | `nw-battle.js` |
| `nw30` | browser | 村莊縮小後走路／碰撞／小地圖 | `nw-village.js` |
| `nw31` | browser | 背包 60 格 | `newworld.js`、`nw-card.js` |
| `nw32` | browser | 解鎖路線：建築要獵人等級 | `nw-data.js`、`newworld.js`、`nw-village.js`、`nw-forge.js`、`nw-shop.js` |
| `nw33` | browser | 新世界入口開關（nwMode） | `index.html`、`newworld.js` |
| `nw34` | browser | 主線第 2、3 章、支線、每週任務 | `nw-side.js`、`nw-data.js`、`newworld.js` |
| `nw35` | browser | 菁英魔物 | `nw-elite.js`、`nw-board-rot.js`、`newworld.js` |
| `t1` | browser | 教師頁：登入、總覽、學生、信箱、公告、設定、搬移 | `teacher/main.js`、`teacher/tabs.js`、`teacher/data.js`、`teacher/tab-students.js`、`teacher/tab-mail.js`、`teacher/tab-news.js`、`teacher/tab-settings.js`、`teacher/migrate.js`、`teacher/fb.js` |
| `t2` | browser | 教師頁：活動、回饋、回報 | `teacher/tab-events.js`、`teacher/tab-bugs.js`、`teacher/tab-feedback.js`、`teacher/ev-calc.js`、`teacher/bug-calc.js` |
| `t3` | browser | 教師頁審查後修正 M1～M6 | `teacher/tab-bugs.js`、`teacher/tab-mail.js`、`teacher/util.js` |
| `t4` | browser | 教師頁人物卡 | `teacher/pc.js`、`nw-card.js`、`pixel.js`、`teacher/tab-students.js` |
| `t5` | browser | 給東西、頒稱號、禮物清單＝資料表 | `teacher/gifts.js`、`teacher/gift-ui.js`、`teacher/title-ui.js`、`teacher/tab-mail.js`、`newworld.js` |
| `t6` | browser | 匿名匯出打字速度 | `teacher/export-speed.js`、`teacher/tab-settings.js` |
| `t7` | browser | Claude 檢查待審回報（去識別化） | `teacher/export-bugs.js`、`teacher/bug-calc.js`、`teacher/tab-bugs.js` |
| `nw36` | browser | 存檔往返與刪鍵特徵測試（KNOWN-ISSUE：材料刪鍵會復活） | `newworld.js`、`nw-data.js`、`nw-events.js`、`nw-forge.js` |


種類：`node`＝純 node 不開瀏覽器；`mixed`＝前半 node、後半瀏覽器；`browser`＝瀏覽器＋假 Firebase。

## I. 第一階段草案的更正與補充（P0 依實際 import／export 核對）

| 項目 | 草案寫的 | 實際 |
|---|---|---|
| `nw-data.js` 的 export 數 | 約 150 | **200** |
| `nw-data.js` 被幾個檔 import | 17 | **18**（`index.html`、`newworld.js`、13 個 `nw-*.js`、`teacher/nw.js`、`teacher/gifts.js`、`teacher/rank-calc.js`；掃描值） |
| `teacher/gifts.js` 依賴 | `nw`、`util` | 還**直接** import `../nw-data.js`（`MAIN_QUESTS SIDE_QUESTS CHAPTERS MAT_INFO GEAR_DEFS…`），沒走 `teacher/nw.js` 唯一入口 |
| `teacher/main.js` 依賴 | `fb`、`tabs`、`util` | 還有 `../nw-ui.js`（`injectUi`） |
| `teacher/ev-calc.js` | 未列 | 純計算，但 import `teacher/nw.js` |
| `teacher/export-bugs.js`、`export-speed.js`、`gift-ui.js`、`title-ui.js`、`pc.js` | 合併在「其他」一行 | 各自列出（見 D 表）；`export-bugs` 依賴 `export-speed`、`bug-calc`、`ids` |
| `nw-notice.js` 依賴 | `nw-data`、`events` | 對（`nw-events.js` 只 import `toMs`）；被 `teacher/nw.js` re-export |
| `nw-rank.js` 依賴 | `nw-data`、`rankboard`、`pixel` | 對；測試是 `nw1`（開關榮譽碑）、`nw16`、`nw17` |
| `index.html` 依賴 | pixel、newworld、nw-preview、nw-access、nw-data(`stageOpen`)、`teacher/rank-io`(動態) | 對 |
| `nw-card.js` 被誰用 | forge、shop、newworld、teacher/nw | 對，另外 `teacher/nw.js` re-export 給 `teacher/pc.js`、`teacher/tab-students.js` |
| 動態 `import()` | 只提 `teacher/tabs.js` 與 `index.html:7745` | 共 10 條動態相依：`tabs.js` 9 條＋`index.html` → `teacher/rank-io.js` |
| `nw29` 開頭註解 | 疑似複製 `nw23` | 確認：註解一字不差，實際測的是戰鬥反擊特效與停格；**只報告，未改測試檔** |
| 靜態相依的循環 | 0 | 0（含動態也是 0） |
| import 的名字對方沒 export | 未檢查 | 0（`dependency-scan.mjs` 會報） |
