/* 戰鬥主流程：狀態 S、打字判定、傷害、魔物出招、倒下與結算。
   畫面與周邊拆在同目錄：battle-css.js（樣式與骨架）、battle-questions.js（出題）、
   battle-draw.js（畫布）、battle-ui.js（HUD）、battle-party.js（組隊）、battle-fx.js（回饋與音效）。
   為什麼拆：這一檔有行數上限（baseline 只准下降），規則留在這裡、畫面搬出去，行為不變。 */
import { BAL, FLOWS } from '../data/balance.js';
import { MONSTERS, STATUS } from '../data/monsters.js';
import { GIFT_WEAPONS } from '../data/weapons.js';
import { weaponBase, curWeapon } from '../core/gear/weapons.js';
import {
  hpPlayersMul, regionLv, monMaxHp, monDmg, atkInterval, castTime, nwMaxHp, nwTier, nwLaneW,
  stdSecs, attacksFor, attackMul, spKeyOf, statusOf
} from '../core/combat/monsters.js';
import { gearStats, gearMul } from '../core/gear/stats.js';
import { RANK_MIN_ACC, SUS } from '../data/rank.js';
import { qBand } from '../core/ranking/sus.js';
import { strikeDamage } from '../core/combat/damage.js';
import { laneStep, laneRelease } from '../core/combat/lane-keys.js';
import { NW_V2, v2On } from '../core/util/flags.js';
import { difficultyOf } from '../data/difficulty.js'; import { partyHooks } from './battle-party.js'; import { submitFeedback, soundOn, setSoundOn, playFeedback } from './battle-fx.js';
import { BATTLE_CSS, battleHtml } from './battle-css.js'; import { createQuestionPicker } from './battle-questions.js';
import { createBattleDraw, LANE_C } from './battle-draw.js'; import { createBattleUi } from './battle-ui.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = arr => arr[Math.floor(Math.random() * arr.length)];

export function startBattle(env, cfg, done) {
  const { C, PX } = env;
  const NW = env.NW();
  const mon0 = MONSTERS[cfg.mk], SPK = spKeyOf(cfg.mk, cfg.rk, !!cfg.elite);   // 草原的一般魔物沒有特殊能力，菁英有
  const EL = cfg.elite || null, DIFF = difficultyOf(cfg.diff), MNAME = EL ? `👑 ${EL.name}` : mon0.name;   // 菁英：血量 ×hm、招式倍率 ×am，出招頻率、題目長度不變
  const lv = regionLv(cfg.rk, cfg.star);
  const tier = env.tier();
  /* V2：血量、預警秒數、出招節奏都不看層級（SPEC-BALANCE-V2 §1.1）；tier 只剩記進 res。沒開 V2 時 tierE＝tier，行為不變 */
  const V2 = v2On(), tierE = nwTier(tier, V2);
  /* 時間上限：V2 沒有「時間到就輸」，只有倒下 3 次才輸；滿 cap 秒魔物逃走（不算輸，獎勵照打掉的血與有在打字的時間，見 newworld.js finishHunt） */
  /* 會用哪些攻擊：V2 照 ATTACKS_V2＋ATTACK_FROM（四隻都從 ★1 出招、狼全開、蛙多一個單線），沒開照舊的 ATTACKS_OPEN。測試在 localhost 可以用 window.__NW_ATTACKS__ 直接指定 */
  const enabled = (location.hostname === 'localhost' && window.__NW_ATTACKS__) || attacksFor(cfg.mk, cfg.star, V2);
  const CAP = V2 ? NW_V2.cap : BAL.timeLimit, STD = V2 ? stdSecs(cfg.rk, cfg.mk, cfg.star) : 0;
  /* 流派（SPEC-BALANCE-V2 §3）：只有 V2 開著、而且穿著帶 flow 的裝備才生效（cfg.flow 由 flowOf 給），其他一律是一般打法 */
  const flow = V2 && FLOWS[cfg.flow] ? cfg.flow : 'normal', FD = FLOWS[flow] || null;
  const wkey = curWeapon(NW) || 'staff', weapon = weaponBase(wkey), wmod = GIFT_WEAPONS[wkey] || null, CE = (wmod && wmod.chantEvery) || BAL.chantEvery;
  /* 裝備（2b）：攻擊力、屬性、生命、減傷、舉盾秒數、紅線預警。測試在 localhost 可以用 window.__NW_GEAR__ 直接指定（gearStats 的格式） */
  const GS = (location.hostname === 'localhost' && window.__NW_GEAR__) || gearStats(NW);
  const mode = 'hanzi';
  const nowS = () => performance.now() / 1000;

  if (!document.getElementById('nwb-style')) {
    const st = document.createElement('style'); st.id = 'nwb-style'; st.textContent = BATTLE_CSS; document.head.appendChild(st);
  }

  const root = document.createElement('div');
  root.id = 'nwb-root';
  root.innerHTML = battleHtml();   // 骨架在 battle-css.js
  document.body.appendChild(root);
  const $q = id => root.querySelector('#' + id);
  const cvs = $q('nwb-cv'), g = cvs.getContext('2d');
  const stage = $q('nwb-stage'), cvw = $q('nwb-cvw');
  const sh = stage.clientHeight || 420, sw = stage.clientWidth || 800;
  const EXTRA = 20, SKY = cfg.rk === 'forest' ? '#2a4a3e' : '#6ec1ee';
  const sc = clamp(Math.floor(sh / (96 + EXTRA)), 2, 9), LW = Math.max(160, Math.ceil(sw / sc)), OX = Math.round((LW - 160) / 2);
  cvs.width = LW; cvs.height = 96 + EXTRA;
  cvs.style.width = LW * sc + 'px'; cvs.style.height = (96 + EXTRA) * sc + 'px';
  cvw.style.width = LW * sc + 'px'; cvw.style.height = (96 + EXTRA) * sc + 'px';
  stage.style.background = SKY;
  g.imageSmoothingEnabled = false;
  const inp = $q('nwb-in'), host = $q('nwb-q'), ov = $q('nwb-ov'); let snd = soundOn(env.ME && env.ME.docId); const paintSnd = () => { $q('nwb-snd').textContent = snd ? '🔊 音效開' : '🔇 音效關'; $q('nwb-snd').setAttribute('aria-pressed', snd); }; paintSnd(); const showFb = fb => { const e = $q('nwb-fb'); e.textContent = fb.text; e.style.color = fb.color; root.dataset.fb = fb.kind; };

  const RM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const whiteOf = c => { const w = document.createElement('canvas'); w.width = c.width; w.height = c.height; const x = w.getContext('2d'); x.drawImage(c, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = '#fff'; x.fillRect(0, 0, w.width, w.height); return w; };
  const art = {
    bg: PX.bg(cfg.rk === 'forest' ? 'forest' : 'grass', LW),
    mon: EL ? PX.elite(cfg.mk, 2, 0, false, false) : PX.canvas('monster', cfg.mk, 2, false), monA: EL ? PX.elite(cfg.mk, 2, 0, false, true) : PX.canvas('monster', cfg.mk, 2, true),
    monE: EL ? [PX.elite(cfg.mk, 2, 1, false, false), PX.elite(cfg.mk, 2, 1, false, true)] : null,
    hero: PX.hero(env.myHero(wkey), 1)
  };
  art.monW = whiteOf(art.mon);

  const T0 = nowS();
  const S = {
    over: false, hitsTaken: 0, T0, mon: { hp: Math.round(nwMaxHp(cfg.mk, lv, tier, cfg.players || 1, V2) * (EL ? EL.hm : 1) * DIFF.hpMul), max: Math.round(nwMaxHp(cfg.mk, lv, undefined, cfg.players || 1, V2) * (EL ? EL.hm : 1) * DIFF.hpMul), angry: false, flashUntil: 0, lungeAt: -9 },
    me: { hp: BAL.playerHp + GS.hp, max: BAL.playerHp + GS.hp, down: false, downUntil: 0, downs: 0, hitAt: -9, x: 0, atkAt: -9 },
    st: { burn: 0, poison: [], ice: 0, lastTick: T0 },
    cast: null, nextCast: T0 + 6, lane: 1, hx: LANE_C[1] - 2, shieldUntil: 0, laneFlash: [],
    q: null, units: [], qAt: 0, qCount: 0, lastT: '', composing: false, committed: '',
    combo: 0, maxCombo: 0, typed: 0, correct: 0, answered: 0, perfect: 0,
    keys: 0, qKeys: 0, qLog: [],
    gauge: 0, sharp: 0, mag: 0,
    dodgeOk: 0, dodgeAll: 0, defOk: 0, defAll: 0,
    /* 遙測與「有在打字」（SPEC-BALANCE-V2 §3.4、§5）：lastCorrectAt＝最近一次打對字的時間，live＝累計「有在打字」的秒數；
       有在打字＝最近 afkWin 秒內打對過 1 個字（onInput 逐字判斷，慢手一題 40～80 秒也不會被當成掛機）而且最近 submitWin 秒內送出過 1 題（擋「每 40 秒打 1 個字、從不送出」）；
       dmgType／dmgFlow＝打字與流派各打掉多少血（輸／逃走時流派只算一半）；guards／vines／dodgeReal／react 給 mg_nw_runs 校準用 */
    lastCorrectAt: T0, lastSubmitAt: T0, accT: T0, vineT: T0, vineN: 0, vineAcc: 0, firstOk: false, afkHinted: false, downAt: 0, qOk: 0, live: 0, dmgType: 0, dmgFlow: 0, guards: 0, vines: 0, dodgeReal: 0, react: [],
    flags: { fast: 0, paste: 0, wrong: 0 }, fx: [], hits: [], volley: null, bubUntil: 0, sporeUntil: 0, lastUi: 0
  }; const P = cfg.party ? partyHooks(S, cfg, { finish, banner, root, PX, floatText }) : null;   // 組隊：共用血條與倒下次數，細節在 battle-party.js
  const picker = createQuestionPicker({ S, pool: name => C.q.pool(name), lv, star: cfg.star, weapon, chantEvery: CE });   // 出題在 battle-questions.js
  const { draw } = createBattleDraw({ g, S, art, SKY, LW, OX, EXTRA, RM, wmod, P, nowS, clamp });   // 畫布繪圖在 battle-draw.js
  host.dataset.mode = mode;

  $q('nwb-mname').textContent = `${MNAME} Lv ${lv}${DIFF.id === 'hard' ? '・困難' : ''}`;
  $q('nwb-wlabel').textContent = weapon === 'staff' ? '下一次詠唱' : weapon === 'bow' ? '力量條' : weapon === 'dagger' ? '下一次連環斬' : '彈匣';
  $q('nwb-hint').innerHTML = enabled.length ? '紅色的線出現：<b style="color:#ffd98a">左 Ctrl／右 Ctrl</b> 換線躲開、<b style="color:#ffd98a">Alt</b> 舉盾' : '這隻魔物還不會攻擊，專心打字打倒牠！';

  $q('nwb-side').innerHTML = '<b class="px-text">操作</b><br>Enter 送出<br>Esc 換題<br>' + (weapon === 'crossbow' ? '空白 Enter＝連射' : enabled.length ? 'Ctrl 換線／Alt 舉盾' : '');

  function nextQuestion() {
    if (S.over) return;
    S.qCount++;
    S.q = picker.pick(S.qCount);
    S.units = C.q.questionUnits(S.q, mode);
    renderUnits();
    S.qAt = nowS();
    inp.value = ''; S.committed = ''; S.qKeys = 0; S.qOk = 0; S.prevLen = 0;
    inp.style.fontSize = clamp(Math.floor(((inp.clientWidth || 600) - 40) / Math.max(1, S.units.length)), 16, 30) + 'px';
    if (S.q.sp === 'chant') banner('✨ 詠唱！全部打對傷害變 3 倍', '#c9a6ff', true);
    if (S.q.sp === 'flurry') banner('🗡 連環斬！越快越痛', '#ffd24a', true);
    if (!S.me.down) inp.focus();
  }
  function renderUnits() {
    host.innerHTML = '';
    const n = S.units.length;
    host.style.fontSize = (n <= 8 ? 1.9 : n <= 14 ? 1.55 : n <= 22 ? 1.25 : 1.05) + 'em';
    S.units.forEach((u, i) => {
      const el = document.createElement('span');
      el.className = 'zy st-pending';
      const han = document.createElement('span'); han.className = 'zy-han'; han.textContent = u.show; el.appendChild(han);
      if (mode === 'hanzi' && u.zy) {
        const z = C.q.splitZhuyin(u.zy);
        if (z) {
          const box = document.createElement('span'); box.className = 'zy-bpmf';
          const syms = document.createElement('span'); syms.className = 'zy-syms';
          if (z.light) { const d = document.createElement('span'); d.className = 'zy-light'; d.textContent = '˙'; syms.appendChild(d); }
          z.syms.forEach(s => { const sp = document.createElement('span'); sp.textContent = s; syms.appendChild(sp); });
          box.appendChild(syms);
          const tn = document.createElement('span'); tn.className = 'zy-tone'; tn.textContent = z.tone || ''; box.appendChild(tn);
          el.appendChild(box);
        }
      }
      host.appendChild(el);
    });
    if (host.firstChild) host.firstChild.classList.add('st-current');
  }
  function paintProgress() {
    const typed = [...(S.composing ? S.committed : inp.value)];
    const blind = weapon === 'bow' && S.sharp > 0;
    const nodes = host.children;
    for (let i = 0; i < S.units.length; i++) {
      const el = nodes[i]; if (!el) continue;
      el.classList.remove('st-current', 'st-correct', 'st-wrong', 'st-pending');
      if (i < typed.length) el.classList.add(blind ? 'st-pending' : (C.q.canon(typed[i]) === C.q.canon(S.units[i].want) ? 'st-correct' : 'st-wrong'));
      else el.classList.add('st-pending');
    }
    const cur = nodes[Math.min(typed.length, S.units.length - 1)];
    if (cur && typed.length < S.units.length) cur.classList.add('st-current');
  }

  function banner(text, color, small) {
    const b = document.createElement('div'); b.className = 'nwb2-banner'; b.textContent = text; b.style.color = color || '#fff';
    if (small) { b.style.fontSize = '1.3em'; b.style.top = '30%'; }
    ov.appendChild(b); setTimeout(() => b.remove(), 1100);
  }
  function floatText(text, x, y, color, big) {
    const f = document.createElement('div'); f.className = 'nwb2-float'; f.textContent = text;
    f.style.left = ((x + OX) / LW * 100) + '%'; f.style.top = ((y + EXTRA) / (96 + EXTRA) * 100) + '%'; f.style.color = color; f.style.fontSize = big ? '1.7em' : '1.2em';
    ov.appendChild(f); setTimeout(() => f.remove(), 1000);
  }
  const addFx = (kind, o) => S.fx.push(Object.assign({ kind, t0: nowS(), dur: .3 }, o));
  /* 反擊要「看得出來」：斬擊交叉、爆開的方塊、全場白閃、魔物抖動、短暫停格、大字。
     減少動態效果的人：白閃、抖動、停格都不做（會閃的東西），斬擊與大字留著，所以仍看得出反擊發生了。
     停格只停「畫面」不停計時：出招倒數、打字判定照走，不會拖慢輸入 */
  const reduceMotion = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  function counterFx(T) {
    const rm = reduceMotion();
    if (!rm) addFx('cflash', { dur: .12 });   // 先加先畫：白閃墊在最底，斬擊疊在上面才不會被洗掉
    addFx('cslash', { dur: .32 });
    if (!rm) {
      S.mon.shakeUntil = T + .28;
      S.mon.flashUntil = Math.max(S.mon.flashUntil, T + .24);
      S.hsUntil = T + .1; S.hsDrawn = false;
    }
    S.counters = (S.counters || 0) + 1;
    floatText('反擊！', 30, 34, '#9fd8ff', true)   // 放在魔物左側：不蓋住頭上的傷害數字與「擋下來了」橫幅;
  }

  S.dark = [];
  function darkBurst() { const T = nowS(); for (let i = 0; i < 12; i++) S.dark.push({ x: 80 + (Math.random() - .5) * 30, y: 30 + (Math.random() - .5) * 18, vx: (Math.random() - .5) * 1.6, vy: -.4 - Math.random() * 1.2, t0: T, life: .6 + Math.random() * .4 }); }
  /* 流派的「有在打字」：要真的打對過字（出發就站著不動的 40 秒寬限只給獎勵的 live，不給流派），而且兩個期限都沒過 */
  const flowActive = T => S.firstOk && !S.me.down && T <= S.lastCorrectAt + NW_V2.afkWin && T <= S.lastSubmitAt + NW_V2.submitWin;
  const { updateUi } = createBattleUi({ $q, S, root, nowS, V2, CAP, STD, banner, FD, flow, flowActive, weapon, CE, enabled, clamp });   // HUD 更新在 battle-ui.js
  /* 藤蔓每秒的傷害（已乘 g）累積到 1 點才扣：只算 [vineT, T] 裡還「有在打字」的那一段，所以打字停了 40 秒藤蔓就停，打對字又接著算。
     每次改期限前一定先呼叫（advance 會呼叫它），不然停了很久的空檔會被新的打字補成有效 */
  function vineAdvance(T) {
    if (flow !== 'vine') return;
    const until = Math.min(T, S.lastCorrectAt + NW_V2.afkWin, S.lastSubmitAt + NW_V2.submitWin), dt = S.me.down ? 0 : Math.max(0, until - S.vineT);
    S.vineT = Math.max(S.vineT, T);
    if (!S.vineN || !dt || S.over) return;
    S.vineAcc += dt * S.vineN * S.mon.max * FD.rho * gearMul(GS, cfg.mk, cfg.rk) / FD.every;
    const n = Math.floor(S.vineAcc);
    if (n >= 1) { S.vineAcc -= n; hitMonster(n, '', '#8ec96b', true, true); }
  }
  /* 把「有在打字」的秒數累加到時間 T：區間 [accT, T] 裡，只有在最後一次打對字＋afkWin、最後一次送出＋submitWin 兩個期限之前的部分算。
     每次事件（逐字打對、送出、倒下、起身、結束）先呼叫它再改期限，所以不靠每幀計時，分頁在背景 rAF 暫停也不會算錯 */
  function advance(T) {
    vineAdvance(T);
    S.live += Math.max(0, Math.min(T, S.lastCorrectAt + NW_V2.afkWin, S.lastSubmitAt + NW_V2.submitWin) - S.accT);
    S.accT = Math.max(S.accT, T);
  }
  /* 流派傷害算出來就已經乘過攻擊力 g（呼叫端算），所以 viaFlow 的不再乘一次；而且一場的流派傷害不能超過打字傷害（§3.4：能量來自打字） */
  function hitMonster(dmg, note, color, small, flow) {
    if (dmg <= 0 || S.over) return;
    /* 裝備攻擊力 × 屬性：只放大打對的字（dmg 已經是打對的字算出來的，打錯是 0）。測試者之刃的 ×1.12 現在是攻擊力 112 */
    if (flow) { dmg = Math.min(dmg, Math.max(0, Math.floor(S.dmgType * NW_V2.flowCap - S.dmgFlow))); if (dmg <= 0) return; }
    else dmg = Math.max(1, Math.round(dmg * gearMul(GS, cfg.mk, cfg.rk)));
    if (wmod && wmod.dark) darkBurst();
    /* 記「真的打掉的血」（最後一下超出的不算），算 f 用；flow 是第 9 步的流派傷害 */
    if (flow) S.dmgFlow += Math.min(dmg, S.mon.hp); else S.dmgType += Math.min(dmg, S.mon.hp);
    S.mon.hp = Math.max(0, S.mon.hp - dmg);
    S.mon.flashUntil = nowS() + .15;
    if (small) floatText(String(dmg), 66 + Math.random() * 28, 14 + Math.random() * 18, color || '#fff', false);
    else floatText(String(dmg), 80, 14, color || '#ffd24a', true);
    if (note) floatText(note, 80, 24, '#fff');
    if (!S.mon.angry && S.mon.hp > 0 && S.mon.hp <= S.mon.max * BAL.angryAt) {
      S.mon.angry = true;
      $q('nwb-mflag').innerHTML = '<span class="nwb2-chip" style="color:#ff8a6a">🔥 生氣了！</span>';
      banner('吼！牠生氣了！', '#ff6a4a');
    }
    if (S.mon.hp <= 0) finish('win');
  }
  const angryMul = () => S.mon.angry ? BAL.angryTaken : 1;

  function submit() {
    if (S.over || S.me.down) return;
    const val = inp.value;
    if (!val.trim()) {
      if (weapon === 'crossbow' && S.mag > 0) return fire();
      return;
    }
    const T = nowS();
    if (T - S.qAt < BAL.minShow) { S.flags.fast++; inp.value = ''; paintProgress(); toast('太快了，這題不算！'); return; }
    const res = C.q.judge(S.units, val);
    advance(T); S.lastSubmitAt = T;   // 送出過一題（不管對不對）才算還在玩
    S.typed += res.total; S.correct += res.correct; S.answered++;
    /* 每題摘要（SPEC §2.5）：[字數, 按鍵數, 毫秒, 打對幾字]，最多 120 題；老師端用它重算「可疑」 */
    if (S.qLog.length < SUS.qMax) S.qLog.push([[...S.q.t].length, S.qKeys, Math.round((T - S.qAt) * 1000), res.correct]);
    if (res.wrong >= S.units.length * BAL.wrongRatio) {
      S.flags.wrong++; S.combo = 0;
      hurt(BAL.wrongHit, null, '亂打被反擊！'); showFb({ kind: 'wrong', text: '打錯太多字了，魔物反擊！慢慢打、打對最重要', color: '#ff8a6a' }); playFeedback('wrong', snd);
      S.mon.lungeAt = T;
      nextQuestion(); updateUi(true); return;
    }
    if (res.correct > 0) { advance(T); S.lastCorrectAt = T; S.firstOk = true; }
    S.combo = res.perfect ? S.combo + 1 : 0;
    S.maxCombo = Math.max(S.maxCombo, S.combo);
    { const fb = submitFeedback({ perfect: res.perfect, correct: res.correct, wrong: res.wrong, combo: S.combo }); showFb(fb); playFeedback(fb.kind, snd); if (fb.kind === 'combo') banner(fb.text, '#ffd24a', true); const ce = $q('nwb-combo'); ce.classList.remove('pop'); void ce.offsetWidth; if (res.perfect) ce.classList.add('pop'); } if (res.perfect) S.perfect++; if (P && P.heal(res)) { nextQuestion(); updateUi(true); return; }   // 組隊：這題拿去拉倒下的隊友
    const uw = [...S.q.t].length / Math.max(1, S.units.length);
    let mul = 1, note = '';
    const secs = Math.max(.6, T - S.qAt);
    if (weapon === 'staff') {
      if (S.q.sp === 'chant') {
        if (res.perfect) { mul = BAL.chantMul; note = '詠唱成功！×3'; addFx('bolt', { dur: .4, w: 4 }); banner('詠唱成功！', '#c9a6ff'); }
        else { note = '詠唱失敗…'; addFx('bolt', { dur: .25, w: 1 }); }
      } else addFx('bolt', { dur: .25, w: 2 });
    } else if (weapon === 'bow') {
      mul = .85 + .3 * res.accuracy;
      if (S.sharp > 0) { mul *= BAL.sharpMul; S.sharp--; note = '神射手！×2'; addFx('arrow', { dur: .3, gold: true }); }
      else {
        addFx('arrow', { dur: .3 });
        S.gauge += BAL.gaugePer * res.accuracy;
        if (S.gauge >= 100) { S.gauge = 0; S.sharp = BAL.sharpShots; banner('🎯 神射手！接下來 3 題傷害 ×2', '#ffd24a'); }
      }
    } else if (weapon === 'dagger') {
      mul = .95;
      if (S.q.sp === 'flurry' && res.correct > 0) {
        const f = clamp(BAL.flurryMin + (S.units.length / secs) * BAL.flurrySlope, BAL.flurryMin, BAL.flurryMax);
        mul *= f; note = `連環斬 ×${f.toFixed(1)}`; addFx('slash', { dur: .45, n: 3 });
      } else addFx('slash', { dur: .25, n: 1 });
    } else if (weapon === 'crossbow') {
      mul = BAL.arrowMul; S.mag = Math.min(BAL.magMax, S.mag + Math.round(res.correct * uw)); addFx('arrow', { dur: .25 });
    }
    const comboMul = 1 + Math.min(20, S.combo) * .02;
    const dmg = Math.round(BAL.perChar * res.correct * uw * mul * comboMul * angryMul() * (FD ? FD.typeMul : 1));
    S.me.atkAt = T; if (P) P.act('atk');
    hitMonster(dmg, note || (S.combo >= 3 ? `${S.combo} 連擊` : ''));
    /* 藤蔓：全對才種（打錯一個字就不算），整場都在，最多 FD.n 根 */
    if (flow === 'vine' && res.perfect && !S.over && S.vineN < FD.n) { S.vineN++; S.vines = S.vineN; floatText(`🌿 藤蔓 ${S.vineN} 根`, 80, 34, '#8ec96b', true); }
    nextQuestion(); updateUi(true);
  }
  function fire() {
    if (S.volley || S.mag <= 0) return;
    const n = S.mag; S.mag = 0;
    const total = Math.round(n * BAL.arrowDmg * (1 + BAL.arrowBonusPer * n) * angryMul());
    const each = Math.floor(total / n);
    S.volley = { n, i: 0, next: nowS(), each, rest: total - each * n };
    banner(`🔫 連射 ×${n}！`, '#dfe6ec');
    updateUi(true);
  }
  function runVolley(T) {
    const v = S.volley;
    if (v) {
      while (v.i < v.n && T >= v.next) {
        v.i++;
        addFx('mg', { dur: .13, jy: (Math.random() - .5) * 10 });
        addFx('muzzle', { dur: .07 });
        S.me.atkAt = T; if (P) P.act('atk');
        S.hits.push({ at: T + .12, dmg: v.each + (v.i === v.n ? v.rest : 0), last: v.i === v.n, n: v.n });
        v.next += .055;
      }
      if (v.i >= v.n) S.volley = null;
    }
    while (S.hits.length && S.hits[0].at <= T) {
      const h = S.hits.shift();
      addFx('spark', { dur: .12, x: 68 + Math.random() * 26, y: 12 + Math.random() * 28 });
      hitMonster(h.dmg, h.last ? `${h.n} 連射！` : '', '#e8f2ff', true);
    }
  }
  function skip() {
    if (S.over || S.me.down) return;
    S.combo = 0; nextQuestion(); updateUi(true);
  }

  function toast(m) { C.toast(m, 1400); }

  function hurt(dmg, status, label) {
    if (S.me.down) return;
    S.hitsTaken++;
    S.me.hp -= dmg; S.me.hitAt = nowS();
    floatText(`-${dmg}`, 80 + S.me.x, 62, '#ff6a6a', true);
    if (label) floatText(label, 80, 50, '#fff');
    if (status) applyStatus(status);
    if (S.me.hp <= 0) goDown();
  }
  function applyStatus(k) {
    const T = nowS();
    if (k === 'burn') S.st.burn = T + 5;
    if (k === 'poison') { S.st.poison = S.st.poison.filter(u => u > T); if (S.st.poison.length < 3) S.st.poison.push(T + 15); }
    if (k === 'ice') S.st.ice = T + 8;
    banner(STATUS[k], '#fff', true);
  }
  function goDown() {
    const T = nowS();
    advance(T); S.downAt = T;
    S.me.down = true; S.me.downs++; S.combo = 0; S.cast = null;
    S.st = { burn: 0, poison: [], ice: 0, lastTick: T };
    if (S.me.downs + (P ? P.othersDowns() : 0) >= BAL.downMax) { finish('fail'); return; }
    S.me.downUntil = T + BAL.downRest;
    inp.disabled = true;
    banner('倒下了…', '#e5705f');
  }

  function pickPattern() {
    const star = cfg.star, allowed = ['single', 'pair', ...(star >= 3 ? ['sweep'] : []), ...(star >= 5 ? ['fake'] : [])];
    const pool = enabled.filter(k => allowed.includes(k));
    return rnd(pool.length ? pool : enabled.filter(k => k !== 'slam'));
  }
  function buildStrikes(atk, H) {
    const W = nwLaneW(tier, V2), B = GS.warn, rl = () => Math.floor(Math.random() * 3);
    const forced = location.hostname === 'localhost' && window.__NW_PATTERN__;
    const kind = forced || (atk.type === 'defend' ? 'slam' : pickPattern());
    let strikes = [];
    if (kind === 'slam') strikes = [0, 1, 2].map(l => ({ lane: l, warn: H - W * 1.1 - B, hit: H, slam: true, mul: 1 }));
    else if (kind === 'single') strikes = [{ lane: rl(), warn: H - W - B, hit: H, mul: 1 }];
    else if (kind === 'pair') { const safe = rl(); strikes = [0, 1, 2].filter(l => l !== safe).map(l => ({ lane: l, warn: H - W - B, hit: H, mul: 1 })); }
    else if (kind === 'sweep') { const o = Math.random() < .5 ? [0, 1, 2] : [2, 1, 0]; strikes = o.map((l, i) => ({ lane: l, warn: H + i * .7 - W * .8 - B, hit: H + i * .7, mul: .5 })); }
    else { const a = rl(), b = (a + 1 + Math.floor(Math.random() * 2)) % 3; strikes = [{ lane: a, warn: H - W - B, hit: H, cancel: H - W * .5, mul: 1 }, { lane: b, warn: H - W * .5 - B, hit: H + .4, mul: 1 }]; }
    return { kind, strikes, base: monDmg(lv, atk.mul * attackMul(cfg.mk, V2) * (EL ? EL.am : 1) * DIFF.dmgMul), hurt: false };
  }
  function castStart(T) {
    const usable = mon0.attacks.filter(a => a.type === 'defend' ? enabled.includes('slam') : enabled.some(k => k !== 'slam'));
    if (!usable.length) { S.nextCast = T + 8; return; }
    const atk = rnd(usable);
    const quick = SPK === 'quick';
    const dur = castTime(lv, tierE) * (quick ? .75 : 1);
    S.cast = { atk, start: T, dur, hitAt: T + dur };
    Object.assign(S.cast, buildStrikes(atk, T + dur)); S.cast.hitAt = Math.max(...S.cast.strikes.map(x => x.hit));
    S.cast.w0 = Math.min(...S.cast.strikes.map(x => x.warn));
    const rage = SPK === 'rage' && S.mon.angry;
    S.nextCast = T + atkInterval(lv, tierE, rage) * (quick ? BAL.quickMul : 1);
    const box = $q('nwb-cast');
    box.style.display = 'block'; box.className = 'nwb2-cast ' + atk.type;
    $q('nwb-cast-t').textContent = `⚠ ${MNAME}要用「${atk.name}」！`;
    $q('nwb-cast-h').textContent = S.cast.kind === 'slam' ? '👉 整排都會危險，按 Alt 舉盾' : '👉 紅色的線出現後，站到沒有紅色的線（左右 Ctrl 換線）';
    if (SPK === 'bubble') { S.bubUntil = T + 5; showBubbles(); host.classList.add('nwb2-nozy'); }
    if (SPK === 'spore') { S.sporeUntil = T + 5; host.classList.add('nwb2-spore'); }
  }
  function showBubbles() {
    const b = $q('nwb-bub'); b.innerHTML = '';
    for (let i = 0; i < 7; i++) { const e = document.createElement('i'); e.style.left = (6 + i * 13) + '%'; e.style.top = (Math.random() * 50) + '%'; b.appendChild(e); }
    b.style.display = 'block';
  }
  function resolveStrike(st, T) {
    const c = S.cast;
    S.mon.lungeAt = T; S.laneFlash.push({ lane: st.lane, t0: T });
    if (S.me.down) return;
    const shielded = S.shieldUntil > T;
    let dmg = strikeDamage(c.base, st.mul, st.slam, GS.cut);   // 盔甲只減魔物招式，亂打反擊、燃燒、中毒不減
    /* 重壓三條線同時閃光，但沒擋住只扣一次（slamHit 記第一條已經扣過） */
    if (st.slam) { if (shielded) c.blocked = true; if (shielded || c.slamHit) return; c.slamHit = true; }
    else if (S.lane !== st.lane) return;
    else if (shielded) { c.blocked = true; dmg = Math.ceil(dmg / 2); banner('盾只擋了一部分…', '#ffd24a', true); }
    c.hurt = true;
    hurt(dmg, statusOf(c.atk, cfg.rk, !!EL));
  }
  function laneResolve(T) {
    const c = S.cast;
    for (const st of c.strikes) {
      if (st.done) continue;
      /* 「真的躲開」（只做統計 dodgeReal，不觸發反擊）＝預警一出現你就站在這條線上、出手前換走了（站著不動剛好沒被打到不算，SPEC-BALANCE-V2 §3.1） */
      if (st.thr === undefined && T >= st.warn) st.thr = !st.slam && S.lane === st.lane;
      if (st.cancel && T >= st.cancel) { st.done = true; if (st.thr && S.lane !== st.lane) c.real = true; continue; }
      if (T >= st.hit) { st.done = true; if (st.thr && S.lane !== st.lane) c.real = true; resolveStrike(st, T); }
    }
    if (!c.strikes.every(x => x.done)) return;
    S.cast = null; $q('nwb-cast').style.display = 'none';
    if (S.me.down) return;
    S.react.push(c.firstKey ? Math.round((c.firstKey - c.w0) * 1000) : -1);   // -1＝這招沒按過任何換線／舉盾鍵
    if (c.kind === 'slam') { S.defAll++; if (!c.hurt) S.defOk++; } else { S.dodgeAll++; if (!c.hurt) { S.dodgeOk++; if (c.real) S.dodgeReal++; } }
    if (!c.hurt) { banner(c.kind === 'slam' ? '🛡 擋下來了！' : '✨ 躲開了！', '#8ec96b'); floatText('成功！', 80, 56, '#8ec96b', true); }
    /* 守護成功＝擋下重壓、或線上攻擊時舉著盾（擋一半）；換線躲開（c.real）不反擊——閃避之後會是獨立的一套，不併進守護流（老師 2026-11-27 決定，§3.1）。
       沒在打字（§3.4）就不反擊：只按 Alt 不打字，反擊永遠是 0 */
    if (flow === 'guard' && c.blocked) {
      if (flowActive(T)) { S.guards++; hitMonster(Math.max(1, Math.round(S.mon.max * FD.rho * gearMul(GS, cfg.mk, cfg.rk))), '', '#9fd8ff', false, true); counterFx(T); }
      else if (!S.afkHinted) { S.afkHinted = true; toast('守護成功！不過要一直打字才會反擊喔'); }
    }
  }
  let raf = 0;
  function tick() {
    if (S.over) return;
    const T = nowS(); if (P && P.tick(T)) return;
    if (S.me.down && T >= S.me.downUntil && (!P || P.mayStand(T))) {
      S.me.down = false; S.me.hp = S.reviveHalf ? Math.round(S.me.max / 2) : S.me.max; S.reviveHalf = false; inp.disabled = false; inp.focus();
      /* 倒下休息（打不了字）的秒數算「有在打字」，不能因為被打倒就被當成掛機；倒下前期限還沒過的話，期限也往後延同樣的秒數 */
      const rest = T - S.downAt; S.live += rest; S.accT = T; S.vineT = T;   // 倒下休息不種也不扣藤蔓
      if (S.downAt <= S.lastCorrectAt + NW_V2.afkWin) S.lastCorrectAt = Math.min(T, S.lastCorrectAt + rest);
      if (S.downAt <= S.lastSubmitAt + NW_V2.submitWin) S.lastSubmitAt = Math.min(T, S.lastSubmitAt + rest);
      banner('站起來了！', '#8ec96b', true);
    }
    runVolley(T);
    if (!S.me.down) vineAdvance(T); else S.vineT = T;
    if (enabled.length && !S.cast && T >= S.nextCast && !S.me.down) castStart(T);
    if (S.cast) laneResolve(T);
    if (S.bubUntil && T > S.bubUntil) { S.bubUntil = 0; $q('nwb-bub').style.display = 'none'; host.classList.remove('nwb2-nozy'); }
    if (S.sporeUntil && T > S.sporeUntil) { S.sporeUntil = 0; host.classList.remove('nwb2-spore'); }
    if (T - S.st.lastTick >= 1) {
      S.st.lastTick = T;
      let d = 0;
      if (S.st.burn > T) d += 3;
      d += S.st.poison.filter(u => u > T).length;
      if (d && !S.me.down) { S.me.hp -= d; floatText(`-${d}`, 80 + S.me.x, 64, '#c08aff'); if (S.me.hp <= 0) goDown(); }
    }
    if (T - S.T0 >= CAP) { finish(V2 ? 'escape' : 'retreat'); return; }
    /* 停格：反擊那一幀畫出來之後，畫面凍結約 0.1 秒（hit-stop），計時與輸入照常 */
    if (!(T < (S.hsUntil || 0) && S.hsDrawn)) { draw(T); if (T < (S.hsUntil || 0)) S.hsDrawn = true; }
    updateUi(false);
    raf = requestAnimationFrame(tick);
  }

  /* 逐字判斷「有在打字」：輸入框開頭跟題目對得上、而且比這題上次多對了至少 1 個字 */
  function onInput() {
    paintProgress();
    if (S.over || S.me.down) return;
    const typed = [...(S.composing ? S.committed : inp.value)];
    if (typed.length > (S.prevLen || 0) && typed.length <= S.units.length) { const i = typed.length - 1, ok = C.q.canon(typed[i]) === C.q.canon(S.units[i].want); if (ok) playFeedback('correct', snd); else { inp.classList.remove('nwb-shake'); void inp.offsetWidth; inp.classList.add('nwb-shake'); showFb({ kind: 'wrong', text: '這個字不對喔，紅色的字改回來就好', color: '#ff8a6a' }); playFeedback('wrong', snd); } } S.prevLen = typed.length;
    let n = 0;
    while (n < typed.length && n < S.units.length && C.q.canon(typed[n]) === C.q.canon(S.units[n].want)) n++;
    if (n > S.qOk) { S.qOk = n; const T = nowS(); advance(T); S.lastCorrectAt = T; S.firstOk = true; }
    else if (n < S.qOk && typed.length < S.qOk) S.qOk = n;   // 刪掉重打：回到現在對的長度，之後再多對才算
  }
  /* 按鍵數：一般字鍵、Backspace，加上注音輸入法組字時瀏覽器送的 Process／Unidentified／keyCode 229；不算 Enter、Esc、Ctrl、Alt、Shift */
  const countKey = e => !e.ctrlKey && !e.altKey && !e.metaKey && (e.key.length === 1 || e.key === 'Backspace' || e.key === 'Process' || e.key === 'Unidentified' || e.keyCode === 229);
  const onKey = e => {
    if (countKey(e)) { S.keys++; S.qKeys++; }
    if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); submit(); }
    else if (e.key === 'Escape') { e.preventDefault(); skip(); }
  };
  const held = new Map(), laneKey = e => {
    if (S.over) return;
    const alt = e.code === 'AltLeft' || e.code === 'AltRight';
    /* 預警出現後第一次按 Ctrl／Alt 花了多久（只記，校準護腳與預警秒數用） */
    if ((alt || e.code === 'ControlLeft' || e.code === 'ControlRight') && S.cast && !S.cast.firstKey && nowS() >= S.cast.w0) S.cast.firstKey = nowS();
    if (alt) { e.preventDefault(); if (!S.me.down) S.shieldUntil = Math.max(S.shieldUntil, nowS() + 1.5 + GS.shield + (flow === 'guard' ? FD.shield : 0)); if (P && !S.me.down) P.act('guard'); return; }
    const step = laneStep(held, e);   // 倒下中也要記按鍵，站起來才不會把長按當成新的一下
    if (!S.me.down) S.lane = Math.max(0, Math.min(2, S.lane + step)); if (P && step && !S.me.down) P.act('dodge');
  };
  const laneKeyUp = e => { laneRelease(held, e); if (e.code === 'AltLeft' || e.code === 'AltRight') e.preventDefault(); };
  addEventListener('keydown', laneKey); addEventListener('keyup', laneKeyUp);
  const blockPaste = e => { e.preventDefault(); S.flags.paste++; toast('這裡不能貼上喔，要自己打！'); };
  inp.addEventListener('input', onInput);
  inp.addEventListener('keydown', onKey);
  inp.addEventListener('compositionstart', () => { S.composing = true; S.committed = inp.value; });
  inp.addEventListener('compositionend', () => { S.composing = false; onInput(); });
  inp.addEventListener('paste', blockPaste);
  inp.addEventListener('drop', blockPaste);
  root.addEventListener('click', e => { if (!S.me.down && e.target.id !== 'nwb-quit' && e.target.id !== 'nwb-snd') inp.focus(); }); $q('nwb-snd').addEventListener('click', () => { snd = !snd; setSoundOn(env.ME && env.ME.docId, snd); paintSnd(); playFeedback('perfect', snd); inp.focus(); });
  $q('nwb-quit').addEventListener('click', () => { if (confirm(V2 ? '要撤退嗎？打掉多少血、認真打了多久，就照比例拿獎勵。' : '要撤退嗎？現在撤退只能拿到一半的獎勵。')) finish('retreat'); });

  function finish(result) {
    if (S.over) return;
    S.over = true; if (P) P.final(result); S.volley = null; S.hits = []; cancelAnimationFrame(raf);
    removeEventListener('keydown', laneKey); removeEventListener('keyup', laneKeyUp);
    const tEnd = nowS(), secs = Math.min(CAP, tEnd - S.T0);
    inp.disabled = true;
    const win = result === 'win';
    banner(win ? '🎉 討伐成功！' : result === 'fail' ? '狩獵失敗…' : result === 'escape' ? '魔物累得逃走了…' : '撤退', win ? '#ffd24a' : '#e5705f'); playFeedback(win ? 'done' : 'wrong', snd);
    updateUi(true); draw(nowS());
    const acc = S.typed ? S.correct / S.typed : 0;
        if (S.me.down) S.live += Math.max(0, tEnd - S.downAt); else advance(tEnd);
    const live = Math.min(secs, Math.round(S.live * 10) / 10);
    const frac = win ? 1 : clamp(1 - S.mon.hp / S.mon.max, 0, 1), fEff = clamp((S.dmgType + NW_V2.escFlow * S.dmgFlow) / S.mon.max, 0, 1);
    const act = S.qLog.reduce((a, x) => a + x[2], 0) / 1000;   // 各題作答時間加總（秒）；cpm＝打對的字 ÷ act × 60
    const res = {
      rk: cfg.rk, mk: cfg.mk, star: cfg.star, diff: DIFF.id, result, secs, accuracy: acc, answered: S.answered,
      dodgeOk: S.dodgeOk, dodgeAll: S.dodgeAll, defOk: S.defOk, defAll: S.defAll,
      maxCombo: S.maxCombo, flags: S.flags, tier, weapon, wk: wkey, atk: GS.atk, pw: GS.pw,
      valid: win || S.answered >= 3,
      /* 這場正確率夠不夠算進「精準」（>= 90%）。以前寫死 true，等於沒擋（SPEC F2） */
      lvAcc: acc >= RANK_MIN_ACC,
      lv, qb: qBand(cfg.star, lv), ans: S.answered, cor: S.correct, typ: S.typed, keys: S.keys, nokey: S.keys === 0 && S.answered > 0 ? 1 : 0,
      act: Math.round(act * 10) / 10, cpm: act > 0 ? Math.round(S.correct / act * 600) / 10 : 0, q: S.qLog,
      /* 以下給 V2 的獎勵比例與 mg_nw_runs 遙測用（沒開 V2 時只是多帶著，不影響結算）。
         live＝有在打字的秒數（最後一次打對後再算 afkWin 秒）；frac＝打掉的血比例；fEff＝折過的 f（流派只算一半，贏＝1） */
      live, idle: Math.max(0, Math.round((secs - live) * 10) / 10), frac: Math.round(frac * 1000) / 1000, fEff: win ? 1 : Math.round(fEff * 1000) / 1000,
      hits: S.hitsTaken, party: P ? P.n : 0, elite: EL && !(P && cfg.party.guest) ? 1 : 0, eliteS: EL ? EL.s : 0, flow, dmgType: S.dmgType, dmgFlow: S.dmgFlow, guards: S.guards, vines: S.vines, dodgeReal: S.dodgeReal, react: S.react.slice(0, 40)
    };
    if (!res.valid) res.invalidWhy = '還沒打幾題就結束了，這場不算數。';
    setTimeout(() => { root.remove(); done(res); }, 1500);
  }

  if (location.hostname === 'localhost') window.__NWB = { S, flowActive };   // 測試用：直接看／改戰鬥狀態
  nextQuestion();
  updateUi(true);
  raf = requestAnimationFrame(tick);
  inp.focus();
}
