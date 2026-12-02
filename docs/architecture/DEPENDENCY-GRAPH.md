# 模組依賴關係

> 由 `import … from` 與 `import()` 掃描得出（47 個 js 檔，**0 個靜態循環**）。被 import 最多：`nw-data.js` 17、`teacher/nw.js` 16、`teacher/util.js` 13、`teacher/fb.js` 12。
> 圖例：實線＝靜態 import；虛線＝執行期回呼或動態 import；紅框＝跨層直接存取／隱性循環。

## ① 全域系統架構（現況）

```mermaid
flowchart LR
  subgraph Browser["學生電腦（GitHub Pages）"]
    IDX["index.html<br/>舊世界＋殼＋舊控制台<br/>6,850 行 inline module"]
    NWJ["newworld.js<br/>initNewWorld(C)"]
    NWM["nw-*.js 畫面與邏輯"]
    PX["pixel.js / nw-ui.js"]
  end
  subgraph Teacher["老師電腦"]
    TH["teacher.html + teacher/*.js"]
  end
  CDN["CDN：Firebase SDK 11.0.1、Tailwind、confetti、html2canvas、xlsx"]
  FS[("Firestore school-4c9bf<br/>mg_* 集合")]
  AUTH["Firebase Auth<br/>學生匿名／老師 email"]
  PC["boyinslps/pcclass<br/>games/index.html 入口"]
  PC -->|連結| IDX
  IDX --> NWJ --> NWM --> PX
  IDX --> CDN
  TH --> CDN
  IDX <--> FS
  NWJ <--> FS
  TH <--> FS
  IDX --> AUTH
  TH --> AUTH
  TOOLS["tools/：browser-test 假 Firebase、rules-test、nw-sim"] -.讀.-> NWM
```

## ② 原世界（index.html 內部區塊）

```mermaid
flowchart TB
  subgraph IDX["index.html script 1701–8547"]
    D1["資料：WEAPONS 2370、BALANCE 2583、RANKS 3403、TALENTS 4374、VERSION_LOG 2737"]
    D2["題庫載入 4087（assets/banks/*.json）"]
    E["引擎：注音排版、判定、傷害 4141–4560"]
    FB["Firebase 初始化 4649、REF 4674、全域狀態 4680"]
    G["登入 5020、身分 5191、排行 5280、天賦 5425、營地 5569"]
    T["新手教學 6355、難度解鎖 6922、結算 7005、寫回 7035、BOSS 7168"]
    ADM["舊控制台 7453–8255、班級數據圖 8256"]
    NWB["新世界橋接 7475 initNewWorld(C)"]
  end
  G --> E --> T --> FB
  ADM --> FB
  ADM -.動態 import.-> RIO["teacher/rank-io.js 7745"]
  NWB --> NW["newworld.js"]
  style RIO stroke:#c00,stroke-width:3px
```

## ③ 新世界（現況）

```mermaid
flowchart TB
  NWJ["newworld.js 2,396"]
  DATA["nw-data.js 1,372<br/>資料＋旗標＋存檔＋邏輯＋公告"]
  NWJ --> DATA & PX["pixel.js"] & UI["nw-ui.js"]
  NWJ --> VIL["nw-village"] & BRD["nw-board"] & BAT["nw-battle"] & FRG["nw-forge"] & SHP["nw-shop"]
  NWJ --> ACA["nw-academy"] & EVT["nw-events"] & NOT["nw-notice"] & RNK["nw-rank"] & RB["nw-rankboard"]
  NWJ --> SIDE["nw-side"] & ELI["nw-elite"] & ROT["nw-board-rot"] & CARD["nw-card"] & ACC["nw-access"]
  SHP --> FRG --> CARD --> DATA
  SHP --> CARD
  ELI --> ROT --> DATA
  SIDE --> ROT
  NOT --> EVT --> DATA
  RNK --> RB --> PX
  RNK --> PX
  BAT & BRD & VIL & SIDE & ELI --> DATA
  IDX["index.html"] -.C 物件回呼 onRename/setTitle/gotoLobby/saveRun.-> NWJ
  NWJ -.C.db/C.setDoc 直接寫 Firestore.-> FS[("Firestore")]
  EVT -.C.getDocs mg_events/mg_scores.-> FS
  NOT -.C.getDocs mg_news/mg_bugboard/mg_scores.-> FS
  style DATA stroke:#c00,stroke-width:3px
  style NWJ stroke:#c00,stroke-width:3px
```

紅框＝上帝模組。`nw-data.js:1331-1333` 註解明說「放在那邊會循環」，所以常數被迫往它塞。

## ④ 教師管理系統

```mermaid
flowchart LR
  MAIN["teacher/main.js"] --> TABS["tabs.js（9 個分頁 import()）"]
  MAIN --> FB["fb.js（第 2 份 Firebase 設定）"]
  MAIN --> NWUI["../nw-ui.js"]
  TABS -.-> OV["tab-overview"] & ST["tab-students"] & ML["tab-mail"] & EV["tab-events"] & NS["tab-news"] & FBK["tab-feedback"] & BG["tab-bugs"] & RK["tab-rank"] & SET["tab-settings"]
  OV & ST & ML & EV & NS & FBK & BG & RK & SET --> UTIL["util.js"] & NWB["nw.js 轉接（唯一入口）"] & FB
  NWB --> ROOT["../nw-data、nw-events、nw-notice、nw-rankboard、nw-access、pixel、nw-card"]
  RK --> RC["rank-calc.js（純）"] & RIO["rank-io.js"]
  RIO --> RC
  ML & EV & ST --> GIFTS["gifts.js（禮物種類，手抄 newworld REWARD）"]
  BG --> BC["bug-calc（純）"] & EXB["export-bugs"]
  SET --> MIG["migrate.js"] & EXS["export-speed"]
  style GIFTS stroke:#c00,stroke-width:3px
```

教師頁已接近目標形狀（小檔、純函式分開、單一轉接入口）。問題只有 `gifts.js` 手抄學生端表格、`fb.js` 重複設定。

## ⑥-a 現況依賴（分層視角，標出違規）

```mermaid
flowchart TB
  subgraph P["畫面"]
    IDXUI["index.html UI"]; NWUI2["newworld 畫面段"]; SCR["nw-board/forge/shop/village/rank…"]; TUI["teacher/tab-*"]
  end
  subgraph L["邏輯"]
    DATA2["nw-data 純函式"]; EV2["nw-events 純函式"]; RC2["teacher/rank-calc"]; BAT2["nw-battle（邏輯＋畫面）"]
  end
  subgraph D["資料"]
    TBL["nw-data 資料表"]; IDXD["index.html WEAPONS/BALANCE"]
  end
  subgraph I["基礎設施"]
    FS2["Firestore 直接呼叫（散在 6 檔）"]; LS["localStorage"]; WIN["window.__NW_*__"]
  end
  SCR --> DATA2 --> TBL
  NWUI2 --> FS2
  IDXUI --> FS2
  TUI --> FS2
  DATA2 -.讀 window/location.-> WIN
  BAT2 -.讀 window/location.-> WIN
  IDXUI -.學生頁載教師碼.-> RC2
  NWUI2 --> LS
  style WIN stroke:#c00,stroke-width:3px
  style FS2 stroke:#c00,stroke-width:3px
```

| 違規類型 | 位置 |
|---|---|
| 邏輯層讀 `window`／`location` | `nw-data.js:240,1099,1106,1336`、`nw-battle.js:68,74,459` |
| 畫面直接打 Firestore（無轉接層） | `newworld.js`（17 處 `mg_*`）、`nw-events.js`（6）、`nw-notice.js`（3）、`nw-rank.js`（1）、`nw-preview.js`（2）、`index.html`（21） |
| 學生頁載入教師模組 | `index.html:7745` |
| 隱性雙向：`C` 回呼 | `index.html:7475-7500` ↔ `newworld.js` |
| 資料與內容混在邏輯檔 | `nw-data.js` 的 `NOTICES`（`:1270`） |

## ⑥-b 目標依賴（單向）

```mermaid
flowchart TB
  CFG["config/（旗標、階段、firebase 設定）"]
  DATA["data/（純資料表，零 import）"]
  CORE["core/（純邏輯：combat、gear、progress、economy、ranking、save）"]
  SVC["svc/（存檔、Firebase 轉接、時鐘、信箱、場次）"]
  ART["art/（pixel.js、nw-ui.js）"]
  SCR["screens/（新世界畫面）、teacher/tab-*、index.html"]
  TOOLS["tools/（測試、模擬器、守門）"]
  DATA --> CFG
  CORE --> DATA & CFG
  SVC --> CORE & CFG
  ART --> DATA
  SCR --> SVC & CORE & ART & DATA & CFG
  TOOLS --> CORE & DATA & SVC
```

規則：箭頭只能往下；`data/` 不 import 任何東西（只除了 `config/` 的常數）；`core/` 禁止 `window`、`document`、`location`、`localStorage`、`mg_` 字串；只有 `svc/` 能碰 Firestore 與 `localStorage`；`teacher/` 可以用 `core/`，學生端不能 import `teacher/`（`rank-io` 搬到 `svc/` 後兩邊共用）。
