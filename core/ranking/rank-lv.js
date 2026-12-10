/* 榮譽碑即時榜（HR、戰力、主線完成、地圖探索）用的小工具：存檔時算排序欄位 levelStats、由班級名稱判斷年級 gradeOf。
   純函式，不碰畫面與 Firebase。查詢本身在 svc/level-board.js。學生可以改自己的存檔，所以榜上只放前 10 名，擋不住的作弊靠老師看榜。 */
import { normName } from '../util/name.js';
import { MAIN_QUEST_ROWS } from '../../data/quests.js';

const MAIN_IDS = new Set(MAIN_QUEST_ROWS.map(q => q.id));
/* 排序欄位（存檔時跟著寫進 mg_scores）：HR、完成的主線數、探索（各區打過的最高星數加總＝草原到深淵最多 35） */
export const levelStats = nw => ({
  nwHr: nw.hr || 0,
  nwMain: ((nw.quest && nw.quest.done) || []).filter(id => MAIN_IDS.has(id)).length,
  nwExp: Object.values(nw.zone || {}).reduce((a, v) => a + (Number.isFinite(v) ? Math.min(5, Math.max(0, v)) : 0), 0)
});

/** 四、五、六年級才有榜；其他（一～三年級、班級名稱怪怪的）回 null */
export function gradeOf(cls) {
  const m = /^([四五六4-6])年級[0-9]{1,2}班$/.exec(typeof cls === 'string' ? normName(cls) : '');
  return m ? ({ 四: '4', 五: '5', 六: '6' }[m[1]] || m[1]) : null;
}
