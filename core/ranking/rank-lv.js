/* 榮譽碑的「獵人等級（HR）」與「戰力」前 10 名（老師端彙總用，純函式）。
   資料來自老師端讀 mg_scores 的存檔（people 的 hr、pw、cls、seat、name、hide）。學生可以改自己的存檔，所以只放前 10 名、
   由老師端看得到名字；擋不住的作弊靠老師看榜。先不上榜的人（blocked）不列。 */
import { NICK_EMPTY, displayName, clsShort } from '../util/name.js';
import { MAIN_QUEST_ROWS } from '../../data/quests.js';

const MAIN_IDS = new Set(MAIN_QUEST_ROWS.map(q => q.id));
/* 榮譽碑即時榜的排序欄位（存檔時跟著寫進 mg_scores）：HR、完成的主線數、探索（各區打過的最高星數加總＝草原到深淵最多 35） */
export const levelStats = nw => ({
  nwHr: nw.hr || 0,
  nwMain: ((nw.quest && nw.quest.done) || []).filter(id => MAIN_IDS.has(id)).length,
  nwExp: Object.values(nw.zone || {}).reduce((a, v) => a + (Number.isFinite(v) ? Math.min(5, Math.max(0, v)) : 0), 0)
});

const isNum = v => typeof v === 'number' && Number.isFinite(v);
const cmpStr = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * @param {any} people  { [文件ID]: { name, hide, cls, seat, hr, pw } }
 * @param {string} grade  '4'｜'5'｜'6'
 * @param {(cls: any) => string|null} gradeOf
 * @param {(id: string) => boolean} blocked
 * @param {number} max
 * @returns {{ hr: any[], pw: any[] }}
 */
export function levelLists(people, grade, gradeOf, blocked, max) {
  const out = { hr: [], pw: [] };
  if (!people || typeof people !== 'object') return out;
  const rows = Object.keys(people).sort().filter(id => {
    const p = people[id];
    return p && typeof p === 'object' && gradeOf(p.cls) === grade && Number.isInteger(p.seat) && !blocked(id);
  });
  for (const key of ['hr', 'pw']) {
    const list = rows.filter(id => isNum(people[id][key]) && people[id][key] > 0)
      .sort((a, b) => people[b][key] - people[a][key] || cmpStr(a, b)).slice(0, max);
    let r = 0;
    out[key] = list.map((id, i) => {
      const p = people[id];
      if (i === 0 || p[key] !== people[list[i - 1]][key]) r = i + 1;
      const nick = p.hide ? NICK_EMPTY : [...displayName(typeof p.name === 'string' ? p.name : '')].slice(0, 20).join('');
      return { c: clsShort(p.cls), s: p.seat, n: nick, v: Math.round(p[key]), r };
    });
  }
  return out;
}
