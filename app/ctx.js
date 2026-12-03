/* 新世界的兩份「合約」，只有 JSDoc 型別，沒有執行期程式（所以 screens/ 不用 import 它，型別用 import('../app/ctx.js') 引用）。

   ① NwHost（C）：index.html 呼叫 initNewWorld(C) 傳進來的東西。新世界不直接碰舊世界的全域變數，要什麼都從這裡拿；
      要新增一項，index.html 的 wireEvents() 與下面這個 typedef 一起改。
   ② NwContext（X）：app/nw.js 建立、傳給每個 screens/ 與 app/ 安裝函式的共用物件。
      原本 newworld.js 是一個 2,300 行的閉包，共享的 let 變數、跨區塊呼叫的函式都在同一個作用域；
      拆檔後，共享狀態變成 X 的欄位（X.nw、X.view…），跨檔呼叫的函式由定義它的檔在安裝時掛上 X（X.saveNw()…）。
      只在單一檔內用的變數與函式仍留在該檔的安裝函式裡，不放進 X。 */

/**
 * @typedef {object} NwHost  index.html 傳進 initNewWorld 的 C
 * @property {(id: string) => any} $  document.getElementById 的縮寫
 * @property {(id: string, on?: boolean) => void} show  顯示／隱藏（toggle hidden）
 * @property {(msg: string, ms?: number) => void} toast
 * @property {(s: any) => string} escHtml
 * @property {{ docId: string, name: string, typed?: string, className: string, seat: number|string }} ME  登入的學生（onRename 時會被改名）
 * @property {any} db  Firestore 實例
 * @property {(...a: any[]) => any} doc  以下 Firestore 函式都是 SDK 同名函式原樣傳進來
 * @property {(...a: any[]) => Promise<any>} getDoc
 * @property {(...a: any[]) => Promise<any>} setDoc
 * @property {(...a: any[]) => Promise<any>} deleteDoc
 * @property {(...a: any[]) => any} collection
 * @property {(...a: any[]) => Promise<any>} getDocs
 * @property {(...a: any[]) => any} query
 * @property {(...a: any[]) => any} where
 * @property {(...a: any[]) => any} documentId
 * @property {(...a: any[]) => any} increment
 * @property {(...a: any[]) => any} orderBy
 * @property {(...a: any[]) => any} limit
 * @property {(...a: any[]) => Promise<any>} getCountFromServer
 * @property {() => any} serverTimestamp
 * @property {() => Promise<any>} adminDb  教師頁用的管理 db（學生端不呼叫）
 * @property {{ scores: any }} REF  集合參照（目前新世界只用 scores）
 * @property {<T>(p: Promise<T>, ms: number, label?: string) => Promise<T>} withTimeout
 * @property {() => void} gotoLobby  離開新世界回舊世界大廳
 * @property {() => boolean} online
 * @property {() => string} uid  匿名登入的 uid（每場紀錄要帶）
 * @property {string} appVersion  APP_VERSION（每場紀錄要帶）
 * @property {(name: string) => void} onRename  用改名卡改名後，讓舊世界的登入名字與本機成績跟著換
 * @property {() => ({ tier?: string, classEnd?: number } | null)} getHist  舊世界的成績資料（層級 A～D、下課時間）
 * @property {() => number} bestLevel  舊世界打字最高 LV
 * @property {number} unlockLevel  nwMode 為 'epic' 時進新世界要的 LV
 * @property {() => 'all'|'epic'|'closed'} nwMode  教師控制台的新世界開放方式
 * @property {() => string} nwCodeHash  教師控制台設定的通關密語雜湊
 * @property {() => boolean} punctDone  標點符號挑戰通關了嗎（搶先體驗禮物用）
 * @property {() => string[]} classNames
 * @property {(title: string, parts: number) => void} [setTitle]  把新世界稱號同步給舊世界顯示
 * @property {{ questionUnits: Function, judge: Function, canon: Function, splitZhuyin: Function, IS_PUNCT: any, pool: (name: string) => any[] }} q  出題與判斷（戰鬥畫面用）
 * @property {() => number} [now]  伺服器校正後的時間；app/store.js 在初始化時寫回 C.now，給教師頁／測試讀
 * @property {(run: any) => void} [saveRun]  把戰鬥結果記回舊世界（可有可無）
 */

/**
 * @typedef {object} NwContext  app/nw.js 建立、傳給各安裝函式的共用物件 X
 *
 * 來自 C 的常數（建立時就固定）
 * @property {NwHost} C
 * @property {NwHost['$']} $
 * @property {NwHost['show']} show
 * @property {NwHost['toast']} toast
 * @property {NwHost['escHtml']} escHtml
 * @property {NwHost['ME']} ME
 *
 * 共享的可變狀態（原本是閉包裡的 let）
 * @property {any} nw  玩家的新世界存檔（normalizeNw 的結果）。載入、同步雲端時整份換掉，所以一律用 X.nw 取，不要留區域參照
 * @property {HTMLElement|null} root  #nw-root 整個新世界的容器
 * @property {string} view  目前畫面名稱：hub／board／room／creator／starter…（背包的 B 鍵、回報問題會看它）
 * @property {{ rk: string, mk: string, q?: any }} cur  目前選的委託（開房間時寫入 cur.q，出發時讀）
 * @property {any} village  目前掛著的村莊或委託板的控制物件（換畫面時 setView 會 destroy）
 * @property {any} board  抓蟲榜自己的那份文件（mg_bugboard/{我}）；沒讀到是 null
 * @property {string} nameBase  存檔裡的 name0 對齊後的名字
 * @property {number} mailCount  信箱未領件數（村莊郵筒與背包的小紅點用）
 * @property {any[]} mailList  讀回來的信
 * @property {number} mailAt  上次讀信箱的時間（60 秒內不重讀）
 * @property {any[]} pendingGreen  任務送了「自選綠材料」、等視窗讓孩子換的排隊
 * @property {string} questTab  背包任務頁停在 'main' 或 'side'
 * @property {boolean} stateGifted  這次領信是否補發了「狀態類」禮物（領完要重算任務）
 * @property {{ news: boolean, ev: boolean, bug: boolean, any: boolean }} nflags  佈告欄各分頁有沒有沒看過的東西
 * @property {Record<string, string>} boardChanged  剛貼上的委託格子（只在記憶體，下次打開就沒有）
 * @property {string} boardToast  委託板要跳的一句話（只在記憶體）
 *
 * 跨檔呼叫的函式與常數：由定義它的檔安裝時掛上來（括號內是定義的檔）
 * app/store.js
 * @property {() => string} lkey  本機存檔的 localStorage 鍵
 * @property {() => any} docRef  雲端存檔文件參照
 * @property {() => Promise<void>} loadNw
 * @property {() => number} now  伺服器校正後的時間
 * @property {any} EV  活動（svc/events-io.js 的 createEvents 回傳）
 * @property {() => Promise<void>} eventsCheck
 * @property {string[]} wordNotes  抓蟲分剛解鎖的稱號詞條，等 refreshBoard 一起通知
 * @property {(force?: boolean) => Promise<boolean>} syncBoard
 * @property {() => void} saveNw  800ms 後寫雲端
 * @property {() => Promise<void>} saveNwNow  立刻寫雲端（領信、領獎）
 * app/reward.js
 * @property {(tbl: object, k: any) => boolean} own
 * @property {(r: any) => any} rewardOf
 * @property {(r: any) => boolean} itemKnown
 * @property {(r: any) => boolean} rewardOk
 * @property {(r: any) => any} applyReward
 * screens/access.js
 * @property {() => Promise<boolean>} refreshAccess
 * @property {() => void} showTicket
 * @property {() => { ok: boolean, early?: boolean, closed?: boolean, why?: string }} gate
 * @property {(after?: Function) => void} openCodeSheet
 * screens/quests.js
 * @property {() => any[]} checkQuests
 * @property {(got: any[]) => void} sideNotify
 * @property {(type: string, e?: any) => any[]} sideEv
 * @property {() => void} flushPending
 * @property {() => string} questBody
 * app/nw.js
 * @property {(weapon?: string, gear?: any) => HTMLCanvasElement} myHero
 * @property {(name: string, html: string, mount?: (el: Element) => void) => void} setView
 * @property {(title: string, back: string, backTxt?: string) => string} topbar
 * @property {(scope: Element) => void} mountSprites
 * @property {() => void} leave
 * @property {() => void} openRank
 * @property {() => object} env  戰鬥畫面要的環境
 * screens/hub.js
 * @property {boolean} FAST  localhost 測試用的快速模式
 * @property {() => any} myChibi
 * @property {() => void} viewHub
 * @property {() => any[]} pendingUnl
 * screens/creator.js
 * @property {() => void} stopAnims
 * @property {(first?: boolean) => void} viewCreator
 * @property {() => void} viewStarter
 * screens/workshop.js
 * @property {(id: string) => [string, string]} matName
 * @property {() => object} forgeCtx
 * @property {() => Promise<boolean>} syncGear
 * @property {() => { note: string }} afterGear
 * @property {() => void} openShopUI
 * @property {() => Promise<void>} openForgeUI
 * @property {() => Promise<void>} openStorageUI
 * screens/bag.js
 * @property {() => void} syncTitle
 * @property {(tab?: string) => void} openBackpack
 * screens/gift.js
 * @property {(g: any) => Promise<void>} showGift
 * @property {() => Promise<void>} earlyGift
 * @property {() => void} openGiftInput
 * screens/intro.js
 * @property {(key: string) => Promise<void>} introOnce
 * screens/notice-ui.js
 * @property {any} NT  佈告欄資料（screens/notice.js 的 createNotice 回傳）
 * @property {() => void} noticeRefresh
 * @property {(tab: string) => void} markSeen
 * @property {(t: string) => string} nlines
 * @property {(pct: number, cls?: string) => string} bar
 * @property {(auto: boolean, a?: any) => Promise<void>} openNotice
 * @property {(fresh: boolean) => Promise<void>} noticeOnce
 * screens/events-ui.js
 * @property {(body: Element, alive: () => boolean) => void} bugTab
 * @property {(body: Element, alive: () => boolean, id: string) => Promise<void>} evDetail
 * @property {(body: Element, alive: () => boolean) => Promise<void>} eventsTab
 * screens/missions.js
 * @property {() => Promise<void>} awardMissions
 * @property {() => void} openAcademyUI
 * @property {() => Promise<void>} weaponTour
 * @property {(force?: boolean) => Promise<void>} refreshBoard
 * screens/feedback.js
 * @property {() => void} openBugReport
 * @property {() => Promise<void>} openTesterBook
 * @property {(res: any) => Promise<void>} askFeedback
 * screens/mail.js
 * @property {(force?: boolean) => Promise<any>} refreshMail
 * @property {(it: any) => string} itemLabel
 * @property {() => Promise<void>} openMail
 * screens/name.js
 * @property {() => number} cards  改名卡張數
 * @property {(after?: Function) => Promise<void>} openRename
 * @property {() => Promise<void>} nameFirst
 * screens/pack.js
 * @property {() => Promise<void>} starterPack
 * @property {(done?: Function) => void} openVoucher
 * screens/guild.js
 * @property {() => Promise<void>} closeRoom
 * @property {() => number} boardT
 * @property {() => { list: any[], any: boolean }} boardEvents
 * @property {(noSync?: boolean) => void} viewBoard
 * @property {(q: any) => void} launch
 * screens/hunt.js
 * @property {(res: any) => void} afterHunt
 * @property {(res: any) => any} finishHunt  算獎勵、改存檔，回結算摘要
 * screens/runs.js
 * @property {(res: any, sum: any) => void} queueRun
 * @property {() => Promise<void>} flushRuns
 * screens/result.js
 * @property {(res: any, sum: any, done: Function) => void} showResult
 */

export {};
