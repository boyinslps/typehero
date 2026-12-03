/* 戰鬥結束：算分、存成績、取全班資料。 */
import { paintLoadout } from './battleui.js';
import { runBossSequence } from './boss.js';
import { makeBossRun, applyDamage } from './combat.js';
import { db, serverTimestamp, where } from './fb.js';
import { fb } from '../svc/fb.js';
import * as P from '../svc/paths.js';
import { histFromDoc, mergeHist, readLocalHist, writeLocalHist } from './hist.js';
import { zoneForLevel } from './monsters.js';
import { PUNCT_TOTAL } from './punct.js';
import { battleScore, growthPointsOf } from './rank.js';
import { ME, CFG, S } from './state.js';
import { BALANCE } from './tuning.js';
import { $, withTimeout } from './ui.js';

/* ══════════════════════════════════════════════════════════════
   結算流程：
     時間到 → 上傳成績 → 播放「全班總傷害討伐 BOSS」動畫 → 結算畫面
   結算畫面左邊是個人成績，右邊是班內前 10 與跨班排行。
   ══════════════════════════════════════════════════════════════ */

export const sleep = ms => new Promise(r => setTimeout(r, ms));


export async function endBattle(quick = false) {
  if (!S.G || S.G.over) return;
  S.G.over = true;
  clearInterval(S.G.timer);
  $('type-input').disabled = true;
  $('hdr-timer').textContent = '結束';

  const elapsed = ME.practice
    ? Math.max(1, (Date.now() - S.G.startedAt) / 1000)
    : Math.max(1, S.ROUND.duration);
  S.G.finalWpm = Math.round(S.G.words / elapsed * 60);
  S.G.finalAcc = S.G.typedChars ? Math.round(S.G.correctChars / S.G.typedChars * 100) : 100;
  S.G.isRecord = false; S.G.uploadErr = null; S.G.prevBest = 0; S.G.prevBestLevel = 0;

  if (S.G.damage > 0) await saveScore();

  // quick：學生自己按「結算」提早收工（多半是下課鐘響），
  // 成績照存，但 BOSS 動畫直接跳到結果，不讓他站著等演完
  await runBossSequence(quick);
}

/* ══════════════════════════════════════════════════════════════
   成績寫回（文件 ID＝班級_座號）

   正式比賽：整筆寫，含 damage 與 roundId，會進班內排行與全班總傷害。
   自己練習：更新個人歷史（best*／plays）與 last*（最近一場的數字），
             但完全不碰 damage 與 roundId，所以練習分數不會混進排行，
             歷史最高分與老師的分布圖照樣拿得到資料。
   ══════════════════════════════════════════════════════════════ */
async function saveScore() {
  const path = P.scoreDoc(ME.docId);
  let cloud = null;

  try {
    const prev = await withTimeout(fb.get(db, path), 5000, '讀取逾時');
    if (prev.exists()) cloud = histFromDoc(prev.data());
  } catch (e) {
    console.error('讀取歷史成績失敗', e);
    S.G.uploadErr = e;                      // 讀不到就當第一次，但要讓學生知道沒接上
  }

  const before = mergeHist(cloud, readLocalHist(ME.docId)) || {};
  S.G.prevBest = before.bestDamage || 0;
  S.G.prevBestLevel = before.bestLevel || 0;   // 給結算畫面的「比上一場進步」用
  S.G.oldBalance = !before.balanceVer;         // 上一筆紀錄還是舊版平衡，傷害數字不能比
  S.G.isRecord = S.G.damage > S.G.prevBest;

  const thisScore = battleScore(S.G.finalWpm, S.G.finalAcc / 100, S.G.quality);
  /* 防作弊：正確率太低的場次不更新歷史最高戰績分（v3.3）。
     舊公式的紀錄（scoreVer < 2）一律被新公式的第一場覆蓋，不跟它比大小。 */
  const RK = BALANCE.rank;
  const oldScoreVer = (before.scoreVer || 0) < RK.scoreVer;
  const scoreCounts = S.G.finalAcc >= RK.minAcc;
  const prevScore = oldScoreVer ? 0 : (before.bestScore || 0);
  const newBestScore = scoreCounts && thisScore > prevScore;
  S.G.scoreLowAcc = !scoreCounts;                 // 結算畫面要提醒「要 85% 才算」
  const zone = zoneForLevel(S.G.lv);
  const gained = growthPointsOf(S.G);              // 這一場賺到的成長點數（局外成長）
  S.G.growthGained = gained;                       // 結算畫面要顯示

  const hist = {
    name:         ME.name,
    bestDamage:   Math.max(S.G.prevBest,            S.G.damage),
    bestWpm:      Math.max(before.bestWpm  || 0,  S.G.finalWpm),
    bestKills:    Math.max(before.bestKills || 0, S.G.kills),
    bestAcc:      Math.max(before.bestAcc  || 0,  S.G.finalAcc),
    bestLevel:    Math.max(before.bestLevel || 0, S.G.lv),
    bestScore:    newBestScore ? thisScore  : (before.bestScore    || 0),
    bestScoreWpm: newBestScore ? S.G.finalWpm : (before.bestScoreWpm || 0),
    bestScoreAcc: newBestScore ? S.G.finalAcc : (before.bestScoreAcc || 0),
    scoreVer:     newBestScore ? RK.scoreVer : (before.scoreVer || 0),
    bestCombo:    Math.max(before.bestCombo || 0, S.G.maxCombo),
    bestZone:     Math.max(before.bestZone  || 0, zone.lvFrom),
    totalKills:   (before.totalKills || 0) + S.G.kills,
    /* 局外成長：可用點數只加不動已花掉的部分，累計總量另外記（只增不減）。
       天賦與已點亮數原封不動帶過去——這裡不是花點數的地方。 */
    growthPts:    (before.growthPts   || 0) + gained.total,
    growthTotal:  (before.growthTotal || 0) + gained.total,
    talents:      before.talents || {},
    talentCount:  before.talentCount || 0,
    tier:         S.G.tier,                  // 這一場實際走的層級，寫回去當作現況
    dda:          before.dda,              // v3 不再使用，原樣帶著不覆蓋也不刪
    tutorialDone: true,                    // 走得到這裡代表教學一定做過（或跳過）了
    /* 這個物件會整個取代 MY_HIST 與本機紀錄，沒帶的欄位等於被清掉：標點挑戰的進度要原樣留著 */
    talentIntroDone: !!before.talentIntroDone,   // 漏帶的話打完一場回營地天賦介紹又會跳
    punctDone:    !!before.punctDone,
    punctStage:   before.punctDone ? PUNCT_TOTAL : (before.punctStage || 0),
    plays:        (before.plays || 0) + 1,
    balanceVer:   BALANCE.ver,
    lastPlayedMs: Date.now()
  };
  writeLocalHist(ME.docId, hist);         // 本機先留一份，斷線也不會丟
  S.MY_HIST = hist;                         // 這一場如果升級了，下一階就開了
  paintLoadout();

  const payload = {
    className: ME.className, seat: ME.seat, name: ME.name,
    bestDamage: hist.bestDamage, bestWpm: hist.bestWpm,
    bestKills: hist.bestKills, bestLevel: hist.bestLevel,
    bestAcc: hist.bestAcc, bestZone: hist.bestZone, totalKills: hist.totalKills,
    bestScore: Math.round(hist.bestScore * 10) / 10, bestCombo: hist.bestCombo,
    bestScoreWpm: hist.bestScoreWpm, bestScoreAcc: hist.bestScoreAcc, scoreVer: hist.scoreVer,
    tier: hist.tier, tutorialDone: true,
    growthPts: hist.growthPts, growthTotal: hist.growthTotal,
    plays: hist.plays, balanceVer: BALANCE.ver,
    lastPlayedAt: serverTimestamp(),
    lastGrowth: gained.total,
    /* last*：最近一場的當場數字，練習也寫。
       改版前只有正式比賽才寫 accuracy/wpm/kills，而學生九成時間在練習，
       所以舊資料裡「正確率」幾乎是空的，老師的分布圖畫不出來。 */
    lastWpm: S.G.finalWpm, lastAcc: S.G.finalAcc, lastKills: S.G.kills,
    lastLevel: S.G.lv, lastCombo: S.G.maxCombo, lastDamage: S.G.damage,
    lastWeapon: S.G.weapon, lastQuality: S.G.quality, lastPractice: !!ME.practice
  };
  if (!ME.practice) Object.assign(payload, {
    damage: S.G.damage, words: Math.floor(S.G.words),
    accuracy: S.G.finalAcc, wpm: S.G.finalWpm,
    maxCombo: S.G.maxCombo, perfect: S.G.perfect, attacks: S.G.attacks,
    weapon: S.G.weapon, quality: S.G.quality, kills: S.G.kills,
    byWeapon: S.G.byWeapon,
    roundId: S.ROUND.roundId || '', mode: CFG.mode,
    timestamp: serverTimestamp()
  });

  try {
    await withTimeout(fb.set(db, path, payload, { merge: true }), 8000, '上傳逾時');
    S.G.uploadErr = null;                   // 寫進去了，前面讀取逾時就不用再報錯
  } catch (e) {
    console.error('上傳成績失敗', e);
    S.G.uploadErr = e;
  }
}

/* ── 取全班資料 ─────────────────────────────────────── */
export async function fetchClassData() {
  let rows = [], err = null;
  try {
    const snap = await withTimeout(S.ROUND.roundId
      ? fb.list(db, P.scoresCol(), where('roundId', '==', S.ROUND.roundId))
      : fb.list(db, P.scoresCol()), 8000, '讀取逾時');
    snap.forEach(d => rows.push({ id: d.id, ...d.data() }));
  } catch (e) {
    console.error(e); err = e;
    // 讀不到就只算自己，動畫照樣播
    rows = [{ id: ME.docId, className: ME.className, name: ME.name,
              damage: S.G ? S.G.damage : 0, wpm: S.G ? S.G.finalWpm : 0 }];
  }
  const mine  = rows.filter(r => r.className === ME.className);
  const total = mine.reduce((s, r) => s + (r.damage || 0), 0);
  const run   = makeBossRun(CFG.difficulty, S.ROUND.duration || CFG.duration);
  const { kills } = applyDamage(run, total);
  return { rows, mine, total, run, kills, err };
}
