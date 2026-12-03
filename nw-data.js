/* 遊戲資料與規則函式。資料表與旗標已搬到 config/、data/（ADR-002 單一來源），這裡只留函式，並把舊名字全部 re-export：
   舊的 import 路徑與名字一個都不變（R6：快取裡的舊 newworld.js 可能還在 import）。函式之後搬 core/（工作包 D）。 */
import { ATTACKS_OPEN, BOARD_ROT, ELITE_ON, flag, LV_GATE, OPEN_STAGES, override, SIDE_ON } from './config/flags.js';
import { TW_OFFSET_MS } from './config/time.js';
import { DEFAULT_LOOK, LOOK } from './data/look.js';
import { EXTRA_WEAPONS, GIFT_WEAPONS, LOCKED_WEAPONS, STARTERS } from './data/weapons.js';
import { MAP_POS, REGIONS, ZONE_STAR_MAX } from './data/regions.js';
import { ATTACK_DMG, ATTACK_FROM, ATTACKS_V2, ELEM, MONSTERS, STATUS, TEST_TAGS } from './data/monsters.js';
import { FASTEST_FLOOR, STD_SECS } from './data/std-secs.js';
import { BIGMAP } from './data/bigmap.js';
import { BAL, CHANT_MAX, FLOW_INFO, FLOWS, HP_PLAYERS, HP_TIER, HR_MAX, LANE_W, NW_V2_PARAMS, TIERS } from './data/balance.js';
import { BP_DUP_COINS, BP_PITY, BP_RATE, BUG_COINS, BUG_REWARD_MAX, FB_COINS, FB_MINLEN, LESSON_COINS, LESSON_COINS_FLOW } from './data/rewards.js';
import { CLOTH_BPS, COLOR_MUL, ELEM_DOWN, ELEM_UP, GEAR_CAP, GEAR_COLORS, GEAR_DEFS, GEAR_MAX, GEAR_MAX_P, GEAR_SLOTS, GEAR_TB, POWER_BASE, UP_COINS, UP_MATS } from './data/gear.js';
import { COLOR_HEX, COLOR_NAME, MAT_INFO } from './data/mats.js';
import { ITEM_DEFS, SHOP } from './data/shop.js';
import { CHAPTERS, MAIN_QUEST_ROWS, TESTER_MISSION_ROWS, TUT_LESSONS } from './data/quests.js';
import { ELITE, SIDE_KINDS, SIDE_QUEST_ROWS, SIDE_WEEKLY_ROWS } from './data/side.js';
import { SHORT_CHANTS, WORD_GROUPS, WORD_ROWS } from './data/words.js';
import { VILLAGE } from './data/village.js';
import { EVENT_DEFAULTS, EVENT_TEMPLATES, IMPROVE_SANE_MAX } from './data/events.js';
import { NOTICES } from './data/notices.js';
import { BOARD } from './data/board.js';
import { RANK_MIN_ACC, SUS, SUS_WHY } from './data/rank.js';
export { ATTACKS_OPEN, BOARD_ROT, ELITE_ON, LV_GATE, OPEN_STAGES, SIDE_ON, TW_OFFSET_MS, DEFAULT_LOOK, LOOK, EXTRA_WEAPONS, GIFT_WEAPONS, LOCKED_WEAPONS, STARTERS, MAP_POS, REGIONS, ZONE_STAR_MAX, ATTACK_DMG, ATTACK_FROM, ATTACKS_V2, ELEM, MONSTERS, STATUS, TEST_TAGS, FASTEST_FLOOR, STD_SECS, BIGMAP, BAL, CHANT_MAX, FLOW_INFO, FLOWS, HP_PLAYERS, HP_TIER, HR_MAX, LANE_W, TIERS, BP_DUP_COINS, BP_PITY, BP_RATE, BUG_COINS, BUG_REWARD_MAX, FB_COINS, FB_MINLEN, LESSON_COINS, LESSON_COINS_FLOW, CLOTH_BPS, COLOR_MUL, ELEM_DOWN, ELEM_UP, GEAR_CAP, GEAR_COLORS, GEAR_DEFS, GEAR_MAX, GEAR_MAX_P, GEAR_SLOTS, GEAR_TB, POWER_BASE, UP_COINS, UP_MATS, COLOR_HEX, COLOR_NAME, MAT_INFO, ITEM_DEFS, SHOP, CHAPTERS, TUT_LESSONS, ELITE, SIDE_KINDS, SHORT_CHANTS, WORD_GROUPS, VILLAGE, EVENT_DEFAULTS, EVENT_TEMPLATES, IMPROVE_SANE_MAX, NOTICES, BOARD, RANK_MIN_ACC, SUS, SUS_WHY };

export function heroLook(look, weapon, gear) {
  const l = Object.assign({}, DEFAULT_LOOK, look || {});
  /* 炎牙刀畫成雙刀、刀身多一道橘紅（wfx）；其他武器種類照原樣 */
  const w = weapon === 'flame_dagger' ? 'dagger' : (weapon || 'staff');
  return Object.assign({
    style: LOOK.styles[l.style] ? LOOK.styles[l.style][0] : 'short',
    hair: LOOK.hairColors[l.hair] || LOOK.hairColors[0],
    skin: LOOK.skins[l.skin] || LOOK.skins[1],
    armor: '#8d8d8d', trim: '#b8b8b8', helm: 'none', weapon: w
  }, weapon === 'flame_dagger' ? { wfx: 'fire' } : {}, gear || {});
}

const hasOwn = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
export const weaponInfo = k => STARTERS[k] || (hasOwn(GIFT_WEAPONS, k) && GIFT_WEAPONS[k]) || (hasOwn(EXTRA_WEAPONS, k) && EXTRA_WEAPONS[k]) || null;
export const weaponBase = k => (hasOwn(GIFT_WEAPONS, k) && GIFT_WEAPONS[k].base) || (hasOwn(EXTRA_WEAPONS, k) && EXTRA_WEAPONS[k].base) || k;
/* 現在拿的武器種類（'staff'、'testblade'、'flame_dagger'…）。2b 起看 eq.weapon 那件裝備；
   還沒轉成裝備格式的存檔（教師頁讀到的舊資料）退回舊的 equip／starter 規則 */
export const curWeapon = nw => {
  const it = nw && nw.gearV === 1 ? equippedItem(nw, 'weapon') : null, d = it && gearDef(it.k);
  if (d && d.wk) return d.wk;
  return (nw.equip && (nw.gw || []).includes(nw.equip)) ? nw.equip : nw.starter;
};

export const regionLv = (rk, star) => {
  const r = REGIONS[rk];
  return Math.round(r.lv[0] + (r.lv[1] - r.lv[0]) * (star - 1) / 4);
};

/* 草原的魔物沒有特殊能力、招式也不帶狀態（老師 2026-12-03）：能力與狀態寫在魔物身上、森林也共用同一隻，
   所以不能直接從 MONSTERS 刪，改成「在哪個區域遇到」才決定生不生效。戰鬥、模擬器都問這幾個函式，不要直接讀 spKey／status。
   菁英魔物（👑）例外：在草原也有能力與狀態（老師 2026-12-03，名字「毒霧跳跳菇」才對得上），一般草原魔物仍然沒有 */
export const plainRegion = rk => !!(REGIONS[rk] && REGIONS[rk].plain);
export const spKeyOf = (mk, rk, elite) => (plainRegion(rk) && !elite ? '' : (MONSTERS[mk] && MONSTERS[mk].spKey) || '');
export const statusOf = (atk, rk, elite) => (plainRegion(rk) && !elite ? undefined : atk && atk.status);
/* 魔物的特殊能力說明：有指定區域就照那裡；沒指定（圖鑑）而且牠在草原也在別處出現，就分開寫 */
export const monSp = (mk, rk, elite) => {
  const m = MONSTERS[mk]; if (!m) return '';
  if (rk) return plainRegion(rk) && !elite ? '沒有特別的能力，專心打字就好。' : m.sp;
  const rs = Object.keys(REGIONS).filter(k => (REGIONS[k].mons || []).includes(mk));
  const hasPlain = rs.some(plainRegion), other = rs.find(k => !plainRegion(k));
  return hasPlain && other ? `${REGIONS.grass.name}：沒有特別的能力。${REGIONS[other].name}：${m.sp}` : m.sp;
};
export const attacksOn = () => Object.values(ATTACKS_OPEN).some(a => a.length > 0);
export const MAX_CHARS = star => (star <= 2 ? 4 : star <= 4 ? 6 : 8);
/* 字元照嚴重度給：小 1×、中 2×、大 3×（老師 2026-11-23 決定）。前 BUG_REWARD_MAX 個被確認的回報才有 */
export const bugCoins = sev => BUG_COINS * Math.min(3, Math.max(1, Math.floor(+sev) || 1));
export const lessonCoins = id => (id === 'flow' ? LESSON_COINS_FLOW : LESSON_COINS);
/* 資料欄位在 data/quests.js；這裡只留要讀存檔的判斷函式，以 id 對上 */
const TESTER_FN = {
  m_dodge: { test: n => (n.dex.coo || 0) > 0 },
  m_defend: { test: n => (n.dex.frog || 0) > 0 },
  m_attack: { test: n => (n.dex.shroom || 0) > 0 },
  m_school: { test: n => !!(n.tut && n.tut.dodge && n.tut.defend && n.tut.attack) },
  m_fb: { test: n => Object.values(n.fb || {}).filter(v => v === 1).length >= 3 },
  m_bug1: { test: n => (n.bugs || 0) >= 1 },
  m_bug5: { test: n => (n.bugs || 0) >= 5 }
};
export const TESTER_MISSIONS = TESTER_MISSION_ROWS.map(r => Object.assign({}, r, TESTER_FN[r.id]));
export function checkMissions(nw) {
  const got = [];
  for (const m of TESTER_MISSIONS) if (!nw.tm[m.id] && m.test(nw)) { nw.tm[m.id] = 1; nw.coins += m.coins; got.push(m); }
  return got;
}

export const hpPlayersMul = n => HP_PLAYERS[Math.max(1, Math.min(4, Math.round(n) || 1))];
export const monMaxHp = (mk, lv, tier, players = 1) => Math.round((BAL.hpBase + BAL.hpPerLv * lv) * MONSTERS[mk].hpMul * (HP_TIER[tier] || HP_TIER.B) * hpPlayersMul(players));
export const monDmg = (lv, mul) => Math.max(4, Math.round((BAL.atkBase + BAL.atkPerLv * lv) * mul));
export const atkInterval = (lv, tier, angryRage) => {
  let t = 30 - 15 * (lv - 1) / 54;
  t *= (TIERS[tier] || TIERS.B).slow;
  return angryRage ? t / 2 : t;
};
export const castTime = (lv, tier) => {
  const T = TIERS[tier] || TIERS.B;
  return Math.max(T.castMin, T.cast - Math.floor(lv / 15)) * BAL.castMul;
};

/* 參數在 data/balance.js；on 要查旗標，所以在這裡補上 */
export const NW_V2 = { ...NW_V2_PARAMS, get on() { return v2On(); } };
export const v2On = () => flag('__NW_V2__', stageOpen('2b'));
/* 這個存檔現在用哪個流派：由「目前穿著」的裝備決定（老師 2026-12-03：打法不是選的，要穿對應的裝備才有效果）。
   依欄位順序（武器、頭盔、盔甲…）取第一個帶 flow 的裝備；V2 沒開、或沒穿到＝空字串（一般打法）。
   存檔裡舊的 nw.flow 還留著但不再讀（不能刪鍵：merge 存檔刪了雲端也不會消），所以這裡完全不看它 */
export const flowOf = (nw, on = v2On()) => {
  if (!on || !nw) return '';
  for (const [slot] of GEAR_SLOTS) {
    const it = equippedItem(nw, slot), d = it && gearDef(it.k);
    if (d && FLOWS[d.flow]) return d.flow;
  }
  return '';
};
export const attacksFor = (mk, star, on = v2On()) => {
  if (!on) return ATTACKS_OPEN[mk] || [];
  return star < (ATTACK_FROM[mk] || 1) ? [] : (ATTACKS_V2[mk] || []);
};
export const attackMul = (mk, on = v2On()) => (on && ATTACK_DMG[mk]) || 1;
/* 血量、預警、出招節奏：V2 不看層級（一律 B／3.0 秒） */
export const nwTier = (tier, on = v2On()) => (on ? 'B' : tier);
export const nwLaneW = (tier, on = v2On()) => (on ? NW_V2.laneW : (LANE_W[tier] || LANE_W.B));
/* V2：照 sim 的 v2H＝monMaxHp(B) × k ÷ HP_TIER.B（先取整再縮放，模擬器與遊戲才逐點相同）；咕咕鳥★1＝157 */
export const nwMaxHp = (mk, lv, tier, players = 1, on = v2On()) => on ? Math.round(monMaxHp(mk, lv, 'B', players) * NW_V2.k / HP_TIER.B) : monMaxHp(mk, lv, tier, players);
export const stdSecs = (rk, mk, star) => { const r = STD_SECS[rk + ':' + mk]; return (r && r[Math.min(5, Math.max(1, star)) - 1]) || 0; };
/* 輸／逃走／撤退的獎勵比例＝0.3u ＋ 0.7·f·min(1, 2u)（v2.3 §1.2）。u＝有在打字的秒數 ÷ max(這場秒數, uFloor 300)：
   分母不能太小，5 分鐘就倒下或下課撤退的人只要一直在打，u 就接近 1；也不能用固定 600，否則這些人會被罰。
   f＝打掉的血比例（流派打掉的只算一半，所以呼叫端傳的是已經折過的 f）；贏＝1。打 4 題就站著不動的人 live 只有幾十秒，u 很小，保底和進度都打折 */
export function rewardRatio(win, live, secs, f) {
  if (win) return 1;
  const u = Math.max(0, Math.min(1, (+live || 0) / Math.max(+secs || 0, NW_V2.uFloor))), ff = Math.max(0, Math.min(1, +f || 0));
  return NW_V2.failBase * u + (1 - NW_V2.failBase) * ff * Math.min(1, 2 * u);
}
/* 一天的帳（nw.day＝{ d: twDay, n: 今天第幾場有效的, work: 今天已拿幾個勤勞, st: 今天開了幾個新星級, ws: 勤勞累積的秒數（不滿 10 分鐘的零頭） }）。
   第 5 場起材料減半、沒有 ⚡、也不再累積勤勞（§2.4：回家一直刷擋這條）；勤勞只算「有在打字的秒數」，所以掛機 10 分鐘＝0。
   純函式：回新的 day 與這場的結果，不改傳進來的物件 */
export function dayStep(prev, d, o) {
  const p = prev && typeof prev === 'object' ? prev : {}, same = p.d === d;
  const day = { d, n: same ? (+p.n || 0) : 0, work: same ? (+p.work || 0) : 0, st: same ? (+p.st || 0) : 0, ws: Math.max(0, Math.min(NW_V2.workEvery - 1, +p.ws || 0)) };
  day.n++;
  if (o.newStar) day.st++;   // 今天開了一個新星級（贏了比自己最高紀錄更高的一星）
  const full = day.n <= NW_V2.dayFull;
  let fast = false, work = 0;
  if (full) {
    fast = !!o.fastWin;
    day.ws += Math.max(0, +o.live || 0);
    const k = Math.floor(day.ws / NW_V2.workEvery);
    day.ws -= k * NW_V2.workEvery;
    work = Math.max(0, Math.min(k, NW_V2.workMax - day.work)); day.work += work;
    if (day.work >= NW_V2.workMax) day.ws = 0;
  }
  return { day, full, fast, work };
}

export const hrNeed = hr => 20 + 15 * (hr - 1);
export function addHrExp(nw, exp) {
  let ups = 0;
  nw.hrExp += exp;
  while (nw.hr < HR_MAX && nw.hrExp >= hrNeed(nw.hr)) {
    nw.hrExp -= hrNeed(nw.hr); nw.hr++; nw.stars++; ups++;
  }
  if (nw.hr >= HR_MAX) nw.hrExp = 0;
  return ups;
}
export const huntExp = (lv, win) => Math.round((20 + 3 * lv) * (win ? 1 : 0.5));
export const huntCoins = (lv, win) => Math.round((20 + 6 * lv) * (win ? 1 : 0.5));

/* ── 解鎖任務（docs/SPEC-UNLOCK-ROUTE.md B）：等級不夠時任務自己變成「打倒 N 隻」。
   完成條件永遠是「等級到了（或老師解開）」；畫面上的「打倒 N 隻」只是告訴孩子要做什麼，打什麼都算經驗，所以一定解得開 ── */
const bldOf = id => VILLAGE.buildings.find(b => b.id === id);
export const qText = (nw, q) => (q.tOf ? q.tOf(nw) : q.t);
/* 補經驗目標：①借下一個主線任務的目標（現在打得到才借），往主線前進＝補經驗；②否則最新開放區域裡自己打贏過的最高星（不指定魔物）。
   數量只會變少：缺口只減不增、換到更高星每場經驗變多；一次最多叫他打 3 隻 */
export function unlockTarget(nw, q) {
  const L = q.lv, D = expTotal(L) - expTotal(nw.hr || 1, nw.hrExp || 0), d = twDay(Date.now());
  const done = (nw.quest && nw.quest.done) || [];
  let t = null;
  const nx = MAIN_QUESTS.slice(MAIN_QUESTS.indexOf(q) + 1).find(m => !done.includes(m.id) && m.target && !(m.hold && m.hold(nw)));
  if (nx) {
    const star = nx.target.star || 1, rks = nx.target.rk ? [nx.target.rk] : Object.keys(REGIONS).filter(r => !REGIONS[r].wip && REGIONS[r].mons.includes(nx.target.mk));
    const rk = rks.find(r => zoneOpen(nw, r) && starOpen(nw, r, star) && !newStarLocked(nw, r, star, d));
    if (rk) t = { rk, mk: nx.target.mk, star, path: false };
  }
  if (!t) {
    const rk = Object.keys(REGIONS).filter(r => zoneOpen(nw, r)).pop() || 'grass';
    t = { rk, mk: undefined, star: Math.max(1, (nw.zone && nw.zone[rk]) || 0), path: true };
  }
  const e = huntExp(regionLv(t.rk, t.star), true);
  t.n = Math.max(1, Math.min(3, Math.ceil(Math.max(0, D) / e)));
  t.X = t.mk ? MONSTERS[t.mk].name.replace(/（.*?）/g, '') :   // 名字可能帶括號備註，念起來很長
    `${REGIONS[t.rk].name} ★${t.star} 的魔物`;
  return t;
}
function unlockQuest(id, bid, lv, stage, ch) {
  const q = {
    id, ch, unlock: bid, lv, hold: nw => !stageOpen(stage),
    /* 建築名稱用 getter 現查：VILLAGE 在這個檔案比 MAIN_QUESTS 晚宣告，建立任務時還讀不到 */
    get t() { return `讓${bldOf(bid).name}開張`; },
    get hint() { return `${bldOf(bid).name}要獵人等級 ${lv}。到委託板找有 📌 的單子；打更高星的經驗更多，打幾隻就會少幾隻。`; },
    get rewardText() { return `${bldOf(bid).name}開張`; }, reward: {},
    tOf: nw => { const g = unlockTarget(nw, q); return `再打倒 ${g.n} 隻${g.X}，${bldOf(bid).name}就開張！`; },
    targetOf: nw => unlockTarget(nw, q),
    prog: nw => { const need = hrNeed(lv - 1); return `經驗 ${Math.max(0, Math.min(need, expTotal(nw.hr || 1, nw.hrExp || 0) - expTotal(lv - 1)))}／${need}`; },
    test: nw => buildingOpen(nw, bldOf(bid))
  };
  return q;
}
const greenSlots = nw => GEAR_SLOTS.filter(([k]) => { const it = equippedItem(nw, k); return !!it && (it.c === 'green' || it.c === 'blue'); }).length;
/* 資料欄位（文字、獎勵、目標）在 data/quests.js；這裡只留要讀存檔的判斷（test／hold／prog），以 id 對上。unlock 那幾列由 unlockQuest 產生 */
const MAIN_FN = {
  '1-0': { test: nw => !!nw.starter },
  '1-0a': { test: nw => !!(nw.tut && nw.tut.dodge && nw.tut.defend && nw.tut.attack) },
  '1-1': { test: nw => (nw.dex.frog || 0) > 0 },
  '1-5': { hold: nw => !buildingOpen(nw, bldOf('forge')), test: nw => ((nw.forge && nw.forge.made) || 0) >= 1 },
  '1-2': { test: nw => (nw.dex.coo || 0) > 0 },
  '1-3': { hold: () => !attacksOn(), test: nw => nw.stat.dodgeOk >= 5 && nw.stat.defOk >= 5, prog: nw => `閃避 ${Math.min(5, nw.stat.dodgeOk)}/5　防禦 ${Math.min(5, nw.stat.defOk)}/5` },
  '1-4': { test: nw => (nw.zone.grass || 0) >= 3 },
  '1-6': { hold: nw => !buildingOpen(nw, bldOf('forge')), test: nw => ((nw.forge && nw.forge.ups) || 0) >= 1 },
  '1-7': { test: nw => (nw.zone.grass || 0) >= 5 },
  '2-1': { test: nw => (nw.zone.forest || 0) >= 1 },
  '2-2': { test: nw => [2, 3, 4, 5].some(k => (nw.fastMk || {})['wolf:' + k] > 0) },
  '2-3': { hold: nw => !buildingOpen(nw, bldOf('forge')), test: nw => (nw.gear || []).some(g => g.c === 'blue' && !g.s) },
  '2-4': { test: nw => (nw.stat.flowWin || 0) >= 1 },
  '2-5': { hold: nw => !buildingOpen(nw, bldOf('shop')), test: nw => ((nw.shop && nw.shop.n) || 0) >= 1 },
  '2-6': { hold: () => !eliteOn(), test: nw => ((nw.elite && nw.elite.won) || 0) >= 1 },
  '2-8': { test: nw => (nw.zone.forest || 0) >= 5 },
  '3-1': {
    hold: nw => !buildingOpen(nw, bldOf('forge')),
    test: nw => (nw.gear || []).some(g => g.p >= GEAR_MAX_P),
    prog: nw => `最高 +${Math.min(GEAR_MAX_P, Math.max(0, ...(nw.gear || []).map(g => g.p | 0)))}／+${GEAR_MAX_P}`
  },
  '3-2': { test: nw => (nw.fastMk || {})['wolf:5'] > 0 },
  '3-3': { test: nw => greenSlots(nw) >= 3, prog: nw => `${Math.min(3, greenSlots(nw))}／3 格` },
  '3-5': {
    test: nw => ['staff', 'bow', 'dagger', 'crossbow'].every(k => ((nw.wwin || {})[k] || 0) >= 1),
    prog: nw => `${['staff', 'bow', 'dagger', 'crossbow'].filter(k => ((nw.wwin || {})[k] || 0) >= 1).length}／4 種`
  },
  '3-4': { hold: () => !eliteOn(), test: nw => ((nw.elite && nw.elite.won) || 0) >= 3, prog: nw => `菁英 ${Math.min(3, (nw.elite && nw.elite.won) || 0)}／3` }
};
export const MAIN_QUESTS = MAIN_QUEST_ROWS.map(r => r.unlock ? unlockQuest(r.id, r.unlock, r.lv, r.stage, r.ch) : Object.assign({}, r, MAIN_FN[r.id]));

export const sideOn = () => flag('__NW_SIDE__', SIDE_ON);
export const eliteOn = () => flag('__NW_ELITE__', ELITE_ON);

/* ── 支線任務（docs/SPEC-QUESTS-ELITE.md §2）：文字給方向不給步驟；一次性的、隨時可做、不擋主線。
   test＝看存檔就知道（收集、討伐、經濟、探索）；on.<事件>(e, nw) 回 true＝進度 +1、回 { bit: n }＝記一個位元（need 算幾個位元）、其他＝沒到。
   事件由 newworld.js 的 sideEvent 送進來：run（只在有效場、有在打字才送）、buy、up、craft、tp、dex、elite。
   stage＝要哪一段開放才列出；zone＝要先去過那個區域（沒去過顯示灰字，不是鎖住）。獎勵字元合計 230（上限 300，§2.7 字元通膨） ── */
const popc = n => { let c = 0; for (n = n | 0; n; n &= n - 1) c++; return c; };
const mk4 = () => Object.keys(MONSTERS).filter(k => !MONSTERS[k].wip);
const rareBps = () => Object.values(MONSTERS).flatMap(m => (m.rare || []).map(r => r[0]));
const winRun = (e, min = 3) => !!e.win && e.star >= min;
/* 資料欄位在 data/side.js；on／test／prog 這些要讀事件或存檔的函式留在這裡，以 id 對上 */
const SIDE_FN = {
  sc1: { test: nw => (nw.mats.coo_down || 0) >= 6, prog: nw => Math.min(6, nw.mats.coo_down || 0) },
  sc2: { test: nw => (nw.mats.wolf_fang || 0) >= 4, prog: nw => Math.min(4, nw.mats.wolf_fang || 0) },
  sc3: { test: nw => nw.bp.filter(b => rareBps().includes(b)).length >= 3, prog: nw => Math.min(3, nw.bp.filter(b => rareBps().includes(b)).length) },
  sh1: { test: nw => mk4().every(k => (nw.dex[k] || 0) > 0), prog: nw => mk4().filter(k => (nw.dex[k] || 0) > 0).length },
  sh2: { test: nw => (nw.dex.wolf || 0) >= 10, prog: nw => Math.min(10, nw.dex.wolf || 0) },
  sh3: { on: { run: e => e.win && e.rk === 'forest' && REGIONS.forest.mons.includes(e.mk) ? { bit: REGIONS.forest.mons.indexOf(e.mk) } : false } },
  sx1: { on: { run: e => winRun(e) && attacksFor(e.mk, e.star).length > 0 && e.hits === 0 } },
  sx2: { on: { run: e => !!e.win && e.prevBest > 0 && e.secs < e.prevBest } },
  sx3: { on: { run: e => winRun(e) && e.accuracy >= 1 } },
  sx4: { on: { run: e => winRun(e) && (e.flow === 'guard' ? { bit: 0 } : e.flow === 'vine' ? { bit: 1 } : false) } },
  se1: { on: { buy: e => e.c === 'gray' } },
  se2: { on: { buy: e => e.c === 'green' } },
  se3: {
    test: nw => new Set((nw.gear || []).filter(g => !g.s).map(g => (gearDef(g.k) || {}).slot).filter(Boolean)).size >= 3,
    prog: nw => Math.min(3, new Set((nw.gear || []).filter(g => !g.s).map(g => (gearDef(g.k) || {}).slot).filter(Boolean)).size)
  },
  se4: { test: nw => (nw.gear || []).some(g => g.p >= 3), prog: nw => Math.min(3, Math.max(0, ...(nw.gear || []).map(g => g.p | 0))) },
  sv1: { test: nw => VILLAGE.buildings.filter(b => buildingOpen(nw, b)).every(b => nw.intro && nw.intro[b.id]) },
  sv2: { on: { tp: () => true } },
  sv3: { on: { dex: () => true } }
};
export const SIDE_QUESTS = SIDE_QUEST_ROWS.map(r => Object.assign({}, r, SIDE_FN[r.id]));
/* 每週任務：池子裡每週抽 3 張（全校同一組，沒做完下週就換、不累積、沒有斷掉的懲罰）。獎勵統一在 nw-side.js：每張灰材料 ×2＋經驗 +20，三張都做完再 +1 綠材料，不給字元。
   t(ctx)＝畫面文字；need(nw, phi)＝要幾次（慢手的 w1 少一場，畫面直接寫數字）；stage／elite＝池子裡有沒有這張要看哪一段、菁英開了沒 */
const WEAPON_BIT = ['staff', 'bow', 'dagger', 'crossbow'];
const WEEKLY_FN = {
  w1: { t: c => `打贏 ${c.need} 場`, need: (nw, phi) => phi > 1.6 ? 2 : 3, on: { run: e => !!e.win } },
  w2: { t: () => '打贏 1 場 ★3 以上，正確率 95% 以上', on: { run: e => winRun(e) && e.accuracy >= .95 } },
  w3: { t: () => '用 2 種不同的武器各打贏 1 場', on: { run: e => e.win ? { bit: Math.max(0, WEAPON_BIT.indexOf(e.weapon)) + (WEAPON_BIT.includes(e.weapon) ? 0 : 4) } : false } },
  w4: { t: c => `打倒 2 隻「${c.mon}」（本週魔物）`, on: { run: (e, nw, c) => !!e.win && e.mk === c.monKey } },
  w5: { t: () => '在商店買 1 次東西', on: { buy: () => true } },
  w6: { t: () => '到鐵匠鋪強化 1 次', on: { up: () => true } },
  w7: { t: () => '守護流或藤蔓流打贏 1 場', on: { run: e => !!e.win && (e.flow === 'guard' || e.flow === 'vine') } },
  w8: { t: () => '打倒 1 隻 👑 菁英魔物', on: { elite: e => !!e.win } }
};
export const SIDE_WEEKLY = SIDE_WEEKLY_ROWS.map(r => Object.assign({}, r, WEEKLY_FN[r.id]));
export { popc };
export const eliteName = mk => ELITE.names[mk] || `菁英${((MONSTERS[mk] || {}).name || '魔物').replace(/（.*?）/g, '')}`;

export const defaultNw = () => ({
  v: 1, savedAt: 0, look: null, starter: null, swaps: 0, hunts: 0,
  hr: 1, hrExp: 0, stars: 0, coins: 0, mats: {}, items: {}, bp: [],
  zone: { grass: 0, forest: 0 }, dex: {}, fastest: {},
  quest: { done: [] }, title: '', titleParts: [], words: [], used: {}, wwin: {},
  stat: { dodgeOk: 0, dodgeAll: 0, defOk: 0, defAll: 0, accN: 0, accSum: 0, wins: 0, fails: 0, flowWin: 0 },
  flags: 0, fb: {}, gw: [], equip: '', gifts: [], giftedEarly: false, tm: {}, bugLog: {}, bugs: 0, bugsSent: 0, tut: {}, intro: {}, awards: {}, seenNotice: '', seenNews: 0, seenEv: {}, seenBug: 0,
  name0: '', bugScore: 0, evDone: [], nameFlagged: {},
  mail: {}, nameLog: [], nameSet: 0, nameNote: 0, starterPack: 0, ev: {}, fastMk: {}, cpmHist: {}, runQ: [],
  gearV: 0, gear: [], eq: { weapon: null, helm: null, armor: null, gloves: null, boots: null }, bpDry: {}, forge: { made: 0, ups: 0, top: 0, gift: 0 },
  board: null,   // 委託板（BOARD_ROT 開著才用，格式見 normalizeBoard）
  shop: { day: 0, buy: {}, spent: 0, n: 0 },   // 商店（格式見 normalizeShop）
  unl: {}, unlV: 0,   // 解鎖路線（見 grantUnlock）；unlV＝舊存檔相容跑過了沒
  side: { done: {}, p: {}, wk: 0, wq: '', wp: {}, wd: 0, wb: 0 },   // 支線與每週任務（normalizeSide；換週把 wp 每個鍵歸 0，不刪鍵）
  elite: { d: 0, on: 0, b: '', hm: 1, am: 1, s: 0, sm: 1, n: 0, wk: 0, wn: 0, won: 0, ent: 0 },   // 菁英魔物（normalizeElite）
  questV: 0,   // 1＝第 2、3 章新任務的舊存檔補發視窗已經處理過
  flow: '', esc: {}   // 舊的「上次選的流派」，2026-12-03 起不再使用（流派由裝備決定）但欄位保留；esc＝「怪物:星級」逃走了幾次（打贏就清掉），結算提示藤蔓流用
});

const numObj = x => { const r = {}; if (x && typeof x === 'object' && !Array.isArray(x)) for (const k in x) { const v = Math.floor(+x[k]); if (Number.isFinite(v) && v >= 0) r[k] = v; } return r; };
const nn = x => { const v = Math.floor(+x); return Number.isFinite(v) && v >= 0 ? v : 0; };
export function normalizeSide(d) {
  d = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
  const done = {}; for (const k in numObj(d.done)) done[k] = 1;
  return { done, p: numObj(d.p), wk: nn(d.wk), wq: typeof d.wq === 'string' ? d.wq.slice(0, 40) : '', wp: numObj(d.wp), wd: nn(d.wd), wb: d.wb ? 1 : 0 };
}
export function normalizeElite(d) {
  d = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
  const f = (x, lo, hi, def) => { const v = +x; return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : def; };
  return { d: nn(d.d), on: Math.min(2, nn(d.on)), b: typeof d.b === 'string' ? d.b.slice(0, 40) : '', hm: f(d.hm, 1, 3, 1), am: f(d.am, 1, 4, 1),
    s: Math.min(6, nn(d.s)), sm: Math.max(1, Math.min(6, nn(d.sm) || 1)), n: nn(d.n), wk: nn(d.wk), wn: nn(d.wn), won: nn(d.won), ent: d.ent ? 1 : 0 };
}
export function normalizeNw(d) {
  const b = defaultNw();
  if (!d || typeof d !== 'object') return b;
  const o = Object.assign(b, d);
  o.zone = Object.assign(b.zone, d.zone || {});
  o.stat = Object.assign(b.stat, d.stat || {});
  o.quest = Object.assign(b.quest, d.quest || {});
  if (!Array.isArray(o.quest.done)) o.quest.done = [];
  o.mats = d.mats || {}; o.items = d.items || {}; o.dex = d.dex || {}; o.fastest = d.fastest || {};
  o.bp = Array.isArray(d.bp) ? d.bp : [];
  o.words = Array.isArray(d.words) ? d.words : [];
  o.titleParts = Array.isArray(d.titleParts) ? d.titleParts : [];
  o.used = d.used || {}; o.wwin = d.wwin || {}; o.fb = d.fb || {};
  o.gw = Array.isArray(d.gw) ? d.gw : []; o.gifts = Array.isArray(d.gifts) ? d.gifts : [];
  o.tm = d.tm || {}; o.bugLog = (d.bugLog && typeof d.bugLog === 'object' && !Array.isArray(d.bugLog)) ? d.bugLog : {}; o.tut = d.tut || {}; o.bugs = d.bugs || 0; o.bugsSent = d.bugsSent || 0; o.intro = d.intro || {}; o.awards = d.awards || {}; o.seenNotice = d.seenNotice || '';
  o.seenNews = +d.seenNews || 0; o.seenBug = +d.seenBug || 0;
  o.seenEv = (d.seenEv && typeof d.seenEv === 'object' && !Array.isArray(d.seenEv)) ? d.seenEv : {};
  o.name0 = typeof d.name0 === 'string' ? d.name0 : ''; o.bugScore = +d.bugScore || 0;
  o.evDone = Array.isArray(d.evDone) ? d.evDone : []; o.nameFlagged = d.nameFlagged || {};
  /* 已領的信是物件不是陣列：兩個分頁各自合併存檔時，不會整份蓋掉對方領過的紀錄 */
  o.mail = (d.mail && typeof d.mail === 'object' && !Array.isArray(d.mail)) ? d.mail : {};
  o.board = normalizeBoard(d.board);
  o.shop = normalizeShop(d.shop);
  /* 舊的詞庫暱稱不再使用，丟掉；nameLog＝用改名卡改過的名字（老師在學生卡看得到） */
  delete o.nick; delete o.nickAt;
  o.side = normalizeSide(d.side); o.elite = normalizeElite(d.elite); o.questV = d.questV ? 1 : 0;
  o.flow = FLOWS[d.flow] ? d.flow : '';
  o.esc = (d.esc && typeof d.esc === 'object' && !Array.isArray(d.esc)) ? d.esc : {};
  o.nameSet = d.nameSet ? 1 : 0; o.nameNote = d.nameNote ? 1 : 0;
  o.starterPack = d.starterPack ? 1 : 0;
  o.nameLog = Array.isArray(d.nameLog) ? d.nameLog.filter(x => x && typeof x.to === 'string').slice(-5) : [];
  /* ev＝每個活動的個人進度（SPEC §4.3）；fastMk＝每隻魔物（含星級）自己最快的秒數，給「進步獎」當活動前的紀錄。
     NW.fastest 的鍵是「區域:星級」，沒有魔物，進步獎用不了 */
  o.ev = (d.ev && typeof d.ev === 'object' && !Array.isArray(d.ev)) ? d.ev : {};
  o.fastMk = (d.fastMk && typeof d.fastMk === 'object' && !Array.isArray(d.fastMk)) ? d.fastMk : {};
  /* 村莊座標：posV 不是 2 的是舊地圖（22×15）的座標，在新地圖上可能站在牆裡，一律丟掉回出生點 */
  if (d.posV !== 2 || !Array.isArray(d.pos) || d.pos.length !== 2 || !d.pos.every(Number.isInteger)) { delete o.pos; delete o.posV; }
  cleanGear(o, d);
  /* 每場紀錄（2b-9）：cpmHist＝每個題目等級最近 5 場的打字速度（「進步太跳」用）；runQ＝還沒寫進雲端的紀錄（最多 5 筆） */
  o.cpmHist = (d.cpmHist && typeof d.cpmHist === 'object' && !Array.isArray(d.cpmHist)) ? d.cpmHist : {};
  /* V2 的一天帳（dayStep）：型別不對就丟掉，當作今天第一場 */
  if (d.day && typeof d.day === 'object' && !Array.isArray(d.day) && [d.day.d, d.day.n, d.day.work, d.day.ws].every(x => Number.isFinite(+x))) o.day = { d: +d.day.d, n: Math.max(0, Math.floor(+d.day.n)), work: Math.max(0, Math.floor(+d.day.work)), st: Math.max(0, Math.floor(+d.day.st || 0)), ws: Math.max(0, +d.day.ws) };
  else delete o.day;
  o.runQ = Array.isArray(d.runQ) ? d.runQ.filter(x => x && typeof x.rid === 'string' && x.run && typeof x.run === 'object').slice(-5) : [];
  /* unl 只留認得的建築、值 1 或 2（存檔是 merge 寫入，本機不會刪鍵，所以解開了就不會被收回） */
  o.unl = {};
  if (d.unl && typeof d.unl === 'object' && !Array.isArray(d.unl)) for (const b of lvBuildings()) { const v = +d.unl[b.id]; if (v === 1 || v === 2) o.unl[b.id] = v; }
  o.unlV = d.unlV ? 1 : 0;
  if (!o.unlV) { legacyUnlock(o); o.unlV = 1; }
  return o;
}
/* 舊存檔相容（只跑一次）：用過那個建築、或等級本來就夠的人，直接解開、不慶祝（他們升級時本來就看得到）。
   裝備要排除初始武器（s＝1）：每個人都有它，不代表用過鐵匠鋪 */
function legacyUnlock(o) {
  const it = o.intro || {}, f = o.forge || {}, sh = o.shop || {};
  const forgeUsed = !!(it.forge || f.made > 0 || f.ups > 0 || f.gift > 0 || (o.gear || []).some(g => g && !g.s));
  const used = { storage: !!it.storage || forgeUsed, forge: forgeUsed, shop: !!(it.shop || sh.n > 0 || sh.spent > 0) };
  for (const b of lvBuildings()) if (!o.unl[b.id] && (used[b.id] || !!it[b.id] || (o.hr || 1) >= b.lv)) o.unl[b.id] = 2;
}

/* 比對姓名前先統一：去掉空白（含全形空白）、全形英數標點轉半形、英文不分大小寫。
   這道鎖只擋「隨手亂打名字」，打對同學的名字就過了（docs/SPEC-TEACHER-ADMIN.md §1.5）。 */
export const normName = s => String(s || '')
  .replace(/[\uFF01-\uFF5E]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xFEE0))
  .replace(/[\s\u3000\u200b-\u200d\ufeff]/g, '')
  .toLowerCase();

/* ── 暱稱（v3.14.1）：就是登入時填的名字，第一次登入後固定，只能用「改名卡」換 ──
   舊存檔的 nw.nick（詞庫組合）不再使用，留著不影響。 */
export const NICK_EMPTY = '神秘獵人';
/* 給改名卡（新手禮包、發獎共用）：改名卡存在 nw.items.renameCard（整數張數）。
   回傳新的 items 物件，呼叫端自己放回 nw.items 再存檔（不刪鍵、不會有 undefined，merge 寫入安全） */
export function giveRenameCard(nw, n = 1) {
  const k = Math.max(0, Math.min(99, Math.floor(+n) || 0));
  return Object.assign({}, nw && nw.items, { renameCard: Math.min(99, ((nw && nw.items && nw.items.renameCard) | 0) + k) });
}
/* NW.shop：day＝上次買東西的 twDay；buy＝這天每種買了幾個（換日把每個鍵歸 0，不刪鍵：存檔是 merge 寫入，本機刪的鍵雲端刪不掉）。
   只留認得的 id、整數 0～99，沒有 undefined、沒有陣列 */
export function normalizeShop(d) {
  const int = (x, max = 1e9) => (Number.isFinite(+x) ? Math.min(max, Math.max(0, Math.floor(+x))) : 0);
  const o = { day: 0, buy: {}, spent: 0, n: 0 };
  if (!d || typeof d !== 'object' || Array.isArray(d)) return o;
  o.day = int(d.day); o.spent = int(d.spent); o.n = int(d.n);
  if (d.buy && typeof d.buy === 'object' && !Array.isArray(d.buy))
    for (const [id, v] of Object.entries(d.buy)) if (id === 'renameCard' || (Object.prototype.hasOwnProperty.call(MAT_INFO, id) && !id.startsWith('bp_'))) o.buy[id] = int(v, 99);
  return o;
}
/* ══ 裝備（第 2 段 2b，docs/SPEC-STAGE2.md §3）══
   一格一個數字（GDD §2.1）。全部是純函式，戰鬥（nw-battle.js）、人物卡（nw-card.js）、鐵匠鋪（nw-forge.js）、
   教師頁、tools/nw-sim 共用；存檔欄位：gearV、gear（每件 { id, k, c, p, t }）、eq（五格各指向一件的 id）、forge、bpDry。
   數值怎麼來的、為什麼比 GDD §14.12 小：docs/SPEC-STAGE2.md §3.2 與 docs/BALANCE-GEAR-2B.md（tools/nw-sim/gear.mjs 的結果）。
   武器＋屬性合起來最高 ×1.37（GEAR_CAP；藍 +5 的 130 × 屬性 1.05＝1.365）；防具只對「會攻擊的魔物」有用（attackingMons）。
   2026-11-24 起的數值是 docs/SPEC-BALANCE-V2.md §9（下一色 +0 ＝ 上一色 +5）。 */
export const colorRank = c => GEAR_COLORS.indexOf(c);
const r2 = x => Math.round(x * 100) / 100;
/* 一件的數字：武器＝攻擊力、頭盔＝生命、盔甲＝受傷少（比例）、護手＝舉盾多幾秒、護腳＝紅線早幾秒 */
export function slotValue(slot, c, p, fixed) {
  const t = GEAR_TB[slot], i = Math.max(0, colorRank(c));
  const base = (fixed != null) ? fixed : t.base[i];
  return r2(base + t.per * p);
}
export const gearPowerOf = (c, p) => (POWER_BASE[c] || 10) + 2 * p;

/* 老師送的武器（GIFT_WEAPONS，例：測試者之刃）也是一件裝備：綠色，攻擊力＝100 × dmgMul（測試者之刃 112），可以強化 */
export function gearDef(k) {
  if (typeof k !== 'string') return null;
  if (Object.prototype.hasOwnProperty.call(GEAR_DEFS, k)) return GEAR_DEFS[k];
  const w = Object.prototype.hasOwnProperty.call(GIFT_WEAPONS, k) ? GIFT_WEAPONS[k] : null;
  return w ? { name: w.name, slot: 'weapon', wk: k, bp: null, fixed: { c: 'green', atk: Math.round(100 * (w.dmgMul || 1)) }, ver: {}, gift: true } : null;
}
export const gearKeys = () => Object.keys(GEAR_DEFS);
/* 這件能做成哪幾種顏色 */
export const defColors = d => (d && d.fixed) ? [d.fixed.c] : GEAR_COLORS.filter(c => d && d.ver && d.ver[c]);
export const defTopColor = d => { const l = defColors(d); return l[l.length - 1] || 'gray'; };

/* ── 一件裝備、一個存檔 ── */
export const gearItem = (nw, id) => (nw && Array.isArray(nw.gear) && id) ? (nw.gear.find(g => g.id === id) || null) : null;
export const equippedItem = (nw, slot) => (nw && nw.eq) ? gearItem(nw, nw.eq[slot]) : null;
export const itemName = it => { const d = gearDef(it.k); return (d ? d.name : '？？？') + (it.p ? ` +${it.p}` : ''); };
export const itemPower = it => gearPowerOf(it.c, it.p);
export function itemValue(it) {
  const d = gearDef(it.k); if (!d) return 0;
  return slotValue(d.slot, it.c, it.p, d.fixed ? d.fixed.atk : null);
}
/* 學生看到的那句數字說明 */
export function valueText(slot, v) {
  if (slot === 'weapon') return `攻擊力 ${v}`;
  if (slot === 'helm') return `生命 +${v}`;
  if (slot === 'armor') return `受傷少 ${Math.round(v * 100)}%`;
  if (slot === 'gloves') return `舉盾多 ${v} 秒`;
  return `紅線早 ${v} 秒出現`;
}
export const itemText = it => { const d = gearDef(it.k); return d ? valueText(d.slot, itemValue(it)) : ''; };
/* 現在會攻擊玩家的魔物（從 ATTACKS_OPEN 算：之後開放更多攻擊，說明文字自動更新） */
export const monShortName = k => (MONSTERS[k] ? MONSTERS[k].name.replace(/（.*?）/g, '') : k);
export const attackingMons = () => { const T = v2On() ? ATTACKS_V2 : ATTACKS_OPEN; return Object.keys(T).filter(k => MONSTERS[k] && T[k].length); };
/* 防具／武器的一句話說明；防具一律多一行「對會攻擊的魔物才有用」 */
export function slotNote(slot) {
  if (slot === 'weapon') return '打對的字，傷害會變多。';
  const who = attackingMons().map(monShortName).join('、') || '還沒有';
  return `對會攻擊你的魔物才有用。現在會攻擊的：${who}。`;
}

/* 五格加總。戰鬥用：atk（傷害 × atk/100）、elem、hp（生命上限加多少）、cut（招式傷害少幾成）、shield（舉盾多幾秒）、warn（紅線早幾秒）；pw＝戰力 */
export function gearStats(nw) {
  const s = { atk: 100, elem: null, hp: 0, cut: 0, shield: 0, warn: 0, pw: 0 };
  for (const [slot] of GEAR_SLOTS) {
    const it = equippedItem(nw, slot), d = it && gearDef(it.k);
    if (!d || d.slot !== slot) continue;
    const v = itemValue(it);
    s.pw += itemPower(it);
    if (slot === 'weapon') { s.atk = v; s.elem = d.elem || null; }
    else if (slot === 'helm') s.hp = v;
    else if (slot === 'armor') s.cut = v;
    else if (slot === 'gloves') s.shield = v;
    else s.warn = v;
  }
  return s;
}
/* 打到某隻魔物時武器的總倍率（攻擊力 × 屬性） */
export function elemMulOf(elem, mk) {
  const m = MONSTERS[mk];
  if (!elem || !m) return 1;
  return m.fear === elem ? ELEM_UP : m.resist === elem ? ELEM_DOWN : 1;
}
export const gearMul = (gs, mk) => Math.min(GEAR_CAP, gs.atk / 100 * elemMulOf(gs.elem, mk));

/* 魔物一個招式打到玩家的傷害：重壓沒擋住只扣一次但 ×1.5（以前三條線各扣一次＝×3，沒有時限後倒下變成唯一的輸法，太痛）；
   盔甲「無條件進位」地減（低星的招式每下至少少 1 點）；-1e-9 擋浮點誤差：0.14 × 50 會算成 7.000000000000001 而進位成 8。
   純函式，nw-battle.js 的 resolveStrike 用它，測試也直接測它 */
export function strikeDamage(base, mul, slam, cut) {
  let dmg = Math.max(1, Math.round(base * mul * (slam ? 1.5 : 1)));
  if (cut) dmg = Math.max(1, dmg - Math.ceil(dmg * cut - 1e-9));
  return dmg;
}

/* 外觀：給 heroLook(look, weapon, gear) 的 gear 參數。沒穿的格子不寫，用 heroLook 的預設（灰盔甲、沒頭盔）。
   花邊：+0～+2 比主色深一點、+3～+4 稀有度色、+5 金色（SPEC §3.9） */
const hx = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export function shadeHex(c, f) {
  const v = hx(c).map(n => f < 0 ? n * (1 + f) : n + (255 - n) * f);
  return '#' + v.map(n => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')).join('');
}
const trimOf = (it, main) => it.p >= 5 ? '#e8b64c' : it.p >= 3 ? (COLOR_HEX[it.c] || '#e8b64c') : shadeHex(main, -.35);
export function gearLook(nw) {
  const L = {};
  const w = equippedItem(nw, 'weapon'), wd = w && gearDef(w.k);
  if (wd && wd.elem) L.wfx = wd.elem;
  const helm = equippedItem(nw, 'helm'), hd = helm && gearDef(helm.k);
  if (hd && hd.look) { L.helm = hd.look.helm || 'none'; L.helmC = hd.look.color; L.helmTrim = trimOf(helm, hd.look.color); }
  const armor = equippedItem(nw, 'armor'), ad = armor && gearDef(armor.k);
  if (ad && ad.look) { L.armor = ad.look.color; L.trim = trimOf(armor, ad.look.color); }
  const gl = equippedItem(nw, 'gloves'), gd = gl && gearDef(gl.k);
  if (gd && gd.look) L.hands = gd.look.color;
  const bt = equippedItem(nw, 'boots'), bd = bt && gearDef(bt.k);
  if (bd && bd.look) L.boots = bd.look.color;
  return L;
}

/* ── 材料：一次扣哪些 ── */
const matColor = id => (MAT_INFO[id] || [id, 'gray'])[1];
/* 從背包挑「任意 n 個」：color 是下限（upgrade 時「同色以上」）；exact＝只要那個顏色（打造）。
   預設先用顏色低的、再用數量多的（灰材料一直堆，強化是它主要的去處）；prefer＝孩子點換的順序，排在最前面 */
export function pickAny(nw, color, n, { exact = false, prefer = [] } = {}) {
  const lo = colorRank(color);
  const cand = Object.entries(nw.mats || {}).filter(([id, c]) => c > 0 && MAT_INFO[id] && !id.startsWith('bp_')
    && (exact ? matColor(id) === color : colorRank(matColor(id)) >= lo))
    .map(([id, c]) => ({ id, have: c, color: matColor(id) }));
  cand.sort((a, b) => {
    const pa = prefer.indexOf(a.id), pb = prefer.indexOf(b.id);
    if (pa !== pb) return (pa < 0 ? 99 : pa) - (pb < 0 ? 99 : pb);
    return colorRank(a.color) - colorRank(b.color) || b.have - a.have || (a.id > b.id ? 1 : -1);
  });
  const use = {}; let left = n;
  for (const c of cand) { if (left <= 0) break; const t = Math.min(c.have, left); use[c.id] = t; left -= t; }
  const have = cand.reduce((a, c) => a + c.have, 0);
  return { ok: left <= 0, use, need: n, have, short: Math.max(0, left), cand };
}
const usedText = use => Object.entries(use).map(([id, n]) => `${(MAT_INFO[id] || [id])[0]} ×${n}`).join('、');
export { usedText };

/* 這張圖紙學會了嗎（自己的初心武器免圖紙） */
export const bpKnown = (nw, d) => !d || !d.bp || (nw.bp || []).includes(d.bp) || (d.slot === 'weapon' && d.wk === nw.starter);

/* 打造前檢查：回 { ok, why, lack:[{what, need, have}], use, coins, rec }。lack 的 what 寫給孩子看：「柔軟絨毛」「字元」 */
export function craftCheck(nw, key, c, prefer) {
  const d = Object.prototype.hasOwnProperty.call(GEAR_DEFS, key) ? GEAR_DEFS[key] : null;
  const rec = d && d.ver[c];
  const out = { ok: false, why: '', lack: [], use: {}, coins: 0, rec: rec || null, def: d };
  if (!d || !rec) { out.why = '這個做不出來'; return out; }
  /* 圖紙沒學、裝備滿了：材料還是照算（畫面要列），但不能做（blocked） */
  const blocked = !bpKnown(nw, d) ? '還沒學會這張圖紙' : (nw.gear || []).length >= GEAR_MAX ? `裝備已經 ${GEAR_MAX} 件了，之後開放「分解」就能整理` : '';
  out.coins = rec.coins; out.blocked = !!blocked;
  if (nw.coins < rec.coins) out.lack.push({ what: '字元', need: rec.coins, have: nw.coins, short: rec.coins - nw.coins });
  if (rec.mats) {
    for (const [id, n] of rec.mats) {
      const have = (nw.mats && nw.mats[id]) || 0; out.use[id] = n;
      if (have < n) out.lack.push({ what: (MAT_INFO[id] || [id])[0], need: n, have, short: n - have });
    }
  }
  if (rec.any) {
    const [col, n] = rec.any, pk = pickAny(nw, col, n, { exact: true, prefer });
    Object.assign(out.use, pk.use); out.any = pk;
    if (!pk.ok) out.lack.push({ what: `${COLOR_NAME[col]}色材料`, need: n, have: pk.have, short: pk.short });
  }
  out.ok = !out.lack.length && !blocked;
  out.why = blocked || (out.ok ? '' : '材料或字元還不夠');
  return out;
}
export function newGearId(nw) {
  const used = new Set((nw.gear || []).map(g => g.id));
  for (let i = 0; i < 50; i++) {
    const id = 'g' + Math.floor(Math.random() * 36 ** 4).toString(36).padStart(4, '0');
    if (!used.has(id)) return id;
  }
  return 'g' + Date.now().toString(36);
}
/* 照 craftCheck 扣材料與字元、放進一件 +0 的新裝備；不夠就回 null、什麼都不動 */
export function doCraft(nw, key, c, prefer, t) {
  const ck = craftCheck(nw, key, c, prefer);
  if (!ck.ok) return null;
  nw.coins -= ck.coins;
  for (const [id, n] of Object.entries(ck.use)) { nw.mats[id] -= n; if (nw.mats[id] <= 0) delete nw.mats[id]; }
  const it = { id: newGearId(nw), k: key, c, p: 0, t: t || Date.now() };
  nw.gear.push(it);
  nw.forge.made = (nw.forge.made || 0) + 1;
  return it;
}
/* ── 強化 +1～+5：一定成功、不會壞、不會掉級（SPEC §3.6）── */
export const upCost = it => it.p >= GEAR_MAX_P ? null : { coins: UP_COINS[it.p] * (COLOR_MUL[it.c] || 1), mats: UP_MATS[it.p] };
export function upCheck(nw, id, prefer) {
  const it = gearItem(nw, id), out = { ok: false, why: '', lack: [], use: {}, coins: 0, it, cost: null };
  if (!it) { out.why = '找不到這件裝備'; return out; }
  out.cost = upCost(it);
  if (!out.cost) { out.why = '2b 先強化到 +5，+6 以上要等之後開放'; return out; }
  out.coins = out.cost.coins;
  if (nw.coins < out.coins) out.lack.push({ what: '字元', need: out.coins, have: nw.coins, short: out.coins - nw.coins });
  const pk = pickAny(nw, it.c, out.cost.mats, { prefer });
  Object.assign(out.use, pk.use); out.any = pk;
  if (!pk.ok) out.lack.push({ what: `${COLOR_NAME[it.c]}色以上的材料`, need: out.cost.mats, have: pk.have, short: pk.short });
  out.ok = !out.lack.length;
  if (!out.ok) out.why = '材料或字元還不夠';
  return out;
}
export function doUpgrade(nw, id, prefer) {
  const ck = upCheck(nw, id, prefer);
  if (!ck.ok) return null;
  nw.coins -= ck.coins;
  for (const [m, n] of Object.entries(ck.use)) { nw.mats[m] -= n; if (nw.mats[m] <= 0) delete nw.mats[m]; }
  ck.it.p++;
  nw.forge.ups = (nw.forge.ups || 0) + 1;
  nw.forge.top = Math.max(nw.forge.top || 0, ck.it.p);
  return ck.it;
}
/* 穿上：放進它的那一格。回 false＝找不到或格子不對 */
export function doEquip(nw, id) {
  const it = gearItem(nw, id), d = it && gearDef(it.k);
  if (!d) return false;
  nw.eq[d.slot] = it.id;
  syncLegacy(nw);
  return true;
}
/* 穿上之後戰力變多少（「穿上」按鈕在比較高時變金色） */
export const powerGain = (nw, id) => { const it = gearItem(nw, id), d = it && gearDef(it.k); if (!d) return 0; const cur = equippedItem(nw, d.slot); return itemPower(it) - (cur ? itemPower(cur) : 0); };
/* 這個人的戰力（五格加總）；教師頁表格排序用 */
export const gearPower = nw => gearStats(nw).pw;

/* 現在材料夠不夠做：回每一件的狀態，「做得出來的排前面」用。cloth 之類只有灰色版的只看灰色版 */
export function craftList(nw) {
  const out = [];
  for (const [key, d] of Object.entries(GEAR_DEFS)) {
    if (!bpKnown(nw, d)) continue;
    const vers = defColors(d).map(c => ({ c, ck: craftCheck(nw, key, c) }));
    out.push({ key, def: d, vers, can: vers.some(v => v.ck.ok) });
  }
  return out.sort((a, b) => (b.can ? 1 : 0) - (a.can ? 1 : 0));
}
/* 「再 1 個柔軟絨毛就能做咕咕帽」：挑最接近完成的一件，結算畫面用。回 null＝沒什麼可說 */
export function forgeHint(nw) {
  const list = craftList(nw), can = list.filter(x => x.can).length;
  if (can) return { can, text: `現在可以做 ${can} 件！` };
  let best = null;
  for (const x of list) for (const v of x.vers) {
    const ls = v.ck.lack; if (!ls.length) continue;
    const items = ls.filter(l => l.what !== '字元'), coin = ls.find(l => l.what === '字元');
    const score = items.reduce((a, l) => a + l.short, 0) + (coin ? 1 : 0);
    if (!best || score < best.score) best = { score, x, items, coin };
  }
  if (!best) return null;
  const parts = best.items.map(l => `${l.short} 個${l.what}`);
  if (best.coin) parts.push(`${best.coin.short} 字元`);
  return { can: 0, text: `再 ${parts.join('、')}就能做${best.x.def.name}` };
}
export function rollBlueprints(nw, mk, rnd = Math.random) {
  const m = MONSTERS[mk], left = ((m && m.rare) || []).filter(([id]) => !nw.bp.includes(id));
  if (!left.length) return [];
  const got = left.filter(() => rnd() < BP_RATE);
  if (!got.length && (nw.bpDry[mk] || 0) >= BP_PITY) got.push(left[Math.floor(rnd() * left.length)]);
  nw.bpDry[mk] = got.length ? 0 : (nw.bpDry[mk] || 0) + 1;
  got.forEach(([id]) => nw.bp.push(id));
  return got.map(([id, name, color]) => ({ id, name, color }));
}
export function giveClothBps(nw) {
  if (nw.forge.gift) return [];
  nw.forge.gift = 1;
  const got = CLOTH_BPS.filter(b => !nw.bp.includes(b));
  nw.bp.push(...got);
  return got;
}

/* ── 舊存檔搬移與整理（normalizeNw 呼叫）──
   舊格式：starter（初心武器）、gw（老師送的武器）、equip（現在拿哪把，''＝初心武器）。
   用 gearV 旗標只搬一次：本機舊存檔比雲端新而被選中時，沒有 gear 就搬會把做好的裝備洗掉（SPEC §3.10）。
   gearV 是 1 卻沒有 gear：不重搬，只放一把初心武器、console.warn，老師可以用信件補。 */
export function cleanGear(o, d) {
  const emptyEq = () => ({ weapon: null, helm: null, armor: null, gloves: null, boots: null });
  o.forge = Object.assign({ made: 0, ups: 0, top: 0, gift: 0 }, (d.forge && typeof d.forge === 'object' && !Array.isArray(d.forge)) ? d.forge : {});
  o.bpDry = (d.bpDry && typeof d.bpDry === 'object' && !Array.isArray(d.bpDry)) ? d.bpDry : {};
  const starterItem = () => (STARTERS[o.starter] ? { id: 'g0', k: 'w_' + o.starter, c: 'gray', p: 0, t: 0, s: 1 } : null);
  if (d.gearV !== 1) {
    o.gear = []; o.eq = emptyEq();
    const s = starterItem(); if (s) { o.gear.push(s); o.eq.weapon = s.id; }
    for (const k of o.gw) {
      if (!gearDef(k)) continue;
      const it = { id: 'gw_' + k, k, c: 'green', p: 0, t: 0 }; o.gear.push(it);
      if (o.equip === k) o.eq.weapon = it.id;
    }
    o.gearV = 1;
  } else {
    o.gear = Array.isArray(d.gear) ? d.gear.filter(g => g && typeof g.id === 'string' && gearDef(g.k) && GEAR_COLORS.includes(g.c) && Number.isInteger(g.p) && g.p >= 0 && g.p <= GEAR_MAX_P).slice(0, GEAR_MAX) : null;
    if (!o.gear) {
      console.warn('裝備資料不見了：只放一把初心武器，老師可以用信件補發');
      const s = starterItem(); o.gear = s ? [s] : [];
    }
    o.eq = Object.assign(emptyEq(), (d.eq && typeof d.eq === 'object') ? d.eq : {});
    for (const [slot] of GEAR_SLOTS) { const it = gearItem(o, o.eq[slot]), df = it && gearDef(it.k); if (!df || df.slot !== slot) o.eq[slot] = null; }
    if (!o.eq.weapon) { const s = o.gear.find(g => gearDef(g.k).slot === 'weapon' && g.s) || o.gear.find(g => gearDef(g.k).slot === 'weapon'); if (s) o.eq.weapon = s.id; }
  }
  syncLegacy(o);
}
/* 舊欄位照寫：還開著舊分頁的學生、教師頁舊程式不會壞。equip＝穿著的老師送的武器（沒有就 ''）；gw＝擁有的老師送的武器 */
export function syncLegacy(nw) {
  const w = equippedItem(nw, 'weapon');
  nw.equip = (w && Object.prototype.hasOwnProperty.call(GIFT_WEAPONS, w.k)) ? w.k : '';
  const gw = []; (nw.gear || []).forEach(g => { if (Object.prototype.hasOwnProperty.call(GIFT_WEAPONS, g.k) && !gw.includes(g.k)) gw.push(g.k); });
  nw.gw = gw;
}
/* 換初心武器（前 3 場免費）：把那件初心武器的種類換掉；第一次選就放進去並穿上 */
export function setStarter(nw, wk) {
  nw.starter = wk;
  let s = (nw.gear || []).find(g => g.s);
  if (!s) { s = { id: 'g0', k: 'w_' + wk, c: 'gray', p: 0, t: 0, s: 1 }; if ((nw.gear || []).some(g => g.id === 'g0')) s.id = newGearId(nw); nw.gear.push(s); if (!nw.eq.weapon) nw.eq.weapon = s.id; }
  else s.k = 'w_' + wk;
  syncLegacy(nw);
}
/* 老師送的裝備（信箱 gear）：顏色不能高於那件做得出的最高色、強化 0～5。滿了回 'full'，不認得回 null */
export function giveGear(nw, key, c, p, t) {
  const d = Object.prototype.hasOwnProperty.call(GEAR_DEFS, key) ? GEAR_DEFS[key] : gearDef(key);
  if (!d) return null;
  if ((nw.gear || []).length >= GEAR_MAX) return 'full';
  const cols = defColors(d), col = cols.includes(c) ? c : cols[0];
  const it = { id: newGearId(nw), k: key, c: col, p: Math.max(0, Math.min(GEAR_MAX_P, p | 0)), t: t || Date.now() };
  nw.gear.push(it);
  return it;
}
export const giftGearOk = r => !!r && typeof r.key === 'string' && !!gearDef(r.key) && defColors(gearDef(r.key)).includes(r.c) && Number.isInteger(r.p) && r.p >= 0 && r.p <= GEAR_MAX_P;

/* 圖紙的 id 一律 bp_ 開頭；其他是材料。信箱用這兩個擋掉老師打錯的 key（SPEC-STAGE2 F6） */
export const isBpId = id => typeof id === 'string' && id.startsWith('bp_') && Object.prototype.hasOwnProperty.call(MAT_INFO, id);
export const isMatId = id => typeof id === 'string' && !id.startsWith('bp_') && Object.prototype.hasOwnProperty.call(MAT_INFO, id);

/* 題目等級＝題目字數上限 × 詞庫難度（戰鬥的 tierIdx 不含「生氣」那一階）。同一個等級才比速度（進步榜） */
export const qBand = (star, lv) => `${MAX_CHARS(star)}:${lv < 10 ? 0 : lv < 20 ? 1 : 2}`;
const median = a => { const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : 0; };
/* r：{ cor, keys, ans, secs, cpm, q }；hist：這個題目等級最近的 cpm（最多 5 個）。回代碼清單（可能是空的） */
export function susCheck(r, hist) {
  const out = [], q = Array.isArray(r.q) ? r.q : [];
  /* 注音一個字至少 2 鍵；整場 0 個按鍵不判斷（觸控裝置有些不送 keydown） */
  if (r.keys > 0 && r.cor >= SUS.keysMinCor && r.cor > r.keys / SUS.keysRatio) out.push('keys');
  if (q.some(x => x[0] >= SUS.qFastMinChars && x[2] > 0 && x[0] / (x[2] / 1000) > SUS.qFastCps) || r.cpm > SUS.cpmSane) out.push('fast');
  const sumMs = q.reduce((a, x) => a + (+x[2] || 0), 0), all = r.ans <= SUS.qMax;
  if ((all && (q.length !== r.ans || q.reduce((a, x) => a + (+x[3] || 0), 0) !== r.cor)) || sumMs / 1000 > r.secs + 1) out.push('sum');
  if (Array.isArray(hist) && hist.length >= SUS.jumpNeed && r.cpm > SUS.jumpMul * median(hist)) out.push('jump');
  return out;
}

export const twDay = ms => Math.floor((ms + TW_OFFSET_MS) / 86400000);
/* 台灣時間的「週」：週一 00:00 換週（twDay 0＝1970-01-01 是週四，所以 +3） */
export const twWeek = ms => Math.floor((twDay(ms) + 3) / 7);
/* 小雜湊：每週任務、菁英「同一天選同一隻」要全校一致，所以不用亂數 */
export function hash32(s) { let h = 0x811c9dc5; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; }
/* 榜單與人物卡顯示的名字＝登入名字（基準）；沒有名字才顯示「神秘獵人」 */
export const displayName = name => (typeof name === 'string' && name.trim()) ? name.trim() : NICK_EMPTY;

/* 班級短碼：五年級4班 → 504（年級數字＋兩位數班號）；解析不了就回原字串，榜單才不會空白 */
const GRADE_NUM = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
export function clsShort(cls) {
  const m = /^([一二三四五六七八九1-9])年級([0-9]{1,2})班$/.exec(normName(cls));
  if (!m) return cls;
  return (GRADE_NUM[m[1]] || m[1]) + String(+m[2]).padStart(2, '0');
}

const wword = (id, w, wk, n, how) => ({ id, w, g: '武器', how, test: x => n === 0 ? (x.starter === wk || !!(x.used && x.used[wk])) : ((x.wwin && x.wwin[wk]) || 0) >= n });
/* 資料欄位在 data/words.js；條件判斷留在這裡。有 wk 的是武器稱號，由 wword() 產生 */
const WORD_FN = {
  novice: { test: () => true },
  rookie: { test: n => n.quest.done.includes('1-3') },
  skilled: { test: n => n.hr >= 5 },
  senior: { test: n => n.hr >= 10 },
  ace: { test: n => n.hr >= 20 },
  legend: { test: n => n.hr >= 30 },
  brave: { test: n => n.stat.wins >= 10 },
  hundred: { test: n => n.stat.wins >= 50 },
  grass: { test: n => (n.zone.grass || 0) >= 5 },
  wise: { test: n => Object.keys(MONSTERS).filter(k => !MONSTERS[k].wip).every(k => (n.dex[k] || 0) > 0) },
  afterimage: { test: n => n.stat.dodgeOk >= 30 },
  mountain: { test: n => n.stat.defOk >= 30 },
  tester: { test: n => ['coo', 'frog', 'shroom'].every(k => (n.dex[k] || 0) > 0) },
  critic: { test: n => Object.values(n.fb || {}).filter(v => v === 1).length >= 3 },
  bughunter: { test: n => (n.bugs || 0) >= 1 },
  bugmaster: { test: n => (n.bugs || 0) >= 5 },
  bug1: { test: n => (n.bugScore || 0) >= 1 },
  bug3: { test: n => (n.bugScore || 0) >= 3 },
  bug5: { test: n => (n.bugScore || 0) >= 5 },
  bug10: { test: n => (n.bugScore || 0) >= 10 },
  bugking: { test: n => !!(n.awards && n.awards.bugking) },
  hunter: { test: n => !!n.starterPack },
  grad: { test: n => !!(n.tut && n.tut.dodge && n.tut.defend && n.tut.attack) },
  exact: { test: n => (n.perfect || 0) > 0 },
  smith1: { test: n => ((n.forge && n.forge.made) || 0) >= 1 },
  smith5: { test: n => ((n.forge && n.forge.made) || 0) >= 5 },
  shiny: { test: n => (n.gear || []).some(g => g.p >= GEAR_MAX_P) },
  mist: { test: n => n.quest.done.includes('2-8') },
  elite1: { test: n => ((n.elite && n.elite.won) || 0) >= 1 },
  elite3: { test: n => ((n.elite && n.elite.won) || 0) >= 3 },
  collector: { test: n => !!(n.side && n.side.done.sc3) },
  dex4: { test: n => !!(n.side && n.side.done.sh1) },
  ghost: { test: n => !!(n.side && n.side.done.sx1) },
  thrift: { test: n => !!(n.side && n.side.done.se2) },
  fullset: { test: n => GEAR_SLOTS.every(([s]) => n.eq && n.eq[s]) }
};
export const WORDS = WORD_ROWS.map(r => r.wk ? wword(r.id, r.w, r.wk, r.n, r.how) : Object.assign({}, r, WORD_FN[r.id]));
export const wordOpen = x => !x.wip || stageOpen(x.wip);
export const wordById = id => WORDS.find(x => x.id === id);

export function checkWords(nw) {
  const got = [];
  for (const x of WORDS) if (!nw.words.includes(x.id) && wordOpen(x) && x.test(nw)) { nw.words.push(x.id); got.push(x.w); }
  return got;
}

export function setTitleParts(nw, ids) {
  const seen = [];
  for (const id of ids) if (nw.words.includes(id) && !seen.includes(id) && seen.length < 3) seen.push(id);
  nw.titleParts = seen;
  nw.title = seen.map(id => wordById(id).w).join('');
}

export const currentQuest = nw => MAIN_QUESTS.find(q => !nw.quest.done.includes(q.id) && !(q.hold && q.hold(nw))) || null;

export function goalOf(nw) {
  const q = currentQuest(nw);
  if (!q || (!q.target && !q.targetOf && !q.building)) return null;
  const has = !!(q.target || q.targetOf), t = (q.targetOf ? q.targetOf(nw) : q.target) || {};
  return { text: qText(nw, q), building: q.building || 'board', match: x => has && (!t.rk || t.rk === x.rk) && (!t.mk || t.mk === x.mk) && (!t.star || t.star === x.star) };
}

export function zoneOpen(nw, rk) {
  const r = REGIONS[rk];
  if (!r || r.wip) return false;
  if (!r.needs) return true;
  return (nw.zone[r.needs] || 0) >= 5;
}
export const starOpen = (nw, rk, star) => star <= 1 || (nw.zone[rk] || 0) >= star - 1;

export const openStages = () => override('__NW_STAGES__') || OPEN_STAGES;
export const stageOpen = s => openStages().includes(String(s));

export const lvGateOn = () => flag('__NW_LVGATE__', LV_GATE);
/* nw.unl[id]：1＝解開了還沒慶祝、2＝慶祝過。一旦解開永不收回，所以等級被改回去、存檔被蓋都不會鎖回去 */
export const lvOk = (nw, id, lv) => !lvGateOn() || !lv || (nw.hr || 1) >= lv || !!(nw.unl && nw.unl[id]);
export const buildingOpen = (nw, b) => !!b.act && (!b.wip || stageOpen(b.wip)) && lvOk(nw, b.id, b.lv);
/* 🔒（等級不夠）跟「施工中」（段沒開）是兩回事：前者正常顏色加鎖頭，後者灰色斜紋 */
export const buildingLocked = (nw, b) => !!b.act && (!b.wip || stageOpen(b.wip)) && !lvOk(nw, b.id, b.lv);
export const lvBuildings = () => VILLAGE.buildings.filter(b => b.lv);
export const expTotal = (hr, exp = 0) => { let t = exp; for (let l = 1; l < hr; l++) t += hrNeed(l); return t; };
/* 等級夠了、段有開、還沒記下來的建築記成「解開了還沒慶祝」，回傳這次新解開的清單。純函式只動 nw.unl */
export function syncUnlocks(nw) {
  const got = [];
  if (!lvGateOn()) return got;
  if (!nw.unl || typeof nw.unl !== 'object') nw.unl = {};
  for (const b of lvBuildings()) {
    if (!b.act || (b.wip && !stageOpen(b.wip)) || nw.unl[b.id] || (nw.hr || 1) < b.lv) continue;
    nw.unl[b.id] = 1; got.push(b.id);
  }
  return got;
}
/* 老師的信 `unl`：不用等級，直接解開。id＝建築 id 或 '*'（段有開的全部）；只動「段有開、有 act」的，施工中的不會因此打開 */
export function grantUnlock(nw, id) {
  const got = [];
  if (!nw.unl || typeof nw.unl !== 'object') nw.unl = {};
  for (const b of lvBuildings()) {
    if (!b.act || (b.wip && !stageOpen(b.wip)) || (id !== '*' && id !== b.id) || nw.unl[b.id]) continue;
    nw.unl[b.id] = 1; got.push(b.id);
  }
  return got;
}
/* 還沒解開、最近的一棟（村莊等級條下面的「下一個」） */
export function nextLock(nw) {
  const l = lvBuildings().filter(b => buildingLocked(nw, b)).sort((a, b) => a.lv - b.lv)[0];
  return l ? { b: l, need: Math.max(0, expTotal(l.lv) - expTotal(nw.hr || 1, nw.hrExp || 0)) } : null;
}
/* 教師頁學生卡：這個學生現在打得開的建築名稱（跟學生端同一個判斷） */
export const unlockedNames = nw => lvBuildings().filter(b => b.act && (!b.wip || stageOpen(b.wip)) && lvOk(nw, b.id, b.lv)).map(b => b.name);

export const doorTile = b => [b.x + 1, b.y + 3];

/* V2：一天最多開 1 個新星級（§2.6）。「新星級」＝比這個區域最高紀錄更高的那一星；已經打贏過的星級隨時可以重打。
   d＝今天（twDay）。今天已經開過了，新的那一星就寫「明天再來」 */
export const newStarLocked = (nw, rk, star, d, on = v2On()) => !!on && d != null && star > (nw.zone[rk] || 0) && !!nw.day && nw.day.d === d && (nw.day.st || 0) >= NW_V2.starsPerDay;
export function boardQuests(nw, today, on = v2On()) {
  const out = [];
  Object.entries(REGIONS).forEach(([rk, r]) => {
    if (r.wip) return;
    if (!zoneOpen(nw, rk)) { out.push({ id: 'lock:' + rk, locked: true, rk }); return; }
    r.mons.forEach(mk => {
      const top = Math.min(5, (nw.zone[rk] || 0) + 1);
      for (let star = 1; star <= top; star++) out.push({ id: `${rk}:${mk}:${star}`, rk, mk, star, lv: regionLv(rk, star), done: (nw.zone[rk] || 0) >= star && (nw.dex[mk] || 0) > 0, wait: newStarLocked(nw, rk, star, today, on) });
    });
  });
  return out.sort((a, b) => (a.locked ? 1 : 0) - (b.locked ? 1 : 0) || (a.star || 9) - (b.star || 9) || (a.rk > b.rk ? 1 : -1));
}

export const boardRotOn = () => flag('__BOARD_ROT__', BOARD_ROT);
const BOARD_ID_RE = /^[a-z]+:[a-z]+:[1-5]$/;
/* 格式不對就丟掉（下次打開看板重排）；五個鍵一定都在：存檔是 merge 寫入，本機刪掉的鍵雲端刪不掉；重複的第二張清空 */
export function normalizeBoard(d) {
  if (!d || typeof d !== 'object' || Array.isArray(d) || d.v !== 1) return null;
  const int = x => (Number.isFinite(+x) ? Math.max(0, Math.floor(+x)) : 0);
  const empty = () => ({ id: '', k: '', at: 0, m: 0 });
  /* 舊存檔的 out 是字串（只換一張的年代）、沒有 swapN：今天換過＝已經用掉 1 次 */
  const out = BOARD_ID_RE.test(d.out) ? [d.out] : Array.isArray(d.out) ? d.out.filter((x, i, a) => BOARD_ID_RE.test(x) && a.indexOf(x) === i).slice(0, BOARD.outN) : [];
  const o = { v: 1, seed: int(d.seed) >>> 0, day: int(d.day), n: int(d.n), done: int(d.done), swap: int(d.swap),
    swapN: 'swapN' in d ? Math.min(BOARD.swapCost.length, int(d.swapN)) : (int(d.swap) > 0 && int(d.swap) === int(d.day) ? 1 : 0), swapCoin: int(d.swapCoin),
    lose: Math.min(9, int(d.lose)),
    last: BOARD_ID_RE.test(d.last) ? d.last : '', recent: Array.isArray(d.recent) ? d.recent.filter(x => BOARD_ID_RE.test(x)).slice(0, BOARD.recentN) : [],
    out, slots: {} };
  const seen = [];
  BOARD.keys.forEach(k => {
    /* 舊版「蓋完成章」的單子（ok＝1）現在視為已經打贏撤下，不留在板上 */
    const s = d.slots && d.slots[k], id = s && !int(s.ok) && BOARD_ID_RE.test(s.id) && !seen.includes(s.id) ? s.id : '';
    if (id) seen.push(id);
    o.slots[k] = id ? { id, k: typeof s.k === 'string' ? s.k.slice(0, 8) : '', at: int(s.at), m: Math.min(99, int(s.m)) } : empty();
  });
  return o;
}
