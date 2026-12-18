/* batch-1 D 新增裝備（暫代 wip，說明見原註解）。配方 helper 跟 data/gear.js 同義（any/mats）。 */
const MATS = (list, coins) => ({ mats: list, coins });
export const GEAR_EXTRA = {
/* batch-1 D 新增（暫代）：名稱暫代，配方照既有色階（綠 120／藍 250 字元、材料 3+3 上下，BALANCE-GEAR）；
   圖紙還沒放進任何魔物 rare（新魔物 wip），所以現在打造不出來，老師定稿後再掛掉落。 */
cat_gloves: { name: '影爪手套（暫代）', slot: 'gloves', bp: 'bp_cat_gloves', wip: true, ver: { gray: MATS([['cat_fur', 3]], 30) }, look: { color: '#5a4a6a' } },
cat_dagger: { name: '影爪短刀（暫代）', slot: 'weapon', wk: 'dagger', bp: 'bp_cat_dagger', wip: true, elem: 'dark', ver: { green: MATS([['cat_claw', 3], ['cat_fur', 3]], 120) } },
cat_hood: { name: '影貓兜帽（暫代）', slot: 'helm', bp: 'bp_cat_hood', wip: true, ver: { green: MATS([['cat_claw', 2], ['cat_fur', 4]], 120) }, look: { color: '#5a4a6a' } },
qilin_staff: { name: '森光法杖（暫代）', slot: 'weapon', wk: 'staff', bp: 'bp_qilin_staff', wip: true, elem: 'light', ver: { blue: MATS([['qilin_horn', 3], ['qilin_scale', 3]], 250) } },
qilin_boots: { name: '麒麟步靴（暫代）', slot: 'boots', bp: 'bp_qilin_boots', wip: true, ver: { blue: MATS([['qilin_scale', 4], ['qilin_horn', 2]], 250) }, look: { color: '#d8b84a' } },
crab_gloves: { name: '機械蟹鉗手套（暫代）', slot: 'gloves', bp: 'bp_crab_gloves', wip: true, ver: { blue: MATS([['crab_gear', 3], ['crab_shell', 3]], 250) }, look: { color: '#c85a3a' } },
octo_vest: { name: '海盜章魚背心（暫代）', slot: 'armor', bp: 'bp_octo_vest', wip: true, ver: { blue: MATS([['octo_sucker', 3], ['octo_ink', 4]], 250) }, look: { color: '#3a3a6a' } },
lava_mail: { name: '熔岩龜甲（暫代）', slot: 'armor', bp: 'bp_lava_mail', wip: true, ver: { blue: MATS([['lava_core', 3], ['lava_shell', 4]], 250) }, look: { color: '#8a3a22' } }
};
