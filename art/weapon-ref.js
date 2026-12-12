// 武器外型參考庫：先查「這種武器有哪些真實樣子」，歸到遊戲的 4 個武器類別，畫新武器時從這裡抽一個還沒用過的樣子，再用 drawBlade 之類的函式畫。
// 資料來源與說明見 docs/research/WEAPON-REF.md。這裡只放「畫法需要的參數」，不放遊戲數值。
import { put } from './core.js';

/* 遊戲類別（數值與玩法不變）→ 真實樣子清單。kind 是 data/weapons.js 的 base：staff／bow／dagger／crossbow */
export const WEAPON_REF = {
  dagger: [   // 雙刀（刀類）：樣式差在刀身曲度、寬度、護手
    { id: 'dirk', name: '匕首', len: 14, w: 1, shape: 'straight', curve: 0, guard: 'bar', note: '短而直、兩面開刃，最基本' },
    { id: 'leaf', name: '短劍（葉形）', len: 17, w: 2, shape: 'leaf', curve: 0, guard: 'bar', note: '刀身中間最寬、兩頭尖，像一片葉子' },
    { id: 'falchion', name: '彎刀', len: 19, w: 2, shape: 'belly', curve: 4, guard: 'bar', note: '單刃、刀尖往前彎、越靠近刀尖越寬（像獠牙）' },
    { id: 'kris', name: '蛇形刃', len: 18, w: 1, shape: 'straight', curve: 0, wave: 1.1, guard: 'bar', note: '刀身像波浪或火焰，左右彎曲（東南亞 kris）' },
    { id: 'katana', name: '太刀', len: 23, w: 1, shape: 'straight', curve: 2, guard: 'disc', note: '長、細、微彎、圓護手' },
    { id: 'kukri', name: '廓爾喀彎刀', len: 14, w: 3, shape: 'belly', curve: 3, guard: 'none', note: '短、刀腹很寬、往前彎（廓爾喀 kukri）' },
    { id: 'rapier', name: '細劍', len: 23, w: 1, shape: 'straight', curve: 0, guard: 'cup', note: '很長很細的直刺劍、杯狀護手' }
  ],
  bow: [      // 長弓（弓類）
    { id: 'long', name: '長弓', note: '很高、弓臂是圓弧的 D 形，握把在正中' },
    { id: 'short', name: '短弓', note: '短、弓身彎度大，適合小身材' },
    { id: 'recurve', name: '反曲弓', note: '弓臂兩端往外翹，像「M」形' },
    { id: 'composite', name: '複合角弓', note: '短而粗，用角與筋做，常有骨白色' },
    { id: 'flat', name: '平弓', note: '弓臂寬而扁，直直的' }
  ],
  crossbow: [ // 連弩（弩類）
    { id: 'hand', name: '手弩', note: '單手拿，弩臂短，小巧' },
    { id: 'repeat', name: '連發弩', note: '上方有箭匣，可以連續發射（遊戲的連弩就是這種）' },
    { id: 'twin', name: '雙管弩', note: '寬寬的弩身，兩條箭槽各放一支箭' },
    { id: 'arbalest', name: '重弩', note: '大型、鋼製弩臂、很重' }
  ],
  staff: [    // 法杖（杖類）
    { id: 'staff', name: '長杖', note: '比人高，頂端有寶珠或造型' },
    { id: 'wand', name: '短杖', note: '很短、單手，細' },
    { id: 'scepter', name: '權杖', note: '中長、頂端像小錘頭或皇冠' },
    { id: 'orb', name: '法球杖', note: '頂端被爪子或環抓著一顆大球' }
  ]
};

/* 已分配（誰用了哪個樣子）：畫新武器前先看這裡，抽「還沒被同類別用過」的 */
export const ASSIGNED = {
  dagger: { starter: 'dirk', coo: 'leaf', frog: 'kris', wolf: 'falchion' },
  bow: { starter: 'long', coo: 'short', frog: 'recurve', wolf: 'composite' },
  crossbow: { starter: 'repeat', shroom: 'hand', frog: 'twin', wolf: 'arbalest' },
  staff: { starter: 'staff', shroom: 'scepter', frog: 'wand', wolf: 'orb' }
};

/* 畫一把單刃／雙刃刀（28×28 圖上）：從握柄 (hx,hy) 往 (tx,ty) 方向畫。
   c：{ edge 刀刃色, body 刀身色, spine 刀背色, guard 護手色, hilt 握柄色, pommel 柄頭色 } */
export function drawBlade(s, ref, hx, hy, tx, ty, c) {
  const dx = tx - hx, dy = ty - hy, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, px = -uy, py = ux;
  const len = ref.len, gl = 5, steps = Math.ceil(len * 2);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, d = gl + t * len;
    const off = (ref.curve || 0) * t * t + (ref.wave ? Math.sin(t * len * ref.wave) * 1.1 : 0);
    let w = ref.w;
    if (ref.shape === 'leaf') w = ref.w * Math.sin(Math.PI * Math.min(1, t * 1.05 + .05)) + .3;
    else if (ref.shape === 'belly') w = ref.w * (.5 + .9 * t) * (t > .92 ? .4 : 1);
    else w = ref.w * (1 - t * t * .6);
    const cx = hx + ux * d + px * off, cy = hy + uy * d + py * off;
    for (let o = -Math.round(w); o <= Math.round(w); o++) put(s, cx + px * o, cy + py * o, o < 0 ? c.edge : o > 0 ? c.spine : c.body);
    put(s, cx, cy, c.body);
  }
  for (let t = 0; t < gl - .5; t += .5) put(s, hx + ux * t, hy + uy * t, c.hilt);
  const gw = ref.guard === 'none' ? 0 : ref.guard === 'disc' ? 2 : ref.guard === 'cup' ? 3 : 3;
  for (let o = -gw; o <= gw; o += .5) put(s, hx + ux * (gl - .2) + px * o, hy + uy * (gl - .2) + py * o, c.guard);
  put(s, hx - ux * .8, hy - uy * .8, c.pommel || c.guard);
}
