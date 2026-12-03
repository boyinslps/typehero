import { HR_MAX } from './balance.js';
import { ZONE_STAR_MAX } from './regions.js';

/* 獎勵：字元與次數上限、圖紙掉落率，以及信箱禮物的種類（GIFT_KINDS）。
   GIFT_KINDS 只放文字與數量範圍；下拉選項與檢查的函式（pick／big）在 teacher/gifts.js。學生端 newworld.js 的 REWARD 表要跟它同一批 type（新增種類要兩邊一起加）。 */
export const FB_COINS = 30;
export const BUG_COINS = 15;
export const LESSON_COINS = 200;
/* 第 4 堂（流派）只給 30：字元已經有堆積的問題，這堂不是必修（老師 2026-11-24 決定） */
export const LESSON_COINS_FLOW = 30;   // 第 4 堂 2026-12-03 拿掉；舊存檔 tut.flow 與這個匯出都留著，不刪
export const BUG_REWARD_MAX = 5;
export const FB_MINLEN = 5;
export const BP_DUP_COINS = 30;     // 老師寄的圖紙已經會了：換成這麼多字元（GDD §12.5）         // 2b 強化最高 +5

/* 圖紙掉落：每張沒學會的 30%；贏了卻沒掉，保底計數 +1；計數到 5，下一場贏的一定掉一張（GDD §12.6，每隻魔物自己算） */
export const BP_RATE = 0.3;
export const BP_PITY = 5;

export const GIFT_KINDS = [
  { type: 'weapon', label: '🗡 武器', qty: false },
  { type: 'coins', label: '🪙 字元', qty: true, def: 100, bigNorm: 1000 },
  { type: 'potion', label: '🧪 回復藥', qty: true, def: 3, bigNorm: 20 },
  { type: 'exp', label: '⭐ 獵人經驗（加上去）', qty: true, def: 50, bigNorm: 500 },
  { type: 'item', label: '🎴 道具（改名卡等）', qty: true, def: 1, bigNorm: 5 },
  { type: 'mat', label: '📦 材料', qty: true, def: 1, search: true, bigNorm: 50 },
  { type: 'bp', label: '📜 圖紙', qty: false, search: true, note: '學生學會這張圖紙；已經會了就什麼都不加。' },
  /* 裝備（2b）：一件做好的裝備，顏色只能選那件做得出來的、強化 +0～+5。學生背包滿 60 件就先留著不領 */
  { type: 'gear', label: '🛡 裝備', gear: true, qty: false, search: true, note: '寄一件做好的裝備（選顏色、強化幾）。裝備遺失或被弄壞時，補寄同樣的就好。學生的裝備滿 60 件時這封信會先留著。' },
  { type: 'word', label: '🏅 稱號詞條', qty: false, search: true, note: '任何稱號詞條都能頒，領到就解鎖，不用達成條件。學生要到背包點名字下面的稱號才能戴上。' },
  { type: 'hr', label: '⭐ 獵人等級（直接升到）', qty: true, def: 5, min: 2, max: HR_MAX, unit: '升到 HR', mailOnly: true, bigNorm: 15, note: '補發用：直接升到這個等級，已經比這高就不變（不會往下）。星星跟著等級走。想加一點經驗請用「獵人經驗」。' },
  {
    type: 'zone',
    label: '🗺 區域進度（打贏到 ★幾）',
    qty: true,
    def: 1,
    min: 1,
    max: ZONE_STAR_MAX,
    unit: '★',
    mailOnly: true,
    bigNorm: 4,
    note: '補發用：★n 以下都算打贏，只往上不往下。★5 會開放下一個區域；「草原王」等詞條與主線任務也會跟著算達成。'
  },
  { type: 'dex', label: '📖 魔物圖鑑（標成打過）', qty: false, mailOnly: true, note: '補發用：圖鑑標成「打過」（至少 1 次）。不會改打倒次數，也不給字元。「博學」「測試員」等詞條會跟著算達成。' },
  /* 直接解鎖建築：不用等獵人等級。只能解開老師已經開放的段，施工中的不會因此打開；解開就不會再鎖回去。全班請在寄件對象選「班級」 */
  { type: 'unl', label: '🔓 直接解鎖建築', qty: false, mailOnly: true, note: '不用等獵人等級。只能解開老師已經開放的段；施工中的不會因此打開。解開就不會再鎖回去。學生要打開郵筒領信才生效。' },
  /* 補發任務：沒做過的標完成並給獎勵、做過的不重給。主線的解鎖任務（等級到了自己會過）不列 */
  { type: 'quest', label: '📌 補發任務', qty: false, mailOnly: true, search: true, note: '補發用：沒做過的標成完成，並給那個任務的獎勵；已經做過的不會再給一次。主線的後面任務會自己往前。' },
  { type: 'elite', label: '👑 補發菁英獎勵', qty: true, def: 1, min: 1, max: 3, unit: '次', mailOnly: true, note: '補發用：照學生現在的底，給打贏菁英的獎勵（經驗 ×2、字元、材料、圖紙），打贏數加上去（任務「菁英獵人」「菁英剋星」會算）。不動菁英的階梯。' },
  { type: 'tut', label: '🏫 教學課（標成學會）', qty: false, mailOnly: true, note: '補發用：標成學會，不給那堂課的 200 字元（要給請另外放字元）。三堂都學會，主線任務與測試員任務會自己往前。' }
];
