/* 星圖台（第 5 段，GDD §19）的星星表。先做好資料與純函式（core/progress/starmap.js），還沒接戰鬥、還沒開放。
   為什麼獨立一檔：星圖是新功能，跟其他表沒有共用的列；放這裡，開放前怎麼調都不會動到已上線的資料。
   形狀：正中間一顆起點，往六個方向各一條「打法」：力量、狀態、閃避、寶藏、防禦、專注（GDD §19.3）。
   每條 7 顆（小、小、大、小、小、大、小），其中 4 條最外面多一顆皇冠星（有好處也有代價）。總共 1＋42＋4＝47 顆。
   每顆花 1 顆星（HR 每升一級拿 1 顆，nw.stars）；隨時免費重置。
   eff 的數字是「起點」，還沒用 tools/nw-sim 驗過，接戰鬥前要先模擬（見 docs/SPEC-STARMAP.md）。 */

/* 六個區塊：方向（度，0＝正上方、順時針）、名字、圖示（照 GDD §19.3 的位置） */
export const STAR_ZONES = {
  power: { name: '力量', icon: '⚔', deg: 0 },
  status: { name: '狀態', icon: '🧪', deg: 60 },
  dodge: { name: '閃避', icon: '💨', deg: 120 },
  loot: { name: '寶藏', icon: '💰', deg: 180 },
  guard: { name: '防禦', icon: '🛡', deg: 240 },
  focus: { name: '專注', icon: '🎯', deg: 300 }
};

/* 一條路上的 7 顆：[名字, 說明（大字一句話）, 效果]；k＝'s' 小星、'b' 大星。說明用國小生看得懂的話，括號才放數字 */
const PATHS = {
  power: [
    ['s', '力氣變大', '打魔物稍微痛一點（傷害 +3%）', { dmgPct: 3 }],
    ['s', '力氣變大', '打魔物稍微痛一點（傷害 +3%）', { dmgPct: 3 }],
    ['b', '重擊', '連擊的時候更痛（連擊加成 ×1.5）', { comboMul: 1.5 }],
    ['s', '力氣變大', '打魔物稍微痛一點（傷害 +3%）', { dmgPct: 3 }],
    ['s', '力氣變大', '打魔物稍微痛一點（傷害 +3%）', { dmgPct: 3 }],
    ['b', '破壞王', '魔物生氣以後，你打牠更痛（+10%）', { angryDmgPct: 10 }],
    ['s', '力氣變大', '打魔物稍微痛一點（傷害 +3%）', { dmgPct: 3 }]
  ],
  status: [
    ['s', '狀態變久', '魔物中的狀態多 1 秒', { statusSec: 1 }],
    ['s', '狀態變痛', '燃燒和中毒更痛（+10%）', { statusDmgPct: 10 }],
    ['b', '狀態專家', '魔物中了狀態，你打牠更痛（+15%）', { vsStatusPct: 15 }],
    ['s', '狀態變久', '魔物中的狀態多 1 秒', { statusSec: 1 }],
    ['s', '狀態變痛', '燃燒和中毒更痛（+10%）', { statusDmgPct: 10 }],
    ['b', '雙重狀態', '魔物同時中兩種狀態，你打牠更痛（+30%）', { vsTwoStatusPct: 30 }],
    ['s', '狀態變久', '魔物中的狀態多 1 秒', { statusSec: 1 }]
  ],
  dodge: [
    ['s', '躲完反打', '躲開攻擊後，下一題更痛（+10%）', { dodgeNextPct: 10 }],
    ['s', '躲完喘口氣', '躲開攻擊後，時間多 1 秒', { dodgeSec: 1 }],
    ['b', '殘影', '躲開以後，下一次換線更好躲（有效時間 ×2）', { afterImage: 1 }],
    ['s', '躲完連擊', '躲開攻擊後，連擊 +2', { dodgeCombo: 2 }],
    ['s', '躲完反打', '躲開攻擊後，下一題更痛（+10%）', { dodgeNextPct: 10 }],
    ['b', '借力', '躲開攻擊時，武器的特殊條多一點（+15%）', { dodgeGaugePct: 15 }],
    ['s', '躲完喘口氣', '躲開攻擊後，時間多 1 秒', { dodgeSec: 1 }]
  ],
  loot: [
    ['s', '撿到字元', '打贏拿到的字元多一點（+5%）', { coinPct: 5 }],
    ['s', '撿到字元', '打贏拿到的字元多一點（+5%）', { coinPct: 5 }],
    ['b', '尋寶眼', '多掉一些材料的機會（+15%）', { matChancePct: 15 }],
    ['s', '撿到字元', '打贏拿到的字元多一點（+5%）', { coinPct: 5 }],
    ['s', '撿到字元', '打贏拿到的字元多一點（+5%）', { coinPct: 5 }],
    ['b', '獵人直覺', '打贏拿到的獵人經驗多一點（+10%）', { expPct: 10 }],
    ['s', '撿到字元', '打贏拿到的字元多一點（+5%）', { coinPct: 5 }]
  ],
  guard: [
    ['s', '擋住回血', '擋下攻擊後，生命回 5', { guardHeal: 5 }],
    ['s', '盾變久', '舉盾的時間多 0.3 秒', { shieldSec: 0.3 }],
    ['b', '反彈', '擋下攻擊時，把一半的傷害還給魔物', { reflectPct: 50 }],
    ['s', '擋住回血', '擋下攻擊後，生命回 5', { guardHeal: 5 }],
    ['s', '盾變久', '舉盾的時間多 0.3 秒', { shieldSec: 0.3 }],
    ['b', '不動如山', '擋下攻擊後 5 秒內，被打到只痛一半', { steady: 1 }],
    ['s', '擋住回血', '擋下攻擊後，生命回 5', { guardHeal: 5 }]
  ],
  focus: [
    ['s', '專心', '連擊加成多一點（+1%）', { comboPct: 1 }],
    ['s', '很準', '正確率 95% 以上，傷害 +3%', { accDmgPct: 3 }],
    ['b', '沉穩', '整題全對的時候更痛（+10%）', { perfectPct: 10 }],
    ['s', '專心', '連擊加成多一點（+1%）', { comboPct: 1 }],
    ['s', '很準', '正確率 95% 以上，傷害 +3%', { accDmgPct: 3 }],
    ['b', '指令熟練', '反擊、衝啊、守護這些指令多 1 秒可以打', { cmdSec: 1 }],
    ['s', '專心', '連擊加成多一點（+1%）', { comboPct: 1 }]
  ]
};

/* 皇冠星：接在那條路最外面；點之前要跳確認，說清楚代價（GDD §19.3） */
const CROWNS = {
  guard: ['銅牆鐵壁', '「舉盾」也能完全擋下要換線躲的攻擊', '不能換線閃避了', { crown: 'wall', noDodge: 1 }],
  dodge: ['風之子', '「換線」也能完全躲開整排的重壓', '不能舉盾了', { crown: 'wind', noGuard: 1 }],
  power: ['全力一擊', '所有傷害 +40%', '每打錯一題，時間少 3 秒', { crown: 'all', dmgPct: 40, wrongSec: 3 }],
  loot: ['寶物獵人', '材料拿兩倍', '魔物的血多 25%', { crown: 'loot', matMul: 2, monHpPct: 25 }]
};

/* 位置：0～100 的方格，起點在 (50, 50)，一顆一顆往外排（畫面骨架 screens/starmap.js 用） */
const at = (deg, r) => { const a = deg * Math.PI / 180; return [Math.round((50 + r * Math.sin(a)) * 10) / 10, Math.round((50 - r * Math.cos(a)) * 10) / 10]; };
const R0 = 8, STEP = 5;   // 第一顆離起點遠一點（起點比較大），皇冠星停在半徑 43，外圈留給區塊名字

/** 全部的星星：{ id, zone, k: 'c'|'s'|'b'|'crown', name, text, cost?, need, at, eff } —— need＝跟哪一顆連著（亮了才能點這顆） */
export const STARS = (() => {
  const out = [{ id: 'c', zone: '', k: 'c', name: '起點', text: '星圖的起點，一開始就亮著', need: '', at: [50, 50], eff: {} }];
  for (const [z, rows] of Object.entries(PATHS)) {
    const deg = STAR_ZONES[z].deg;
    rows.forEach(([k, name, text, eff], i) => out.push({ id: `${z}${i + 1}`, zone: z, k, name, text, need: i ? `${z}${i}` : 'c', at: at(deg, R0 + STEP * i), eff }));
    const cr = CROWNS[z];
    if (cr) out.push({ id: `${z}C`, zone: z, k: 'crown', name: cr[0], text: cr[1], cost: cr[2], need: `${z}${rows.length}`, at: at(deg, R0 + STEP * rows.length), eff: cr[3] });
  }
  return out;
})();

/* 不能同時點的皇冠星（銅牆鐵壁不能閃避、風之子不能舉盾，兩顆一起就什麼都不能做） */
export const CROWN_CLASH = [['guardC', 'dodgeC']];
/* 拿這種武器時，這顆皇冠星沒有用（變灰）：拳套不能防禦、大劍不能閃避（GDD §19.3） */
export const CROWN_DEAD = { guardC: ['fist'], dodgeC: ['great'] };
