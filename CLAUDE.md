# 打字勇者：開發指引

> **統一入口：先讀 [`docs/development/AI-CONTEXT.md`](docs/development/AI-CONTEXT.md)**（專案概觀、先讀哪些、模組索引、測試方式、禁區、常見任務對應檔案）。下面的規定照舊，一條都沒刪。

給之後接手的人（含 Claude）。開工前先讀 `docs/HANDOFF.md`。在只讀得到 GitHub 的雲端接手：先讀 `docs/HANDOFF-CLOUD.md`（提示詞在 `docs/PROMPT-CLOUD.md`）。

## 工作流程（每個任務都照做，完整版 [`docs/development/WORKFLOW.md`](docs/development/WORKFLOW.md)）

- **模型**：主模型 Sonnet 做事；advisor 用 Opus（`.claude/settings.json`），在**動手定做法前、同一個錯誤第 2 次、說完成或推 main 前**請教，一個任務約 1～3 次，小事不問。
- **一個任務一個對話**；子代理只在老師要求或工作很大且獨立時才開。
- **測試只測改到的節點**（見下面「測試範圍」）：前置條件直接寫進存檔，不照流程打過去。

## 每次發版都要做（缺一不可）

0. **版本號規則**（老師 2026-12-04）：修正與更新一律只加最後一碼（例 3.18.0 → 3.18.1 → 3.18.2），不動前兩碼。
1. `config/version.js` 改 `APP_VERSION`，在 `data/versions.js` 的 `VERSION_LOG` 最前面加一筆。學生看得到的變化，照 `docs/ANNOUNCEMENT-GUIDE.md` 寫；有新世界的改動，也在 `data/notices.js` 的 `NOTICES` 最前面加一則公告。
2. `CHANGELOG.md`：同一版的紀錄（跟 `VERSION_LOG` 同步）。
3. **電腦教室入口頁的更新訊息**：到 `boyinslps/pcclass` 的 `games/index.html`，改 `TYPEHERO_UPDATES`（右上角循環的小小訊息）。
   - 新訊息放最前面，保持 3～5 則，太舊的刪掉。
   - 一則 20 字以內，格式 `{ icon: '🔨', text: '鐵匠鋪開張了！' }`，用國小四～六年級看得懂的話。
   - **只寫已經上線、同學現在就玩得到的功能**。預告、施工中、只有搶先體驗的人才有的，不能寫成「開放了」。
   - 例：新武器、新技能、新魔物、鐵匠鋪開放、排行榜改版、重要修正。
   - 推送到 pcclass 的 `main` 後頁面才會更新；改完用瀏覽器看一眼右上角有沒有在循環。
4. 跑這次改動相關的測試，全部通過才發（範圍見下面「測試範圍」）。

**測試範圍**（老師 2026-12-04）：只測改過的區塊與直接連動的項目，不跑全套。用 `node tools/architecture/impact.mjs <改的檔…>`（或 `--git`）印出的「跑法（平常）」那行，加上 `npm run check`。只有改到共用核心（存檔 `svc/save.js`、`core/save/`、Firebase 轉接 `svc/fb.js`、假 Firebase `tools/browser-test/mock/`、對外 export 名稱或簽名）才加跑 impact 列的「改了對外介面才加跑」；全套只在老師要求時跑。`impact.mjs` 挑超過 10 支時不要照單全跑，照 `docs/development/WORKFLOW.md` §4 人工挑。
5. 有改企畫書規格的，同步 `docs/GDD-NEWWORLD.md`；進度更新 `docs/HANDOFF.md`。

## 對外開放與推送

- **分段開放**：哪一段開什麼、開放前檢查、怎麼開下一段，看 `docs/RELEASE-STAGES.md`。程式用 `nw-data.js` 的 `OPEN_STAGES` 控制建築開關；沒寫在「已開放」的功能，不能寫進對外訊息。

- **新世界的開放方式**（老師 2026-12-02 改成全開）：**登入的學生預設都能進**，主畫面有「新世界之門」入口，不用打完標點符號挑戰、不用通關密語。教師控制台「新世界」選單（`mg_config/settings.nwMode`）可以改成「只開 LV8 以上」或「關閉」；關閉時入口不顯示（有通關密語的搶先體驗同學不受影響）。沒設定或舊的 `off`＝開。建築仍照 `OPEN_STAGES` 與獵人等級解鎖。對外訊息只寫已經上線的功能。
- 未經老師同意，不要把新世界相關的提交推上 main。推送前先確認老師說可以。
- 通關密語、私鑰、學生姓名座號都**不能進 repo**。唯一例外：已去識別化的打字速度匯出檔放 `data-public/`（老師 2026-11-24 同意公開，見該資料夾 README）；對得回個別學生的資料仍放 `data-private/`。通關密語只存雜湊（`nw-access.js`）；要換密語用教師控制台。

## 文字與介面

- 給學生看的字一律用國小生看得懂的白話；用詞表見 `docs/GDD-NEWWORLD.md` §2.3（例如「倒下」不用「死亡」、「怕／不怕」不用「弱點／抗性」）。
- **寫公告**（新世界佈告欄 `NOTICES`、`VERSION_LOG`、pcclass 的 `TYPEHERO_UPDATES`）先讀 `docs/ANNOUNCEMENT-GUIDE.md`：格式、語氣、用詞對照、寫完檢查表都在裡面。
- 美術一律像素風，用 `pixel.js` 的 `PX` 畫，不另外放圖檔。
- **UI 與美術規範在 `docs/UI-ART-SPEC.md`**（像素格、調色盤、`px-*` 元件、地圖與建築、戰鬥畫面）。新世界任何新畫面都用 `nw-ui.js` 的 `px-panel`／`px-btn`／`px-bar`，不要再用一般網頁卡片；新增建築、魔物、武器照該文件的檢查表做。
- 程式碼註解寫「為什麼」，不要寫「做了什麼」。沒必要的不寫。

## 開發環境

- 雲端連不到 CDN，瀏覽器測試用 `tools/browser-test/` 的假 Firebase。
- 試玩數值用 `tools/nw-sim/`（依真實學生手速模擬），不要憑感覺調。
