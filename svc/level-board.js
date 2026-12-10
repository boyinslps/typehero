/* 為什麼有這個檔：榮譽碑的獵人等級（HR）與戰力榜改成即時查 mg_scores，不再靠老師按「更新榜單」。
   存檔時 app/store.js 會多寫 nwGrade／nwHr／nwPw，這裡用「年級相同＋照 HR（或戰力）由大到小」查前 10 名。
   需要 2 個複合索引（nwGrade 升冪＋nwHr 降冪、nwGrade 升冪＋nwPw 降冪）；第一次查會在主控台訊息給建立連結。
   學生端與教師頁共用：env = { fb, db, withTimeout }。暱稱被老師隱藏的人顯示「神秘獵人」，不帶真名。
   還沒存過新欄位的人要等下次存檔才會上榜。 */
import * as P from './paths.js';
import { NICK_EMPTY, displayName, clsShort } from '../core/util/name.js';
import { HR_MAX } from '../data/balance.js';

export const LEVEL_TOP = 10;
const PW_MAX = 100000;   // 戰力的合理上限：改存檔灌出來的離譜數字不佔榜
const FIELD = { hr: ['nwHr', HR_MAX], pw: ['nwPw', PW_MAX] };

async function topBy(env, grade, key) {
  const { fb, db, withTimeout } = env, [field, max] = FIELD[key];
  const snap = await withTimeout(fb.list(db, P.scoresCol(), fb.where('nwGrade', '==', grade), fb.where(field, '>', 0), fb.where(field, '<=', max), fb.orderBy(field, 'desc'), fb.limit(LEVEL_TOP)), 6000, 'nw-level-' + key);
  const raw = [];
  snap.forEach(d => { const x = d.data() || {}; if (Number.isInteger(x.seat) && typeof x[field] === 'number') raw.push({ id: d.id, className: x.className || '', seat: x.seat, nick: x.nwNick || x.name || '', v: Math.round(x[field]) }); });
  return raw;
}

/** @returns {Promise<{ t: number, hr: any[], pw: any[] }>} rows: { c, s, n, r, v, up } */
export async function readLevelBoard(env, grade) {
  const [hr, pw] = await Promise.all([topBy(env, grade, 'hr'), topBy(env, grade, 'pw')]);
  const ids = [...new Set([...hr, ...pw].map(r => r.id))], hidden = new Set();
  if (ids.length) {
    try {
      const bs = await env.withTimeout(env.fb.list(env.db, P.bugboardCol(), env.fb.where(env.fb.documentId(), 'in', ids)), 6000, 'nw-level-hide');
      bs.forEach(d => { if ((d.data() || {}).hideNick) hidden.add(d.id); });
    } catch (e) { console.warn('讀暱稱隱藏失敗，先一律顯示神秘獵人', e); ids.forEach(i => hidden.add(i)); }
  }
  const rows = list => { let r = 0; return list.map((x, i) => { if (i === 0 || x.v !== list[i - 1].v) r = i + 1; return { id: x.id, c: clsShort(x.className), s: x.seat, n: hidden.has(x.id) ? NICK_EMPTY : displayName([...displayName(x.nick)].slice(0, 20).join('')), r, v: x.v, up: 0 }; }); };
  return { t: Date.now(), hr: rows(hr), pw: rows(pw) };
}
