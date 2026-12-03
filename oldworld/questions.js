/* 題目的拆字、注音、渲染與判定。judge 也交給新世界用，所以改這裡要連新世界一起測。 */
import { QUALITIES } from './profile.js';
import { S } from './state.js';

/* ══════════════════════════════════════════════════════════════
   遊戲引擎：注音排版、打字判定、傷害計算、怪獸、動畫
   ══════════════════════════════════════════════════════════════ */

/* ── 標點等價類 ────────────────────────────────────────────
   對國小生來說，標點的「形狀」不該擋住打字練習，所以判定放寬：
   同一組裡的字元互相通用，全形半形都算對。
   每一組的第一個是代表字元。
   ─────────────────────────────────────────────────────── */
const PUNCT_CLASSES = [
  // 逗號家族：頓號也算，學生很容易打成逗號
  ['，', ',', '、', '﹐', '﹑'],
  // 句號家族
  ['。', '.', '．', '｡', '﹒'],
  ['！', '!', '﹗'],
  ['？', '?', '﹖'],
  ['；', ';', '﹔'],
  ['：', ':', '﹕'],
  // 引號與括號全部互通：形狀不同但都是「引號」，不為了這個扣分
  ['「', '」', '『', '』', '“', '”', '‘', '’', '"', "'", '〝', '〞',
   '（', '）', '(', ')', '［', '］', '[', ']', '【', '】', '〔', '〕',
   '《', '》', '〈', '〉', '<', '>'],
  // 破折號與連字號
  ['—', '─', '－', '-', '–', '‒', '~', '～', '〜', '_', '＿'],
  // 刪節號：三個點也算
  ['…', '‥', '⋯'],
  // 空白
  ['　', ' ', '	']
];
const PUNCT_CANON = (() => {
  const m = new Map();
  for (const cls of PUNCT_CLASSES) for (const ch of cls) m.set(ch, cls[0]);
  return m;
})();
export const IS_PUNCT = ch => PUNCT_CANON.has(ch);

/* 正規化：全形英數→半形，標點歸類到代表字元 */
export function canon(ch) {
  if (!ch) return '';
  if (PUNCT_CANON.has(ch)) return PUNCT_CANON.get(ch);
  const c = ch.charCodeAt(0);
  if (c >= 0xFF01 && c <= 0xFF5E) return String.fromCharCode(c - 0xFEE0);
  if (c === 0x3000) return ' ';
  return ch;
}

/* ── 注音拆解：[輕聲點, 符號陣列, 聲調] ─────────────────── */
export function splitZhuyin(z) {
  if (!z || z === '-') return null;
  let light = false, tone = '', body = z;
  if (body.startsWith('˙')) { light = true; body = body.slice(1); }
  if (/[ˊˇˋ]$/.test(body)) { tone = body.slice(-1); body = body.slice(0, -1); }
  return { light, syms: [...body], tone };
}

/* ── 渲染一題（中文模式：漢字 + 右側直排注音）───────────── */
export function renderQuestion(q, mode) {
  const host = document.getElementById('q-text');
  host.innerHTML = '';
  const units = questionUnits(q, mode);
  // 題目越長字越小，長句才不會換太多行把怪獸擠掉；
  // 普通品質多一排注音鍵盤搶空間，字級整組再降一階（見 applyCompactBattleLayout）
  const n = units.length;
  const compact = !!(S.G && QUALITIES[S.G.quality] && QUALITIES[S.G.quality].beginner);
  const sizes = compact ? [34, 28, 23, 19, 17] : [42, 34, 27, 22, 19];
  host.style.fontSize =
    (n <= 8 ? sizes[0] : n <= 14 ? sizes[1] : n <= 22 ? sizes[2] : n <= 30 ? sizes[3] : sizes[4]) + 'px';
  fitInputFont(n);
  units.forEach((u, i) => {
    const el = document.createElement('span');
    el.className = 'zy st-pending';
    el.dataset.i = i;

    const han = document.createElement('span');
    han.className = 'zy-han';
    han.textContent = u.show;
    el.appendChild(han);

    if (mode === 'hanzi' && u.zy) {
      const zy = splitZhuyin(u.zy);
      if (zy) {
        const box = document.createElement('span');
        box.className = 'zy-bpmf';
        const syms = document.createElement('span');
        syms.className = 'zy-syms';
        if (zy.light) {
          const d = document.createElement('span');
          d.className = 'zy-light'; d.textContent = '˙';
          syms.appendChild(d);
        }
        zy.syms.forEach(s => {
          const sp = document.createElement('span');
          sp.textContent = s; syms.appendChild(sp);
        });
        box.appendChild(syms);
        const tn = document.createElement('span');
        tn.className = 'zy-tone';
        tn.textContent = zy.tone || '';
        box.appendChild(tn);
        el.appendChild(box);
      }
    }
    host.appendChild(el);
  });
  if (host.firstChild) host.firstChild.classList.add('st-current');
  return units;
}

/* 輸入框的字級跟著題目長度縮
   長句用 38px 打到一半就會把開頭推出框外，學生看不到自己前面打了什麼。
   一個中文字大約就是一個字級寬，所以「可用寬度 ÷ 字數」直接當字級用，
   再夾在 18～38px 之間。太小看不清楚，太大又塞不下。 */
function fitInputFont(n) {
  const inp = document.getElementById('type-input');
  if (!inp) return;
  const avail = (inp.clientWidth || 900) - 56;          // 扣掉左右 padding
  const size  = Math.max(18, Math.min(38, Math.floor(avail / Math.max(1, n))));
  inp.style.fontSize = size + 'px';
}

/* 把題目拆成「輸入單位」：中文模式一個字一單位；注音模式一個注音符號一單位 */
export function questionUnits(q, mode) {
  const chars = [...q.t];
  const zs = (q.z || '').trim().split(/\s+/);
  if (mode === 'hanzi') {
    return chars.map((c, i) => ({ show: c, want: c, zy: zs[i] === '-' ? null : zs[i],
                                  punct: IS_PUNCT(c) }));
  }
  // 注音模式：標點照打，漢字改成它的注音符號串（含聲調）
  const out = [];
  chars.forEach((c, i) => {
    if (IS_PUNCT(c)) { out.push({ show: c, want: c, zy: null, punct: true }); return; }
    const z = zs[i];
    if (!z || z === '-') { out.push({ show: c, want: c, zy: null, punct: false }); return; }
    for (const ch of z) out.push({ show: ch, want: ch, zy: null, punct: false });
  });
  return out;
}

/* ══════════════════════════════════════════════════════════════
   注音組字期間不要判定

   中文一個字要按好幾個鍵（小 = ㄒ → ㄧ → ㄠ → ˇ → 選字）。組字途中
   輸入框裡放的是還沒選字的注音符號，不是最後那個字。照著算的話：
     · 第一個字會被當成「已經打過」，當場標成紅色的錯
     · 注音鍵盤輔助也會提早跳到下一個字
   所以組字期間一律用「組字開始前就已經確定的那一段」來判定，
   等 compositionend（選完字）再重新算一次。
   ══════════════════════════════════════════════════════════════ */


/* 已經確定的輸入（組字中的注音不算） */
export function committedInput() {
  const el = document.getElementById('type-input');
  if (!el) return '';
  return S.IME_COMPOSING ? S.IME_COMMITTED : el.value;
}

/* ── 即時上色判定 ────────────────────────────────────── */
export function paintProgress(units, input) {
  const typed = [...input];
  const host = document.getElementById('q-text');
  const nodes = host.children;
  let firstWrong = -1;
  for (let i = 0; i < units.length; i++) {
    const el = nodes[i];
    if (!el) continue;
    el.classList.remove('st-current', 'st-correct', 'st-wrong', 'st-pending');
    if (i < typed.length) {
      const ok = canon(typed[i]) === canon(units[i].want);
      el.classList.add(ok ? 'st-correct' : 'st-wrong');
      if (!ok && firstWrong < 0) firstWrong = i;
    } else {
      el.classList.add('st-pending');
    }
  }
  const cur = nodes[Math.min(typed.length, units.length - 1)];
  if (cur && typed.length < units.length) cur.classList.add('st-current');
  return firstWrong;
}

/* ── 送出後的結算判定 ───────────────────────────────── */
export function judge(units, input) {
  const typed = [...input];
  let correct = 0, correctPunct = 0, wrong = 0;
  for (let i = 0; i < units.length; i++) {
    const t = typed[i];
    if (t === undefined) { wrong++; continue; }
    if (canon(t) === canon(units[i].want)) {
      correct++;
      if (units[i].punct) correctPunct++;
    } else wrong++;
  }
  const extra = Math.max(0, typed.length - units.length);   // 多打的也算錯
  const total = units.length + extra;
  return {
    correct, wrong: wrong + extra, correctPunct, total,
    accuracy: total ? correct / total : 0,
    perfect: correct === units.length && extra === 0 && units.length > 0
  };
}

/* ── 傷害計算 ───────────────────────────────────────────
   一般攻擊（同速度下）：法杖 > 匕首 > 弓箭
   各自的爆發點不同：
     法杖  每 5 題「詠唱」——標點很多的長句，全對三倍
     匕首  每 5 題「連環斬」——串好幾個詞組，打越快傷害越高
     弓箭  打對累積爆擊條，集滿進入「神射手模式」，數題內傷害雙倍
   全部參數在 BALANCE（見檔案開頭），公式與理由見 docs/BALANCE.md §2 §4。
   ─────────────────────────────────────────────────────── */

/* 連擊倍率：跟 updateStats() 的連擊標籤共用同一條公式，數字不會兜不起來 */
export function comboMultAt(combo) {
  const c = S.BF.combo;
  return 1 + Math.min(c.cap, c.step * Math.max(0, combo - c.from + 1));
}
