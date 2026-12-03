/* 戰鬥畫面：品質選擇、爆擊條、注音鍵盤、視角，以及開一場戰鬥。 */
import { nextQuestion, tick } from './battle.js';
import { drawMonster, updateStats } from './battledraw.js';
import { applyTalents } from './combat.js';
import { freshGame, paintExpBar } from './game.js';
import { ico } from './icons.js';
import { LOADOUT, saveLoadout } from './loadout.js';
import { myTierKey } from './monsters.js';
import { QUALITY_ORDER, QUALITIES, qualityUnlocked, qualityLockHint, topUnlockedQuality } from './profile.js';
import { committedInput, splitZhuyin } from './questions.js';
import { CFG, ME, S } from './state.js';
import { WEAPONS, BALANCE, VIEWMODEL } from './tuning.js';
import { $, toast, setTxt, show } from './ui.js';

export function buildQualityRack() {
  const rack = $('lobby-quality-rack');
  rack.innerHTML = '';
  QUALITY_ORDER.forEach(k => {
    const q = QUALITIES[k];
    const el = document.createElement('button');
    el.className = 'qbtn';
    el.dataset.q = k;
    el.style.color = q.color;
    el.innerHTML = `<span class="qbtn-name">${q.name}</span>` +
                   `<span class="qbtn-lock">${ico('lock', 13)}<span class="qbtn-need"></span></span>`;
    el.addEventListener('click', () => selectQuality(k));
    rack.appendChild(el);
  });
}

export function selectWeapon(k) {
  LOADOUT.weapon = k; saveLoadout(); paintLoadout();
}
function selectQuality(k) {
  if (!qualityUnlocked(k)) { toast(`${QUALITIES[k].name}還沒解鎖　${qualityLockHint(k)}`, 3200); return; }
  LOADOUT.quality = LOADOUT.wanted = k; saveLoadout(); paintLoadout();
}

export function paintLoadout() {
  /* 解鎖狀態會變：剛登入時還沒撈到紀錄，打完一場也可能多開一階。
     學生挑過的那一階記在 wanted，一解鎖就自動幫他選回去；
     還鎖著就先退到最高可用的，但不覆蓋他的偏好。 */
  if (LOADOUT.wanted !== LOADOUT.quality && qualityUnlocked(LOADOUT.wanted))
    LOADOUT.quality = LOADOUT.wanted;
  if (!qualityUnlocked(LOADOUT.quality)) LOADOUT.quality = topUnlockedQuality();
  const w = WEAPONS[LOADOUT.weapon], q = QUALITIES[LOADOUT.quality];
  const rack = $('lobby-weapon-rack');
  if (rack) [...rack.children].forEach(el => el.classList.toggle('sel', el.dataset.w === LOADOUT.weapon));

  const qr = $('lobby-quality-rack');
  if (qr) [...qr.children].forEach(el => {
    const k = el.dataset.q, open = qualityUnlocked(k);
    el.classList.toggle('sel', k === LOADOUT.quality);
    el.classList.toggle('locked', !open);
    const need = el.querySelector('.qbtn-need');
    if (need) need.textContent = open ? '' : ('LV ' + BALANCE.unlockLevel[k]);
    el.title = open ? QUALITIES[k].desc : qualityLockHint(k);
  });

  const desc = $('lobby-quality-desc');
  if (desc) {
    const nx = QUALITY_ORDER.find(k => !qualityUnlocked(k));
    desc.innerHTML = q.desc + (nx
      ? `<br><span style="color:var(--gold)">下一階「${QUALITIES[nx].name}」：${qualityLockHint(nx)}</span>`
      : '<br><span style="color:var(--gr)">四階全部解鎖了，隨你挑。</span>');
  }
}

/* 弓箭專屬的爆擊條 */
export function paintGauge() {
  const wrap = $('gauge-wrap'), bar = $('gauge-fill'), txt = $('gauge-text');
  if (!wrap) return;
  const isBow = LOADOUT.weapon === 'bow';
  wrap.classList.toggle('hidden', !isBow);
  if (!isBow) return;
  const sharp = S.G && S.G.sharpLeft > 0;
  bar.style.width = (sharp ? 100 : Math.min(100, S.G ? S.G.gauge : 0)) + '%';
  wrap.classList.toggle('gauge-hot', sharp);
  txt.textContent = sharp ? `神射手　剩 ${S.G.sharpLeft} 箭` : '爆擊條';
}

/* 一般攻擊顯示武器＋品質；特殊攻擊改顯示招式名稱 */
export function paintSpecialState(isSpecial) {
  const w = WEAPONS[LOADOUT.weapon], q = QUALITIES[LOADOUT.quality];
  const wc = $('q-weapon-chip'), qc = $('q-quality-chip'), qt = $('q-text');
  const sharp = LOADOUT.weapon === 'bow' && S.G && S.G.sharpLeft > 0;
  const hot = isSpecial || sharp;

  if (hot) {
    wc.innerHTML = `${ico(w.icon, 20)}${w.special.name}`;
    qc.textContent = w.special.hint;
  } else {
    wc.innerHTML = `${ico(w.icon, 20)}${w.name}`;
    qc.textContent = q.name;
  }
  wc.className = 'chip' + (hot ? ' chip-hot' : '');
  qc.className = 'chip' + (hot ? ' chip-hot' : '');
  qt.classList.toggle('q-special', hot);
}

/* ══════════════════════════════════════════════════════════════
   注音鍵盤輔助
   標準大千鍵盤：37 個注音符號 + 4 個聲調，每個符號剛好一個鍵。
   只有「普通」品質會出現，把當下要打的那個字的注音鍵點亮。
   ══════════════════════════════════════════════════════════════ */
const ZHUYIN_KEYBOARD = [
  [['1','ㄅ'],['2','ㄉ'],['3','ˇ'],['4','ˋ'],['5','ㄓ'],['6','ˊ'],
   ['7','˙'],['8','ㄚ'],['9','ㄞ'],['0','ㄢ'],['-','ㄦ']],
  [['Q','ㄆ'],['W','ㄊ'],['E','ㄍ'],['R','ㄐ'],['T','ㄔ'],['Y','ㄗ'],
   ['U','ㄧ'],['I','ㄛ'],['O','ㄟ'],['P','ㄣ']],
  [['A','ㄇ'],['S','ㄋ'],['D','ㄎ'],['F','ㄑ'],['G','ㄕ'],['H','ㄘ'],
   ['J','ㄨ'],['K','ㄜ'],['L','ㄠ'],[';','ㄤ']],
  [['Z','ㄈ'],['X','ㄌ'],['C','ㄏ'],['V','ㄒ'],['B','ㄖ'],['N','ㄙ'],
   ['M','ㄩ'],[',','ㄝ'],['.','ㄡ'],['/','ㄥ']]
];

function buildZhuyinPad() {
  const host = $('zp-keys');
  if (!host || host.childElementCount) return;      // 只建一次
  ZHUYIN_KEYBOARD.forEach((row, ri) => {
    const r = document.createElement('div');
    r.className = 'zp-row';
    // 下面三排往右錯開一點，看起來才像真的鍵盤
    if (ri > 0) r.style.paddingLeft = (ri * 10) + 'px';
    row.forEach(([key, sym]) => {
      const k = document.createElement('div');
      k.className = 'zk';
      k.dataset.sym = sym;
      k.innerHTML = `<span class="zk-sym">${sym}</span><span class="zk-key">${key}</span>`;
      r.appendChild(k);
    });
    host.appendChild(r);
  });
}

/* 普通品質會多長出一整排注音鍵盤，把題目框、輸入框都往下擠。
   矮螢幕（尤其筆電）下扣掉鍵盤，舞台剩下的高度會不夠放怪物跟武器，
   所以鍵盤出現時題目框跟輸入框／攻擊鈕都跟著縮小一點，把空間讓出來。
   這幾個尺寸是行內 style 設的（不是 class），CSS 規則蓋不過，
   所以縮放也用行內 style 直接改，跟 fitInputFont() 是同一套做法。 */
function applyCompactBattleLayout(compact) {
  const q = $('q-text'), inp = $('type-input'), btn = $('btn-attack');
  if (q)   q.style.minHeight = compact ? '76px' : '104px';
  if (inp) inp.style.height  = compact ? '68px' : '88px';
  if (btn) btn.style.height  = compact ? '68px' : '88px';
}

/* 這一題現在該打哪個字、那個字要按哪幾個鍵 */
export function paintZhuyinPad() {
  const pad = $('zhuyin-pad');
  if (!pad) return;
  const on = !!(S.G && QUALITIES[S.G.quality] && QUALITIES[S.G.quality].beginner);
  pad.classList.toggle('hidden', !on);
  applyCompactBattleLayout(on);
  if (!on) return;
  buildZhuyinPad();

  const units = (S.G && S.G.units) || [];
  const typed = [...committedInput()];
  const done  = typed.length >= units.length;
  const u     = done ? null : units[typed.length];

  const want = new Set();
  if (u) {
    if (CFG.mode === 'hanzi') {
      const zy = splitZhuyin(u.zy);
      if (zy) {
        if (zy.light) want.add('˙');
        zy.syms.forEach(x => want.add(x));
        if (zy.tone) want.add(zy.tone);
      }
    } else if (!u.punct) {
      want.add(u.show);                      // 注音模式一次只按一個符號
    }
  }

  setTxt('zp-now-label', done ? '打完了' : '現在打');
  setTxt('zp-now-han',   done ? '✓' : (u ? u.show : '　'));
  setTxt('zp-now-zy',    done ? '按 Enter 送出'
                              : (u && CFG.mode === 'hanzi' ? (u.zy || '') : ''));
  [...pad.querySelectorAll('.zk')].forEach(k =>
    k.classList.toggle('lit', want.has(k.dataset.sym)));
}

/* 左下角的第一人稱武器（ASCII）*/
export function renderViewmodel() {
  const vm = $('viewmodel');
  if (!vm) return;
  const w = WEAPONS[LOADOUT.weapon];
  vm.textContent = VIEWMODEL[LOADOUT.weapon] || '';
  fitViewmodel();
}

/* 讓整把武器完整顯示：#vm-wrap 貼著舞台下緣、靠左（見 CSS），
   矮螢幕下武器的原始高度可能比舞台還高，超過的部分會被 overflow:hidden
   切掉頂端，所以每次開戰、換武器、改視窗大小都要重新量一次實際渲染
   高度，算出「完整武器高度」佔舞台高度的比例，超過上限
   （VM_MAX_STAGE_FRAC）就用 scale() 縮小。transform-origin 是 50% 100%
   （見 CSS），縮放會從底部往上收，貼地的握把位置不會跟著跑掉，
   跑掉的是頂端縮小的幅度。
   這個縮放套在 #vm-wrap（外層），揮砍動畫（.vm-staff/.vm-bow/.vm-dagger）
   套在 #viewmodel（內層），兩層互不干擾，動畫照樣疊加在縮放結果上面。 */
const VM_MAX_STAGE_FRAC = 0.62;   // 武器最高只能佔舞台高度的 62%

export function fitViewmodel() {
  const vm = $('viewmodel'), wrap = $('vm-wrap'), stage = $('stage');
  if (!vm || !wrap || !stage) return;

  const apply = () => {
    wrap.style.transform = 'none';                // 先歸零縮放，量到的才是原始尺寸
    const v = vm.getBoundingClientRect(), st = stage.getBoundingClientRect();
    if (!v.height) return;
    const maxH = st.height * VM_MAX_STAGE_FRAC;
    const scale = v.height > maxH ? maxH / v.height : 1;
    wrap.style.transform = scale < 1 ? `scale(${scale.toFixed(3)})` : 'none';
  };
  apply();
  requestAnimationFrame(apply);   // 保險：剛切畫面那一刻版面可能還沒完全定案，下一帧再修一次
}

/* ══════════════ 戰鬥 ══════════════
   opts.tier：這場走哪一條難度曲線（省略就用這位學生的層級，見 myTierKey()） */
export function startBattle(practice, opts = {}) {
  ME.practice = !!practice;
  S.G = freshGame({ tier: opts.tier || myTierKey() });
  S.G.startedAt = Date.now();
  S.BF = applyTalents(S.G.weapon);        // 這一場生效的數值＝BALANCE ＋ 這把武器的天賦
  S.G.gauge = S.BF.tal.gaugeStart || 0;   // 弓箭【蓄能上場】：開場爆擊條就有一截

  show('screen-lobby', false); show('screen-login', false);
  show('screen-result', false); show('screen-boss', false);
  show('app-header', false);                 // 遊戲中不需要標題列
  show('btn-verlog', false);
  show('btn-escape', true);
  show('screen-game', true);
  show('practice-flag', practice);
  show('talent-intro', false);               // 老師開戰時如果正在看天賦介紹，先收起來
  show('unlock-banner', false); show('levelup-banner', false); show('chainkill-banner', false);

  paintSpecialState(false);
  paintGauge();
  paintZhuyinPad();                // 先決定普通品質要不要長出鍵盤，
                                    // 擠壓題目框／輸入框的空間定案後，
  drawMonster();                   // fitMonsterArt() 才量得到舞台真正剩下的高度
  paintExpBar();
  renderViewmodel();
  updateStats();
  nextQuestion();                 // 開戰要先發第一題
  $('type-input').disabled = false;
  setTimeout(() => $('type-input').focus(), 150);

  clearInterval(S.G.timer);
  S.G.timer = setInterval(tick, 250);
  tick();
}
