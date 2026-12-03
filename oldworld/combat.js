/* 天賦資料、傷害計算、一場戰鬥的初始設定。 */
import { BOSSES } from './bosses.js';
import { QUALITIES } from './profile.js';
import { comboMultAt } from './questions.js';
import { S } from './state.js';
import { BALANCE, WEAPONS } from './tuning.js';

/* opts = { special:是否為特殊題, sharp:是否在神射手模式,
            cps:這一題的每秒字數, lv:目前等級, combo:這一下算進去的連擊數（含這下） } */
/* ══════════════════════════════════════════════════════════════
   天賦（局外成長）：docs/META-GROWTH.md §5

   三棵樹對應三把武器，**天賦只在使用那把武器時生效**——這樣才有人
   願意換武器（實測幾乎所有人只用一把），也讓「這學期走哪一條」
   變成一個真的要選的東西。

   每棵樹三圈，要先點亮同一棵樹外圈的任一個節點，才點得到內圈。

   實作方式：開戰時把 BALANCE 深拷貝一份成 BF，天賦的 apply() 直接改
   那一份，戰鬥中所有公式都讀 BF。原本的 BALANCE 一個字都不會被動到
   （不然天賦會愈疊愈多、下一場還留著）。
   ══════════════════════════════════════════════════════════════ */
export const TALENTS = {
  /* ── 法杖・咒學 ── */
  st_chant:  { tree:'staff', ring:1, name:'咒文入門', desc:'詠唱成功傷害 ×3 → ×3.3',
               apply: b => { b.chantMult = 3.3; } },
  st_punct:  { tree:'staff', ring:1, name:'標點熟練', desc:'每個正確標點傷害 +1',
               apply: b => { b.staffPunctPer += 1; } },
  st_steady: { tree:'staff', ring:2, name:'沉穩', desc:'一般題全對，額外 +8% 傷害',
               apply: b => { b.tal.perfectDmg += 0.08; } },
  st_focus:  { tree:'staff', ring:2, name:'咒力凝聚', desc:'詠唱從每 5 題一次變成每 4 題',
               apply: b => { b.specialEvery = 4; } },
  st_echo:   { tree:'staff', ring:2, big:true, name:'餘韻', desc:'詠唱成功後，接下來 2 題傷害 +50%',
               apply: b => { b.tal.echo = 2; } },
  st_master: { tree:'staff', ring:3, name:'標點大師', desc:'每個正確標點傷害再 +2',
               apply: b => { b.staffPunctPer += 2; } },
  st_forgive:{ tree:'staff', ring:3, big:true, name:'不中斷的詠唱',
               desc:'詠唱題錯一個字仍然算成功（倍率降為 ×2）',
               apply: b => { b.tal.chantForgive = 1; } },

  /* ── 弓箭・專注 ── */
  bw_breath: { tree:'bow', ring:1, name:'穩定呼吸', desc:'正確率加成 1.2 → 1.4',
               apply: b => { b.weapon.bowAcc = 1.4; } },
  bw_charge: { tree:'bow', ring:1, name:'快速蓄力', desc:'爆擊條每題 +25 → +30',
               apply: b => { b.gaugePerHit = 30; } },
  bw_long:   { tree:'bow', ring:2, name:'神射延長', desc:'神射手模式 3 題 → 4 題',
               apply: b => { b.sharpShots = 4; } },
  bw_sharp:  { tree:'bow', ring:2, name:'銳利箭頭', desc:'神射手倍率 ×2 → ×2.2',
               apply: b => { b.sharpMult = 2.2; } },
  bw_start:  { tree:'bow', ring:2, big:true, name:'蓄能上場', desc:'每場開場爆擊條就有 40%',
               apply: b => { b.tal.gaugeStart = 40; } },
  bw_calm:   { tree:'bow', ring:3, name:'心無旁騖', desc:'該場正確率 95% 以上，全程 +10% 傷害',
               apply: b => { b.tal.accBonus = 0.10; } },
  bw_volley: { tree:'bow', ring:3, big:true, name:'連射', desc:'神射手期間每題多射一箭（再 +35%）',
               apply: b => { b.tal.volley = 0.35; } },

  /* ── 匕首・迅捷 ── */
  dg_fast:   { tree:'dagger', ring:1, name:'快手', desc:'連環斬的速度加成更陡',
               apply: b => { b.flurry.slope += 0.4; } },
  dg_combo:  { tree:'dagger', ring:1, name:'連擊熟練', desc:'連擊加成上限 +90% → +105%',
               apply: b => { b.combo.cap = 1.05; } },
  dg_blade:  { tree:'dagger', ring:2, name:'長刃', desc:'連環斬最長 12 字 → 15 字',
               apply: b => { b.flurry.maxChars = 15; } },
  dg_step:   { tree:'dagger', ring:2, name:'連擊加速', desc:'每連擊 +6% → +7%',
               apply: b => { b.combo.step = 0.07; } },
  dg_chase:  { tree:'dagger', ring:2, big:true, name:'追擊', desc:'擊倒後立刻對下一隻補一次攻擊',
               apply: b => { b.tal.chase = 0.6; } },
  dg_steady: { tree:'dagger', ring:3, name:'不失手', desc:'連環斬最低倍率 0.9 → 1.2',
               apply: b => { b.flurry.min = 1.2; } },
  dg_after:  { tree:'dagger', ring:3, big:true, name:'殘影', desc:'連續 3 題全對後，下一題傷害翻倍',
               apply: b => { b.tal.afterimage = 2; } }
};
export const TALENT_TREES = {
  staff:  { name: '法杖・咒學', color: '#c9a2ff' },
  bow:    { name: '弓箭・專注', color: '#8ea4f0' },
  dagger: { name: '匕首・迅捷', color: '#7fd4a8' }
};

/* 這一場生效的數值。平常就是 BALANCE 本人，開戰時才換成疊了天賦的那一份。 */
S.BF = BALANCE;

/* 把已點亮的天賦疊到一份 BALANCE 的複本上。只疊「現在用的那把武器」那一棵樹。 */
export function applyTalents(weaponKey) {
  const b = JSON.parse(JSON.stringify({
    dmgScale: BALANCE.dmgScale, weapon: BALANCE.weapon, weaponRef: BALANCE.weaponRef,
    staffPunctPer: BALANCE.staffPunctPer, chantMult: BALANCE.chantMult,
    sharpMult: BALANCE.sharpMult, gaugePerHit: BALANCE.gaugePerHit,
    sharpShots: BALANCE.sharpShots, flurry: BALANCE.flurry, specialEvery: BALANCE.specialEvery,
    atkPerLv: BALANCE.atkPerLv, combo: BALANCE.combo
  }));
  // 其餘欄位直接沿用原本那份（不會被天賦改到的部分）
  Object.setPrototypeOf(b, BALANCE);
  /* tal：不是「改某個既有數值」而是「多一條規則」的那種大節點，
     統一收在這裡，戰鬥流程各自去查。 */
  b.tal = { perfectDmg: 0, echo: 0, chantForgive: 0, gaugeStart: 0,
            accBonus: 0, volley: 0, chase: 0, afterimage: 0 };
  const owned = (S.MY_HIST && S.MY_HIST.talents) || {};
  for (const [id, lvl] of Object.entries(owned)) {
    const t = TALENTS[id];
    if (!t || !lvl) continue;
    if (t.tree !== weaponKey) continue;         // 天賦只在對應武器身上生效
    try { t.apply(b); } catch (e) { console.warn('天賦套用失敗', id, e); }
  }
  return b;
}

export function computeDamage(weaponKey, qualityKey, res, combo, opts = {}) {
  const { special = false, sharp = false, cps = 0, lv = 1 } = opts;
  const B = S.BF;
  const q = QUALITIES[qualityKey];
  const atk = 1 + B.atkPerLv * (lv - 1);
  const comboMult = comboMultAt(combo);

  let raw = 0, punct = 0, kind = 'normal', note = '', banner = null;

  if (weaponKey === 'staff') {
    raw = res.correct * q.mult * B.dmgScale * B.weapon.staff * atk;
    punct = res.correctPunct * B.staffPunctPer * B.dmgScale * atk;
    if (res.correctPunct > 0) note = `標點 +${Math.round(punct)}`;
    if (special) {
      const sp = WEAPONS.staff.special;
      if (res.perfect) { raw *= B.chantMult; kind = 'special'; banner = sp.hit; note = `${sp.name} ×${B.chantMult}`; }
      // 【不中斷的詠唱】：錯的字數在容許範圍內仍然算成功，但倍率降為 ×2
      else if (B.tal && B.tal.chantForgive && res.wrong <= B.tal.chantForgive) {
        raw *= 2; kind = 'special'; banner = sp.hit; note = `${sp.name}（勉強成功）×2`;
      }
      else { banner = sp.miss; note = `${sp.name}失敗`; }
    }

  } else if (weaponKey === 'bow') {
    raw = res.correct * q.mult * B.dmgScale * (B.weapon.bowBase + B.weapon.bowAcc * res.accuracy) * atk;
    note = `準確率 ${Math.round(res.accuracy * 100)}%`;
    if (sharp) {
      raw *= B.sharpMult; kind = 'special'; note = `神射手 ×${B.sharpMult}　${note}`;
      if (B.tal && B.tal.volley) { raw *= 1 + B.tal.volley; note = `連射　${note}`; }
    }

  } else if (weaponKey === 'dagger') {
    if (special) {
      // 連環斬：速度倍率跟連擊加成都是速度獎勵，刻意疊加
      const sp = WEAPONS.dagger.special;
      const f = Math.min(B.flurry.max, Math.max(B.flurry.min, B.flurry.min + cps * B.flurry.slope));
      raw = res.correct * q.mult * B.dmgScale * B.weapon.dagger * f * atk;
      kind = 'combo';
      note = `${sp.name} ×${f.toFixed(1)}`;
      banner = res.correct > 0 ? sp.hit : sp.miss;
    } else {
      raw = res.correct * q.mult * B.dmgScale * B.weapon.dagger * atk;
      if (combo >= B.combo.from) note = `${combo} 連擊`;
    }
  }

  /* 天賦的「整體加成」統一在這裡乘：沉穩（全對）、餘韻（詠唱後兩題）、
     心無旁騖（高正確率）、殘影（連三題全對的下一題）。
     都只乘在 raw 上，標點那份是固定值不動。 */
  const T = B.tal || {};
  let talMult = 1;
  if (T.perfectDmg && res.perfect) talMult += T.perfectDmg;
  if (T.accBonus && opts.highAcc)  talMult += T.accBonus;
  if (opts.echoLeft > 0)           talMult += 0.5;
  if (opts.afterimage)             talMult *= T.afterimage || 1;
  raw *= talMult;
  if (talMult > 1 && kind === 'normal') kind = 'combo';

  const base  = raw + punct;             // 沒有連擊加成的傷害（標點是固定值，不吃連擊）
  const dmg   = raw * comboMult + punct; // 連擊只乘在會變動的那部分
  const bonus = Math.round(dmg) - Math.round(base);   // 連擊多打出來的「追加傷害」

  return { dmg: Math.round(dmg), base: Math.round(base), bonus, kind, note, banner };
}

/* ── 怪獸狀態機（現在只有 BOSS 用得到，個人小怪改用 spawnMonster） ─── */
function makeRun(list, difficulty, scale = 1) {
  return list.map(m => ({
    name: m.name, art: m.art, color: m.color, tag: m.tag,
    max: Math.max(1, Math.round(m.hp * difficulty * scale)),
    hp:  Math.max(1, Math.round(m.hp * difficulty * scale)), dead: false
  }));
}
/* 時間到才登場、吃全班總傷害的大 BOSS。
   血量依場次長度縮放：120 秒基準，2 分鐘或 10 分鐘的班級都推得倒 3～5 隻。 */
export const makeBossRun = (difficulty, durationSec = BALANCE.boss.baseSec) =>
  makeRun(BOSSES, difficulty, durationSec / BALANCE.boss.baseSec);

/* 把總傷害灌進怪獸序列，回傳擊倒數與各怪剩餘血 */
export function applyDamage(run, totalDamage) {
  let left = totalDamage, kills = 0;
  for (const m of run) {
    if (left <= 0) break;
    const take = Math.min(m.hp, left);
    m.hp -= take; left -= take;
    if (m.hp <= 0) { m.dead = true; kills++; }
  }
  return { kills, overflow: left };
}

/* ── 字數換算（沿用原站規則：中文字 1、其他 0.2）────────── */
export function standardWords(str) {
  let cn = 0, other = 0;
  for (const c of str) {
    if (/[一-龥ㄅ-ㄯ]/.test(c)) cn++;
    else if (c !== '\n' && c !== '\r') other++;
  }
  return cn + other / 5;
}
