/* 冒險者圖鑑：魔物、區域、村莊建築三個區塊。
   為什麼放一起：三者互相指來指去（區域列魔物、魔物列出沒的區域、建築有獵人等級門檻），一起寫才能共用「哪些算開放」。
   魔物招式用 core/combat/monsters.js 的 attacksFor（實際戰鬥用的那份），不直接讀 MONSTERS[].attacks，免得圖鑑和戰鬥不一致。 */
import { MONSTERS } from '../data/monsters.js';
import { REGIONS, ZONE_STAR_MAX } from '../data/regions.js';
import { VILLAGE } from '../data/village.js';
import { attacksFor, regionLv } from '../core/combat/monsters.js';
import { lootOn } from '../core/gear/formula.js';
import { dropList } from '../core/gear/drop-list.js';
import { dropIcons, dropItems } from './drop-icons.js';
import { card, ELEM_NAME, esc, grid, hidden, isOpen, lockedCard, matName, mysteryCard, pxArt, section, table } from './wiki-ui.js';

/* 招式代號 → 學生看得懂的名字（代號本身是戰鬥程式用的；怎麼閃在新手指南講） */
const ATTACK_NAME = { single: '單線攻擊', pair: '夾擊', sweep: '橫掃', fake: '假動作', slam: '重壓' };
const ATTACK_DODGE = { single: '換到沒紅色的線', pair: '站到沒紅色的那條', sweep: '紅線一條接一條，連續換線', fake: '紅線會騙人，看清楚再動', slam: '整排藍色，按 Alt 舉盾' };
/* 掉落物清單（圖案畫最高品質，小字寫品質範圍）。裝備只列「那一區現在開放」的；沒有就不放那一列 */
const REGION_LABEL = { grass: '草原的裝備', forest: '森林的裝備' };
function dropRows(mk) {
  const l = dropList(mk), html = items => dropIcons(dropItems({ mats: [], gear: [], ...items })).outerHTML;
  const rows = [['掉落材料', l.mats.length ? html({ mats: l.mats }) : '—']];
  if (!lootOn()) return rows;
  const open = r => !r || (REGIONS[r] && isOpen(REGIONS[r].wip));
  for (const r of ['grass', 'forest', null]) {
    const g = l.gear.filter(x => x.region === r && open(r));
    if (g.length) rows.push([r ? REGION_LABEL[r] : '武器', html({ gear: g })]);
  }
  rows.push(['圖案說明', '圖案畫的是「最高品質」的樣子，小字是這個東西會出現的品質。']);
  return rows;
}
const regionsOf = mk => Object.entries(REGIONS).filter(([, r]) => isOpen(r.wip) && (r.mons || []).includes(mk)).map(([, r]) => r.name);

export function monstersSection() {
  const root = section('魔物', '打字就能打倒牠們。招式不同，要用的閃避、舉盾也不一樣。');
  const cards = Object.entries(MONSTERS).map(([mk, m]) => {
    if (hidden(m.wip)) return mysteryCard(() => pxArt('monster', mk, 6, '👾'));
    if (!isOpen(m.wip)) return lockedCard(m.name);
    const atk = [...new Set(Array.from({ length: ZONE_STAR_MAX }, (_, i) => attacksFor(mk, i + 1)).flat())];
    const names = (list, f) => list.map(f).join('、');
    const rare = lootOn() ? '' : names(m.rare || [], d => esc(matName(d[0])));   // 掉裝備開了之後，圖紙不再掉
    return card({
      uid: `mon:${mk}`, name: m.name, art: () => pxArt('monster', mk, 6, '👾'),
      rows: [
        ...(lootOn() ? [] : [['怕', ELEM_NAME[m.fear] || '—'], ['不怕', ELEM_NAME[m.resist] || '—']]),
        ['招式', atk.length ? table(['招式', '怎麼躲'], atk.map(a => [esc(ATTACK_NAME[a] || a), esc(ATTACK_DODGE[a] || '')])) : '不會攻擊'],
        ['出沒', regionsOf(mk).map(esc).join('、') || '—'],
        ...dropRows(mk),
        rare ? ['稀有圖紙', rare] : null
      ]
    });
  });
  root.appendChild(grid(cards));
  return root;
}

export function regionsSection() {
  const root = section('區域', '在委託板選區域出發。要先打贏前一個區域，才能去下一個。');
  root.appendChild(grid(Object.entries(REGIONS).map(([rk, r]) => {
    if (!isOpen(r.wip)) return lockedCard(r.name);
    const art = () => pxArt('region', rk, 1, r.icon);
    return card({
      uid: `region:${rk}`, name: `${r.icon} ${r.name}`, art,
      rows: [
        ['魔物等級', `Lv ${regionLv(rk, 1)}～${regionLv(rk, ZONE_STAR_MAX)}`],
        ['魔物', (r.mons || []).map(k => MONSTERS[k] && hidden(MONSTERS[k].wip) ? '？？？' : esc(MONSTERS[k] ? MONSTERS[k].name : k)).join('、') || '—'],
        ['要先通過', r.needs ? esc(REGIONS[r.needs].name) : '不用']
      ]
    });
  })));
  return root;
}

export function buildingsSection() {
  const root = section('村莊建築', '村莊裡的建築，獵人等級到了才會開門。');
  root.appendChild(grid(VILLAGE.buildings.map(b => {
    if (!isOpen(b.wip)) return lockedCard(b.name);
    return card({
      uid: `bld:${b.id}`, name: b.name, art: () => pxArt('building', b.kind, 4, '🏠'),
      rows: [['功能', esc(b.text)], ['開門', b.lv ? `獵人等級 ${b.lv}` : '一開始就能進']]
    });
  })));
  return root;
}
