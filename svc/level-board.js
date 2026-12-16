/* 為什麼有這個檔：榮譽碑的獵人等級（HR）、戰力、主線完成、地圖探索榜改成即時查 mg_scores，不再靠老師按「更新榜單」。
   存檔時 app/store.js 會多寫 nwGrade／nwHr／nwPw／nwMain／nwExp（算法在 core/ranking/rank-lv.js），
   這裡依範圍（班級＝nwCls、年級＝nwGrade、全校＝不加條件）＋照該欄位由大到小查前 10 名。
   複合索引：班級與年級各 4 個（範圍欄位升冪＋排序欄位降冪），全校用單欄位索引（自動建）；
   第一次查會在錯誤訊息裡給建立連結。學生端與教師頁共用：env = { fb, db, withTimeout }。
   暱稱被老師隱藏的人顯示「神秘獵人」，不帶真名。還沒存過新欄位的人要等下次存檔才會上榜。 */
import * as P from './paths.js';
import { NICK_EMPTY, displayName, clsShort } from '../core/util/name.js';
import { HR_MAX } from '../data/balance.js';

export const LEVEL_TOP = 10;
/* [欄位, 合理上限]：改存檔灌出來的離譜數字不佔榜 */
export const LEVEL_KEYS = { hr: ['nwHr', HR_MAX], pw: ['nwPw', 100000], main: ['nwMain', 200], exp: ['nwExp', 35] };
export const SCOPES = ['class', 'grade', 'school'];

/** @param {{ kind: 'class'|'grade'|'school', cls?: string, grade?: string }} scope */
const scopeCons = (fb, scope) => scope.kind === 'class' ? [fb.where('nwCls', '==', scope.cls)] : scope.kind === 'grade' ? [fb.where('nwGrade', '==', scope.grade)] : [];

async function topBy(env, scope, key) {
  const { fb, db, withTimeout } = env, [field, max] = LEVEL_KEYS[key];
  const snap = await withTimeout(fb.list(db, P.scoresCol(), ...scopeCons(fb, scope), fb.where(field, '>', 0), fb.where(field, '<=', max), fb.orderBy(field, 'desc'), fb.limit(LEVEL_TOP)), 6000, 'nw-level-' + key);
  const raw = [];
  snap.forEach(d => { const x = d.data() || {}; const seat = Number(x.seat);   // 存檔的座號是登入時輸入的字串
    if (Number.isInteger(seat) && typeof x[field] === 'number') raw.push({ id: d.id, className: x.className || '', seat, nick: x.nwNick || x.name || '', v: Math.round(x[field]) }); });
  return raw;
}

/** @returns {Promise<{ t: number, hr: any[], pw: any[], main: any[], exp: any[] }>} rows: { c, s, n, r, v, up } */
export async function readLevelBoard(env, scope) {
  const keys = Object.keys(LEVEL_KEYS), lists = await Promise.all(keys.map(k => topBy(env, scope, k)));
  const ids = [...new Set(lists.flat().map(r => r.id))], hidden = new Set();
  if (ids.length) {
    try {
      /* in 一次最多 30 個；4 個榜最多 40 人，分兩批 */
      for (let i = 0; i < ids.length; i += 30) {
        const bs = await env.withTimeout(env.fb.list(env.db, P.bugboardCol(), env.fb.where(env.fb.documentId(), 'in', ids.slice(i, i + 30))), 6000, 'nw-level-hide');
        bs.forEach(d => { if ((d.data() || {}).hideNick) hidden.add(d.id); });
      }
    } catch (e) { console.warn('讀暱稱隱藏失敗，先一律顯示神秘獵人', e); ids.forEach(i => hidden.add(i)); }
  }
  const rows = list => { let r = 0; return list.map((x, i) => { if (i === 0 || x.v !== list[i - 1].v) r = i + 1; return { id: x.id, c: clsShort(x.className), s: x.seat, n: hidden.has(x.id) ? NICK_EMPTY : displayName([...displayName(x.nick)].slice(0, 20).join('')), r, v: x.v, up: 0 }; }); };
  /** @type {any} */ const out = { t: Date.now() };   // 榜的鍵從 LEVEL_KEYS 來，一個一個加上去
  keys.forEach((k, i) => { out[k] = rows(lists[i]); });
  return out;
}
