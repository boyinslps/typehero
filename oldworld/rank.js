/* 名次徽章圖、戰績分公式、成長點數、階級。分數公式的說明在 docs/BALANCE.md。 */
import { tierOf } from './monsters.js';
import { ME, CFG, S } from './state.js';
import { BALANCE } from './tuning.js';

/* 六個階級徽章（SVG）
   共用一枚圓章，隨等級往外長：緞帶 → 桂冠 → 光芒 → 雙翼與王冠。
   顏色也跟著從石灰、皮革、銅、銀、金一路上去。 */

const RANK_SVG = (() => {

  const disc = (rim, face, inner) => `
    <circle cx="50" cy="45" r="27" fill="${face}" stroke="${rim}" stroke-width="3.5"/>
    <circle cx="50" cy="45" r="21" fill="none" stroke="${inner}" stroke-width="1.6" opacity=".85"/>`;

  const ribbon = (a, b) => `
    <path d="M36 68 L28 95 L43 86 L50 95 L57 86 L72 95 L64 68 Z" fill="${a}"/>
    <path d="M43 86 L50 95 L57 86 L50 78 Z" fill="${b}"/>`;

  /* 桂冠：左右各一條弧線，上面掛葉子 */
  const laurel = (c, n = 5) => {
    let s = '';
    for (const side of [-1, 1]) {
      s += `<path d="M${50 + side * 30} 68 A34 34 0 0 1 ${50 + side * 30} 22"
              fill="none" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`;
      for (let i = 0; i < n; i++) {
        const t = 0.12 + 0.76 * i / (n - 1);
        const ang = Math.PI * (0.5 + side * 0.5 * (2 * t - 1));
        const x = 50 + side * 30 - side * Math.sin(ang * 0) * 0;
        const cx = 50 + side * (30 - 4 * Math.sin(Math.PI * t));
        const cy = 68 - 46 * t;
        s += `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="6.5" ry="3.2"
                fill="${c}" transform="rotate(${(side * (70 - 130 * t)).toFixed(0)} ${cx.toFixed(1)} ${cy.toFixed(1)})"/>`;
      }
    }
    return s;
  };

  const rays = c => {
    let s = '';
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      const x1 = 50 + Math.cos(a) * 31, y1 = 45 + Math.sin(a) * 31;
      const x2 = 50 + Math.cos(a) * 39, y2 = 45 + Math.sin(a) * 39;
      s += `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}"
              stroke="${c}" stroke-width="2.6" stroke-linecap="round" opacity=".9"/>`;
    }
    return s;
  };

  const wings = (c, edge) => `
    <path d="M24 40 L-6 22 L2 40 L-11 37 L0 52 L-8 55 L10 62 L27 52 Z"
          fill="${c}" stroke="${edge}" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M76 40 L106 22 L98 40 L111 37 L100 52 L108 55 L90 62 L73 52 Z"
          fill="${c}" stroke="${edge}" stroke-width="1.6" stroke-linejoin="round"/>`;

  const star = (cx, cy, r, fill, pts = 5) => {
    const v = [];
    for (let i = 0; i < pts * 2; i++) {
      const a = -Math.PI / 2 + i * Math.PI / pts;
      const rr = i % 2 ? r * 0.44 : r;
      v.push(`${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`);
    }
    return `<polygon points="${v.join(' ')}" fill="${fill}"/>`;
  };

  const crown = c => `
    <path d="M36 12 L42 1 L50 10 L58 1 L64 12 L60 18 L40 18 Z"
          fill="${c}" stroke="${c}" stroke-width="1.5" stroke-linejoin="round"/>
    <circle cx="42" cy="0" r="2.8" fill="${c}"/>
    <circle cx="50" cy="8" r="2.8" fill="${c}"/>
    <circle cx="58" cy="0" r="2.8" fill="${c}"/>`;

  /* ── 傳說之上的三階（v3 新增）──
     頂端那三枚要「一眼看得出比傳說更高」，所以各加一個傳說沒有的結構：
     屠龍者＝龍翼＋交叉雙劍、星辰＝星軌環、神話＝光環＋六道長芒。 */

  /* 龍翼：比一般翅膀更尖、帶骨架線 */
  const dragonWings = (c, edge) => `
    <path d="M25 38 L-8 14 L-2 34 L-13 30 L-4 48 L-14 50 L6 62 L28 50 Z"
          fill="${c}" stroke="${edge}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M75 38 L108 14 L102 34 L113 30 L104 48 L114 50 L94 62 L72 50 Z"
          fill="${c}" stroke="${edge}" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M25 38 L2 26 M25 44 L0 42 M25 50 L4 55" stroke="${edge}" stroke-width="1.2" opacity=".8"/>
    <path d="M75 38 L98 26 M75 44 L100 42 M75 50 L96 55" stroke="${edge}" stroke-width="1.2" opacity=".8"/>`;

  /* 交叉雙劍：擺在圓章後面，只露出劍身與劍柄兩端 */
  const swords = (blade, hilt) => `
    <g stroke-linecap="round">
      <path d="M26 72 L74 20" stroke="${blade}" stroke-width="4.5"/>
      <path d="M74 72 L26 20" stroke="${blade}" stroke-width="4.5"/>
      <path d="M22 76 L30 68 M78 76 L70 68" stroke="${hilt}" stroke-width="5"/>
      <path d="M78 16 L70 24 M22 16 L30 24" stroke="${hilt}" stroke-width="5"/>
    </g>`;

  /* 星軌：一圈橢圓軌道，上面掛三顆小星 */
  const orbit = (c, starC) => `
    <ellipse cx="50" cy="45" rx="41" ry="17" fill="none" stroke="${c}"
             stroke-width="2.2" opacity=".75" transform="rotate(-18 50 45)"/>
    <ellipse cx="50" cy="45" rx="41" ry="17" fill="none" stroke="${c}"
             stroke-width="2.2" opacity=".45" transform="rotate(34 50 45)"/>
    ${star(11, 33, 5.5, starC)}${star(89, 57, 5.5, starC)}${star(50, 8, 5, starC)}`;

  /* 光環：頭頂一圈，加六道長芒 */
  const halo = (c) => {
    let s = `<ellipse cx="50" cy="6" rx="20" ry="6" fill="none" stroke="${c}" stroke-width="3" opacity=".95"/>`;
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 3;
      const x1 = 50 + Math.cos(a) * 33, y1 = 45 + Math.sin(a) * 33;
      const x2 = 50 + Math.cos(a) * 48, y2 = 45 + Math.sin(a) * 48;
      s += `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}"
              stroke="${c}" stroke-width="3.2" stroke-linecap="round" opacity=".85"/>`;
    }
    return s;
  };

  return [
    /* 0 見習生：素面石章 */
    `${disc('#7d7568', '#4a4339', '#8f8676')}
     <circle cx="50" cy="45" r="7" fill="#8f8676"/>`,

    /* 1 冒險者：皮革章＋箭頭＋緞帶 */
    `${ribbon('#6f5637', '#8a6c46')}
     ${disc('#9a7748', '#54432c', '#b08d59')}
     <path d="M50 33 L62 55 L50 49 L38 55 Z" fill="#b08d59"/>`,

    /* 2 銅級：銅章＋緞帶＋小桂冠 */
    `${laurel('#a8702f', 4)}
     ${ribbon('#8a4f22', '#a8702f')}
     ${disc('#cd7f32', '#5a3a1c', '#e09a52')}
     ${star(50, 45, 13, '#e09a52')}`,

    /* 3 銀級：銀章＋緞帶＋桂冠 */
    `${laurel('#9fa8b5', 5)}
     ${ribbon('#5d6773', '#828d9b')}
     ${disc('#c9d1dd', '#3f4650', '#e6ecf5')}
     ${star(50, 45, 15, '#e6ecf5')}`,

    /* 4 金級：金章＋光芒＋桂冠＋緞帶 */
    `${rays('#e8b64c')}
     ${laurel('#c8912f', 6)}
     ${ribbon('#8a5f16', '#c8912f')}
     ${disc('#e8b64c', '#4a3413', '#ffd98a')}
     ${star(50, 45, 16, '#ffd98a')}
     ${star(50, 45, 7, '#fff6dd')}`,

    /* 5 傳說：雙翼＋王冠＋光芒＋桂冠 */
    `${wings('#fff4d6', '#c8912f')}
     ${rays('#ffd98a')}
     ${laurel('#e8b64c', 6)}
     ${ribbon('#8a5f16', '#e8b64c')}
     ${disc('#ffd98a', '#4a3413', '#fff6dd')}
     ${star(50, 45, 17, '#fff6dd')}
     ${star(50, 45, 8, '#ffffff')}
     ${crown('#ffd98a')}`,

    /* 6 屠龍者：交叉雙劍＋龍翼＋赤金王冠 */
    `${swords('#d9dee8', '#8a3423')}
     ${dragonWings('#c0392b', '#7d2318')}
     ${rays('#ff8f6b')}
     ${ribbon('#6d1f14', '#c0392b')}
     ${disc('#e0563f', '#3d130c', '#ffb59c')}
     ${star(50, 45, 17, '#ffd0bd')}
     ${star(50, 45, 8, '#fff2ec')}
     ${crown('#ffb347')}`,

    /* 7 星辰：星軌環＋龍翼＋靛藍星章 */
    `${dragonWings('#6f7fd4', '#3b4691')}
     ${orbit('#9fb4ff', '#eaf1ff')}
     ${rays('#b7c7ff')}
     ${ribbon('#2c3572', '#5b6bc4')}
     ${disc('#8ea4f0', '#161d47', '#dce6ff')}
     ${star(50, 45, 18, '#eaf1ff', 6)}
     ${star(50, 45, 8, '#ffffff', 6)}
     ${crown('#cfdaff')}`,

    /* 8 神話：光環＋龍翼＋星軌＋白金全滿 */
    `${dragonWings('#fbf7ee', '#b9a06a')}
     ${orbit('#ffe9a8', '#fffdf5')}
     ${halo('#fff3c9')}
     ${rays('#ffe9a8')}
     ${laurel('#e8d9a8', 7)}
     ${ribbon('#8a7230', '#e8d9a8')}
     ${disc('#fdf6e0', '#3b3418', '#ffffff')}
     ${star(50, 45, 19, '#ffffff', 8)}
     ${star(50, 45, 9, '#fff3c9', 8)}
     ${crown('#fff3c9')}`
  ].map(body =>
    `<svg viewBox="-12 -4 124 110" width="100%" height="100%"
          preserveAspectRatio="xMidYMid meet">${body}</svg>`);
})();

/* ── 勇者階級（依「戰績分」，跨版本、跨品質都能比）──────────────
   score = 每分鐘正確字數 × (1 + 品質加成) × (0.85 + 0.15×正確率)
   門檻與理由見 docs/BALANCE.md §8.1，用 2026-09 實測 139 筆紀錄校準過，
   不會再像舊版（看總傷害）那樣讓一半以上的學生卡在見習生。
   ─────────────────────────────────────────────────────── */
export function battleScore(wpm, acc, qualityKey) {
  const qb = BALANCE.rank.qBonus[qualityKey] || 0;
  const a = Math.max(0, Math.min(1, acc));
  return wpm * (1 + qb) * a * a;          // v3.3：正確率平方（舊版是 0.85 + 0.15 × 正確率）
}

/* ── 成長點數（局外成長，docs/META-GROWTH.md §3）──────────────
   一場結束換算一次。回傳拆解，結算畫面會逐項秀出來，
   讓孩子看得到「哪一項給最多」——這是在教「認真打完一隻比亂敲快更划算」。

   base 是保底：實測最弱的孩子（wpm 1、0 隻、LV1）沒有保底一場只拿 1 點，
   第一個天賦要打十場才點得到，那他就不會再打了。
   ─────────────────────────────────────────────────────── */
export function growthPointsOf(g) {
  const G0 = BALANCE.growth;
  const tK = tierOf(g.tier).ptK;
  const qM = G0.qMult[g.quality] || 1;
  const killPart = g.kills * G0.killW;
  const lvPart   = g.lv * G0.lvW;
  const corePart = (killPart + lvPart) * tK * qM;
  const wpmPart  = Math.floor((g.finalWpm || 0) / G0.wpmDiv);
  const secs = ME.practice ? CFG.duration : (S.ROUND.duration || CFG.duration);
  const cap = Math.max(G0.perMinuteCap, Math.round(G0.perMinuteCap * secs / 60));
  const raw = G0.base + corePart + wpmPart;
  return {
    total: Math.min(Math.round(raw), cap),
    base: G0.base, kills: g.kills, killPart, lv: g.lv, lvPart,
    core: Math.round(corePart), wpm: wpmPart, tierK: tK, qMult: qM,
    cap, capped: Math.round(raw) > cap
  };
}

/* 第 n 個點亮的節點要多少點（累計剛好 10n²，見 docs/META-GROWTH.md §4.1） */
export function talentCost(nthNode, big) {
  const g = BALANCE.growth;
  return (g.nodeStep * nthNode - g.nodeBase) * (big ? g.bigMult : 1);
}

const RANKS = [
  { min:0,  title:'見習生', svg: RANK_SVG[0],
    quote:'第一次上戰場，能站著撐完就很棒了！先把每個鍵的位置找熟，速度自然會長出來。' },
  { min:4,  title:'冒險者', svg: RANK_SVG[1],
    quote:'手感出來了！打字速度有在成長，試著打慢一點、把正確率抓穩，傷害反而會更高。' },
  { min:7,  title:'銅級勇者', svg: RANK_SVG[2],
    quote:'速度跟準確度都上軌道了，挑一把最順手的武器專精下去，你會更強。' },
  { min:11, title:'銀級勇者', svg: RANK_SVG[3],
    quote:'班上的主力輸出。試著用匕首把連擊拉高，或用弓箭賭全對暴擊。' },
  { min:16, title:'金級勇者', svg: RANK_SVG[4],
    quote:'太強了！你一個人的速度就抵得上好幾位同學，是全班的關鍵戰力。' },
  { min:23, title:'傳說勇者', svg: RANK_SVG[5],
    quote:'傳說級的手速。全班能推倒幾隻大怪，很大一部分要感謝你。' },
  /* ── 以下三階是 v3 新增：實測有 14 個孩子已經撞到傳說的天花板，
     最高分是門檻的 4.4 倍，23 分和 101 分戴同一個徽章實在說不過去。
     前六階的門檻一個都沒動，只往上加。 ── */
  { min:35, title:'屠龍者', svg: RANK_SVG[6],
    quote:'你已經不是在打小怪了。這種速度，換成大 BOSS 也擋不住你幾下。' },
  { min:52, title:'星辰勇者', svg: RANK_SVG[7],
    quote:'全校找不到幾個人有你這種手速。試試看傳奇品質的長句，那才配得上你。' },
  { min:78, title:'神話勇者', svg: RANK_SVG[8],
    quote:'這個分數已經是大人的水準了。剩下的對手只有你自己上一次的紀錄。' }
];

/* 下一階還差多少——登入畫面用來給目標感 */
export function nextRankOf(score) {
  return RANKS.find(x => score < x.min) || null;
}

export function rankOf(score){
  let r = RANKS[0];
  for (const x of RANKS) if (score >= x.min) r = x;
  return r;
}

/* 單場評價 S/A/B/C/D（docs/BALANCE.md §8.2），滿分 7.5 */
export function battleGrade({ kills, acc, maxCombo, lv, improved }) {
  let s = 0;
  s += kills >= 8 ? 2 : kills >= 6 ? 1.5 : kills >= 4 ? 1 : kills >= 2 ? 0.5 : 0;
  s += acc >= 95 ? 1.5 : acc >= 88 ? 1 : acc >= 75 ? 0.5 : 0;
  s += maxCombo >= 12 ? 1.5 : maxCombo >= 8 ? 1 : maxCombo >= 4 ? 0.5 : 0;
  s += lv >= 12 ? 1.5 : lv >= 8 ? 1 : lv >= 5 ? 0.5 : 0;
  s += improved ? 1 : 0;
  const g = BALANCE.grade;
  const letter = s >= g.sMin ? 'S' : s >= g.aMin ? 'A' : s >= g.bMin ? 'B' : s >= g.cMin ? 'C' : 'D';
  let tip;
  if (letter === 'S') tip = '全部都顧到了，太厲害了！';
  else if (acc < 88) tip = '慢一點打，正確率上來傷害自己會長。';
  else if (maxCombo < 8) tip = '試著不要中斷連擊，追加傷害會很明顯。';
  else if (kills < 4) tip = '再多打幾題，這把武器的手感會越打越順。';
  else tip = '繼續保持，下一場再往上衝一階！';
  return { letter, score: s, tip };
}
