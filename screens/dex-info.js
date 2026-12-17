/* 背包魔物圖鑑的資料頁（batch-2 F）：打倒 1／10／50 次各開一層（階級判斷在 core/progress/dex.js）。
   資料全部現讀資料表（招式、掉落、出沒），加新魔物不用改這裡；還沒開的層只寫「再打倒幾次會開」，
   不先劇透內容，孩子才有動力繼續打同一隻。 */
import { MONSTERS, ELEM } from '../data/monsters.js';
import { REGIONS } from '../data/regions.js';
import { attacksFor, monSp } from '../core/combat/monsters.js';
import { dropList, rangeText } from '../core/gear/drop-list.js';
import { dexTier, dexNext } from '../core/progress/dex.js';
import { lootOn } from '../core/gear/formula.js';

const ATTACK_NAME = { single: '單線攻擊', pair: '夾擊', sweep: '橫掃', fake: '假動作', slam: '重壓' };
const ATTACK_DODGE = { single: '換到沒紅色的線', pair: '站到沒紅色的那條', sweep: '紅線一條接一條，連續換線', fake: '紅線會騙人，看清楚再動', slam: '整排藍色，按 Alt 舉盾' };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const row = (k, v) => `<div class="text-sm mt-1"><span style="color:#aab0d8">${k}：</span>${v}</div>`;

/**
 * @param {string} mk 魔物鍵
 * @param {number} count 打倒次數（nw.dex[mk]）
 * @returns {string} 資料頁 HTML（沒打倒過回空字串，呼叫端不該開）
 */
export function dexInfoHtml(mk, count) {
  const m = MONSTERS[mk], tier = dexTier(count);
  if (!m || !tier) return '';
  const next = dexNext(count);
  const regions = Object.values(REGIONS).filter(r => (r.mons || []).includes(mk)).map(r => r.name);
  let html = `<div class="px-panel in mt-2" data-dexinfo data-dex-tier="${tier}"><b>${esc(m.name)}</b>　${ELEM[m.elem] || ''}` +
    `<span class="px-chip" style="color:#ffd98a">${'★'.repeat(tier)}${'☆'.repeat(3 - tier)} 資料 ${tier}／3</span>`;
  /* 第 1 層（打倒 1 次）：名字、屬性、特性、怕什麼 */
  if (!lootOn()) html += row('怕／不怕', `${ELEM[m.fear] || '—'} 怕　${ELEM[m.resist] || '—'} 不怕`);
  html += row('牠的本事', esc(monSp(mk)));
  if (tier >= 2) {
    /* 第 2 層（打倒 10 次）：招式怎麼躲、出沒、掉什麼材料 */
    const atk = [...new Set([1, 2, 3, 4, 5].flatMap(star => attacksFor(mk, star)))];
    html += row('招式', atk.length ? atk.map(a => `${esc(ATTACK_NAME[a] || a)}（${esc(ATTACK_DODGE[a] || '')}）`).join('、') : '不會攻擊，專心打字就好');
    html += row('出沒', regions.length ? esc(regions.join('、')) : '還沒開放的地方');
    const mats = dropList(mk).mats;
    html += row('會掉的材料', mats.length ? mats.map(x => `${esc(x.name)} ${x.min}～${x.max} 個`).join('、') : '—');
  }
  if (tier >= 3) {
    /* 第 3 層（打倒 50 次）：完整資料——打法偏向、血量感覺、裝備掉落與稀有圖紙 */
    const d = dropList(mk);
    html += row('打法', esc(m.lean || '躲和擋差不多一樣多'));
    html += row('血量', m.hpMul < 1 ? '比較少，打起來快' : m.hpMul > 1 ? '比較多，要有耐心' : '普普通通');
    if (d.gear.length) html += row('會掉的裝備', d.gear.map(g => `${esc(g.name)}（${esc(rangeText(g.lo, g.hi))}）`).join('、'));
    if ((m.rare || []).length && !lootOn()) html += row('稀有圖紙', m.rare.map(r => esc(r[1])).join('、'));
    html += row('博士的話', `你已經打倒牠 ${Math.floor(count)} 次了，牠看到你都要先想一想。`);
  }
  if (next) html += `<p class="text-xs mt-2" style="color:#aab0d8">🔒 再打倒 ${next.left} 次（共 ${next.need} 次），會開下一層資料。</p>`;
  return html + '</div>';
}
