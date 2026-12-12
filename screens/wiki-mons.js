/* 冒險者圖鑑：魔物、區域、村莊建築三個區塊。
   為什麼放一起：三者互相指來指去（區域列魔物、魔物列出沒的區域、建築有獵人等級門檻），一起寫才能共用「哪些算開放」。
   魔物招式用 core/combat/monsters.js 的 attacksFor（實際戰鬥用的那份），不直接讀 MONSTERS[].attacks，免得圖鑑和戰鬥不一致。 */
import { MONSTERS } from '../data/monsters.js';
import { REGIONS, ZONE_STAR_MAX } from '../data/regions.js';
import { VILLAGE } from '../data/village.js';
import { attacksFor, regionLv } from '../core/combat/monsters.js';
import { MAT_INFO } from '../data/mats.js'; import { lootOn } from '../core/gear/formula.js';
import { card, ELEM_NAME, esc, grid, isOpen, lockedCard, matName, pxArt, rarHex, rarName, section, table } from './wiki-ui.js';

/* 招式代號 → 學生看得懂的名字（代號本身是戰鬥程式用的；怎麼閃在新手指南講） */
const ATTACK_NAME = { single: '單線攻擊', pair: '夾擊', sweep: '橫掃', fake: '假動作', slam: '重壓' };
const ATTACK_DODGE = { single: '換到沒紅色的線', pair: '站到沒紅色的那條', sweep: '紅線一條接一條，連續換線', fake: '紅線會騙人，看清楚再動', slam: '整排藍色，按 Alt 舉盾' };
const elemName = e => (ELEM_NAME[e] || e) + (e === 'none' ? '' : '屬性');
const regionsOf = mk => Object.entries(REGIONS).filter(([, r]) => isOpen(r.wip) && (r.mons || []).includes(mk)).map(([, r]) => r.name);

export function monstersSection() {
  const root = section('魔物', '打字就能打倒牠們。招式不同，要用的閃避、舉盾也不一樣。');
  const cards = Object.entries(MONSTERS).map(([mk, m]) => {
    if (!isOpen(m.wip)) return lockedCard(m.name);
    const atk = [...new Set(Array.from({ length: ZONE_STAR_MAX }, (_, i) => attacksFor(mk, i + 1)).flat())];
    const names = (list, f) => list.map(f).join('、');
    const rare = names(m.rare || [], d => esc(matName(d[0])));
    return card({
      uid: `mon:${mk}`, name: m.name, art: () => pxArt('monster', mk, 6, '👾'),
      rows: [
        ['屬性', esc(elemName(m.elem))], ...(lootOn() ? [] : [['怕', ELEM_NAME[m.fear] || '—'], ['不怕', ELEM_NAME[m.resist] || '—']]),
        ['生命', `×${m.hpMul}`], ['招式', atk.length ? table(['招式', '怎麼躲'], atk.map(a => [esc(ATTACK_NAME[a] || a), esc(ATTACK_DODGE[a] || '')])) : '不會攻擊'],
        ['出沒', regionsOf(mk).map(esc).join('、') || '—'], ['掉落', (m.drops || []).length ? table(['材料', '數量', '稀有度'], m.drops.map(d => { const c = MAT_INFO[d[0]] ? MAT_INFO[d[0]][1] : 'gray'; return [esc(d[1]), `${d[3]}～${d[4]}`, `<b style="color:${rarHex(c)}">${rarName(c)}</b>`]; })) : '—'],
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
        ['魔物', (r.mons || []).map(k => esc(MONSTERS[k] ? MONSTERS[k].name : k)).join('、') || '—'],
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
