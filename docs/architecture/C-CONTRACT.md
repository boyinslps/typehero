# C 物件合約（NwHost）

> ROADMAP P4-ctx-contract。C 是舊世界交給新世界的合約物件：`app/nw-bridge.js` 的
> `initNwBridge()` 組好，傳給 `initNewWorld(C)`（`app/nw.js`）。新世界不直接碰舊世界的
> 全域變數，要什麼都從 C 拿。型別定義在 `app/ctx.js` 的 `NwHost` typedef；
> 這份文件、`app/ctx.js`、`app/nw-bridge.js` 三邊的鍵集合由
> `node tools/architecture/ctx-check.mjs` 檢查一致。
> 要新增一項：三邊一起改（組裝、typedef、這份表），檢查會擋漏改的。

| 成員 | 型別 | 誰用 | 說明 |
|---|---|---|---|
| `$` | `(id: string) => any` | app/nw.js（轉給 X） | document.getElementById 的縮寫 |
| `show` | `(id: string, on?: boolean) => void` | app/nw.js | 顯示／隱藏（toggle hidden） |
| `toast` | `(msg: string, ms?: number) => void` | app/nw.js、screens/battle.js | 跳提示 |
| `escHtml` | `(s: any) => string` | app/nw.js（轉給 X） | HTML 跳脫 |
| `ME` | `{ docId, name, typed?, className, seat }` | app/nw.js（轉給 X） | 登入的學生；onRename 時會被改名 |
| `db` | `any` | app/store.js、svc/events-io.js、各 screens（feedback/gift/guild/mail/notice/party/preview/runs/recruit） | Firestore 實例；路徑一律用 svc/paths.js |
| `fb` | `FbPort & Record<string, any>` | 同 db | svc/fb.js 的讀寫介面（get/set/list/count/del/onSnap…） |
| `withTimeout` | `<T>(p: Promise<T>, ms: number, label?: string) => Promise<T>` | 同 db | 逾時包裝，label 給 log 用 |
| `gotoLobby` | `() => void` | app/nw.js、screens/loading.js | 離開新世界回舊世界大廳 |
| `adminDb` | `() => Promise<any>` | screens/preview.js | 教師頁用的管理 db（學生端不呼叫） |
| `online` | `() => boolean` | app/store.js、svc/events-io.js、多個 screens | 現在有沒有連上 |
| `uid` | `() => string` | screens/runs.js | 匿名登入的 uid（每場紀錄要帶） |
| `appVersion` | `string` | screens/runs.js | APP_VERSION（每場紀錄要帶） |
| `onRename` | `(name: string) => void` | screens/name.js | 用改名卡改名後，讓舊世界的登入名字與本機成績跟著換 |
| `getHist` | `() => ({ tier?, classEnd? } \| null)` | app/nw.js、screens/guild.js | 舊世界的成績資料（層級 A～D、下課時間） |
| `bestLevel` | `() => number` | screens/access.js | 舊世界打字最高 LV |
| `unlockLevel` | `number` | screens/access.js | nwMode 為 'epic' 時進新世界要的 LV |
| `nwMode` | `() => 'all'\|'epic'\|'closed'` | screens/access.js | 教師控制台的新世界開放方式 |
| `nwCodeHash` | `() => string` | screens/access.js | 教師控制台設定的通關密語雜湊 |
| `punctDone` | `() => boolean` | screens/access.js | 標點符號挑戰通關了嗎（搶先體驗禮物用） |
| `classNames` | `() => string[]` | svc/events-io.js | 班級清單 |
| `setTitle` | `(title: string, parts: number) => void`（可選） | app/store.js、screens/bag.js | 把新世界稱號同步給舊世界顯示 |
| `q` | `{ questionUnits, judge, canon, splitZhuyin, IS_PUNCT, pool }` | screens/battle.js | 出題與判斷（戰鬥畫面用） |
| `now` | `() => number`（可選） | app/store.js 寫回 | 伺服器校正後的時間；初始化時寫回 C.now，給教師頁／測試讀 |
| `saveRun` | `(run: any) => void`（可選） | app/nw.js | 把戰鬥結果記回舊世界（可有可無） |

## 規則

- `now`、`saveRun` 是可選成員：typedef 有、組裝時可以不給；其他成員組裝時必須給齊。
- 新世界（app/、screens/、svc/）只准經 C 拿舊世界的東西，不 import oldworld/。
- 改 C 的形狀要三邊一起改，`ctx-check.mjs` 會比對鍵集合，漏改 exit 1。
