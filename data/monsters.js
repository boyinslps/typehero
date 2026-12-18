/* 魔物資料表：屬性、招式、掉落（drops／rare 是材料與圖紙的來源，MAT_INFO 由它導出）、招式倍率、攻擊表（V2）。
   spKeyOf／statusOf／attacksFor 等函式在 nw-data.js。 */
import { MONSTERS_EXTRA } from './monsters-extra.js'; export const ELEM = { wood: '🌿', water: '💧', fire: '🔥', light: '☀', dark: '🌙', none: '—' };
export const STATUS = { burn: '🔥 燃燒', poison: '☠ 中毒', ice: '❄ 寒冰' };

export const MONSTERS = {
  coo: {
    name: '咕咕鳥', elem: 'wood', ask: 'word', fear: 'fire', resist: 'water', lean: '偏閃避',
    sp: '啄得很快，但每下都不太痛。', spKey: 'quick', hpMul: 0.85,
    attacks: [
      { name: '衝刺啄', type: 'dodge', mul: 0.7 },
      { name: '拍翅狂風', type: 'defend', mul: 0.7 }
    ],
    drops: [['coo_feather', '咕咕羽毛', 'gray', 2, 4], ['coo_down', '柔軟絨毛', 'green', 1, 2]],
    rare: [['bp_coo_hat', '📜 咕咕帽圖紙', 'green'], ['bp_coo_gloves', '📜 羽毛護手圖紙', 'green']]
  },
  frog: {
    name: '泡泡蛙', elem: 'water', ask: 'word', fear: 'wood', resist: 'fire', lean: '偏防禦',
    sp: '會吐泡泡，泡泡會遮住字旁邊的注音小字。', spKey: 'bubble', hpMul: 1,
    attacks: [
      { name: '泡泡雨', type: 'defend', mul: 0.9, status: 'ice' },
      { name: '舌頭彈', type: 'dodge', mul: 0.9 }
    ],
    drops: [['frog_slime', '泡泡黏液', 'gray', 2, 4], ['frog_skin', '濕潤蛙皮', 'green', 1, 2]],
    rare: [['bp_frog_boots', '📜 泡泡靴圖紙', 'green'], ['bp_frog_vest', '📜 蛙皮背心圖紙', 'green']]
  },
  shroom: {
    name: '跳跳菇', elem: 'wood', ask: 'word', fear: 'fire', resist: 'water', lean: '一半一半',
    sp: '會灑孢子，題目的字會變得很小。', spKey: 'spore', hpMul: 1,
    attacks: [
      { name: '跳起來壓', type: 'dodge', mul: 1 },
      { name: '孢子雲', type: 'defend', mul: 0.8, status: 'poison' }
    ],
    drops: [['shroom_cap', '蘑菇傘', 'gray', 2, 4], ['shroom_spore', '閃亮孢子', 'green', 1, 2]],
    rare: [['bp_shroom_cap', '📜 蘑菇帽圖紙', 'green']]
  },
  wolf: {
    name: '炎牙狼', elem: 'fire', ask: 'word', fear: 'water', resist: 'wood', lean: '很偏閃避',
    sp: '生氣以後，攻擊會變成兩倍快！', spKey: 'rage', hpMul: 1.15,
    attacks: [
      { name: '飛撲', type: 'dodge', mul: 1.1, status: 'burn' },
      { name: '連咬', type: 'dodge', mul: 0.9 },
      { name: '火焰衝擊', type: 'defend', mul: 0.9 }
    ],
    drops: [['wolf_fur', '狼毛', 'green', 2, 3], ['wolf_fang', '炎牙', 'blue', 1, 2]],
    rare: [['bp_flame_dagger', '📜 炎牙刀圖紙', 'blue'], ['bp_wolf_mail', '📜 炎狼皮甲圖紙', 'blue']]
  }, ...MONSTERS_EXTRA };

/* 舊 export 保留（R6：不刪舊 export，舊 newworld.js 可能還在 import）；測試魔物的名稱後綴已拿掉，這張表不再有作用 */
export const TEST_TAGS = { coo: '閃避測試', frog: '防禦測試', shroom: '攻擊測試' };
/* 魔物招式倍率另乘多少（乘在 atk.mul 上，在 monDmg 的最低 4 點「之前」：SPEC-BALANCE-V2 §1.3。
   v2.2 的 ×0.5：森林狼 Lv10～22 每下 7～14 點，一樣碰不到下限，先乘後乘結果只差四捨五入；放在 monDmg 之前，被打到至少 4 點的保證才不會被打折） */
export const ATTACK_DMG = { wolf: 0.5 };
/* V2 的攻擊表（§1.3）：咕咕鳥不變；泡泡蛙重壓＋舌頭彈（單線）；炎牙狼全開。
   V2 沒開時用 ATTACKS_OPEN（內容相同，只是不分星級） */
export const ATTACKS_V2 = {
  coo: ['single', 'pair'], frog: ['slam', 'single'], shroom: ['single', 'slam'],
  wolf: ['single', 'pair', 'sweep', 'fake', 'slam'], cat: ['single', 'pair'], qilin: ['single', 'slam'], crab: ['slam', 'single'], octo: ['pair', 'single'],
  lava: ['slam', 'sweep'], crane: ['single', 'pair'], dragon: ['single', 'pair', 'sweep'], ink: ['slam', 'pair'] };
/* 每隻魔物從第幾星開始攻擊；沒寫＝★1 就會（老師 2026-12-03：跳跳菇 ★1 也要攻擊，現在四隻都從 ★1 出招） */
export const ATTACK_FROM = {};
