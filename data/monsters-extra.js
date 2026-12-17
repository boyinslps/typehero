/* batch-1 C 新增魔物（暫代 wip，說明見 data/monsters.js 合併處）。 */
export const MONSTERS_EXTRA = {
/* ── batch-1 C 新增（暫代）：名稱／圖標暫代，圖用 art/monsters.js 既有像素圖；wip:true＝還沒開放，
   委託板不出現（core/board/quests.js 跳過），老師確認數值與名稱後拿掉 wip 才上場。
   region 是預定區域；施工中區域（coast 等）還沒有 mons，等區域開放時再掛上。 ── */
cat: { name: '影爪貓（暫代）', elem: 'dark', ask: 'word', fear: 'light', resist: 'dark', lean: '偏閃避', region: 'grass', wip: true,
  sp: '動作很快，喜歡突然跳出來嚇人。（暫代）', spKey: 'quick', hpMul: 0.9,
  attacks: [{ name: '影爪', type: 'dodge', mul: 0.8 }, { name: '撲擊', type: 'dodge', mul: 0.9 }],
  drops: [['cat_fur', '影貓毛（暫代）', 'gray', 2, 4], ['cat_claw', '影爪（暫代）', 'green', 1, 2]], rare: [] },
qilin: { name: '森光麒麟（暫代）', elem: 'light', ask: 'word', fear: 'dark', resist: 'light', lean: '一半一半', region: 'forest', wip: true,
  sp: '身上的光會讓題目變亮，也更難看清楚。（暫代）', spKey: 'none', hpMul: 1.1,
  attacks: [{ name: '光蹄', type: 'dodge', mul: 1 }, { name: '森光波', type: 'defend', mul: 0.9 }],
  drops: [['qilin_scale', '麒麟鱗（暫代）', 'green', 2, 3], ['qilin_horn', '光角碎片（暫代）', 'blue', 1, 2]], rare: [] },
crab: { name: '機械蟹（暫代）', elem: 'fire', ask: 'word', fear: 'water', resist: 'fire', lean: '偏防禦', region: 'coast', wip: true,
  sp: '會長出盾牌，要連續答對才打得破。（暫代）', spKey: 'none', hpMul: 1.2,
  attacks: [{ name: '鐵鉗夾', type: 'defend', mul: 1 }, { name: '蒸氣噴射', type: 'dodge', mul: 0.9, status: 'burn' }],
  drops: [['crab_shell', '機械蟹殼（暫代）', 'green', 2, 3], ['crab_gear', '蟹齒輪（暫代）', 'blue', 1, 2]], rare: [] },
octo: { name: '海盜章魚（暫代）', elem: 'water', ask: 'word', fear: 'wood', resist: 'fire', lean: '一半一半', region: 'coast', wip: true,
  sp: '八隻手一起來，一次出兩個短題目。（暫代）', spKey: 'none', hpMul: 1.05,
  attacks: [{ name: '觸手拍', type: 'dodge', mul: 0.9 }, { name: '墨水噴', type: 'defend', mul: 0.8, status: 'ice' }],
  drops: [['octo_ink', '章魚墨（暫代）', 'green', 2, 3], ['octo_sucker', '吸盤（暫代）', 'blue', 1, 2]], rare: [] },
lava: { name: '熔岩龜（暫代）', elem: 'fire', ask: 'word', fear: 'water', resist: 'wood', lean: '偏防禦', region: 'volcano', wip: true,
  sp: '殼關起來的時候，要全部打對才打得進去。（暫代）', spKey: 'none', hpMul: 1.3,
  attacks: [{ name: '熔岩噴', type: 'defend', mul: 1.1, status: 'burn' }, { name: '重壓', type: 'defend', mul: 1 }],
  drops: [['lava_shell', '熔岩殼（暫代）', 'green', 2, 3], ['lava_core', '熔岩核（暫代）', 'blue', 1, 2]], rare: [] },
crane: { name: '雪羽鶴（暫代）', elem: 'water', ask: 'word', fear: 'fire', resist: 'water', lean: '偏閃避', region: 'snow', wip: true,
  sp: '翅膀扇出的雪會遮住題目。（暫代）', spKey: 'bubble', hpMul: 1,
  attacks: [{ name: '雪羽扇', type: 'defend', mul: 0.9, status: 'ice' }, { name: '尖喙啄', type: 'dodge', mul: 0.9 }],
  drops: [['crane_feather', '雪羽（暫代）', 'green', 2, 3], ['crane_down', '雪絨（暫代）', 'blue', 1, 2]], rare: [] },
dragon: { name: '天空龍（暫代）', elem: 'light', ask: 'word', fear: 'dark', resist: 'light', lean: '很偏閃避', region: 'sky', wip: true,
  sp: '飛得很高，攻擊來得又快又急。（暫代）', spKey: 'rage', hpMul: 1.4,
  attacks: [{ name: '俯衝', type: 'dodge', mul: 1.1 }, { name: '龍息', type: 'defend', mul: 1, status: 'burn' }, { name: '尾掃', type: 'dodge', mul: 0.9 }],
  drops: [['dragon_scale', '龍鱗（暫代）', 'blue', 2, 3], ['dragon_horn', '龍角（暫代）', 'blue', 1, 2]], rare: [] },
ink: { name: '墨鱗龍（暫代）', elem: 'dark', ask: 'word', fear: 'light', resist: 'dark', lean: '一半一半', region: 'abyss', wip: true,
  sp: '會噴墨水，墨水會蓋住一半的題目。（暫代）', spKey: 'spore', hpMul: 1.25,
  attacks: [{ name: '墨浪', type: 'defend', mul: 1, status: 'poison' }, { name: '鱗刃', type: 'dodge', mul: 1 }],
  drops: [['ink_scale', '墨鱗（暫代）', 'blue', 2, 3], ['ink_pearl', '墨珠（暫代）', 'blue', 1, 2]], rare: [] }
};
