/* 打完一場之後：算獎勵與存檔（finishHunt）、依序跳出的視窗（afterHunt）。獎勵數字的公式在 core/economy/rewards.js。 */
import { regionLv, stdSecs } from '../core/combat/monsters.js'; import { starEffects } from '../core/progress/starmap.js'; import { starMatExtra } from '../core/combat/star-fx.js';
import { MONSTERS } from '../data/monsters.js';
import { weaponBase, curWeapon } from '../core/gear/weapons.js';
import { v2On, boardRotOn, NW_V2, stageOpen, sideOn } from '../core/util/flags.js';
import { band, parseId, frontier } from '../core/board/rot.js'; import { scopeNw, afterRegionRun, setRegionBoard } from '../core/board/regions.js';   // 每區一塊板
import { rewardRatio, dayStep, huntExp, huntCoins } from '../core/economy/rewards.js';
import { twDay } from '../core/util/time.js';
import { ELITE } from '../data/side.js';
import { addHrExp } from '../core/progress/hr.js';
import { eliteWinReward, eliteAfter, eliteRoll } from '../core/combat/elite.js';
import { rollBlueprints } from '../core/gear/forge.js'; import { lootOn, lootAfterWin } from '../core/gear/loot.js';
import { susCheck } from '../core/ranking/sus.js';
import { SUS } from '../data/rank.js';
import { sideEvent } from '../core/progress/side.js';
import { checkWords } from '../core/progress/words.js';
import { recordReward } from './hunt-rec.js';

/* 第一次打贏這三隻（新手最先遇到的）會問一次測試回饋；之前靠名字的「測試」標籤認，標籤拿掉後改成直接列出 */
const FEEDBACK_MONS = ['coo', 'frog', 'shroom'];
/** @param {import('../app/ctx.js').NwContext} X */
export function installHunt(X) {
  const { toast } = X;

  function afterHunt(res) {
    const sum = finishHunt(res);
    X.showResult(res, sum, async () => {
      for (const g of sum.evGifts || []) await X.showGift(g);
      if (sum.quests.length) toast(`任務完成：${sum.quests[0].t}　獎勵：${sum.quests[0].rewardText}`, 3600);
      X.sideNotify(sum.side); await recordReward(X, res, sum);
      if (sum.win && FEEDBACK_MONS.includes(res.mk) && !X.nw.fb[res.mk]) await X.askFeedback(res);
      await X.awardMissions();
      X.viewBoard();
    });
  }

  function finishHunt(res) {
    const lv = regionLv(res.rk, res.star), m = MONSTERS[res.mk];
    const s = X.nw.stat;
    X.nw.hunts++;
    if (X.nw.starter) X.nw.used[weaponBase(curWeapon(X.nw))] = 1;
    s.dodgeOk += res.dodgeOk; s.dodgeAll += res.dodgeAll; s.defOk += res.defOk; s.defAll += res.defAll;
    const V2 = v2On(), SE = starEffects(X.nw.starLit || [], weaponBase(curWeapon(X.nw)));   // 星圖台效果（沒點亮＝空）
    /* 挑戰單要在更新 zone「之前」算：打贏它之後那一星就不再是下一顆星了 */
    const rotOn = boardRotOn() && !!(X.nw.boards && X.nw.boards[res.rk]), boardId = `${res.rk}:${res.mk}:${res.star}`, wasHard = rotOn && band(X.nw, parseId(boardId), frontier(scopeNw(X.nw, res.rk), X.boardT())) === 'hard';
    const EL = !!res.elite;   // 菁英：血量與招式倍率不同，不更新 fastMk／fastest／zone／esc／新星（會弄壞 φ̂ 與委託板）
    const sum = { elite: '', lv, win: res.result === 'win', exp: 0, coins: 0, drops: [], rare: [], ups: 0, quests: [], star: res.star };
    /* 獎勵比例：舊規則輸／撤退一律一半；V2 贏＝全額，其他照 0.3u＋0.7·f·min(1,2u)（u＝有在打字的秒數 ÷ max(秒數, 300)、f＝打掉的血，流派只算一半；v2.3，SPEC-BALANCE-V2 §1.2） */
    const ratio = !V2 ? (sum.win ? 1 : 0.5) : rewardRatio(sum.win, res.live, res.secs, res.fEff);
    sum.ratio = ratio; sum.v2 = V2;
    if (res.valid) {
      const zoneBefore = X.nw.zone[res.rk] || 0;   // 這場有沒有「開新星級」要看打贏前的最高紀錄
      /* 活動要在更新「自己最快」之前算：進步獎拿活動前的紀錄當 base */
      const fk = res.mk + ':' + res.star, prevBest = X.nw.fastMk[fk];
      sum.prevBest = EL ? undefined : prevBest;
      const evr = X.EV.onRun(res, prevBest, res.t0, X.now());
      sum.boost = evr.boost; sum.evGifts = evr.gifts;
      if (sum.win && !EL && !res.party && !(res.secs >= prevBest)) X.nw.fastMk[fk] = Math.round(res.secs * 10) / 10;
      if (sum.win) {
        s.wins++;
        X.nw.wwin[weaponBase(curWeapon(X.nw))] = (X.nw.wwin[weaponBase(curWeapon(X.nw))] || 0) + 1;
        /* accuracy 是 0～1 的小數（畫面才乘 100）；以前寫 >= 100 永遠不成立，「一字不差」從來沒人拿到 */
        if (res.accuracy >= 1 && lv >= 10) X.nw.perfect = (X.nw.perfect || 0) + 1;
        X.nw.dex[res.mk] = (X.nw.dex[res.mk] || 0) + 1;
        const key = res.rk + ':' + res.star;
        if (!EL && res.star > (X.nw.zone[res.rk] || 0)) X.nw.zone[res.rk] = res.star;
        if (!EL && !res.party && (!X.nw.fastest[key] || res.secs < X.nw.fastest[key])) X.nw.fastest[key] = res.secs;
      } else if (!(V2 && res.result === 'escape')) s.fails++;   // 逃走不記輸（§1.2）
      /* 逃走次數照舊記（存檔欄位保留）；「試試藤蔓流」提示 2026-12-03 拿掉，打法改由裝備決定，不能叫學生去選 */
      if (V2 && !EL) {
        const ek = res.mk + ':' + res.star;
        if (sum.win) delete X.nw.esc[ek];
        else if (res.result === 'escape') X.nw.esc[ek] = (X.nw.esc[ek] || 0) + 1;
      }
      if (res.lvAcc && lv >= 20) { s.accN++; s.accSum += res.accuracy; }
      /* V2 的一天帳：前 4 場材料全額，第 5 場起 ×0.5（經驗、字元不減）；⚡ 快手、🔨 勤勞是「額外」的綠材料，不影響基本材料（SPEC-BALANCE-V2 §2.2～§2.4）。
         一天用台灣時間的日曆日（twDay，伺服器校正過的 now()）；只有有效場（valid）才算一場 */
      let dayR = null;
      if (V2) {
        const std = stdSecs(res.rk, res.mk, res.star);
        dayR = dayStep(X.nw.day, twDay(X.now()), { live: res.live, fastWin: !EL && sum.win && std > 0 && res.secs < std, newStar: !EL && sum.win && res.star > zoneBefore });
        X.nw.day = dayR.day; sum.full = dayR.full; sum.dayN = dayR.day.n; sum.newStar = !EL && sum.win && res.star > zoneBefore;
      }
      const eWin = EL && sum.win;
      sum.exp = Math.round(huntExp(lv, true) * ratio * evr.boost.exp * (eWin ? ELITE.expMul : 1) * (1 + (SE.expPct || 0) / 100));
      sum.coins = Math.round(huntCoins(lv, true) * ratio * evr.boost.coins * (1 + (SE.coinPct || 0) / 100));   // 字元不隨一天場數減半：字元的出口等老師決定（SPEC-BALANCE-V2 §2.7）
      sum.hr0 = X.nw.hr; sum.exp0 = X.nw.hrExp;
      sum.ups = addHrExp(X.nw, sum.exp);
      X.nw.coins += sum.coins;
      const rolls = ratio * (dayR && !dayR.full ? NW_V2.dayHalf : 1) * (res.party ? 1.2 : 1);   // 組隊 +20% 素材（GDD §17.3）
      m.drops.forEach(([id, name, color, lo, hi]) => {
        const n0 = Math.max(1, Math.round((lo + Math.floor(Math.random() * (hi - lo + 1))) * rolls)), n = (eWin ? Math.ceil(n0 * ELITE.matMul) : n0) + starMatExtra(SE.matChancePct, Math.random);
        X.nw.mats[id] = (X.nw.mats[id] || 0) + n; sum.drops.push({ id, name, color, n });
      });
      if (dayR) {
        const g = m.drops.find(d => d[2] === 'green');
        sum.bonus = [];
        if (g) {
          const give = (kind, extra) => { X.nw.mats[g[0]] = (X.nw.mats[g[0]] || 0) + NW_V2.bonusMat * extra; sum.bonus.push({ kind, id: g[0], name: g[1], color: g[2], n: NW_V2.bonusMat * extra }); };
          if (dayR.fast) { give('fast', 1); sum.fastBy = Math.round((stdSecs(res.rk, res.mk, res.star) - res.secs)); }
          if (dayR.work) give('work', dayR.work);
        }
      }
      if (eWin) {
        /* 菁英打贏：那隻的綠材料 +1；圖紙那隻還有沒學會的就一定給 1 張，學完了再 +1 綠材料 */
        const er = eliteWinReward(X.nw, res.mk, lv, [], null), g = er.bonus;
        if (g) { X.nw.mats[g.id] = (X.nw.mats[g.id] || 0) + g.n; (sum.bonus = sum.bonus || []).push({ kind: 'elite', id: g.id, name: g.name, color: g.color, n: g.n }); }
        sum.rare = [];
        if (er.bp && !lootOn()) { X.nw.bp.push(er.bp.id); sum.rare.push({ id: er.bp.id, name: er.bp.name, color: er.bp.color }); }
      } else if (sum.win && !EL && !lootOn()) sum.rare = rollBlueprints(X.nw, res.mk); if (lootOn() && sum.win) sum.loot = lootAfterWin(X.nw, res);   // 掉裝備：旗標預設關
      /* 每場紀錄（2b-9）：算「可疑」、記進步用的速度。只有破紀錄那一場才寫 mg_nw_runs（見 hunt-rec.js）；
         測試用的假結果沒有每題摘要（q），就略過 */
      if (EL) {
        const u = Math.min(1, (+res.live || 0) / Math.max(+res.secs || 0, 300));
        const out = eliteAfter(X.nw, { valid: true, win: sum.win, result: res.result, u });
        sum.elite = out; res.tier = 'E' + (res.eliteS || X.nw.elite.s);
        if (out === 'win') X.sideEv('elite', { win: true });
      }
      if (Array.isArray(res.q) && stageOpen('2b') && MONSTERS[res.mk].ask !== 'english') {   // 英文魔物：每分鐘打的字數是中文的約 3 倍，可疑標記與進步榜速度都不算
        const hist = X.nw.cpmHist[res.qb] || (X.nw.cpmHist[res.qb] = []);
        sum.sus = susCheck(res, hist);
        if (!sum.sus.some(c => c === 'fast' || c === 'sum') && res.cpm > 0) { hist.push(res.cpm); while (hist.length > SUS.jumpNeed) hist.shift(); }
      }
    }
    /* 支線、每週任務、主線 2-4：只算有效場、而且有在打字（u＝有在打字的秒數 ÷ max(秒數, 60) ≥ 0.6，站著不動沒用）。
       分母用 60 不用 300：贏得快的人（2 分鐘打完）不然永遠湊不到 0.6；站著不動的場本來就打不贏 */
    sum.side = [];
    if (res.valid && (+res.live || 0) / Math.max(+res.secs || 0, 60) >= 0.6) {
      if (sum.win && res.star >= 3 && (res.flow === 'guard' || res.flow === 'vine')) X.nw.stat.flowWin = (X.nw.stat.flowWin || 0) + 1;
      if (sideOn()) sum.side = sideEvent(X.nw, 'run', { rk: res.rk, mk: res.mk, star: res.star, win: sum.win, flow: res.flow || 'normal', accuracy: +res.accuracy || 0, hits: Number.isFinite(+res.hits) && res.hits != null ? +res.hits : -1, secs: +res.secs || 0, prevBest: sum.prevBest, weapon: weaponBase(curWeapon(X.nw)), elite: !!res.elite }, X.now());
    }
    if (res.valid && !EL && (sum.dayN === 1 || sum.win) && eliteRoll(X.nw, X.now(), Math.random, sum.dayN === 1 ? 'run' : 'again') && X.nw.elite.on === 1) X.boardToast = X.boardToast || '👑 委託板上來了一隻菁英魔物！';   // 第 1 場一定刷，之後打贏才有機會
    sum.quests = X.checkQuests();
    sum.unlocked = X.pendingUnl().map(b => b.name);
    sum.words = checkWords(X.nw);
    /* 看板不給任何獎勵：只決定下次貼哪一張。打贏才撕單子；輸、逃走、撤退、不算數都留著 */
    if (rotOn && res.valid && !EL) {
      const r = afterRegionRun(X.nw, res.rk, { id: boardId, win: sum.win, valid: true, wasHard }, X.now(), X.boardEvents().list, X.boardT());
      if (r.board !== X.nw.boards[res.rk]) { setRegionBoard(X.nw, res.rk, r.board); r.changed.forEach(k => { X.boardChanged[res.rk + '.' + k] = sum.win ? 'new' : 'ladder'; }); if (r.all) X.boardToast = '🎉 新的委託單送來了！'; }
    }
    X.saveNw();
    X.flushRuns();
    if (location.hostname === 'localhost') window.__LAST_HUNT = { res, sum };   // 瀏覽器測試用：mg_nw_runs 只在破紀錄時寫，測試要自己補寫這一場
    return sum;
  }

  Object.assign(X, { afterHunt, finishHunt });
}
