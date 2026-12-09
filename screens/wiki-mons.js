/* 冒險者圖鑑：魔物、區域、村莊建築三個區塊。
   為什麼放一起：三者互相指來指去（區域列魔物、魔物列出沒的區域、建築有獵人等級門檻），一起寫才能共用「哪些算開放」。
   魔物招式用 core/combat/monsters.js 的 attacksFor（實際戰鬥用的那份），不直接讀 MONSTERS[].attacks，免得圖鑑和戰鬥不一致。 */
import { MONSTERS } from '../data/monsters.js';
import { REGIONS, ZONE_STAR_MAX } from '../data/regions.js';
import { VILLAGE } from '../data/village.js';
import { uidOf } from '../data/items.js';
import { attacksFor, monSp, regionLv } from '../core/combat/monsters.js';
import { card, ELEM_NAME, esc, grid, isOpen, lockedCard, matName, pxArt, section } from './wiki-ui.js';

/* 招式代號 → 學生看得懂的說明（代號本身是戰鬥程式用的） */
const ATTACK_TEXT = {
  single: '單線攻擊：一條線變紅，換線躲開',
  pair: '夾擊：兩條線變紅，站到沒紅色的那條',
  sweep: '橫掃：紅線一條接一條，要連續換線',
  fake: '假動作：紅線會騙人，看清楚再動',
  slam: '重壓：整排變藍色，按 Alt 舉盾'
};
const elemName = e => (ELEM_NAME[e] || e) + (e === 'none' ? '' : '屬性');
const regionsOf = mk => Object.entries(REGIONS).filter(([, r]) => isOpen(r.wip) && (r.mons || []).includes(mk)).map(([, r]) => r.name);

export function monstersSection() {
  const root = section('魔物', '打字就能打倒牠們。招式不同，要用的閃避、舉盾也不一樣。');
  const cards = Object.entries(MONSTERS).map(([mk, m]) => {
    if (!isOpen(m.wip)) return lockedCard(m.name);
    const atk = [...new Set(Array.from({ length: ZONE_STAR_MAX }, (_, i) => attacksFor(mk, i + 1)).flat())];
    const drops = (m.drops || []).map(d => `${esc(d[1])}（${esc(uidOf('mat', d[0]))}）${d[3]}～${d[4]} 個`);
    const rare = (m.rare || []).map(d => `${esc(matName(d[0]))}（${esc(uidOf('bp', d[0]))}）`);
    const lines = [
      `<b>屬性</b> ${elemName(m.elem)}　<b>怕</b> ${ELEM_NAME[m.fear] || '—'}　<b>不怕</b> ${ELEM_NAME[m.resist] || '—'}`,
      `<b>特殊能力</b> ${esc(monSp(mk))}`,
      `<b>生命</b> 一般魔物的 ×${m.hpMul}　<b>偏向</b> ${esc(m.lean || '—')}`,
      `<b>招式</b>${atk.length ? '<ul class="wk-src">' + atk.map(a => `<li>${esc(ATTACK_TEXT[a] || a)}</li>`).join('') + '</ul>' : ' 不會攻擊'}`,
      `<b>出沒</b> ${regionsOf(mk).map(esc).join('、') || '—'}`
    ];
    lines.push(`<b>掉落</b><ul class="wk-src">${drops.map(d => `<li>${d}</li>`).join('')}${rare.map(d => `<li>有機會掉落（很少見）：${d}</li>`).join('')}</ul>`);
    return card({ uid: `mon:${mk}`, name: m.name, art: pxArt('monster', mk, 4, '👾'), lines });
  });
  root.appendChild(grid(cards));
  return root;
}

export function regionsSection() {
  const root = section('區域', '在委託板選區域出發。要先打贏前一個區域，才能去下一個。');
  root.appendChild(grid(Object.entries(REGIONS).map(([rk, r]) => {
    if (!isOpen(r.wip)) return lockedCard(r.name);
    const art = pxArt('region', rk, 1, r.icon); art.style.cssText = 'max-width:150px;max-height:110px';
    const lines = [
      `<b>魔物等級</b> Lv ${regionLv(rk, 1)}～${regionLv(rk, ZONE_STAR_MAX)}（★1～★${ZONE_STAR_MAX}）`,
      `<b>魔物</b> ${(r.mons || []).map(k => esc(MONSTERS[k] ? MONSTERS[k].name : k)).join('、') || '—'}`,
      `<b>要先通過</b> ${r.needs ? esc(REGIONS[r.needs].name) : '不用，一開始就能去'}`
    ];
    if (r.note) lines.push(esc(r.note));
    return card({ uid: `region:${rk}`, name: `${r.icon} ${r.name}`, art, lines });
  })));
  return root;
}

export function buildingsSection() {
  const root = section('村莊建築', '村莊裡的建築，獵人等級到了才會開門。');
  root.appendChild(grid(VILLAGE.buildings.map(b => {
    if (!isOpen(b.wip)) return lockedCard(b.name);
    const lines = [esc(b.text), b.lv ? `<b>獵人等級 ${b.lv} 開放</b>` : '<b>一開始就能進去</b>'];
    return card({ uid: `bld:${b.id}`, name: b.name, art: pxArt('building', b.kind, 2, '🏠'), lines });
  })));
  return root;
}
