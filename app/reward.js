/* 禮物／信箱／序號共用的「獎勵種類表」REWARD：每一種一列（known 認得嗎、apply 加進存檔、label 信裡的標籤）。
   要加新種類：這裡加一列，再到 teacher/gifts.js 加一列。 */
import { GIFT_WEAPONS } from '../data/weapons.js';
import { giveGear, giftGearOk } from '../core/gear/forge.js';
import { syncLegacy } from '../core/gear/legacy.js';
import { addHrExp, hrNeed } from '../core/progress/hr.js';
import { ITEM_DEFS } from '../data/shop.js';
import { isMatId, isBpId } from '../core/gear/materials.js';
import { wordById, checkWords } from '../core/progress/words.js';
import { BP_DUP_COINS } from '../data/rewards.js';
import { stageOpen } from '../core/util/flags.js';
import { gearDef, itemName, itemText } from '../core/gear/items.js'; import { gearShowLv } from '../core/gear/show-lv.js';
import { GEAR_MAX } from '../data/gear.js';
import { HR_MAX } from '../data/balance.js';
import { REGIONS, ZONE_STAR_MAX } from '../data/regions.js';
import { MONSTERS } from '../data/monsters.js';
import { lvBuildings, grantUnlock } from '../core/progress/unlocks.js';
import { VILLAGE } from '../data/village.js';
import { eliteBase, eliteWinReward, eliteName } from '../core/combat/elite.js';
import { twDay } from '../core/util/time.js';
import { regionLv } from '../core/combat/monsters.js';
import { MAIN_QUESTS } from '../core/progress/quests.js';
import { SIDE_QUESTS } from '../core/progress/side-data.js';
import { applyQuestReward } from '../core/progress/side.js';
import { TUT_LESSONS } from '../data/quests.js';

/** @param {import('./ctx.js').NwContext} X */
export function installReward(X) {

  const posN = r => Number.isFinite(+r.n) && +r.n > 0;
  const intIn = (v, lo, hi) => typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi;
  /* 資料表用 key 查：'constructor' 這種字不能被當成存在 */
  const own = (tbl, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(tbl, k);
  /* 老師補發的「狀態類」禮物（獵人等級、區域、圖鑑、教學課）領完要重新檢查任務與測試員任務，
     不然學生要等下一場狩獵才看到任務跟著往前 */
  /* 每一種禮物一列：known＝這版程式認得、欄位合理（不認得就整封不領，才不會領一半、之後又領一次）；
     apply＝真的加進存檔，回通知內容；label＝信裡的小標籤。
     要加新種類（例如第 2 段的 gear）只要在這裡加一列、再到 teacher/gifts.js 加一列，其他地方都從這張表走。 */
  const REWARD = {
    weapon: {
      known: r => own(GIFT_WEAPONS, r.key),
      apply: r => {
        const w = GIFT_WEAPONS[r.key];
        if (!X.nw.gear.some(g => g.k === r.key)) giveGear(X.nw, r.key, 'green', 0, X.now());
        syncLegacy(X.nw);
        return { weapon: r.key, dark: !!w.dark, title: w.name, note: `${w.desc}　到背包的裝備格點一下就能換上。` };
      },
      label: r => `🗡 ${(GIFT_WEAPONS[r.key] || { name: '新武器' }).name}`
    },
    coins: {
      known: posN,
      apply: r => { X.nw.coins += +r.n; return { icon: '🪙', title: `字元 ×${r.n}`, note: '字元是新世界的貨幣，之後可以買東西、打造裝備。' }; },
      label: r => `🪙 字元 ×${r.n}`
    },
    potion: {
      known: posN,
      apply: r => { X.nw.items.potion = (X.nw.items.potion || 0) + +r.n; return { icon: '🧪', title: `回復藥 ×${r.n}`, note: '回復藥現在還不能用，先幫你存著。' }; },
      label: r => `🧪 回復藥 ×${r.n}`
    },
    exp: {
      known: posN,
      apply: r => {
        const ups = addHrExp(X.nw, +r.n);
        return { icon: '⭐', title: `獵人經驗 +${r.n}`, note: ups ? `獵人等級升到 ${X.nw.hr}！` : '經驗滿了，獵人等級就會升級。' };
      },
      label: r => `⭐ 獵人經驗 +${r.n}`
    },
    item: {
      known: r => own(ITEM_DEFS, r.key) && posN(r),
      apply: r => {
        const d = ITEM_DEFS[r.key]; X.nw.items[r.key] = (X.nw.items[r.key] || 0) + +r.n;
        return d.pixel ? { itemPx: d.pixel, title: `${d.name} ×${r.n}`, note: d.desc } : { icon: d.icon || '📦', title: `${d.name} ×${r.n}`, note: d.desc };
      },
      label: r => `🎴 ${(ITEM_DEFS[r.key] || { name: '道具' }).name} ×${r.n}`
    },
    /* 材料一定要是資料表裡有的：打錯的 key 會變成叫不出名字的東西（SPEC-STAGE2 F6） */
    mat: {
      known: r => isMatId(r.key) && posN(r),
      apply: r => { const [nm] = X.matName(r.key); X.nw.mats[r.key] = (X.nw.mats[r.key] || 0) + +r.n; return { icon: '📦', title: `${nm} ×${r.n}`, note: '材料先幫你存著，鐵匠鋪開張就能用。' }; },
      label: r => `📦 ${X.matName(r.key)[0]} ×${r.n}`
    },
    /* 任何 WORDS 的詞條都能頒。跟自己達成條件一樣：寫進 words；awards 也記一筆（職業除錯師這類「老師頒發」的詞條看它）。
       再跑一次 checkWords，這封信順便讓別的條件跟著達成的詞條也一起解鎖、一起說 */
    word: {
      known: r => typeof r.key === 'string' && !!wordById(r.key),
      apply: r => {
        const wd = wordById(r.key), had = X.nw.words.includes(r.key);
        X.nw.awards[r.key] = 1;
        if (!had) X.nw.words.push(r.key);
        const more = checkWords(X.nw);
        return { icon: '🏅', title: `新的稱號詞條：${wd.w}`,
          note: (had ? '這個稱號詞條你本來就有了。' : `原本要「${wd.how}」才拿得到，老師直接送給你了。`) + (more.length ? `另外也解鎖了：${more.join('、')}。` : '') + '到背包點名字下面的稱號，就能把它戴上。' };
      },
      label: r => `🏅 稱號詞條「${(wordById(r.key) || { w: '' }).w}」`
    },
    bp: {
      known: r => isBpId(r.key),
      apply: r => {
        const nm = X.matName(r.key)[0], had = X.nw.bp.includes(r.key);
        if (!had) X.nw.bp.push(r.key); else X.nw.coins += BP_DUP_COINS;
        return { icon: '📜', title: `圖紙「${nm}」`, note: had ? `這張圖紙你已經會了，換成 ${BP_DUP_COINS} 字元。` : (stageOpen('2b') ? '圖紙學會了就不會用掉。到鐵匠鋪就能用它打造。' : '圖紙學會了就不會用掉。鐵匠鋪開張就能用它打造。') };
      },
      label: r => `📜 圖紙「${X.matName(r.key)[0]}」`
    },
    gear: {
      known: r => giftGearOk(r),
      apply: r => {
        const it = giveGear(X.nw, r.key, r.c, r.p, X.now(), undefined, { lv: r.lv }), d = gearDef(r.key);
        if (!it || it === 'full') return { icon: '🛡', title: '裝備放不下了', note: `裝備已經 ${GEAR_MAX} 件了。` };
        const base = d.slot === 'weapon' ? { weapon: d.wk, dark: !!GIFT_WEAPONS[d.wk] } : { gear: r.key };
        return Object.assign(base, { title: itemName(it), note: `${itemText(it)}。到背包的裝備格點一下就能穿上。` });
      },
      label: r => `🛡 ${(gearDef(r.key) || { name: '新裝備' }).name}${r.p ? ' +' + r.p : ''}${r.lv ? ' Lv' + gearShowLv(r) : ''}`,
      full: n => X.nw.gear.length + n > GEAR_MAX
    },
    /* 直接升到某個獵人等級（只往上）。星星跟著等級走（addHrExp 每升一級給一顆）。
       主要給存檔被同學亂蓋、要補回進度的人用 */
    hr: {
      known: r => intIn(r.n, 2, HR_MAX),
      apply: r => {
        const to = +r.n, from = X.nw.hr;
        while (X.nw.hr < to) addHrExp(X.nw, hrNeed(X.nw.hr) - X.nw.hrExp);
        X.stateGifted = true;
        return { icon: '⭐', title: `獵人等級升到 ${to}`, note: X.nw.hr > from ? `獵人等級從 ${from} 升到 ${X.nw.hr}！` : '你的獵人等級已經比這個高了。' };
      },
      label: r => `⭐ 獵人等級升到 ${r.n}`
    },
    /* 區域進度只往上不往下：n 是「這個區域打贏到 ★幾」，★n 以下都算過關 */
    zone: {
      known: r => own(REGIONS, r.key) && !REGIONS[r.key].wip && intIn(r.n, 1, ZONE_STAR_MAX),
      apply: r => {
        const rg = REGIONS[r.key], n = +r.n, up = (X.nw.zone[r.key] || 0) < n;
        if (up) X.nw.zone[r.key] = n;
        X.stateGifted = true;
        const next = Object.values(REGIONS).find(x => x.needs === r.key && !x.wip);
        return { icon: rg.icon, title: `${rg.name} ★${n} 以下都算過關`,
          note: up ? `${rg.name}的委託板可以挑戰更高的星了。${n >= 5 && next ? `${next.name}也開放了！` : ''}` : '你已經走得比這裡更遠了。' };
      },
      label: r => `🗺 ${(REGIONS[r.key] || { name: '新地方' }).name} ★${r.n} 以下都算過關`
    },
    /* 圖鑑只標「打過」（至少 1 次），不改次數 */
    dex: {
      known: r => own(MONSTERS, r.key) && !MONSTERS[r.key].wip,
      apply: r => {
        const m = MONSTERS[r.key], had = (X.nw.dex[r.key] || 0) > 0;
        if (!had) X.nw.dex[r.key] = 1;
        X.stateGifted = true;
        return { icon: '📖', title: `魔物圖鑑：${m.name}`, note: had ? '你本來就打倒過牠了。' : '圖鑑亮起來了，算你打倒過牠。' };
      },
      label: r => `📖 圖鑑：${(MONSTERS[r.key] || { name: '新魔物' }).name}`
    },
    /* 老師直接解開建築（不用等級）。key＝建築 id 或 '*'（老師已開放的全部）；施工中的（段沒開）不會因此打開，解開就不會再鎖回去 */
    unl: {
      known: r => r.key === '*' || lvBuildings().some(b => b.id === r.key),
      apply: r => {
        const got = grantUnlock(X.nw, r.key), names = got.map(id => VILLAGE.buildings.find(b => b.id === id).name).join('、');
        X.stateGifted = true;
        return { icon: '🔓', title: got.length ? `${names}開張了` : '沒有新的地方要開', note: got.length ? '老師幫你打開了，快去看看！' : '這些地方你本來就進得去，或是還在施工中。' };
      },
      label: r => `🔓 直接解鎖：${r.key === '*' ? '全部（已允許的）' : ((VILLAGE.buildings.find(b => b.id === r.key) || { name: '新地方' }).name)}`
    },
    /* 補發菁英獎勵：照學生現在的底給「打贏」的獎勵、打贏數 +n，不動階梯、不動今天的次數 */
    elite: {
      known: r => intIn(r.n, 1, 3),
      apply: r => {
        const b = eliteBase(X.nw, twDay(X.now()));
        if (!b) return { icon: '👑', title: '菁英獎勵', note: '你還沒有打贏過的魔物，先去打幾隻再說。' };
        const m = MONSTERS[b.mk], lv = regionLv(b.rk, b.star), ups0 = X.nw.hr, n = +r.n, got = [];
        for (let i = 0; i < n; i++) {
          const er = eliteWinReward(X.nw, b.mk, lv, m.drops.map(d => ({ id: d[0], name: d[1], color: d[2], n: Math.round((d[3] + d[4]) / 2) })), null);
          addHrExp(X.nw, er.exp); X.nw.coins += er.coins;
          er.mats.forEach(x => { X.nw.mats[x.id] = (X.nw.mats[x.id] || 0) + x.n; });
          if (er.bonus) X.nw.mats[er.bonus.id] = (X.nw.mats[er.bonus.id] || 0) + er.bonus.n;
          if (er.bp) { X.nw.bp.push(er.bp.id); got.push(er.bp.name); }
        }
        X.nw.elite.won += n; X.stateGifted = true;
        return { icon: '👑', title: `菁英獎勵 ×${n}`, note: `老師補發了打倒${eliteName(b.mk)}的獎勵：經驗、字元、材料${got.length ? '、圖紙「' + got.join('、') + '」' : ''}。${X.nw.hr > ups0 ? `獵人等級升到 ${X.nw.hr}！` : ''}` };
      },
      label: r => `👑 補發菁英獎勵 ×${r.n}`
    },
    /* 老師補發任務（主線或支線）：沒做過的標完成並給該任務的獎勵，做過的不重給。領信後 stateGifted 讓任務往前、詞條跟著算 */
    quest: {
      known: r => typeof r.key === 'string' && (MAIN_QUESTS.some(q => q.id === r.key && !q.unlock) || SIDE_QUESTS.some(q => q.id === r.key)),
      apply: r => {
        const mq = MAIN_QUESTS.find(q => q.id === r.key && !q.unlock), sq = SIDE_QUESTS.find(q => q.id === r.key), q = mq || sq;
        const had = mq ? X.nw.quest.done.includes(r.key) : !!X.nw.side.done[r.key];
        if (!had) {
          if (mq) X.nw.quest.done.push(r.key); else X.nw.side.done[r.key] = 1;
          X.pendingGreen.push(...applyQuestReward(X.nw, q.reward).green);
        }
        X.stateGifted = true;
        return { icon: '📌', title: `任務：${q.t}`, note: had ? '這個任務你已經完成了，獎勵不會再給一次。' : `老師幫你完成了這個任務。獎勵：${q.rewardText}。` };
      },
      label: r => `📌 補發任務：${((MAIN_QUESTS.find(q => q.id === r.key) || SIDE_QUESTS.find(q => q.id === r.key) || { t: '一個任務' }).t)}`
    },
    /* 只標「學會了」。不給那堂課的 200 字元（要給字元另外放）；任務與測試員任務會自己往前 */
    tut: {
      known: r => TUT_LESSONS.some(([k]) => k === r.key),
      apply: r => {
        const nm = TUT_LESSONS.find(([k]) => k === r.key)[1], had = !!X.nw.tut[r.key];
        X.nw.tut[r.key] = 1; X.stateGifted = true;
        return { icon: '🏫', title: `教學大樓：${nm}課`, note: had ? '這堂課你已經學會了。' : '老師說這堂課你學會了，不用再上。' };
      },
      label: r => `🏫 教學大樓：${(TUT_LESSONS.find(([k]) => k === r.key) || ['', '一堂'])[1]}課學會了`
    }
  };
  const rewardOf = r => (r && typeof r.type === 'string' && Object.prototype.hasOwnProperty.call(REWARD, r.type)) ? REWARD[r.type] : null;
  /* 信裡有這版程式不認得的東西（老師用了新功能、學生還沒重新整理）就整封不領 */
  const itemKnown = r => { const d = rewardOf(r); return !!d && !!d.known(r); };
  const rewardOk = r => !!r && (r.type === 'weapon' ? !!GIFT_WEAPONS[r.key] : (r.type === 'coins' || r.type === 'potion') && Number.isFinite(+r.n));
  function applyReward(r) {
    if (!itemKnown(r)) return null;
    return rewardOf(r).apply(r);
  }

  Object.assign(X, { own, rewardOf, itemKnown, rewardOk, applyReward });
}
