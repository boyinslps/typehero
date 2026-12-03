/* 戰鬥畫面的怪物與數值繪製、擊中、解鎖提示。 */
import { fireConfetti } from '../svc/lazy.js';
import { remainingSec } from './battle.js';
import { popDamage, playDeath } from './fx.js';
import { gainExp, showChainKill } from './game.js';
import { spawnMonster, hasAffix, zoneForLevel } from './monsters.js';
import { myBestLevel, QUALITY_ORDER, qualityUnlocked, QUALITIES } from './profile.js';
import { comboMultAt } from './questions.js';
import { ME, S } from './state.js';
import { BALANCE } from './tuning.js';
import { $, fmt, setTxt, show } from './ui.js';

/* ── 怪獸 ───────────────────────────────────────────── */
/* 等級無上限，不會有「清光」這回事：換成依等級抽區域出怪（見 spawnMonster）。 */
export function drawMonster() {
  // playDeath() 的死亡動畫是 900ms 後才回呼這裡；教學結束會把 G 設成 null，
  // 兩件事賽跑起來，這裡要擋一下，不然會在動畫尾巴炸出 null 參照。
  if (!S.G) return;
  if (!S.G.mon) S.G.mon = spawnMonster(S.G);
  const m = S.G.mon;
  const art = $('monster-art');
  art.textContent = m.art;
  art.style.color = m.kind !== 'normal' ? '#ffd98a' : m.color;
  const chip = m.kind === 'lord' ? '<span class="mon-chip chip-lord">王級</span>'
             : m.kind === 'elite' ? '<span class="mon-chip chip-elite">菁英</span>' : '';
  // 深淵詞條：每一條掛一顆 chip，顏色跟著詞條走，滑過去看得到說明
  const affixChips = (m.affixes || []).map(k => {
    const a = BALANCE.affix.list[k];
    return a ? `<span class="mon-chip chip-affix" title="${a.desc}"
                 style="border-color:${a.color};color:${a.color}">${a.name}</span>` : '';
  }).join('');
  $('mon-name').innerHTML = chip + affixChips + m.baseName;
  $('mon-lv').textContent = `LV ${m.lv}　${m.zoneName}`;
  // 「狂暴」是限時的，從牠第一次被畫出來開始倒數
  if (hasAffix(m, 'timed') && !m.deadline) {
    m.deadline = Date.now() + BALANCE.affix.list.timed.sec * 1000;
  }
  updateHpBar();
  renderMonList();
  fitMonsterArt();
}

/* 矮螢幕下怪獸圖可能比 #monster-slot 實際能給的空間還高，
   會溢出舞台底部、疊到弓箭的爆擊條或右下角的數字。量測邏輯跟武器的
   fitViewmodel() 一樣，縮放套在 #monster-slot（外層），
   #monster-art（內層）自己的受擊／死亡動畫才不會被打斷。 */
export function fitMonsterArt() {
  const art = $('monster-art'), slot = $('monster-slot');
  if (!art || !slot) return;
  const apply = () => {
    slot.style.transform = 'none';                // 先歸零，量到的才是原始尺寸
    const a = art.getBoundingClientRect(), sl = slot.getBoundingClientRect();
    if (!a.height || !sl.height) return;
    // 目標抓 slot 高度的九成，不是頂滿——弓箭的爆擊條就貼在舞台下緣，
    // slot 自己的底部本來就沒留緣，貼滿反而會碰到爆擊條的文字。
    const target = sl.height * 0.9;
    const scale = a.height > target ? target / a.height : 1;
    slot.style.transform = scale < 1 ? `scale(${scale.toFixed(3)})` : 'none';
  };
  apply();
  requestAnimationFrame(apply);   // 保險：剛切畫面那一刻版面可能還沒完全定案，下一帧再修一次
}

function updateHpBar() {
  const m = S.G.mon;
  if (!m) return;
  const pct = Math.max(0, m.hp / m.max * 100);
  const fill = $('mon-hpfill');
  fill.style.width = pct + '%';
  fill.classList.toggle('hp-special', m.kind !== 'normal');
  setTimeout(() => { $('mon-hpghost').style.width = pct + '%'; }, 50);
  $('mon-hptext').textContent = `${fmt(Math.max(0, m.hp))} / ${fmt(m.max)}`;
}

/* 把傷害灌進目前怪獸，死了就馬上生一隻新的接手剩餘傷害（連續擊倒不會斷）。 */
export function hitMonster(dmg) {
  let left = dmg, died = 0, chased = false;
  while (left > 0 && S.G.mon) {
    const m = S.G.mon;
    const take = Math.min(m.hp, left);
    m.hp -= take; left -= take;
    if (m.hp <= 0) {
      m.dead = true; S.G.kills++; died++;
      let mult = m.kind === 'lord' ? BALANCE.lord.expMult
               : m.kind === 'elite' ? BALANCE.elite.expMult : 1;
      // 深淵詞條怪比較難纏，經驗也給得多一點，不然沒有人想打
      mult *= 1 + BALANCE.affix.expBonus * ((m.affixes && m.affixes.length) || 0);
      gainExp(Math.round((BALANCE.exp.killBase + BALANCE.exp.killPerLv * m.lv) * mult));
      S.G.mon = spawnMonster(S.G);         // 立刻換下一隻接手剩餘傷害
      /* 匕首天賦【追擊】：推倒一隻之後，對下一隻立刻再補一記。
         一次攻擊只追擊一次（chased），不然會變成一路連鎖到底。 */
      if (S.BF.tal && S.BF.tal.chase && !chased && S.G.mon) {
        chased = true;
        const extra = Math.round(dmg * S.BF.tal.chase);
        if (extra > 0) {
          left += extra;
          S.G.damage += extra;
          S.G.byWeapon[S.G.weapon] += extra;
          popDamage(extra, 'combo', '追擊');
        }
      }
    } else break;
  }
  if (died > 0) {
    updateHpBar();
    if (died > 1) showChainKill(died);
    playDeath(() => drawMonster());
  } else {
    updateHpBar();
  }
  renderMonList();
}

/* ══════════════════════════════════════════════════════════════
   難度解鎖
   本場的等級如果超過歷史最高，就可能把下一階品質打開，升級當下跳出橫幅
   （由 gainExp 呼叫），同一場同一階只跳一次。真正寫進紀錄是結算時的 saveScore。
   ══════════════════════════════════════════════════════════════ */
export function checkUnlock() {
  if (!S.G || S.G.tutorial) return;                        // 教學不計入解鎖
  const hist = myBestLevel();
  QUALITY_ORDER.forEach(k => {
    if (S.G.unlockShown[k]) return;
    if (!qualityUnlocked(k, hist) && qualityUnlocked(k, S.G.lv)) {
      S.G.unlockShown[k] = true;
      showUnlockBanner(k);
    }
  });
}

function showUnlockBanner(key) {
  const el = $('unlock-banner');
  if (!el) return;
  const q = QUALITIES[key];
  setTxt('unlock-title', `解鎖新難度：${q.name}`);
  setTxt('unlock-sub', '回營地就可以選了　傷害 ×' + q.mult.toFixed(1));
  show('unlock-banner', true);
  el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
  fireConfetti({ particleCount: 70, spread: 70, origin: { y: .22 },
               colors: ['#f5c451', '#ffd98a', '#ffffff'] });
  clearTimeout(showUnlockBanner._t);
  showUnlockBanner._t = setTimeout(() => show('unlock-banner', false), 4600);
  S._bannerBusyUntil = Date.now() + 1800;   // 升級橫幅排隊，讓解鎖先播完
}

/* 進度條改成「本區進度」：幾顆點＝這一區跨幾級，已經過的填滿，
   目前這一級亮金色，最後一顆（王級那一級）打完自然清空進下一區。 */
function renderMonList() {
  const track = $('mon-track');
  if (!track || !S.G.mon) return;
  track.innerHTML = '';
  const zone = zoneForLevel(S.G.lv);
  for (let lv = zone.lvFrom; lv <= zone.lvTo; lv++) {
    const d = document.createElement('span');
    d.className = 'mon-dot' + (lv < S.G.lv ? ' dead' : lv === S.G.lv ? ' cur' : '');
    d.title = lv === zone.lvTo ? `LV ${lv}　王級` : `LV ${lv}`;
    track.appendChild(d);
  }
}

/* ── 狀態列 ─────────────────────────────────────────── */
export function updateStats() {
  setTxt('st-damage', fmt(S.G.damage));
  const acc = S.G.typedChars ? Math.round(S.G.correctChars / S.G.typedChars * 100) : 100;
  setTxt('st-acc', acc + '%');
  const tag = $('combo-tag');
  if (tag) {
    if (S.G.combo >= S.BF.combo.from) {
      const pct = Math.round((comboMultAt(S.G.combo) - 1) * 100);
      tag.textContent = `${S.G.combo} 連擊　+${pct}%`;
      tag.className = 'chip chip-hot' + (S.G.combo >= 3 ? ' combo-flame' : '');
    } else {
      tag.textContent = '';
      tag.className = 'chip hidden';
    }
  }
  updateWpm();
}

/* 連擊中斷時標籤閃紅一下再消失 */
export function flashComboBreak() {
  const tag = $('combo-tag');
  if (!tag) return;
  tag.textContent = '連擊中斷';
  tag.className = 'chip combo-break';
  clearTimeout(flashComboBreak._t);
  flashComboBreak._t = setTimeout(() => { tag.textContent = ''; tag.className = 'chip hidden'; }, 420);
}

export function updateWpm() {
  if (!S.G) return;
  const el = ME.practice ? (Date.now() - S.G.startedAt) / 1000
                         : Math.max(1, S.ROUND.duration - remainingSec());
  setTxt('st-wpm', el > 0 ? Math.round(S.G.words / el * 60) : 0);
}
