# 資料流（現況）

> ⑤ Firebase 資料流。集合欄位細節見 [FIREBASE-DATA.md](FIREBASE-DATA.md)。行號＝`f086e3d`。

## 5-1 學生存檔（新世界 `nw`）

```mermaid
sequenceDiagram
  participant P as index.html
  participant N as newworld.js
  participant L as localStorage(mg_nw_*)
  participant F as Firestore mg_scores/{班級_座號}
  P->>N: initNewWorld(C) 7475
  N->>L: 讀本機 100
  N->>F: getDoc 104
  N->>N: pick＝雲端 savedAt ≥ 本機 ? 雲端 : 本機 108
  N->>N: normalizeNw(pick)（nw-data 496：補預設、一次性搬移 gearV/unlV/posV）
  loop 每次改動
    N->>L: saveNw 寫本機 221
    N-->>F: 800ms 後 pushCloud：setDoc({…, nw: NW}, {merge:true}) 228
  end
  Note over N,F: merge＝物件往下合併、陣列整個換、本機 delete 的鍵雲端不刪（R1）
  N->>F: 領信／領獎用 saveNwNow 立即寫 233
```

## 5-2 戰鬥結算與每場紀錄（`mg_nw_runs`）

```mermaid
flowchart LR
  B["nw-battle.js 戰鬥<br/>產生 res（secs/acc/q…）"] --> FH["newworld.js finishHunt 2156<br/>掉落、字元、經驗、任務、菁英、活動進度"]
  FH --> NW["NW 存檔（5-1）"]
  FH --> Q["queueRun 2275<br/>nw-data susCheck 988 標記可疑"]
  Q --> RQ["NW.runQ（離線最多 5 筆）"]
  RQ --> FL["flushRuns 2300"]
  FL -->|create，ts=serverTimestamp| RUNS[("mg_nw_runs/{docId_ms}<br/>規則檢查欄位、範圍、uid、ts")]
  FL -->|有標記| FLG[("mg_nw_flags/run_{rid}")]
  FH --> OLD["C.saveRun → index.html 舊世界紀錄"]
```

獎勵（字元、材料、經驗）**只在客戶端算、只寫進自己的 `mg_scores`**；`mg_nw_runs` 是給老師端彙總的旁證，不會回頭扣獎勵（`nw15` 測「被標記不扣獎勵」）。

## 5-3 信箱（`mg_mail`）

```mermaid
sequenceDiagram
  participant T as 教師頁 tab-mail / tab-bugs / tab-events / title-ui
  participant M as mg_mail（只有老師能寫）
  participant N as newworld.js
  T->>M: setDoc 固定 ID（bug_{flag}、namechg…）避免重寄
  N->>M: getDocs where aud array-contains-any [all, 班級, docId] 1656
  N->>N: 過期／排程用伺服器時間（mg_clock 時差 122）
  N->>N: claimMail 1671 → applyReward 1018（REWARD 表 846）
  N->>N: 記 NW.mail[id]＝已領（物件，雙分頁不互蓋）
  N-->>N: saveNwNow 立即寫雲端
```

「已領」只記在學生自己的存檔（客戶端可改）；序號另有 `mg_gift_used`（規則只准 create，一人一份）才是伺服器端擋重領。

## 5-4 排行（2a 榮譽碑 `mg_nw_board`，尚未開放）

```mermaid
flowchart LR
  RUNS[("mg_nw_runs")] --> IO["teacher/rank-io.js<br/>updateIfStale"]
  FLAGS[("mg_nw_flags（老師判決）")] --> IO
  SC[("mg_scores（名字、隱藏）")] --> IO
  IO --> RC["teacher/rank-calc.js 純函式<br/>進步、最快、神準"]
  RC --> BRD[("mg_nw_board/{年級}<br/>學生可讀")]
  RC --> PRV[("mg_nw_board_private<br/>只有老師")]
  TAB["教師頁 🏆 tab-rank"] --> IO
  OLDC["舊控制台背景更新 index.html 7738<br/>stageOpen('2a') 才跑"] -.動態 import.-> IO
  BRD --> NR["nw-rank.js 只讀 1 份、10 分鐘快取"]
```

其他排行（不同算法，並存）：
| 排行 | 資料來源 | 計算位置 | 可信度 |
|---|---|---|---|
| 舊世界排行 | `mg_scores` 全集合 | `index.html:5218`（學生端） | 客戶端寫的分數 |
| 活動排行 | `mg_scores` 的 `nw.ev` 進度欄位 | `nw-events.js:385`、`composeBoard :152`、`saneScore :143` 過濾 | 客戶端值＋合理範圍過濾 |
| 抓蟲榜 | `mg_bugboard`（老師寫） | `nw-notice.js:73` | 伺服器端（老師） |
| 2a 榮譽碑 | `mg_nw_runs`（規則驗欄位） | `teacher/rank-calc.js` | 最可信（規則＋老師審） |

## 5-5 老師端

```mermaid
flowchart TB
  LOGIN["teacher/main.js email 登入<br/>mg_admins/{uid} 存在才算老師"] --> TABS["9 個分頁"]
  TABS -->|讀| R1[("mg_scores 全部、mg_nw_flags、mg_bugboard*、mg_events、mg_mail、mg_nw_runs")]
  TABS -->|寫| W1[("mg_mail、mg_events、mg_news、mg_bugboard*、mg_nw_flags 判決、mg_nw_board*、mg_config、mg_admin_log")]
  OLD["舊控制台 index.html 7453<br/>過 'teacher' 畫面門 → email 登入（adminDb 具名 app）"] -->|寫| W2[("mg_round、mg_config/settings、gift_codes")]
```

## 5-6 設定與開關怎麼流

```mermaid
flowchart LR
  REL["發版時改 nw-data.js<br/>OPEN_STAGES / BOARD_ROT / SIDE_ON / ELITE_ON / LV_GATE"] --> FN["stageOpen() v2On() boardRotOn() lvGateOn()"]
  OVR["localhost 才有：window.__NW_STAGES__ __NW_V2__ __BOARD_ROT__ __NW_LVGATE__ …"] --> FN
  CFG[("mg_config/settings<br/>nwMode、題庫、班級…（老師即時改）")] --> IDX["index.html CFG 4987"] --> FN2["C.nwMode() 7492：all / epic / closed"]
  FN --> UI["建築開關、V2 平衡、委託板規則"]
  FN2 --> DOOR["新世界之門顯示"]
```
