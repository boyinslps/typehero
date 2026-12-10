/* 武器資料表：初心武器、老師送的武器、打造才有的武器，以及還沒開放的武器預告。weaponInfo／weaponBase 在 nw-data.js。 */
import { BLUE_WEAPONS } from './gear-blue.js';
export const STARTERS = {
  staff: { name: '學徒木杖', kind: '法杖', fam: '熟悉的', desc: '每答 5 題會「詠唱」一次：把一長串標點很多的咒語全部打對，傷害變 3 倍！' },
  bow: { name: '獵人短弓', kind: '長弓', fam: '熟悉的', desc: '答對會集滿力量條，滿了就變神射手：連打 3 題，傷害變 2 倍。' },
  dagger: { name: '鐵製小刀', kind: '雙刀', fam: '熟悉的', desc: '每答 5 題砍一次「連環斬」，一串詞語打得越快越痛。' },
  crossbow: { name: '木弩', kind: '連弩', fam: '新的', desc: '答對一個字就裝一支箭。輸入框空著時按 Enter，把箭一口氣射出去！' }
};
export const GIFT_WEAPONS = {
  testblade: { name: '測試者之刃', kind: '黑刃', fam: '測試者限定', base: 'dagger', dmgMul: 1.12, chantEvery: 4, dark: true,
    desc: '黑色粒子環繞的雙刀，只送給幫忙測試的人。打中的傷害多 12%，連環斬每 4 題就能砍一次（一般雙刀是 5 題）。' }
};

/* 打造才有的特殊武器（跟 GIFT_WEAPONS 一樣有 name／kind／base／desc；weaponInfo、weaponBase 兩邊都查） */
export const EXTRA_WEAPONS = {
  flame_dagger: { name: '炎牙刀', kind: '火焰雙刀', fam: '打造的', base: 'dagger', elem: 'fire',
    desc: '刀身燒著橘紅色的火。用法跟一般雙刀一樣，打「怕火」的魔物傷害變多、打「不怕火」的變少。' },
  ...BLUE_WEAPONS
};
export const LOCKED_WEAPONS = [
  ['book', '元素書', 6], ['shield', '劍盾', 2], ['fist', '拳套', 2], ['great', '大劍', 5], ['bell', '召喚鈴', 5]
];
