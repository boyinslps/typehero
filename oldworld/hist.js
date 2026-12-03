/* 學生歷史紀錄：本機與雲端合併、取較新（較大）的那份。 */
import { LS } from '../svc/paths.js';
import { PUNCT_TOTAL } from './punct.js';
import { BALANCE } from './tuning.js';

/* 歷史成績在瀏覽器留一份鏡像：離線或 Firestore 掛掉時，
   登入畫面照樣看得到自己的紀錄，練習也還是能累積。 */
const histKey = id => LS.hist(id);
export function readLocalHist(id) {
  try { return JSON.parse(localStorage.getItem(histKey(id)) || 'null'); }
  catch (e) { return null; }
}
export function writeLocalHist(id, h) {
  try { localStorage.setItem(histKey(id), JSON.stringify(h)); } catch (e) {}
}
/* Firestore 那筆 → 歷史成績的形狀。舊資料沒有 best* 欄位，
   就拿當時那場的數字頂著，不會變成 0。
   bestLevel／bestScore／bestCombo／dda／tutorialDone 是 v2 新欄位，
   舊紀錄沒有就是 undefined／0，myBestLevel() 等函式自己會有回退邏輯。 */
export function histFromDoc(d) {
  if (!d) return null;
  const ts = d.lastPlayedAt || d.timestamp;
  return {
    name:       d.name || '',
    bestDamage: Math.max(d.bestDamage || 0, d.damage || 0),
    bestWpm:    Math.max(d.bestWpm    || 0, d.wpm    || 0),
    bestKills:  Math.max(d.bestKills  || 0, d.kills  || 0),
    bestAcc:    Math.max(d.bestAcc    || 0, d.lastAcc || 0, d.accuracy || 0),
    bestLevel:  Math.max(d.bestLevel  || 0, d.lastLevel || 0),
    bestScore:  d.bestScore || 0,
    /* v3.3：戰績分最高的那一場的速度與正確率（同一場），scoreVer 2 才是新公式 */
    bestScoreWpm: d.bestScoreWpm || 0,
    bestScoreAcc: d.bestScoreAcc || 0,
    scoreVer:   d.scoreVer || 0,
    bestCombo:  Math.max(d.bestCombo  || 0, d.maxCombo || 0),
    dda:        typeof d.dda === 'number' ? d.dda : undefined,   // v3 起不再使用，保留不刪
    /* v3：難度層級。舊紀錄沒有這一欄，就用歷史最高手速回推一個，
       不用叫學生重打新手教學。 */
    tier:       BALANCE.tier[d.tier] ? d.tier : undefined,
    /* v3：局外成長。growthPts 會被花掉（不是只增），所以合併時要看時間，
       不能取大的——取大的會把花掉的點數變回來。 */
    growthPts:   d.growthPts   || 0,
    growthTotal: d.growthTotal || 0,
    talents:     (d.talents && typeof d.talents === 'object') ? d.talents : {},
    talentCount: d.talentCount || 0,
    bestZone:    d.bestZone    || 0,
    totalKills:  d.totalKills  || 0,
    tutorialDone: !!d.tutorialDone,
    talentIntroDone: !!d.talentIntroDone,
    punctDone: !!d.punctDone,
    punctStage: d.punctDone ? PUNCT_TOTAL : Math.max(0, Math.min(PUNCT_TOTAL, d.punctStage | 0)),
    plays:      d.plays || 0,
    balanceVer: d.balanceVer || 0,
    lastPlayedMs: (ts && ts.toDate) ? ts.toDate().getTime() : 0
  };
}
/* 雲端與本機各取大的那個；姓名／dda／教學完成與否以較晚的那筆為準 */
export function mergeHist(a, b) {
  if (!a && !b) return null;
  const pick = k => Math.max((a && a[k]) || 0, (b && b[k]) || 0);
  const newer = ((a && a.lastPlayedMs) || 0) >= ((b && b.lastPlayedMs) || 0) ? a : b;
  const ddaOf = h => h && typeof h.dda === 'number' ? h.dda : undefined;
  const older = newer === a ? b : a;
  /* 會被「花掉」的東西（可用點數、已點亮的天賦）一律以較晚那筆為準。
     這種欄位不能取大的——取大的等於把花掉的點數變回來，天賦會愈洗愈多。 */
  const fresh = (k, dflt) => {
    if (newer && newer[k] !== undefined && newer[k] !== null) return newer[k];
    if (older && older[k] !== undefined && older[k] !== null) return older[k];
    return dflt;
  };
  return {
    name:       (newer && newer.name) || (a && a.name) || (b && b.name) || '',
    bestDamage: pick('bestDamage'), bestWpm: pick('bestWpm'),
    bestKills:  pick('bestKills'),  plays:   pick('plays'),
    bestAcc:    pick('bestAcc'),
    bestLevel:  pick('bestLevel'),  bestCombo: pick('bestCombo'),
    /* 戰績分一組四個欄位要整組跟著同一筆走，不能各取大的：
       先比公式版本（新公式優先，舊版的高分不能把新版蓋掉），同版本再比分數。 */
    ...(() => {
      const ver = h => (h && h.scoreVer) || 0, sc = h => (h && h.bestScore) || 0;
      const hi = (ver(a) !== ver(b)) ? (ver(a) > ver(b) ? a : b) : (sc(a) >= sc(b) ? a : b);
      return { bestScore: sc(hi), bestScoreWpm: (hi && hi.bestScoreWpm) || 0,
               bestScoreAcc: (hi && hi.bestScoreAcc) || 0, scoreVer: ver(hi) };
    })(),
    dda:        ddaOf(newer) !== undefined ? ddaOf(newer) : (ddaOf(a) !== undefined ? ddaOf(a) : ddaOf(b)),
    tier:       fresh('tier', undefined),
    growthPts:   fresh('growthPts', 0),
    talents:     fresh('talents', {}),
    talentCount: fresh('talentCount', 0),
    growthTotal: pick('growthTotal'),      // 只增不減，取大的才對
    bestZone:    pick('bestZone'),
    totalKills:  pick('totalKills'),
    tutorialDone: !!((a && a.tutorialDone) || (b && b.tutorialDone)),
    talentIntroDone: !!((a && a.talentIntroDone) || (b && b.talentIntroDone)),
    punctDone: !!((a && a.punctDone) || (b && b.punctDone)),
    /* 進度只增不減，取大的（v3.13.0 曾漏帶 punctDone，重新登入就不見）；通關的人一律是「全部通過」 */
    punctStage: ((a && a.punctDone) || (b && b.punctDone)) ? PUNCT_TOTAL : pick('punctStage'),
    balanceVer: Math.max((a && a.balanceVer) || 0, (b && b.balanceVer) || 0),
    lastPlayedMs: pick('lastPlayedMs')
  };
}
