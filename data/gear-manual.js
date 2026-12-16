/* 「裝備手冊」的內容（給學生看的說明書，一頁一張像素圖加幾句話）。
   為什麼獨立成資料檔：畫面（screens/gear-manual.js）只管畫，文字改了不用動畫面；單元測試也直接檢查這張表。
   為什麼文字裡沒有機率、倍率、強化加成的數字：那些數字老師還會調，寫死在說明書裡會跟遊戲不一致；說「比較容易」就不會過期。
   為什麼「誰掉什麼」用 LOOT_DEFS 與 GEAR_DEFS 現算：新增或改名裝備時說明書自動跟著變，不用手抄。
   沒有寫進來的（遊戲裡還沒接上或老師還沒決定）：附加能力、強化 +6 以上、背包滿了放郵筒、觸控看面板，見 docs/research/GEAR-MANUAL-DRAFT.md。 */
import { LOOT_DEFS } from './gear-loot.js';
import { GEAR_DEFS } from './gear.js';
import { MONSTERS } from './monsters.js';

/** 信箱那封「手冊來了」的信：固定 ID＝老師按了就只會有這一封；學生端用這個 ID 認出它，多畫一顆打開手冊的按鈕 */
export const MANUAL_MAIL_ID = 'manual_gear_v1';
export const MANUAL_MAIL = {
  title: '📖 裝備手冊來了',
  body: '裝備怎麼拿、怎麼變強，都寫在「裝備手冊」裡。\n在背包或鐵匠鋪按「📖 裝備手冊」就能看，也可以按信底下的按鈕直接打開。\n不用領東西，看完想打哪隻魔物就去打牠！'
};

/* 已經上線的 7 件（鍵不能改，仍在 GEAR_DEFS）：鍵 → [魔物, 區域]。區域：grass 草原、forest 森林、any 哪一區都掉 */
const LIVE = {
  coo_hat: ['coo', 'grass'], coo_gloves: ['coo', 'grass'], shroom_cap: ['shroom', 'grass'],
  frog_vest: ['frog', 'grass'], frog_boots: ['frog', 'grass'], wolf_mail: ['wolf', 'forest'], flame_dagger: ['wolf', 'any']
};
const regionOf = d => (d.set ? (d.set.endsWith('_f') ? 'forest' : 'grass') : 'any');
const SLOT_ORDER = ['helm', 'armor', 'gloves', 'boots', 'weapon'];

/** 每隻魔物會掉的裝備：[{ k, name, slot, region }]，順序＝頭盔、盔甲、護手、護腳、武器 */
export const DROPS_BY_MON = (() => {
  const out = {};
  const add = (mk, k, name, slot, region) => { (out[mk] = out[mk] || []).push({ k, name, slot, region }); };
  Object.entries(LOOT_DEFS).forEach(([k, d]) => add(d.mk, k, d.name, d.slot, regionOf(d)));
  Object.entries(LIVE).forEach(([k, [mk, region]]) => add(mk, k, GEAR_DEFS[k].name, GEAR_DEFS[k].slot, region));
  Object.values(out).forEach(l => l.sort((a, b) => SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot)));
  return out;
})();
const REGION_NAME = { grass: '草原', forest: '森林', any: '武器' };
const monLines = mk => {
  const list = DROPS_BY_MON[mk] || [], line = r => list.filter(x => x.region === r).map(x => x.name).join('、');
  return ['grass', 'forest', 'any'].filter(r => line(r)).map(r => `${REGION_NAME[r]}：${line(r)}。`);
};
const MON_ORDER = ['coo', 'shroom', 'frog', 'wolf'];

/**
 * 頁面陣列。art＝插圖的鍵（art/manual-art.js 的 MANUAL_ART）；lines＝每一行是一句話（一頁不超過 6 句）。
 * @type {{ id: string, title: string, art: string, lines: string[] }[]}
 */
export const MANUAL_PAGES = [
  { id: 'from', title: '裝備從哪來', art: 'drop', lines: [
    '打贏魔物，有機會掉出一件裝備。',
    '輸了或逃走，就不會掉。',
    '主線任務做完，也會送你裝備。',
    '掉到的裝備會放進背包，到背包就能看。'] },
  ...MON_ORDER.map(mk => ({ id: 'mon_' + mk, title: `${MONSTERS[mk].name}會掉什麼`, art: 'mon:' + mk,
    lines: [...monLines(mk), '想要哪一件，就去打牠。'] })),
  { id: 'chance', title: '怎麼比較容易掉', art: 'stars', lines: [
    '每次打贏，不一定都會掉，平均大約打 3 場會掉 1 件。',
    '這隻魔物沒掉，下一次就會比較容易掉。',
    '掉了以後，又從頭開始算。',
    '打的魔物星星越多，越容易掉到好顏色的裝備。'] },
  { id: 'colors', title: '顏色就是品質', art: 'colors', lines: [
    '裝備有灰、綠、藍、紫、橙五種顏色。',
    '顏色越後面越好，數字也越大。',
    '品質越高，裝備的框會發出越亮的光。',
    '金色是特別的裝備，打魔物掉不到。'] },
  { id: 'level', title: '裝備的等級', art: 'region', lines: [
    '打贏之後，結算畫面會寫出掉到的裝備是第幾級（Lv）。',
    '在不同的地方打倒魔物，掉出來的等級不一樣。',
    '迷霧森林的裝備，比新芽草原的等級高。',
    '同一個地方，星星越多，等級也越高。',
    '武器的等級越高，攻擊力就越大。'] },
  { id: 'compare', title: '數字怎麼看', art: 'compare', lines: [
    '在背包，把滑鼠移到裝備上，就會跳出完整的說明。',
    '說明會拿它跟你身上同一格的裝備比。',
    '紅色的 ▲ 是比身上的好，綠色的 ▼ 是比身上的差。',
    '紅升綠降，記住就不會看錯。',
    '覺得比較好，點一下就能穿上。'] },
  { id: 'slots', title: '五個部位管什麼', art: 'slots', lines: [
    '武器：打對的字，傷害會變多。',
    '頭盔：生命變多，比較不容易倒下。',
    '盔甲：魔物打到你，受的傷變少。',
    '護手：舉盾的時間變長。',
    '護腳：紅線提早出現，有時間準備。',
    '頭盔、盔甲、護手、護腳，只對會攻擊你的魔物才有用。'] },
  { id: 'forge', title: '到鐵匠鋪強化', art: 'forge', lines: [
    '鐵匠鋪的「強化」，可以讓裝備的數字變大。',
    '要用字元和材料。魔物掉的裝備，要用那隻魔物的材料。',
    '強化到 +5 的那一步，要用比較稀有的材料。',
    '第一把武器和布做的裝備，用任何材料都可以。',
    '材料不夠時，「強化石」可以代替一部分；+5 那一步不行。'] },
  { id: 'salvage', title: '不要的就分解', art: 'salvage', lines: [
    '鐵匠鋪的「分解」，可以把不要的裝備換成字元和材料。',
    '魔物掉的裝備，會換回掉牠的那隻魔物的材料，可以拿去強化。',
    '沒有掉落魔物的裝備（像布做的），只換得到字元。',
    '顏色越好換越多；綠色以上還多送一顆低一階的強化石。',
    '身上穿著的、第一把武器，不能分解。',
    '分解了就拿不回來，先想清楚。'] },
  { id: 'full', title: '背包滿了怎麼辦', art: 'full', lines: [
    '背包能放的裝備是有限的。',
    '快滿的時候，結算和背包會提醒你去分解。',
    '滿了以後，新掉的裝備就放不進去。',
    '結算畫面上會寫「背包滿了」。',
    '打之前，先到鐵匠鋪把不要的分解掉，留一點空位。'] },
  { id: 'tips', title: '小技巧', art: 'tips', lines: [
    '想要哪一套，就多去打那隻魔物。',
    '主線任務會送裝備，不用靠運氣。',
    '一直沒掉也不要氣餒，越沒掉越容易掉。',
    '手快的同學可以多打幾場；慢慢來的同學，沒掉的次數多了，也會越來越容易掉到。'] }
];

/* 手冊的頁面鍵；測試與畫面用 */
export const MANUAL_ART_KEYS = [...new Set(MANUAL_PAGES.map(p => p.art))];
