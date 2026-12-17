/* 「只掉落」的裝備與武器（刷寶改版，docs/SPEC-GEAR-LOOP.md、docs/research/GEAR-KEY-MAP.md）。
   為什麼獨立成一個檔、不放進 GEAR_DEFS／EXTRA_WEAPONS：那兩張表是「打造」用的——craftList、鐵匠鋪、圖鑑來源、教師頁圖紙清單
   都是逐列走過它們。這些裝備沒有圖紙也沒有配方，混進去每個迴圈都要多寫一道過濾，漏一個就會在畫面上多出做不出來的東西。
   存檔認得它們靠 core/gear/items.js 的 gearDef、core/gear/weapons.js 的 weaponInfo／weaponBase 多查一張表。
   這一版（步驟 B）還沒有任何路徑會掉出它們；名字與品質區間都是「起點」，老師還沒逐件確認（GEAR-KEY-MAP、GEAR-TABLE-AFFIX §2）。
   已上線的 7 件（coo_hat coo_gloves shroom_cap frog_vest frog_boots wolf_mail flame_dagger）鍵不能改，仍在 data/gear.js。 */

/* 現在拿得到的顏色（打造做得出來的）。存檔「認得」的顏色多了紫、橙、金（data/gear.js 的 GEAR_COLORS），
   但在步驟 D 開始掉落以前，沒有任何地方可以取得它們；打造配方（ver）只准用這幾色，schema 會檢查 */
export const OBTAIN_COLORS = ['gray', 'green', 'blue'];

/* 沒有 lv 的舊裝備，等級照顏色估（SPEC §2.5：灰 1、綠 3、藍 6；紫、橙、金是起點，步驟 D 照公式重定）；r 取中間值 */
/** 老師信箱能送的裝備等級上限（裝備存的 lv，1～10＝草原 ★1～森林 ★5） */ export const GIFT_LV_MAX = 10;
export const LV_BY_COLOR = { gray: 1, green: 3, blue: 6, purple: 8, orange: 10, gold: 12 };
export const R_MID = 50;
export const AFFIX_MAX = 3;

/* q＝[最低色, 最高色]（這件會出現的品質區間）；set＝套裝；mk＝掉牠的魔物；theme＝外觀屬性（不叫 elem：gearMul 步驟 D 之前還會乘 elem） */
const g = (name, slot, set, mk, q, color, helm) => ({ name, slot, set, mk, q, look: Object.assign({ color }, helm ? { helm } : {}) });
const GREEN = ['gray', 'blue'], PURP = ['gray', 'purple'], FGP = ['green', 'purple'], FGO = ['green', 'orange'];
export const LOOT_DEFS = {
  /* 草原三套：頭盔、護手 灰～藍；盔甲、護腳 灰～紫 */
  coo_g_vest: g('咕咕羽衣', 'armor', 'coo_g', 'coo', PURP, '#6aa84f'),
  coo_g_boots: g('咕咕爪靴', 'boots', 'coo_g', 'coo', PURP, '#6aa84f'),
  shroom_g_vest: g('菇菇背心', 'armor', 'shroom_g', 'shroom', PURP, '#c0392b'),
  shroom_g_gloves: g('菇菇護腕', 'gloves', 'shroom_g', 'shroom', GREEN, '#c0392b'),
  shroom_g_boots: g('菇菇鞋', 'boots', 'shroom_g', 'shroom', PURP, '#c0392b'),
  frog_g_hat: g('泡泡帽', 'helm', 'frog_g', 'frog', GREEN, '#3e9a96', 'cloth'),
  frog_g_gloves: g('泡泡蹼手套', 'gloves', 'frog_g', 'frog', GREEN, '#3e9a96'),
  /* 森林三套：頭盔、護手 綠～紫；盔甲、護腳 綠～橙 */
  coo_f_hat: g('疾風盔', 'helm', 'coo_f', 'coo', FGP, '#3e7a4a', 'coo'),
  coo_f_vest: g('疾風甲', 'armor', 'coo_f', 'coo', FGO, '#3e7a4a'),
  coo_f_gloves: g('疾風護手', 'gloves', 'coo_f', 'coo', FGP, '#3e7a4a'),
  coo_f_boots: g('疾風靴', 'boots', 'coo_f', 'coo', FGO, '#3e7a4a'),
  shroom_f_hat: g('森菇兜帽', 'helm', 'shroom_f', 'shroom', FGP, '#8a3a4a', 'shroom'),
  shroom_f_vest: g('森菇皮甲', 'armor', 'shroom_f', 'shroom', FGO, '#8a3a4a'),
  shroom_f_gloves: g('森菇護手', 'gloves', 'shroom_f', 'shroom', FGP, '#8a3a4a'),
  shroom_f_boots: g('森菇涼鞋', 'boots', 'shroom_f', 'shroom', FGO, '#8a3a4a'),
  wolf_f_hat: g('炎牙盔', 'helm', 'wolf_f', 'wolf', FGP, '#b8502a', 'horn'),
  wolf_f_gloves: g('狼爪護手', 'gloves', 'wolf_f', 'wolf', FGP, '#b8502a'),
  wolf_f_boots: g('炎狼靴', 'boots', 'wolf_f', 'wolf', FGO, '#b8502a'),
  /* 主題武器 灰～橙；炎牙狼的武器藍～橙（GEAR-TABLE-AFFIX §2；已上線的炎牙刀也是藍～橙） */
  coo_bow: w('咕咕羽弓', 'coo', ['gray', 'orange']),
  coo_dagger: w('咕咕羽刃', 'coo', ['gray', 'orange']),
  shroom_staff: w('菇菇法杖', 'shroom', ['gray', 'orange']),
  shroom_crossbow: w('孢子連弩', 'shroom', ['gray', 'orange']),
  frog_bow: w('潮汐弓', 'frog', ['gray', 'orange']),
  frog_dagger: w('泡泡水刀', 'frog', ['gray', 'orange']),
  frog_staff: w('泡泡法杖', 'frog', ['gray', 'orange']),
  frog_crossbow: w('蛙眼連弩', 'frog', ['gray', 'orange']),
  wolf_bow: w('炎牙長弓', 'wolf', ['blue', 'orange']),
  wolf_staff: w('餘燼法杖', 'wolf', ['blue', 'orange']),
  wolf_crossbow: w('炎狼連弩', 'wolf', ['blue', 'orange'])
};
function w(name, mk, q) { return { name, slot: 'weapon', set: null, mk, q }; }

/* gearDef 回傳的形狀（跟 GEAR_DEFS 一列同形，但 bp 是 null、ver 是空的：沒有圖紙也沒有配方）。loot＝{ q, set, mk }。
   在這裡一次組好、同一個物件重複用，gearDef 才不用每次現做 */
export const LOOT_GEAR = Object.fromEntries(Object.entries(LOOT_DEFS).map(([k, d]) => [k, Object.assign(
  { name: d.name, slot: d.slot, bp: null, ver: {}, loot: { q: d.q, set: d.set, mk: d.mk } },
  d.slot === 'weapon' ? { wk: k } : {}, d.look ? { look: d.look } : {})]));

/* 這些武器的 weaponInfo／weaponBase 資料（跟 EXTRA_WEAPONS 同形：name／kind／fam／desc／base）。
   base 讓人物圖、戰鬥、登入畫面都把它當成 bow／dagger／staff／crossbow 處理（沒有 base 人物圖會壞）。
   不寫 elem：屬性克制步驟 D 才拿掉，現在寫了會改到傷害；theme 只是外觀 */
const KIND = { bow: '長弓', dagger: '雙刀', staff: '法杖', crossbow: '連弩' };
const DESC = { bow: '答對會集滿力量條，滿了就變神射手。', dagger: '每答 5 題砍一次「連環斬」。', staff: '每答 5 題會「詠唱」一次，咒語全打對傷害變 3 倍。', crossbow: '答對一個字就裝一支箭，輸入框空著按 Enter 一口氣射出去。' };
const wp = (base, theme, mk) => ({ name: LOOT_DEFS[mk].name, kind: KIND[base], fam: '掉落的', base, theme, desc: `${LOOT_DEFS[mk].name}。${DESC[base]}用法跟一般${KIND[base]}一樣。` });
export const LOOT_WEAPONS = {
  coo_bow: wp('bow', 'wood', 'coo_bow'), coo_dagger: wp('dagger', 'wood', 'coo_dagger'),
  shroom_staff: wp('staff', 'wood', 'shroom_staff'), shroom_crossbow: wp('crossbow', 'wood', 'shroom_crossbow'),
  frog_bow: wp('bow', 'water', 'frog_bow'), frog_dagger: wp('dagger', 'water', 'frog_dagger'),
  frog_staff: wp('staff', 'water', 'frog_staff'), frog_crossbow: wp('crossbow', 'water', 'frog_crossbow'),
  wolf_bow: wp('bow', 'fire', 'wolf_bow'), wolf_staff: wp('staff', 'fire', 'wolf_staff'), wolf_crossbow: wp('crossbow', 'fire', 'wolf_crossbow')
};
