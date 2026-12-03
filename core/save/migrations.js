import { cleanGear } from '../gear/legacy.js';
import { fixPos, legacyUnlock } from './normalize.js';
/**
 * @typedef {import('./types.js').NwSave} NwSave
 * @typedef {{ id: string, done: (o: any) => boolean, run: ((o: any, d?: any) => void) | null }} Migration
 */

/* 存檔的「遷移步驟」清單：把 normalizeNw 裡散著的舊格式處理，改成一份有順序、看得出「這份存檔跑過沒」的表。
   為什麼不新增 nw.sv 版本欄位（REBUILD-PLAN §7）：既有旗標（gearV、unlV、posV、questV）早就各自記著「跑過了」，
   版本號由它們算出來（schemaLevel），不多寫一個欄位進 Firestore，舊分頁與教師頁完全不受影響。
   normalizeNw 仍照原本的順序呼叫同樣的函式（輸出由 tools/unit/save-snapshots 證明逐項相同）；
   這份清單是「說明書＋工具」：告訴人與工具現在有哪幾道遷移、一份存檔停在哪一步、各步的實作在哪。
   順序＝依賴順序：unl 要看整理過的 gear（legacyUnlock 排除初心武器），所以 gear 在前。 */
/** @type {Migration[]} */
export const MIGRATIONS = [
  /* gearV 0→1：equip／gw／starter 搬成 gear／eq（只搬一次；搬過之後雲端比較新的裝備不會被洗掉） */
  { id: 'gear', done: o => o.gearV === 1, run: (o, d = o) => cleanGear(o, d) },
  /* unlV 0→1：用過或等級夠的建築直接解開、不慶祝 */
  { id: 'unl', done: o => !!o.unlV, run: o => { o.unl = o.unl || {}; if (!o.unlV) { legacyUnlock(o); o.unlV = 1; } } },
  /* posV 2：舊地圖（22×15）的座標丟掉回出生點；每次載入都檢查格式 */
  { id: 'pos', done: o => o.posV === 2 && Array.isArray(o.pos) && o.pos.length === 2 && o.pos.every(Number.isInteger), run: (o, d = o) => fixPos(o, d) },
  /* questV 0→1：第 2、3 章新任務的補發視窗。需要任務表與獎勵、還要彈視窗，所以不在這裡跑：
     由新世界控制器的 checkQuests() 第一次進村時處理（done 只負責回報有沒有處理過） */
  { id: 'quest', done: o => !!o.questV, run: null }
];

/**
 * 還沒跑過的步驟 id（照順序）。
 * @param {any} o
 * @returns {string[]}
 */
export const pendingMigrations = o => MIGRATIONS.filter(m => !m.done(o || {})).map(m => m.id);

/**
 * 存檔的版本等級：從頭數起連續做完幾步（0＝最舊、清單長度＝全部做完）。由既有旗標算出，不存。
 * @param {any} o
 * @returns {number}
 */
export function schemaLevel(o) {
  let n = 0;
  for (const m of MIGRATIONS) { if (!m.done(o || {})) break; n++; }
  return n;
}

/**
 * 依序跑「有 run、還沒做完」的步驟（quest 沒有 run，留給控制器）。給工具與測試用；遊戲載入走 normalizeNw。
 * @param {any} o
 * @param {any} [d] 原始存檔（沒給就用 o 自己）
 * @returns {string[]} 實際跑了哪幾步
 */
export function runMigrations(o, d = o) {
  const ran = [];
  for (const m of MIGRATIONS) if (m.run && !m.done(o)) { m.run(o, d); ran.push(m.id); }
  return ran;
}
