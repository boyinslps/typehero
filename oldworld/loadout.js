/* 武器與品質的選擇、武器詳細。 */
import { LS } from '../svc/paths.js';
import { selectWeapon, startBattle } from './battleui.js';
import { TALENTS, TALENT_TREES } from './combat.js';
import { ico, hydrateIcons } from './icons.js';
import { QUALITIES, WEAPON_ORDER } from './profile.js';
import { startPunctDrill } from './punct.js';
import { S } from './state.js';
import { WEAPONS } from './tuning.js';
import { replayTutorial } from './tutorial.js';
import { $, escHtml, show } from './ui.js';

/* ══════════════ 營地：裝備選擇 ══════════════
   武器與品質在出發前就決定，進戰場後鎖定不能換。 */
export const LOADOUT = { weapon: 'staff', quality: 'normal', wanted: 'normal' };

export function loadSavedLoadout() {
  try {
    const v = JSON.parse(localStorage.getItem(LS.loadout) || '{}');
    if (WEAPONS[v.weapon]) LOADOUT.weapon = v.weapon;
    if (QUALITIES[v.quality]) LOADOUT.quality = LOADOUT.wanted = v.quality;
  } catch (e) { /* 沒存過就用預設 */ }
}
export function saveLoadout() {
  try { localStorage.setItem(LS.loadout, JSON.stringify(LOADOUT)); } catch (e) {}
}

export function buildWeaponRack() {
  const rack = $('lobby-weapon-rack');
  rack.innerHTML = '';
  WEAPON_ORDER.forEach(k => {
    const w = WEAPONS[k];
    const el = document.createElement('button');
    el.className = 'weapon wcol';
    el.dataset.w = k;
    /* 卡片只留圖示＋名字＋一行短介紹，長說明搬進 ⓘ 的彈窗。
       這樣一排塞得下五六把，以後加新武器不用再重排版面。 */
    el.innerHTML =
      '<span class="w-info" data-info="' + k + '" title="看詳細">i</span>' +
      '<span class="weapon-ico" style="color:' + w.raw + '">' + ico(w.icon, 22) + '</span>' +
      '<span class="weapon-txt">' +
        '<span class="weapon-name">' + w.name + '</span>' +
        '<span class="weapon-sub block">' + w.blurb + '</span>' +
      '</span>';
    el.addEventListener('click', e => {
      // 點 ⓘ 是看詳細，點卡片其他地方才是選武器
      if (e.target.closest('.w-info')) { e.stopPropagation(); openWeaponInfo(k); return; }
      selectWeapon(k);
    });
    rack.appendChild(el);
  });
}

/* 武器詳細：卡片縮小之後，招式說明、數值特性都收在這裡 */

function openWeaponInfo(k) {
  const w = WEAPONS[k];
  if (!w) return;
  S._wmKey = k;
  const sp = w.special || {};
  $('wm-body').innerHTML = `
    <div class="flex items-center gap-3 mb-3">
      <span class="weapon-ico" style="color:${w.raw};width:46px;height:46px">${ico(w.icon, 27)}</span>
      <div>
        <div class="text-2xl font-black" style="color:${w.raw}">${escHtml(w.name)}</div>
        <div class="text-sm" style="color:var(--dim)">${escHtml(w.blurb)}</div>
      </div>
    </div>
    <p class="text-base mb-3" style="line-height:1.7">${escHtml(w.long || '')}</p>
    <div class="panel-flat p-3 mb-3">
      <div class="label mb-1">數值特性</div>
      <p class="text-sm" style="color:var(--dim);line-height:1.65">${escHtml(w.detail || '')}</p>
    </div>
    ${sp.name ? `<div class="panel-flat p-3" style="border-color:var(--gold)">
      <div class="label mb-1" style="color:var(--gold)">特殊攻擊・${escHtml(sp.name)}
        <span style="color:var(--dim2)">（${escHtml(sp.hint || '')}）</span></div>
      <p class="text-sm" style="color:var(--dim);line-height:1.65">${escHtml(sp.desc || '')}</p>
    </div>` : ''}
    ${talentSummaryFor(k)}`;
  show('weapon-modal', true);
}
/* 順便告訴學生這把武器的天賦點了幾個——天賦只在對應武器身上生效，
   放在這裡最容易讓他發現「我點的是匕首，可是我一直用法杖」。 */
function talentSummaryFor(k) {
  const owned = (S.MY_HIST && S.MY_HIST.talents) || {};
  const list = Object.keys(owned).filter(id => owned[id] && TALENTS[id] && TALENTS[id].tree === k);
  const meta = TALENT_TREES[k];
  if (!meta) return '';
  if (!list.length) {
    return `<p class="text-xs mt-3" style="color:var(--dim2)">
      這把武器的天賦（${escHtml(meta.name)}）還沒點任何一個。</p>`;
  }
  return `<div class="mt-3">
    <div class="label mb-1">你在這把武器上點的天賦（${list.length} 個）</div>
    <div class="flex flex-wrap gap-1.5">${list.map(id => {
      const t = TALENTS[id];
      return `<span class="mon-chip" style="border:1px solid ${meta.color};color:${meta.color};background:rgba(0,0,0,.3)">${
        t.big ? '★' : ''}${escHtml(t.name)}</span>`;
    }).join('')}</div>
  </div>`;
}

/* ══════════════════════════════════════════════════════════════
   營地第三區「選擇戰場」：乾淨的大按鈕，不放小字說明。
   個人挑戰是主要出口（金色），另外兩個是訓練，樣式一致。
   ══════════════════════════════════════════════════════════════ */
export function buildBattleRack() {
  const host = $('lobby-battle');
  if (!host) return;
  const items = [
    { id: 'practice', icon: 'target',   name: '個人挑戰',     primary: true },
    { id: 'tutorial', icon: 'school',   name: '新手教學' },
    { id: 'punct',    icon: 'keyboard', name: '標點符號挑戰' }
  ];
  host.innerHTML = items.map(it => `
    <button class="battle-btn${it.primary ? ' primary' : ''}" data-battle="${it.id}">
      <span class="bb-ico ico-slot" data-ico="${it.icon}" data-ico-size="26"></span>
      <span>${it.name}</span>
    </button>`).join('');
  hydrateIcons(host);
  [...host.querySelectorAll('[data-battle]')].forEach(b =>
    b.addEventListener('click', () => {
      const k = b.dataset.battle;
      if (k === 'practice') startBattle(true);
      else if (k === 'tutorial') replayTutorial();
      else startPunctDrill();
    }));
}
