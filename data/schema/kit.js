/* 資料表檢查的共用小工具。每張表一份 schema（data/schema/*.js），各自匯出 validate(D, bad)：
   D＝所有資料表組成的物件（tools/architecture/validate-data.mjs 組出來的）、bad(表名, 鍵, 訊息, 'error'|'warn') 回報問題。
   為什麼 schema 是函式而不是 JSON：交叉參照（掉落的材料要在 MAT_INFO、任務的魔物要在 MONSTERS）一定要查別張表，函式最直接。 */
import { STAGE_ID_RE } from '../../config/stages.js';

export const isStr = v => typeof v === 'string' && v.length > 0;
export const isNum = v => typeof v === 'number' && Number.isFinite(v);
export const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
export const isStage = v => STAGE_ID_RE.test(String(v));
export const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

/* 欄位規格：{ 欄位: 'str'|'num'|'pos'(正數)|'bool'|'arr'|'obj'|'any' }，結尾加 ? 表示可以沒有；列舉用 { enum: [...] }（可以沒有就加 opt: true）。
   回傳有沒有錯誤；錯誤訊息寫給維護的人看（哪個表、哪一列、哪個欄位） */
export function checkFields(table, id, row, spec, bad) {
  let ok = true;
  const fail = msg => { bad(table, id, msg); ok = false; };
  if (!isObj(row)) { fail('這一列不是物件'); return false; }
  for (const [f, t0] of Object.entries(spec)) {
    const t = t0 && t0.enum ? 'enum' : t0, opt = (t0 && t0.opt) || (typeof t === 'string' && t.endsWith('?')), type = typeof t === 'string' && t.endsWith('?') ? t.slice(0, -1) : t;
    const v = row[f];
    if (v === undefined) { if (!opt) fail(`缺欄位 ${f}`); continue; }
    if (type === 'str' && !isStr(v)) fail(`${f} 要是非空字串`);
    else if (type === 'num' && !isNum(v)) fail(`${f} 要是數字`);
    else if (type === 'pos' && !(isNum(v) && v > 0)) fail(`${f} 要是正數`);
    else if (type === 'bool' && typeof v !== 'boolean') fail(`${f} 要是 true／false`);
    else if (type === 'arr' && !Array.isArray(v)) fail(`${f} 要是陣列`);
    else if (type === 'obj' && !isObj(v)) fail(`${f} 要是物件`);
    else if (type === 'enum' && !t0.enum.includes(v)) fail(`${f}=${v} 不在 ${t0.enum.join('／')}`);
  }
  return ok;
}

/* 同一張表裡 id 不能重複 */
export function uniqueIds(table, rows, key, bad) {
  const seen = new Set();
  for (const r of rows) { const id = r[key]; if (seen.has(id)) bad(table, id, `${key} 重複`); seen.add(id); }
  return seen;
}
