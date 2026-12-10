/* 藍色裝備補齊（2026-12，老師：手速快的同學現有裝備不夠追）。放在獨立檔是因為 gear.js、weapons.js 是「舊大檔只減不增」；
   那兩個檔把這裡的表攤進 GEAR_DEFS／EXTRA_WEAPONS，所以對外的名字沒變（R6）。
   炎牙套＝炎牙刀＋炎牙盔＋炎狼皮甲＋狼爪護手＋疾風靴；三把屬性武器補上水、木、火（炎牙刀是火雙刀），讓每種魔物都有「怕」它的武器。
   數字不另設：藍色 +0～+5 的每格數字照 gear.js 的 GEAR_TB，武器×屬性最高 130×1.05＝1.365，碰不到 GEAR_CAP。 */
const MATS = (list, coins) => ({ mats: list, coins });
const FANG = n => ['wolf_fang', n];

export const BLUE_WEAPONS = {
  tide_bow: { name: '潮汐弓', kind: '水之長弓', fam: '打造的', base: 'bow', elem: 'water',
    desc: '弓身流著藍色的水。用法跟一般長弓一樣，打「怕水」的魔物傷害變多、打「不怕水」的變少。' },
  vine_crossbow: { name: '藤蔓連弩', kind: '木之連弩', fam: '打造的', base: 'crossbow', elem: 'wood',
    desc: '弩身纏著綠色的藤蔓。用法跟一般連弩一樣，打「怕木」的魔物傷害變多、打「不怕木」的變少。' },
  ember_staff: { name: '餘燼法杖', kind: '火之法杖', fam: '打造的', base: 'staff', elem: 'fire',
    desc: '杖頭燒著一顆小火球。用法跟一般法杖一樣，打「怕火」的魔物傷害變多、打「不怕火」的變少。' }
};

/* 圖紙從哪來：潮汐弓＝泡泡蛙、藤蔓連弩與苔蘚甲＝跳跳菇、餘燼法杖＝咕咕鳥、炎牙盔與疾風靴＝炎牙狼（都是 rare 掉落，菁英魔物也會給）；
   苔蘚甲另有主線 2-8、狼爪護手只有主線 3-4（data/quests.js） */
export const BLUE_GEAR_DEFS = {
  tide_bow: { name: '潮汐弓', slot: 'weapon', wk: 'tide_bow', bp: 'bp_tide_bow', elem: 'water', ver: { blue: MATS([FANG(2), ['frog_skin', 3]], 250) } },
  vine_crossbow: { name: '藤蔓連弩', slot: 'weapon', wk: 'vine_crossbow', bp: 'bp_vine_crossbow', elem: 'wood', ver: { blue: MATS([FANG(2), ['shroom_spore', 3]], 250) } },
  ember_staff: { name: '餘燼法杖', slot: 'weapon', wk: 'ember_staff', bp: 'bp_ember_staff', elem: 'fire', ver: { blue: MATS([FANG(2), ['coo_down', 3]], 250) } },
  wolf_helm: { name: '炎牙盔', slot: 'helm', bp: 'bp_wolf_helm', ver: { blue: MATS([FANG(2), ['wolf_fur', 3]], 250) }, look: { helm: 'cloth', color: '#b8502a' } },
  wolf_gloves: { name: '狼爪護手', slot: 'gloves', bp: 'bp_wolf_gloves', ver: { blue: MATS([FANG(2), ['wolf_fur', 3]], 250) }, look: { color: '#b8502a' } },
  gale_boots: { name: '疾風靴', slot: 'boots', bp: 'bp_gale_boots', ver: { blue: MATS([FANG(2), ['wolf_fur', 3]], 250) }, look: { color: '#d8b04a' } },
  /* 苔蘚甲有綠、藍兩種：綠的給還沒有藍材料的同學先做，藍的是後面的目標 */
  moss_armor: { name: '苔蘚甲', slot: 'armor', bp: 'bp_moss_armor', ver: { green: MATS([['shroom_spore', 3], ['shroom_cap', 4]], 120), blue: MATS([FANG(2), ['shroom_spore', 3], ['frog_skin', 2]], 250) }, look: { color: '#5a8a3a' } }
};
