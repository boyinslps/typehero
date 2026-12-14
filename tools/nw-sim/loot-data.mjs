/* 刷寶掉裝備的規則與「起點數字」（SPEC-GEAR-LOOP 第 4 版；結果在 docs/research/BALANCE-GEAR-LOOP.md）。
   規格寫明的數字照抄；規格沒給、或我自己補的，全部標「起點」放在這一個檔，改這裡重跑即可（loot-term.mjs --set 也能單次覆蓋）。
   不 import 遊戲的裝備程式（它還是舊的三色），只讀魔物、區域資料。 */
import { MONSTERS, REGIONS } from '../../nw-data.js';

/* ── 品質（SPEC §2.2、§2.4）：灰 綠 藍 紫 橙；金不會掉 ── */
export const Q = ['gray', 'green', 'blue', 'purple', 'orange'];
export const QN = ['灰', '綠', '藍', '紫', '橙'];
/* 橙 1.32：老師 2026-12-12 決定（規格原為 1.27），讓橙的帳面差距夠明顯；--qo 1.27 可跑回規格值對照 */
export const QMUL = [1.00, 1.06, 1.12, 1.19, 1.32];
export const ROLL = [[.96, 1.00], [.97, 1.02], [.98, 1.04], [.99, 1.06], [1.00, 1.08]];
/* 各星級的品質機率（SPEC §2.2；規格叫「起點，要模擬」）。菁英那列＝規格的 👑 */
export const QTAB = {
  1: [.70, .25, .05, 0, 0], 2: [.55, .30, .12, .03, 0], 3: [.40, .35, .18, .06, .01],
  4: [.25, .38, .25, .10, .02], 5: [.15, .35, .30, .15, .05], elite: [0, .30, .40, .22, .08]
};
/* 裝備等級＝區域起點＋星級（§2.4） */
export const LV_BASE = { grass: 0, forest: 5 };
export const lvOf = (rk, star) => LV_BASE[rk] + star;
export const baseW = lv => 97 + 3 * lv;                       // 草原★1（Lv1）＝100，跟初心武器一樣
export const enhF = p => 1 + .02 * Math.min(p, 5) + .01 * Math.max(0, p - 5);   // §2.4：+1～+5 每級 2%，+6～+10 每級 1%
export const rollMul = (q, r) => ROLL[q][0] + (ROLL[q][1] - ROLL[q][0]) * r / 100;   // r＝0～100 的整數（§2.5）
/* 一件的「武器等效倍數」u（武器攻擊力＝100u）。防具用同一個 u 換算（見下面 ARMOR_MODE） */
export const uOf = (lv, q, r, p = 0) => baseW(lv) / 100 * QMUL[q] * rollMul(q, r) * enhF(p);

/* ── 防具公式：規格只說「照同一個算式、每格有自己的基礎」，沒給基礎。兩種做法都算（老師要看）──
   lin（建議）：值 ＝ 灰 +0 的現值 ＋ 斜率 × (u − 1)。斜率取「現在灰→綠→藍每升一色（u 約 +0.1）的差」，所以 u 1.0／1.1／1.2 剛好還原 10/25/40 HP、5/10/15%、0.2/0.4/0.6、0.10/0.20/0.30。
   mul（規格字面）：值 ＝ 灰 +0 的現值 × (基礎(等級)/100) × 品質倍率 × 骰到的數 × 強化。藍 +0 頭盔只有 ~12 HP，比現在的 40 弱很多——規格字面做法會讓防具整個縮水。 */
export const ARMOR_BASE = { helm: 10, armor: .05, gloves: .2, boots: .10 };
export const ARMOR_SLOPE = { helm: 150, armor: .5, gloves: 2.0, boots: 1.0 };   // boots 現在每 +1 加 .03（比色差快），取 1.0 是起點
export function armorVal(slot, u, mode = 'lin') {
  return mode === 'mul' ? ARMOR_BASE[slot] * u : ARMOR_BASE[slot] + ARMOR_SLOPE[slot] * (u - 1);
}
/* 防具上限（SPEC 只舉例「受傷少最多 35%」）：起點照規格例子；其他三格用 --set 試 */
export const CAPS = { cut: .35, hp: Infinity, shield: Infinity, warn: Infinity };

/* ── 強化（SPEC-GEAR-LOOP §4、SPEC-ENHANCE-10 §A.3）──
   第 i 列＝從 +i 衝 +(i+1)；r 成功率；drop 失敗時掉一級的機率；hi 算進一天 3 次的上限；node＝材料等級（N 普通／S 稀有一點／R 稀有） */
export const UP = [
  { r: 1, drop: 0, coins: 20, mats: 1, node: 'N' }, { r: 1, drop: 0, coins: 35, mats: 1, node: 'N' }, { r: 1, drop: 0, coins: 55, mats: 2, node: 'N' },
  { r: 1, drop: 0, coins: 80, mats: 2, node: 'N' }, { r: 1, drop: 0, coins: 110, mats: 3, node: 'S' },        // +4→+5 是節點
  { r: .80, drop: 0, coins: 110, mats: 3, node: 'N' }, { r: .65, drop: 0, coins: 120, mats: 3, node: 'N' },
  { r: .50, drop: .5, coins: 140, mats: 4, node: 'N', hi: 1 }, { r: .40, drop: .5, coins: 160, mats: 4, node: 'N', hi: 1 },
  { r: .30, drop: .5, coins: 180, mats: 5, node: 'R', hi: 1 }                                                  // +9→+10 是節點
];
export const HI_PER_DAY = 3;
/* 字元＝UP.coins × 顏色倍率（SPEC §4）。紫、橙的倍率規格沒給——起點 4、5（順著 1、2、3 排） */
export const COLOR_MUL = [1, 2, 3, 4, 5];
/* 保護石（SPEC-ENHANCE-10）：免費來源約每節 0.6／1.1／1.2 顆（慢／中／快），這裡一律給 0.9 起點；不算商店 */
export const STONE_PER_SESSION = 0.9;

/* ── 材料：每隻魔物三種（普通 N／稀有一點 S／稀有 R）。SPEC §4、§4.1 ──
   草原套：N＝灰、S＝綠；森林套：N＝綠、S＝藍（炎牙狼的炎牙是藍）；R（★5、菁英才掉）+10 用。
   存成 `${mk}:${color}`／`${mk}:rare`。
   ★ 規格矛盾：§4.1 寫泡泡蛙有「水晶泡囊（藍，森林）」，但泡泡蛙只住草原、只有 1 套（泡泡套 +5 用綠）。這裡泡泡蛙不掉藍。 */
export const MATC = { N: { grass: 'gray', forest: 'green' }, S: { grass: 'green', forest: 'blue' } };
/* 一場贏的材料量（起點）：沿用現在的 drops 範圍。草原★1 只掉灰（SPEC §4.1）；森林最低掉綠；森林藍材料★2 起（炎牙狼現在★1 就掉，這裡一視同仁起點）。
   泡泡蛙不住森林所以沒有森林列 */
export const DROPS = {
  grass: (star) => [['gray', 2, 4], ...(star >= 2 ? [['green', 1, 2]] : [])],
  forest: (star) => [['green', 2, 3], ...(star >= 2 ? [['blue', 1, 2]] : [])]
};
/* 稀有材料保底（SPEC §3.2、§4.1）：★5 的贏才可能掉；起點 10%、每次沒掉 +10% */
export const RARE = { star: 5, p0: .10, step: .10 };

/* 裝備掉落（SPEC §3.2）：35% 起點；保底每場沒掉 +PITY（規格沒給＝起點 10%）；還沒有的優先 70% */
export const DROP = { p0: .22, pity: .10, newFirst: .70 };   // 老師 2026-12-14：平均約 35%（p0 .22＋保底 .10 → 35.2%）；規格原本起點 .35 實際平均 44.6%

/* ── 每隻魔物的套與主題武器（SPEC §3.1）──
   草原：coo 咕咕套、shroom 菇菇套、frog 泡泡套；森林：coo 疾風套、shroom 森菇套、wolf 炎牙套
   主題武器（外觀有屬性、數字沒有差別）：coo 長弓＋雙刀、shroom 法杖＋連弩、frog 四型、wolf 四型 → 共 12 把 */
export const WEAPON_KINDS = ['staff', 'bow', 'dagger', 'crossbow'];
export const THEME_W = { coo: ['bow', 'dagger'], shroom: ['staff', 'crossbow'], frog: WEAPON_KINDS, wolf: WEAPON_KINDS };
export const SETS = [
  { id: 'coo_g', name: '咕咕套', mk: 'coo', rk: 'grass' }, { id: 'shroom_g', name: '菇菇套', mk: 'shroom', rk: 'grass' }, { id: 'frog_g', name: '泡泡套', mk: 'frog', rk: 'grass' },
  { id: 'coo_f', name: '疾風套', mk: 'coo', rk: 'forest' }, { id: 'shroom_f', name: '森菇套', mk: 'shroom', rk: 'forest' }, { id: 'wolf_f', name: '炎牙套', mk: 'wolf', rk: 'forest' }
];
export const ARMOR_SLOTS = ['helm', 'armor', 'gloves', 'boots'];

/* ── 每件裝備的品質區間（SPEC §3.2 只舉 4 例：布帽 灰～綠、咕咕帽 灰～藍、炎牙盔 綠～紫、炎牙刀 藍～橙）──
   ex（照例子推，起點）：草原套 頭盔灰～藍、盔甲灰～紫、護手灰～藍、護腳灰～紫；森林套整體上移一級（綠～紫／綠～橙…）；主題武器灰～橙，炎牙狼的藍～橙。
   all：每件都灰～橙，作對照。骰到的品質沒有這隻魔物的裝備時往下降一級找（規格）；降到底仍沒有就往上找最近的（規格沒寫，起點）。 */
export function buildItems(rangeMode = 'ex') {
  const items = [];
  const EX = { grass: { helm: [0, 2], armor: [0, 3], gloves: [0, 2], boots: [0, 3] }, forest: { helm: [1, 3], armor: [1, 4], gloves: [1, 3], boots: [1, 4] } };
  for (const s of SETS) for (const sl of ARMOR_SLOTS) {
    items.push({ key: `${s.id}:${sl}`, slot: sl, set: s.id, mk: s.mk, rk: s.rk, range: rangeMode === 'all' ? [0, 4] : EX[s.rk][sl] });
  }
  for (const mk of Object.keys(THEME_W)) for (const wk of THEME_W[mk]) {
    items.push({ key: `w:${mk}:${wk}`, slot: 'weapon', set: null, mk, wk, range: rangeMode === 'all' ? [0, 4] : mk === 'wolf' ? [2, 4] : [0, 4] });
  }
  return items;
}
/* 這隻魔物在這個區域掉的候選：該區的套（4 件）＋這隻魔物的主題武器（不分區） */
export const poolOf = (items, mk, rk) => items.filter(it => it.mk === mk && (it.slot === 'weapon' || it.rk === rk));

/* 主線送的裝備（SPEC §3.3；起點，條件用區域進度近似）：
   1-4 草原★3 → 另外 3 把初心武器（灰）；1-7 草原★5 → 初心武器（綠）；2-2 炎牙狼★2 → 炎牙套盔甲（藍）；3-2 炎牙狼★5 → 炎牙刀（藍）（只有雙刀玩家用得到） */
export const MAIN_GIFT = { starters: ['grass', 3], green: ['grass', 5], wolfArmor: ['wolf', 2], flameDagger: ['wolf', 5] };

/* 拆解（SPEC §5 只說「顏色越高越多、強化過的多退一點、不全退」）：起點 */
export const DISM = { matBase: 1, matPerQ: 1, coinBase: 15, coinPerQ: 15, refundMat: .4, refundCoin: .3, sFromQ: 3 };

/* 菁英（SPEC §3.2：一定掉一件、顏色照 QTAB.elite）。這裡只做簡化：沿用 quest-route 的菁英勝率與時間，不重打一場 */
export const ELITE_P = w => (w < 9 ? .57 : w < 18 ? .6 : .66);
export const ELITE_SECS = 330, ELITE_MAX = 3;

export const MON_REGIONS = Object.fromEntries(Object.keys(MONSTERS).map(mk => [mk, Object.keys(REGIONS).filter(rk => !REGIONS[rk].wip && REGIONS[rk].mons.includes(mk))]));
