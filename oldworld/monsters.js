/* 個人小怪、區域對照、怪物血量與詞綴。血量是算出來的（見 monsterHp），不是表格裡的 hp 欄位。 */
import { QUALITIES } from './profile.js';
import { CFG, S } from './state.js';
import { BALANCE } from './tuning.js';

/* ══════════════════════════════════════════════════════════════
   ASCII 美術資產：個人小怪、大 BOSS、武器、階級徽章、特效
   ══════════════════════════════════════════════════════════════ */

/* ══════════════════════════════════════════════════════════════
   個人小怪：學生自己打的，10 種造型。
   不再固定 10 隻跑一輪——依玩家「目前等級」對應的區域隨機抽（見下面 ZONES），
   血量也不是這裡的 hp 欄位，是由等級算出來的（見 monsterHp()，
   公式與理由在 docs/BALANCE.md §3）。這裡的 hp 欄位保留但已經不會被讀取，
   只是給還沒套 assets/manifest.json 外部美術時的欄位骨架。
   ══════════════════════════════════════════════════════════════ */
export const PERSONAL_MONSTERS = [
  { key:'slime', name:'史萊姆', hp:100, color:'#7dffb0', tag:'黏答答的果凍生物',
    art: String.raw`
         =====/__\====
     ====_____#_________\==
   =/\    =\__/===\_____#__\=
 =/_##_==   ========  ==\_##_\=
 /###/==  ===  ==  ===  ==\###\
=|##|=_= =___  ==  ___= =_=|##|=
 \###\====================/###/
 =\_##_\================/_##_/=
   =\###________________###/=
    =\####################/=
     =\____##########____/=
        ===\________/===
` },
  { key:'bat', name:'大蝙蝠', hp:130, color:'#b98cff', tag:'從洞穴深處竄出的夜行者',
    art: String.raw`
 =                   =      =
=/___\===           =|=    =|=           ===/___\=
 |####_______\===   /#\=  =/#\=  ===/_______####|
 |############______###____###______############|
 \###################___##___###################|
 =|##____###########|  =||=  |############___###/
 =\_/== =|###########________############| ==\_/=
  =     /##########___#|==|#___##########|     =
       =\_________/= =\____/= =\_________/=
       ====                            ====
` },
  { key:'goblin', name:'哥布林戰士', hp:168, color:'#8fd14f', tag:'成群結隊、手持鏽刀',
    art: String.raw`
==                        = ==
 =_\=    =/________\=    =/__
  =\__\=/___######___\=/__#|=
    \_#_|===|####|===|_#__#|
     =|#| |=|####|=|=|#|==||
      \_#_#_##__##_#_#_/ =||
       =\####|==|####/=  =||
        =|####__####|=   =||
       =/############\=  =||
       /##############\  =||
      =|##############|= =||
      /################\ =||
      |################| =||
     =\__####____####_____#|==
         |##|    |##|   \____=
         |##|    |##|
         \__/    \__/
` },
  { key:'skeleton', name:'骷髏騎士', hp:218, color:'#dfe6ff', tag:'不死的守墓者，鎧甲已鏽',
    art: String.raw`
      ====          =|=
  =/________\=      /#\
 /____####____\     |#|
/#|= =|##|= =\#\    |#|
\#|   |##|   =|/    |#|
=\#___#__#____/=    |#|
 =|=|=|==|=|=|=     |#|
  ====|__|====      |#|
  /___####___\      |#|
 =|##########|=     |#|
 /############\     |#|
 |############|   ==|#|==
=|############|= =_______=
__####____####__     =
  |##|=  =|##|
  |##|    |##|
  \__/    \__/
` },
  { key:'treant', name:'食人樹妖', hp:283, color:'#9ad36a', tag:'森林深處會走路的老樹',
    art: String.raw`
        ===/_____________\====
     =/____###__________##____\==
  ==/_####___/==========\___###__\==
 =/_####_/=                =\_####_\=
/_#####/                      \#####_\
\_____/                        \_____/
  ===       =/__________\=       ===
    _\==    /_/=\####/=\_\    ==/\=
    =|____  |=   |##|   =|  ____#/
     \##/= =|____####____|= =\##/
     =\/   /###________###\   \/=
      =    |##|==    ==|##|    =
           |###__\==/__###|=
          =|######__######|=
          __#####_____####__
          ==|###/=====|##|==
            |##|=    =|##|
            |##|=    =|##|
            \__/=    =\__/
` },
  { key:'frostwolf', name:'冰霜巨狼', hp:367, color:'#7fd8ff', tag:'呼氣就能結霜的雪原獵手',
    art: String.raw`
                                   =      ==
                                  /_\    =/\
                                 =|##_____##\
                                 /##___###__|=
                                /##|= =|#|  |\=
_=          ====/__________\====|###\==|#|==|#____==
=/\=   ==/______############____#####__###__#___/==
 \__==/__#################################__/=
  =  _################################___/==
     =\_############################_/=
        \###____####_##_####____###|
        =|#|  ==|##|=\/=|##|=== |##|
        =|#|    \##/    \##/    \##/
        =\_/    =\/=    =\/=    =\/=
` },
  { key:'beetle', name:'岩甲蟲', hp:476, color:'#c9a06a', tag:'外殼硬得像岩石',
    art: String.raw`
             =___==========___=
                =|==/__\==|=
                /|= |##| =|\=
==          =/__##__####__##__\=          ==
_____==  =/__########__########__\=  ==_____
=|===   =/##########|==|##########\=   ===|=
|==    =/############\=|###########\=     =|=
\_____=/#############|=|############\==____/
 ===   \#############|=|############/    ==
|===   =\############|=|###########/=   ===|=
\____== =\_##########|=|#########_/= ==____/
 ==       =\__#######|=|######__/=       ==
            ==\______/=\_____/==
                 ==========
` },
  { key:'scorpion', name:'沙漠毒蠍', hp:618, color:'#e8b44f', tag:'尾針上掛著風乾的毒液',
    art: String.raw`
                                          ==
                                    === =/__\         =
                                  =/____=\__/ =/\=  =|=
                               ====\__/=     =____=__/
                             =/___\  =         ==  ==
                             =\___/
  _==                          ==    ==/\===
 ====/\==       ==/____________\== =/___#___\=
=/_=_##____= =/___##############____|  =||  |\=
 |= =|###|===/#######################___##___/
=\____###__==\_####################________/=
    ==\_/==   =\_____########_____/=
                = ===|_____#/===
               /\    |=    |=
              /#|   /#_   /#_
              \_/   \/=   \/=
` },
  { key:'thunderhawk', name:'雷霆隼鷹', hp:800, color:'#ffe066', tag:'翅膀一振就是一道閃電',
    art: String.raw`
==                                                      ==
___\==                                              ==/__\
=|##____\==                                    ==/____###/
=|###________\==           ====           ==/________###|=
 \__/====|####___\===   =________=   ===/___####|====\__/
         |########___\=/\=  ||= =/\=/___########|
        =|############_##\==|#\==|#_############|=
        =|################__###__################_
        =\_______________########_______________/=
                        =|######|=
                        /########\=
                       =|########|=
                       /##########\
                      =|####__####|=
                      =\___/==\___/=
` },
  { key:'lavabeast', name:'熔岩巨獸', hp:1040, color:'#ff7a45', tag:'體內流著岩漿的遠古兇獸',
    art: String.raw`
       |=      |      =|      =|      |=      |
      =|\     /_\     //=     /|=    =|\     /_\
      /__\   =|=|=   =|=|    /##\    /__\   =|=|=
     =|==|  =/#_#_____#_#____####\===|==|   ===\_
       =/#___#####################___#_\==
   =/___##______#####______#####______##___\=
 =/_#####|= ==  \###|= == =|###/  == =|#####_\=
=/#######|  __= =|##| =__= |##|= =__  |#######\=
=|########\=====/####\====/####_\====/#########_
 \_########_____#_##______#_##__#____########_/
  =\__#######|=||=\|==\/=\/=\|==||=|######__/=
     =\_######_##\=|  =     =|__##_#####_/==
   =====|#########_#_________##########|=====
   /____################################____\=
  /##########################################\
 /############################################\
________________________________________________
` }
];

/* ══════════════════════════════════════════════════════════════
   怪物區域：不再是固定 10 隻跑一輪，改成依「玩家等級」抽對應區域的怪。
   每區跨 BALANCE.zoneWidth（5）級，區域最後一級遇到的是王級。
   LV26 以後進入「深淵」：往後每 zoneWidth 級一band，怪物從全部 10 隻裡隨機抽，
   名字冠上「深淵・」字首。詳見 docs/BALANCE.md §6。
   ══════════════════════════════════════════════════════════════ */
/* monsters 存的是 PERSONAL_MONSTERS 的 key（不是 name）——
   這樣老師在 assets/manifest.json 幫怪物改名字，區域對應也不會跟著壞掉。 */
const ZONES = [
  { name:'草原', lvFrom:1,  lvTo:5,  monsters:['slime','bat'] },
  { name:'洞穴', lvFrom:6,  lvTo:10, monsters:['goblin','treant'] },
  { name:'墓地', lvFrom:11, lvTo:15, monsters:['skeleton','beetle'] },
  { name:'雪原', lvFrom:16, lvTo:20, monsters:['frostwolf','scorpion'] },
  { name:'山巔', lvFrom:21, lvTo:25, monsters:['thunderhawk','lavabeast'] }
];

/* 依等級找區域；超過表列範圍就是「深淵」，往後每 zoneWidth 級算一個band
   （純粹用來畫進度條與判斷王級，怪物本身在深淵是全部隨機抽）。 */
export function zoneForLevel(lv) {
  for (const z of ZONES) if (lv >= z.lvFrom && lv <= z.lvTo) return z;
  const w = BALANCE.zoneWidth;
  const last = ZONES[ZONES.length - 1].lvTo;
  const bandFrom = last + 1 + Math.floor((lv - last - 1) / w) * w;
  return { name: '深淵', lvFrom: bandFrom, lvTo: bandFrom + w - 1, monsters: null, abyss: true };
}

/* ── 難度層級 ─────────────────────────────────────────
   tierOf()  把層級代號（'A'~'D'）換成參數物件，不認得就給預設層。
   tierFromWpm() 把量到的手速換成層級代號——新手教學結束時用一次，
   舊學生沒有 tier 欄位時也用 bestWpm 補一個，不用叫他們重打教學。
   ─────────────────────────────────────────────────── */
export function tierOf(key) {
  return BALANCE.tier[key] || BALANCE.tier[BALANCE.tierDefault];
}
export function tierFromWpm(wpm) {
  const c = BALANCE.tierCuts;
  if (!(wpm > 0)) return BALANCE.tierDefault;
  if (wpm >= c.D) return 'D';
  if (wpm >= c.C) return 'C';
  if (wpm >= c.B) return 'B';
  return 'A';
}
/* 這位學生現在該用哪一層：以雲端寫下的 tier 為準，
   沒有（舊紀錄）就用歷史最高手速回推一個，還是沒有就預設層。 */
export function myTierKey() {
  if (S.MY_HIST && BALANCE.tier[S.MY_HIST.tier]) return S.MY_HIST.tier;
  if (S.MY_HIST && S.MY_HIST.bestWpm > 0) return tierFromWpm(S.MY_HIST.bestWpm);
  return BALANCE.tierDefault;
}

/* CTK：打倒 LV 這一隻要幾個正確字。線性，而且每一層一條（docs/BALANCE.md §3） */
function ctkAt(lv, tierKey) {
  const t = tierOf(tierKey);
  return t.ctk0 + t.slope * (lv - 1);
}

/* 這一等級、這個品質的怪物血量（還沒套菁英／王級倍率） */
function monsterHp(lv, qualityKey, tierKey) {
  const h = BALANCE.hp, q = QUALITIES[qualityKey];
  const lenAdj = Math.pow(q.chars / 2, h.lenPow);
  const hp = q.mult * BALANCE.weaponRef * BALANCE.dmgScale * ctkAt(lv, tierKey) * lenAdj * CFG.difficulty;
  return Math.max(1, Math.round(hp));
}

/* 生一隻新怪：依目前等級找區域，隨機抽一隻該區的怪模板，
   區域最後一級是王級、每擊倒幾隻出一次菁英（王級優先）。 */
export function spawnMonster(state) {
  const zone = zoneForLevel(state.lv);
  const pool = zone.abyss ? PERSONAL_MONSTERS.map(m => m.key) : zone.monsters;
  const pickKey = pool[Math.floor(Math.random() * pool.length)];
  const tpl = PERSONAL_MONSTERS.find(m => m.key === pickKey) || PERSONAL_MONSTERS[0];
  const isLord  = state.lv === zone.lvTo;
  const isElite = !isLord && (state.kills + 1) % BALANCE.elite.every === 0;
  const kind = isLord ? 'lord' : isElite ? 'elite' : 'normal';
  const mult = isLord ? BALANCE.lord.hpMult : isElite ? BALANCE.elite.hpMult : 1;
  const hp = Math.max(1, Math.round(monsterHp(state.lv, state.quality, state.tier) * mult));
  const affixes = zone.abyss ? rollAffixes(zone) : [];
  return {
    baseName: (zone.abyss ? '深淵・' : '') + tpl.name,
    art: tpl.art, color: tpl.color, tag: tpl.tag,
    lv: state.lv, max: hp, hp, dead: false, kind, zoneName: zone.name,
    affixes,                              // 詞條代號陣列，非深淵一律空的
    hitsTaken: 0,                         // 「重甲」要知道這是第幾下
    deadline: 0                           // 「狂暴」的逃走時間，drawMonster 時才開始算
  };
}

/* 這一隻深淵怪掛哪幾條詞條。越深掛越多，但不會重複，也不超過 maxAt。 */
function rollAffixes(zone) {
  const A = BALANCE.affix;
  const last = ZONES[ZONES.length - 1].lvTo;
  const band = Math.floor((zone.lvFrom - last - 1) / BALANCE.zoneWidth);   // 第幾個深淵 band，從 0 起算
  const want = Math.min(A.maxAt, 1 + Math.floor(band / A.everyBand));
  const keys = Object.keys(A.list);
  const picked = [];
  while (picked.length < want && picked.length < keys.length) {
    const k = keys[Math.floor(Math.random() * keys.length)];
    if (!picked.includes(k)) picked.push(k);
  }
  return picked;
}
export const hasAffix = (mon, key) => !!(mon && mon.affixes && mon.affixes.includes(key));
