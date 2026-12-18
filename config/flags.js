/* 旗標與測試覆寫的唯一出入口（TARGET-ARCHITECTURE §6）。預設值寫在這裡；函式版（sideOn、v2On…）留在 nw-data.js，用 flag()／override() 讀 window.__NW_*__。
   只在 localhost 才讀覆寫，正式站（GitHub Pages）永遠用預設值。 */
/* 段號是字串，開了哪幾段用清單表示，可以跳著開（2b 鐵匠鋪先開，2a 榮譽碑 4 週後再開；SPEC-STAGE2 §1）。
   收回：從清單拿掉、重新發版，學生資料不刪。測試在 localhost 用 window.__NW_STAGES__ 覆寫 */
export const OPEN_STAGES = ['1', '2a', '2b', '3a', '3s'];
/* ── 解鎖路線（docs/SPEC-UNLOCK-ROUTE.md）：段開了（老師允許）還要獵人等級夠才打得開 ──
   開關：測試與開發時 localhost 可用 window.__NW_LVGATE__ = true／false 強制；關掉＝跟沒有等級限制時一模一樣。
   購買改名卡、委託板刷新不綁等級（老師 2026-11-27 決定），只看商店有沒有開與老師的階段。 */
export const LV_GATE = true;
/* ── 支線與每週任務、菁英的開關（docs/SPEC-QUESTS-ELITE.md §5.3）。關掉＝跟沒有這些功能時一樣 ── */
export const SIDE_ON = true; export const ELITE_ON = true;
/* ── 委託板「一次 4 張、打完才補」（docs/SPEC-BOARD-ROTATION.md）──
   純函式在 nw-board-rot.js。這裡放常數、旗標與存檔整理（normalizeNw 要用，放在那邊會循環引用）。
   旗標關掉＝完全是現在的畫面（全部列出），存檔裡的 board 欄位留著也無害。老師點頭後才改 true；
   測試在 localhost 用 window.__BOARD_ROT__ = true／false 強制。不跟 OPEN_STAGES 綁（第 1 段已經開了）。 */
export const BOARD_ROT = true;
/* 四種魔物都會出招（與 ATTACKS_V2 同一張，V2 沒開才用這張）：草原的三隻各兩種，炎牙狼五種全開。
   跳跳菇試過加夾擊，但森林的菁英魔物勝率會掉到 55% 以下（tools/nw-sim/elite.mjs），所以維持規格 §1.3 的表 */
export const ATTACKS_OPEN = { coo: ['single', 'pair'], frog: ['slam', 'single'], shroom: ['single', 'slam'], wolf: ['single', 'pair', 'sweep', 'fake', 'slam'] };
/* ── 新世界存檔的「刪鍵 diff」（svc/save.js）──
   本機從存檔物件刪掉的鍵（材料、活動、天賦那類 map），merge 寫入不會傳到雲端；開著＝這些鍵改送 deleteField()。
   預設開（老師 2026-12-03：沒有學生在線、可完整驗證）。關掉＝跟過去一模一樣的純 merge 寫入。
   測試在 localhost 用 window.__NW_DELKEYS__ = true／false 強制。 */
export const SAVE_DELKEYS = true; export const DIFFICULTY_ON = false;   // 困難模式（data/difficulty.js）：改玩法，預設關，開之前要老師確認
export const CACHE_ON = false;   // 離線快取（svc/cache.js＋sw.js）：預設關，老師確認前不註冊；localhost 可用 window.__TH_CACHE__ 覆寫測試
/* 測試覆寫：localhost 才回 window[name]，其他一律 undefined（沒有 window 的 node 也是）。nw-data.js 的 openStages 與各 xxxOn() 都經過它 */
export const override = name => (typeof location !== 'undefined' && location.hostname === 'localhost' && typeof window !== 'undefined') ? window[name] : undefined;
/* 布林旗標：覆寫值是布林才採用，否則用預設值 d */
export const flag = (name, d) => { const v = override(name); return typeof v === 'boolean' ? v : d; };
