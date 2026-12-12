/* 存檔物件（NW，存在 mg_scores 文件的 nw 欄位）與裝備的型別，只給 JSDoc／tsc 用，沒有執行期內容。
   欄位以 normalize.js 的 defaultNw() 為準；改了 defaultNw 要同步改這裡（tools/unit/core-save.test.mjs 會比對鍵名）。
   為什麼寫成 typedef 而不是 .d.ts：學生端零建置，JSDoc 隨原始碼一起走，AI 讀 core/ 時不用另外找型別檔。 */
/**
 * 一件裝備。
 * @typedef {object} GearItem
 * @property {string} id  存檔內唯一（g0、g1a2b、gw_<鍵>…）
 * @property {string} k   GEAR_DEFS 的鍵或老師送的武器鍵
 * @property {string} c   顏色 gray／green／blue／purple／orange／gold（存檔認得六色；現在拿得到的只有前三色）
 * @property {number} p   強化 +0～+5
 * @property {number} t   取得時間（毫秒）
 * @property {number} [s] 1＝初心武器
 * @property {number} [lv] 裝備等級（整數 ≥1；舊裝備照顏色估：灰 1、綠 3、藍 6）
 * @property {number} [r]  骰到的數（0～100 整數；舊裝備 50）
 * @property {{ k: string, v: number }[]} [af] 詞條（步驟 B 只定形狀，還沒有效果；沒有就不寫）
 */
/**
 * 五格裝備各指向一件的 id。
 * @typedef {{ weapon: string|null, helm: string|null, armor: string|null, gloves: string|null, boots: string|null }} GearEq
 */
/**
 * 一天的帳（dayStep）。
 * @typedef {{ d: number, n: number, work: number, st: number, ws: number }} DayLedger
 */
/**
 * 委託板（normalizeBoard）。
 * @typedef {{ id: string, k: string, at: number, m: number }} BoardSlot
 * @typedef {{ v: 1, seed: number, day: number, n: number, done: number, swap: number, swapN: number, swapCoin: number, lose: number, last: string, recent: string[], out: string[], slots: Record<string, BoardSlot> }} BoardSave
 */
/**
 * 新世界存檔。
 * @typedef {object} NwSave
 * @property {number} v
 * @property {number} savedAt
 * @property {any} look
 * @property {string|null} starter  初心武器種類
 * @property {number} swaps
 * @property {number} hunts
 * @property {number} hr            獵人等級
 * @property {number} hrExp
 * @property {number} stars
 * @property {string[]} starLit  星圖台點亮了哪幾顆（星的 id；第 5 段才有畫面，沒有＝空陣列）
 * @property {number} coins         字元
 * @property {Record<string, number>} mats
 * @property {Record<string, number>} items
 * @property {string[]} bp          學會的圖紙
 * @property {Record<string, number>} zone  區域 → 打贏的最高星
 * @property {Record<string, number>} dex   魔物 → 打倒次數
 * @property {Record<string, number>} fastest
 * @property {{ done: string[] }} quest
 * @property {string} title
 * @property {string[]} titleParts
 * @property {string[]} words
 * @property {Record<string, number>} used
 * @property {Record<string, number>} wwin
 * @property {{ dodgeOk: number, dodgeAll: number, defOk: number, defAll: number, accN: number, accSum: number, wins: number, fails: number, flowWin: number }} stat
 * @property {number} flags
 * @property {Record<string, any>} fb
 * @property {string[]} gw          老師送的武器（舊欄位，syncLegacy 照寫）
 * @property {string} equip         （舊欄位）
 * @property {any[]} gifts
 * @property {boolean} giftedEarly
 * @property {Record<string, number>} tm
 * @property {Record<string, any>} bugLog
 * @property {number} bugs
 * @property {number} bugsSent
 * @property {Record<string, any>} tut
 * @property {Record<string, any>} intro
 * @property {Record<string, any>} awards
 * @property {string} seenNotice
 * @property {number} seenNews
 * @property {Record<string, any>} seenEv
 * @property {number} seenBug
 * @property {string} name0
 * @property {number} bugScore
 * @property {string[]} evDone
 * @property {Record<string, any>} nameFlagged
 * @property {Record<string, any>} mail
 * @property {any[]} nameLog
 * @property {number} nameSet
 * @property {number} nameNote
 * @property {number} starterPack
 * @property {Record<string, any>} ev
 * @property {Record<string, number>} fastMk
 * @property {Record<string, number>} rec
 * @property {Record<string, any>} cpmHist
 * @property {any[]} runQ
 * @property {number} gearV
 * @property {GearItem[]} gear
 * @property {GearEq} eq
 * @property {Record<string, number>} bpDry
 * @property {{ made: number, ups: number, top: number, gift: number }} forge
 * @property {BoardSave|null} board   舊的一塊板（這一版起沒人寫，留給舊分頁與退版）
 * @property {Record<string, BoardSave>} boards   每區一塊 { 區域鍵: 板子 }（core/save/boards.js）
 * @property {{ day: number, buy: Record<string, number>, spent: number, n: number }} shop
 * @property {Record<string, number>} unl
 * @property {number} unlV
 * @property {{ done: Record<string, number>, p: Record<string, number>, wk: number, wq: string, wp: Record<string, number>, wd: number, wb: number }} side
 * @property {{ d: number, on: number, b: string, hm: number, am: number, s: number, sm: number, n: number, wk: number, wn: number, won: number, ent: number }} elite
 * @property {number} questV
 * @property {string} flow
 * @property {Record<string, number>} esc
 * @property {number[]} [pos]       村莊座標（posV 為 2 才有效）
 * @property {number} [posV]
 * @property {DayLedger} [day]
 * @property {number} [perfect]
 */
/**
 * 五格加總（gearStats）。
 * @typedef {{ atk: number, elem: string|null, hp: number, cut: number, shield: number, warn: number, pw: number }} GearStats
 */

/**
 * 一種裝備的定義（GEAR_DEFS 的一列，或 gearDef() 為老師送的武器現場組出來的）。
 * @typedef {{ name: string, slot: string, wk?: string, bp?: string|null, elem?: string, flow?: string, fixed?: { c: string, atk: number }, ver: Record<string, any>, look?: any, gift?: boolean, loot?: { q: string[], set: string|null, mk: string } }} GearDef
 */
export {};
