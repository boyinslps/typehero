/* 打擊特效：傷害數字、斬擊、倒下、特殊攻擊橫幅。 */
import { fireConfetti } from '../svc/lazy.js';
import { FX, WEAPONS } from './tuning.js';

/* ── 動畫特效 ───────────────────────────────────────── */
/* 傷害數字的水平落點刻意偏右（48～78%），不是正中央。
   左下角的第一人稱武器是固定 left:34px + 本身寬度，在比較窄的視窗下
   會佔掉舞台左半邊一大塊；傷害數字如果還落在舊的 38～62% 範圍，
   在窄螢幕上會直接疊在武器圖上面，看不清楚打了多少。偏右一點
   還是在「打中怪物」的視覺範圍內，但明顯讓開武器的地盤。 */
export function popDamage(amount, kind, note, bonus = 0) {
  const stage = document.getElementById('stage') || document.getElementById('monster-slot');
  const left = 48 + Math.random() * 30;
  const el = document.createElement('div');
  el.className = `dmg-pop ${kind === 'crit' ? 'crit' : kind === 'combo' ? 'combo-dmg'
                          : kind === 'blocked' ? 'blocked-dmg' : 'normal-dmg'}`;
  el.style.left = left + '%';
  el.style.top = '26%';
  el.style.fontSize = kind === 'crit' ? '46px' : kind === 'combo' ? '38px' : '32px';
  el.innerHTML = (kind === 'blocked' ? '擋下' : `-${amount.toLocaleString()}`) +
    (note ? `<div style="font-size:13px;opacity:.9;margin-top:2px">${note}</div>` : '');
  stage.appendChild(el);
  setTimeout(() => el.remove(), 1950);

  /* 連擊多打出來的「追加傷害」，主傷害數字下方另外跳一個較小的金字 */
  if (bonus > 0) {
    const bEl = document.createElement('div');
    bEl.className = 'dmg-pop-bonus';
    bEl.style.left = left + '%';
    bEl.style.top = '38%';
    bEl.textContent = `追加 +${bonus.toLocaleString()}`;
    stage.appendChild(bEl);
    setTimeout(() => bEl.remove(), 2100);
  }
}

/* 攻擊特效：ASCII，每把武器 3 組輪流播放；同時讓第一人稱武器做出動作 */
let _fxTurn = { staff: 0, bow: 0, dagger: 0 };

export function playSlash(weaponKey, isSpecial = false) {
  const stage = document.getElementById('stage') || document.getElementById('monster-slot');
  const set = FX[weaponKey] || [];
  if (set.length) {
    const v = _fxTurn[weaponKey] % set.length;
    _fxTurn[weaponKey]++;
    const el = document.createElement('pre');
    el.className = 'fx ' + (weaponKey === 'dagger' ? 'fx-cut' : 'fx-shoot')
                 + (isSpecial ? ' fx-special' : '');
    if (isSpecial) el.style.fontSize = '22px';
    el.style.color = WEAPONS[weaponKey].raw;
    el.textContent = set[v];

    stage.appendChild(el);
    setTimeout(() => el.remove(), 1000);
  }

  // 第一人稱武器動作
  const vm = document.getElementById('viewmodel');
  if (vm) {
    const cls = 'vm-' + weaponKey;
    vm.classList.remove('vm-staff', 'vm-bow', 'vm-dagger');
    void vm.offsetWidth;                       // 重新觸發動畫
    vm.classList.add(cls);
    setTimeout(() => vm.classList.remove(cls), 600);
  }

  const art = document.getElementById('monster-art');
  art.classList.remove('mon-idle');
  art.classList.add('mon-hit');
  setTimeout(() => { art.classList.remove('mon-hit'); art.classList.add('mon-idle'); }, 440);
  const stg = document.getElementById('stage');
  if (stg) { stg.classList.add('shake'); setTimeout(() => stg.classList.remove('shake'), 520); }
}

export function playDeath(cb) {
  const art = document.getElementById('monster-art');
  art.classList.remove('mon-idle', 'mon-hit');
  art.classList.add('mon-die');
  fireConfetti({ particleCount: 90, spread: 70, origin: { y: .45 },
             colors: ['#f5c451', '#ff8a3d', '#ffffff'] });
  setTimeout(() => { art.classList.remove('mon-die'); art.classList.add('mon-idle'); cb && cb(); }, 1200);
}

/* 特殊攻擊的浮現淡出字：詠唱成功／一箭穿心／連環斬 */
export function showSpecialBanner(text, hit) {
  const el = document.getElementById('special-banner');
  if (!el) return;
  el.textContent = text;
  el.className = '';
  void el.offsetWidth;                       // 重新觸發動畫
  el.className = hit ? 'sb-hit' : 'sb-miss';
  if (hit)
    fireConfetti({ particleCount: 46, spread: 58, origin: { y: .42 },
               colors: ['#f5c451', '#ffb340', '#ffffff'] });
}
