/* 標點符號挑戰：三關教學、練習、打怪、通關。 */
import { PX } from '../pixel.js';
import { db, serverTimestamp } from './fb.js';
import { fb as store } from '../svc/fb.js';
import * as P from '../svc/paths.js';
import { writeLocalHist } from './hist.js';
import { paintNwButton, gotoLobby } from './lobby.js';
import { ME, S } from './state.js';
import { BALANCE } from './tuning.js';
import { $, setTxt, show, withTimeout, toast } from './ui.js';

/* ══════════════════════════════════════════════════════════════
   標點符號練習

   為什麼要單獨做：只有法杖會出標點，而標點正是詠唱題最容易翻車的地方
   （「不中斷的詠唱」那個天賦就是為了這個做的）。一般題庫裡標點夾在
   句子中間，學生打錯了也分不出是哪個符號不會打。這裡一次只練一個，
   而且直接把鍵位畫在完整鍵盤上。

   ── 鍵位規則（微軟注音）──
   鍵帽上「印在下排」的符號（, . ; [ ] \\）要按 **Ctrl**，
   「印在上排」的符號（! : ?）要按 **Shift**。
   這是實際輸入法的行為，不是我們自己編的——寫錯的話學生照著按會打不出來。
   ══════════════════════════════════════════════════════════════ */
const PUNCT_LESSONS = [
  { ch: '！', name: '驚嘆號', key: '1',  mod: 'Shift', use: '很興奮、很驚訝、大聲喊的時候' },
  { ch: '@',  name: '小老鼠', key: '2',  mod: 'Shift', use: '寫電子郵件的時候：abc@mail.com' },
  { ch: '~',  name: '波浪號', key: '`',  mod: 'Shift', use: '拉長聲音、「大約」的時候：好棒~　5~10 個' },
  { ch: '？', name: '問號',   key: '/',  mod: 'Shift', use: '問別人事情的時候' },
  { ch: '，', name: '逗號',   key: ',',  mod: 'Ctrl',  use: '句子還沒講完，中間喘一口氣的地方' },
  { ch: '。', name: '句號',   key: '.',  mod: 'Ctrl',  use: '一句話講完了' },
  { ch: '、', name: '頓號',   key: "'", mod: 'Ctrl',  use: '並列的東西中間：蘋果、香蕉、芭樂' },
  { ch: '「', name: '上引號', key: '[',  mod: 'Ctrl',  use: '別人說的話從這裡開始', pick: ['【', '「', '『', '〔'] },
  { ch: '」', name: '下引號', key: ']',  mod: 'Ctrl',  use: '別人說的話到這裡結束', pick: ['】', '」', '』', '〕'] }
];
const punctKeyLabel = p => `${p.mod} + ${p.key}`;

/* 完整鍵盤，排法跟普通難度的注音鍵盤一樣，另外補上標點會用到的
   [ ] ' 三顆（注音鍵盤沒有那幾顆）。有標點的鍵會在上面標出來。 */
const PUNCT_KEYBOARD = [
  [['`',''],['1','ㄅ'],['2','ㄉ'],['3','ˇ'],['4','ˋ'],['5','ㄓ'],['6','ˊ'],
   ['7','˙'],['8','ㄚ'],['9','ㄞ'],['0','ㄢ'],['-','ㄦ']],
  [['Q','ㄆ'],['W','ㄊ'],['E','ㄍ'],['R','ㄐ'],['T','ㄔ'],['Y','ㄗ'],
   ['U','ㄧ'],['I','ㄛ'],['O','ㄟ'],['P','ㄣ'],['[',''],[']','']],
  [['A','ㄇ'],['S','ㄋ'],['D','ㄎ'],['F','ㄑ'],['G','ㄕ'],['H','ㄘ'],
   ['J','ㄨ'],['K','ㄜ'],['L','ㄠ'],[';','ㄤ'],["'",'']],
  [['Z','ㄈ'],['X','ㄌ'],['C','ㄏ'],['V','ㄒ'],['B','ㄖ'],['N','ㄙ'],
   ['M','ㄩ'],[',','ㄝ'],['.','ㄡ'],['/','ㄥ']]
];

const PUNCT_STAGES = [
  { name: 'Shift 加一顆鍵', chs: ['！', '@', '~', '？'], practice: 3 },
  { name: 'Ctrl 加一顆鍵', chs: ['，', '。', '、', '「', '」'], practice: 3 }
];
/* 練習關卡數＋最後的打怪挑戰；punctStage 記「下一關的編號」，等於 PUNCT_TOTAL 就是全部通過 */
export const PUNCT_TOTAL = PUNCT_STAGES.length + 1;
const PUNCT_BY_CH = Object.fromEntries(PUNCT_LESSONS.map(p => [p.ch, p]));
const PUNCT_SENTENCES = ['你好嗎？', '太好了！', '蘋果、香蕉', '我來了。', '他說「好」', '吃飯，睡覺。', '哇！好大！', '你是誰？', '紅、黃、藍', '快跑！快跑！', '小明說「嗨！」', '好，走吧。', '好棒~', '哈哈~好玩！', '下雨了，快回家。'];
const PT_MON_HITS = 5;
export const PT = { stage: 0, queue: [], idx: 0, streak: 0, wrong: 0, active: false, lesson: false, phase: 'practice', teach: [], mon: null, mini: null, miniCh: '', demo: null, items: [] };

/* 標點用向量畫，不靠字型：不同字型把「：」「、」放的位置差很多（有的偏左下），臺灣的全形標點是置中的 */
const PUNCT_SVG = {
  '@': '<circle cx="50" cy="50" r="22" stroke-width="7" fill="none"/><circle cx="50" cy="50" r="8" stroke-width="6" fill="none"/><path d="M58 42 L58 58 Q58 64 66 62 Q74 60 72 46" stroke-width="6" fill="none"/>',
  '~': '<path d="M22 54 Q36 30 50 50 T78 46" stroke-width="9" fill="none"/>',
  '，': '<circle cx="52" cy="50" r="8"/><path d="M54 56 Q56 70 43 78" stroke-width="7" fill="none"/>',
  '。': '<circle cx="50" cy="50" r="11" stroke-width="7" fill="none"/>',
  '、': '<path d="M43 36 L58 62" stroke-width="9" fill="none"/>',
  '？': '<path d="M36 36 C36 20 64 20 64 38 C64 52 50 52 50 63" stroke-width="8" fill="none"/><circle cx="50" cy="79" r="5.5"/>',
  '！': '<path d="M50 20 L50 60" stroke-width="10" fill="none"/><circle cx="50" cy="79" r="6"/>',
  '：': '<circle cx="50" cy="36" r="8"/><circle cx="50" cy="64" r="8"/>',
  '；': '<circle cx="50" cy="34" r="8"/><circle cx="50" cy="58" r="8"/><path d="M52 63 Q54 76 43 83" stroke-width="7" fill="none"/>',
  '「': '<path d="M68 28 L46 28 L46 58" stroke-width="9" fill="none" stroke-linecap="butt" stroke-linejoin="miter"/>',
  '」': '<path d="M32 72 L54 72 L54 42" stroke-width="9" fill="none" stroke-linecap="butt" stroke-linejoin="miter"/>'
};
const punctSvg = (ch, px) => `<svg viewBox="0 0 100 100" ${px ? `width="${px}" height="${px}"` : ''} fill="currentColor" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">${PUNCT_SVG[ch] || ''}</svg>`;
const ptShuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const ptLearnedKey = () => P.LS.punctLearned(ME.docId);
const ptLearned = () => { try { return new Set(JSON.parse(localStorage.getItem(ptLearnedKey()) || '[]')); } catch (e) { return new Set(); } };
const ptLearn = ch => { const l = ptLearned(); l.add(ch); try { localStorage.setItem(ptLearnedKey(), JSON.stringify([...l])); } catch (e) { /* 存不了就下次再教一次 */ } };

function ptlKeyboard(q) {
  const keys = PUNCT_KEYBOARD.map(row => `<div class="dk-row">${row.map(([k]) => `<span class="dk${k === q.key ? ' dk-target' : ''}">${k}</span>`).join('')}</div>`).join('');
  const mods = ['Ctrl', 'Shift'].map(m => `<span class="dk wide${m === q.mod ? ' dk-mod' : ''}">${m}</span>`).join('');
  return keys + `<div class="dk-row">${mods}<span class="dk space">空白</span></div>`;
}

/* 打字動畫：教學視窗和練習時旁邊的小視窗共用。items 有多個標點時，依序演過去再重來 */
function makeDemo(host, items, onCycle) {
  host.innerHTML = '<div class="ptl-kb" data-step="0"></div><div class="ptl-input"><span class="ptl-in-label">輸入框</span><span class="ptl-typed"></span><span class="ptl-cur">▍</span></div><div class="ptl-cand"></div><div class="ptl-cap"></div>';
  const kb = host.querySelector('.ptl-kb'), typed = host.querySelector('.ptl-typed'), cand = host.querySelector('.ptl-cand'), cap = host.querySelector('.ptl-cap');
  let timers = [], stopped = false, cycles = 0;
  const steps = [];
  items.forEach(q => {
    const caps = q.pick
      ? [`看看「${q.ch}」怎麼打…`, `① 先按住 ${q.mod} 不要放`, `② 再按「${q.key}」，輸入框先出現「${q.pick[0]}」（還沒選好）`, `③ 看選字框，用 ↓ 方向鍵（或按前面的數字）選到「${q.ch}」`, `④ 按 Enter，輸入框變成「${q.ch}」了！`]
      : [`看看「${q.ch}」怎麼打…`, `① 先按住 ${q.mod} 不要放`, `② 再按一下「${q.key}」這顆鍵`, `③ 輸入框出現「${q.ch}」了！`];
    caps.forEach((c, n) => steps.push({ q, n, cap: c, last: n === caps.length - 1, ms: n === 0 ? 400 : n === caps.length - 1 ? 1500 : 1000 }));
  });
  const show = (st, i) => {
    const { q, n } = st;
    if (n === 0) kb.innerHTML = ptlKeyboard(q);
    kb.dataset.step = q.pick ? (n === 1 ? 1 : n === 2 ? 2 : 0) : Math.min(n, 3);
    cap.textContent = st.cap;
    typed.textContent = st.last ? q.ch : (q.pick && n >= 2 ? q.pick[0] : '');
    typed.classList.toggle('pop', st.last);
    if (q.pick && n >= 2 && !st.last) {
      cand.classList.add('show');
      cand.innerHTML = q.pick.map((c, k) => `<span class="ptl-c${(n === 3 ? c === q.ch : k === 0) ? ' on' : ''}"><small>${k + 1}</small>${c}</span>`).join('');
    } else cand.classList.remove('show');
  };
  const run = () => {
    let t = 0;
    steps.forEach((st, i) => { timers.push(setTimeout(() => { if (!stopped) show(st, i); }, t)); t += st.ms; });
    timers.push(setTimeout(() => { if (stopped) return; cycles++; if (cycles === 1 && onCycle) onCycle(); run(); }, t + 400));
  };
  run();
  return { stop() { stopped = true; timers.forEach(clearTimeout); timers = []; } };
}

/* 不用 disabled：被鎖住的按鈕按了沒反應，學生不知道為什麼，會以為壞掉 */
function ptlReady(on) { const b = $('ptl-done'); b.dataset.ready = on ? '1' : '0'; b.style.opacity = on ? '' : '.45'; }
function openPtLesson(items) {
  PT.lesson = true; PT.items = items;
  $('pt-input').disabled = true;
  const st = PUNCT_STAGES[PT.stage], one = items.length === 1;
  setTxt('ptl-badge', `第 ${PT.stage + 1} 關・一次看完`);
  $('ptl-marks').innerHTML = items.map(q => `<div class="ptl-mark">${punctSvg(q.ch, 40)}</div>`).join('');
  setTxt('ptl-name', one ? items[0].name : st.name);
  setTxt('ptl-use', one ? items[0].use : `${items.length} 個符號，每個演一次。不用跟著打，看完再練習。`);
  ptlReady(false);
  show('pt-lesson', true);
  const play = () => { if (PT.demo) PT.demo.stop(); PT.demo = makeDemo($('ptl-demo'), items, () => ptlReady(true)); };
  PT.replay = play; play();
}

export function closePtLesson(learned, advance) {
  if (PT.demo) { PT.demo.stop(); PT.demo = null; }
  if (learned) { PT.items.forEach(q => ptLearn(q.ch)); ptLearn('#' + PT.stage); }
  show('pt-lesson', false);
  PT.lesson = false;
  $('pt-input').disabled = false;
  if (advance && PT.active) ptNextTeach();
}

function ptNextTeach() {
  if (PT.teach.length) { openPtLesson(PT.teach.shift()); return; }
  paintPunctQuestion();
  setTimeout(() => $('pt-input').focus(), 60);
}

function startPtStage(si) {
  PT.stage = si;
  const st = PUNCT_STAGES[si], lessons = st.chs.map(c => PUNCT_BY_CH[c]);
  PT.queue = ptShuffle([...lessons]).slice(0, st.practice); PT.idx = 0; PT.phase = 'practice'; PT.miniCh = '';
  show('pt-prac', true); show('pt-mon', false);
  setTxt('pt-sub', `第 ${si + 1} / ${PUNCT_STAGES.length} 關：${st.name}・先看一遍，再練 ${st.practice} 個`);
  /* 已經過的關卡不用再看教學；ptLearned 只在本機，換電腦就沒了，所以以進度為準 */
  PT.teach = (ptLearned().has('#' + si) || si < PT.resumeFrom) ? [] : [lessons];
  ptNoteResume();
  ptNextTeach();
}

/* 回到上次停下的那一關。已全部通關的人是複習，照舊從第 1 關開始，也不記進度 */
function ptResumeStage() {
  if (!S.MY_HIST || S.MY_HIST.punctDone) return 0;
  return Math.max(0, Math.min(PUNCT_TOTAL - 1, S.MY_HIST.punctStage | 0));
}
function ptNoteResume() {
  if (!PT.resumeNote) return;
  const el = $('pt-sub');
  el.textContent = PT.resumeNote + '。' + el.textContent;
  PT.resumeNote = '';
}
/* 每過一關就記下一關的編號：本機先寫，雲端失敗不能卡住遊戲 */
async function ptSaveProgress(next) {
  if (S.MY_HIST && S.MY_HIST.punctDone) return;
  if (next <= ((S.MY_HIST && S.MY_HIST.punctStage) | 0)) return;
  S.MY_HIST = Object.assign({}, S.MY_HIST, { punctStage: next });
  writeLocalHist(ME.docId, S.MY_HIST);
  try {
    await withTimeout(store.set(db, P.scoreDoc(ME.docId), {
      className: ME.className, seat: ME.seat, name: ME.name, punctStage: next
    }, { merge: true }), 6000, '上傳逾時');
  } catch (e) { console.error('標點進度上傳失敗', e); }
}

export function startPunctDrill() {
  PT.streak = 0; PT.wrong = 0; PT.active = true; PT.lesson = false; PT.mon = null; PT.busy = false;
  $('pt-input').disabled = false; show('pt-lesson', false);
  show('screen-lobby', false); show('screen-login', false);
  show('app-header', false); show('btn-verlog', false);
  show('screen-punct', true);
  buildPunctPad();
  $('pt-feedback').textContent = '';
  ptPaintTicket();
  const from = ptResumeStage();
  PT.resumeFrom = from;
  PT.resumeNote = '';
  if (from > 0) {
    const names = Array.from({ length: from }, (_, i) => i + 1).join('、');
    PT.resumeNote = (from >= PUNCT_STAGES.length ? '從打怪挑戰繼續' : `從第 ${from + 1} 關繼續`) + `（第 ${names} 關已經過了）`;
    for (let i = 0; i < from; i++) { const el = document.querySelector(`#pt-ticket .st[data-i="${i}"]`); if (el) el.classList.add('on'); }
  }
  if (from >= PUNCT_STAGES.length) startPtMonster(); else startPtStage(from);
}

/* 鍵盤長得跟普通難度那排一樣（.zk），只是把標點標在對應的鍵上 */
function buildPunctPad() {
  const host = $('pt-keys');
  if (!host) return;
  host.innerHTML = '';
  const punctOf = key => PUNCT_LESSONS.filter(p => p.key === key);
  PUNCT_KEYBOARD.forEach((row, ri) => {
    const r = document.createElement('div');
    r.className = 'zp-row';
    if (ri > 0) r.style.paddingLeft = (ri * 10) + 'px';
    row.forEach(([key, zy]) => {
      const marks = punctOf(key);
      const k = document.createElement('div');
      k.className = 'zk ptk' + (marks.length ? ' has-punct' : '');
      k.dataset.key = key;
      k.innerHTML =
        `<span class="ptk-marks">${marks.map(m =>
            `<span class="ptk-mark" data-ch="${m.ch}">${m.ch}</span>`).join('')}</span>` +
        `<span class="zk-sym">${zy || '&nbsp;'}</span>` +
        `<span class="zk-key">${key}</span>`;
      r.appendChild(k);
    });
    host.appendChild(r);
  });
}

function paintPunctQuestion() {
  const q = PT.queue[PT.idx];
  if (!q) return;
  $('pt-mark').innerHTML = punctSvg(q.ch);
  setTxt('pt-name', q.name);
  setTxt('pt-use', q.use);
  $('pt-hint').innerHTML =
    `按 <b class="pt-key">${q.mod}</b> ＋ <b class="pt-key">${q.key}</b>` +
    (q.pick ? `，先出現「${q.pick[0]}」，再從選字框選「${q.ch}」` : '');
  setTxt('pt-progress', `${PT.idx} / ${PT.queue.length}`);
  setTxt('pt-streak', PT.streak);
  $('pt-input').value = '';
  /* 輔助面板：該按的那顆鍵亮起來，同一顆鍵上有兩個標點時
     （分號鍵的 ； 與 ：）只把要打的那一個標紅 */
  [...$('pt-keys').querySelectorAll('.ptk')].forEach(k => {
    const on = k.dataset.key === q.key;
    k.classList.toggle('lit', on);
    [...k.querySelectorAll('.ptk-mark')].forEach(m =>
      m.classList.toggle('want', on && m.dataset.ch === q.ch));
  });
  if (PT.miniCh !== q.ch) { if (PT.mini) PT.mini.stop(); PT.mini = makeDemo($('pt-mini'), [q]); PT.miniCh = q.ch; }
}

const PT_HALF = { ',': '，', '.': '。', '?': '？', '!': '！', ':': '：', ';': '；', '~': '～', '@': '＠' };
const ptNorm = t => [...String(t).replace(/\s+/g, '')].map(c => PT_HALF[c] || c).join('');

function paintMonster() {
  const m = PT.mon;
  if (!m.list || m.i >= m.list.length) { m.list = ptShuffle([...PUNCT_SENTENCES]); m.i = 0; if (m.list[0] === m.cur) m.list.push(m.list.shift()); }
  m.cur = m.list[m.i++];
  setTxt('ptm-text', m.cur);
  $('ptm-hp-i').style.width = (m.hp / PT_MON_HITS * 100) + '%';
  setTxt('pt-progress', `${PT_MON_HITS - m.hp} / ${PT_MON_HITS}`);
  setTxt('pt-streak', PT.streak);
  $('pt-input').value = '';
}

function startPtMonster() {
  PT.phase = 'monster';
  if (PT.mini) { PT.mini.stop(); PT.mini = null; }
  PT.mon = { hp: PT_MON_HITS, cur: '', list: null, i: 0 };
  show('pt-prac', false); show('pt-mon', true);
  setTxt('pt-sub', '最後挑戰：打怪！字和標點混在一起打');
  ptNoteResume();
  [...$('pt-keys').querySelectorAll('.ptk')].forEach(k => k.classList.remove('lit'));
  $('ptm-cv').replaceChildren(PX.canvas('monster', 'coo', 5, false));
  $('pt-feedback').textContent = '';
  paintMonster();
  setTimeout(() => $('pt-input').focus(), 60);
}

function ptStageDone() {
  if (PT.busy) return;
  ptStamp(PT.stage); ptBanner(`第 ${PT.stage + 1} 關通過！`);
  ptSaveProgress(PT.stage + 1);
  if (PT.stage + 1 < PUNCT_STAGES.length) {
    PT.busy = true;
    const fb = $('pt-feedback'); fb.style.color = 'var(--gr)'; fb.textContent = '🎉 過關！下一關…';
    $('pt-input').disabled = true;
    setTimeout(() => { PT.busy = false; if (!PT.active) return; $('pt-input').disabled = false; fb.textContent = ''; startPtStage(PT.stage + 1); }, 1500);
  } else startPtMonster();
}

/* 特效與裝飾：過關蓋章、星星噴發、標題橫幅 */
function ptPaintTicket() {
  const el = $('pt-ticket'); if (!el) return;
  el.innerHTML = ['Shift', 'Ctrl', '打怪'].map((t, i) => `<span class="st" data-i="${i}">${t}</span>`).join('') +
    '<span class="tk">🏅 三關全過，標點挑戰通關！</span>';
}
function ptBurst(el, n = 22, icons = ['✨', '⭐', '🌟', '💫', '🎉']) {
  const r = (el || $('pt-stage')).getBoundingClientRect(), box = document.createElement('div'); box.className = 'pt-fx';
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i'), a = Math.random() * 6.28, d = 70 + Math.random() * 170;
    p.textContent = icons[i % icons.length]; p.style.left = (r.left + r.width / 2) + 'px'; p.style.top = (r.top + r.height / 2) + 'px';
    p.style.setProperty('--dx', Math.cos(a) * d + 'px'); p.style.setProperty('--dy', Math.sin(a) * d - 40 + 'px'); p.style.setProperty('--r', Math.random() * 360 + 'deg'); p.style.fontSize = (14 + Math.random() * 16) + 'px';
    box.appendChild(p);
  }
  document.body.appendChild(box); setTimeout(() => box.remove(), 1400);
}
function ptStamp(i) {
  const el = document.querySelector(`#pt-ticket .st[data-i="${i}"]`);
  if (el) { el.classList.add('on'); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
  ptBurst(el, 16);
}
function ptBanner(text) { const b = document.createElement('div'); b.className = 'pt-banner'; b.textContent = text; document.body.appendChild(b); setTimeout(() => b.remove(), 1500); }

export function submitPunct() {
  if (!PT.active || PT.lesson || PT.busy) return;
  const fb = $('pt-feedback');
  const val = ($('pt-input').value || '').trim();
  if (!val) return;
  if (PT.phase === 'monster') {
    const ok = ptNorm(val) === ptNorm(PT.mon.cur);
    if (ok) {
      PT.streak++; PT.mon.hp--;
      const cv = $('ptm-cv'); cv.classList.remove('hit'); void cv.offsetWidth; cv.classList.add('hit');
      fb.style.color = 'var(--gr)'; fb.textContent = '✓ 打中了！'; ptBurst($('ptm-cv'), 8, ['💥', '✨']);
      if (PT.mon.hp <= 0) { $('ptm-hp-i').style.width = '0'; finishPunctDrill(); return; }
      paintMonster();
      setTimeout(() => { if (PT.active) fb.textContent = ''; }, 700);
    } else {
      PT.streak = 0; PT.wrong++;
      fb.style.color = '#ff8a9c'; fb.textContent = '✗ 不一樣喔，標點符號也要打對';
      $('pt-input').value = ''; setTxt('pt-streak', 0);
    }
    return;
  }
  const q = PT.queue[PT.idx];
  if (!q) return;
  /* 這裡不能用遊戲本體那套放寬的標點等價類——那是為了「打字時不要因為
     形狀吵架」而放寬的，但這個練習的目的就是分辨形狀，逗號跟頓號
     必須算不一樣。所以改成嚴格比對，只容許全形／半形的差異。 */
  const ok = [...val].length === 1 && samePunct(val, q.ch);
  if (ok) {
    PT.streak++; PT.idx++;
    fb.textContent = '✓ 對了！';
    fb.style.color = 'var(--gr)';
    const cell = $('pt-cell'); cell.classList.remove('pt-spark'); void cell.offsetWidth; cell.classList.add('pt-spark'); ptBurst(cell, 7);
  } else {
    PT.streak = 0; PT.wrong++;
    fb.textContent = q.pick && val === q.pick[0] ? `✗ 那是「${val}」，還要從選字框選「${q.ch}」` : `✗ 那是「${val}」，要打的是「${q.ch}」`;
    fb.style.color = '#ff8a9c';
    $('pt-input').value = '';
    setTxt('pt-streak', PT.streak);
    return;                       // 打錯不前進，同一題再來一次
  }
  if (PT.idx >= PT.queue.length) { setTxt('pt-progress', `${PT.queue.length} / ${PT.queue.length}`); ptStageDone(); return; }
  paintPunctQuestion();
  setTimeout(() => { if (PT.active) fb.textContent = ''; }, 700);
}
/* 只把「同一個標點的半形寫法」當成對，其餘一律算錯 */
const PUNCT_SAME = {
  '，': [',', '，'], '。': ['.', '。'], '、': ['、', "'"],
  '？': ['?', '？'], '！': ['!', '！'], '@': ['@', '＠'], '~': ['~', '～'],
  '「': ['「'], '」': ['」']
};
const samePunct = (typed, want) => (PUNCT_SAME[want] || [want]).includes(typed);

export function skipPunct() {
  if (!PT.active || PT.lesson || PT.busy) return;
  PT.streak = 0; PT.wrong++;
  if (PT.phase === 'monster') { paintMonster(); return; }
  PT.idx++;
  if (PT.idx >= PT.queue.length) { ptStageDone(); return; }
  paintPunctQuestion();
}

async function finishPunctDrill() {
  PT.active = false;
  const first = !(S.MY_HIST && S.MY_HIST.punctDone);
  const pts = first ? BALANCE.train.punctFirst : BALANCE.train.punctAgain;
  const perfect = PT.wrong === 0;
  const bonus = perfect ? BALANCE.train.punctPerfect : 0;
  const total = pts + bonus;

  setTxt('ptm-text', perfect ? '全對！打倒牠了！' : '打倒牠了！');
  ptStamp(2); ptBanner(first ? '🏅 標點挑戰通關！' : '三關全過！'); setTimeout(() => ptBurst(null, 40), 250);
  setTxt('pt-sub', `打錯 ${PT.wrong} 次`);
  const fb = $('pt-feedback');
  fb.style.color = 'var(--gr)';
  fb.textContent = `成長點數 +${total}` + (bonus ? `（全對再加 ${bonus}）` : '') + (first ? '　🏅 標點挑戰通關！' : '');
  setTxt('pt-progress', `${PT_MON_HITS} / ${PT_MON_HITS}`);

  /* 寫回點數。訓練場不寫 plays、不寫任何 best*／last*——
     這不是一場戰鬥，不該污染成績與排行。 */
  S.MY_HIST = Object.assign({}, S.MY_HIST, {
    growthPts: ((S.MY_HIST && S.MY_HIST.growthPts) || 0) + total,
    growthTotal: ((S.MY_HIST && S.MY_HIST.growthTotal) || 0) + total,
    punctDone: true, punctStage: PUNCT_TOTAL, lastPlayedMs: Date.now()
  });
  writeLocalHist(ME.docId, S.MY_HIST);
  try {
    await withTimeout(store.set(db, P.scoreDoc(ME.docId), {
      className: ME.className, seat: ME.seat, name: ME.name,
      growthPts: S.MY_HIST.growthPts, growthTotal: S.MY_HIST.growthTotal,
      punctDone: true, punctStage: PUNCT_TOTAL, lastPlayedAt: serverTimestamp()
    }, { merge: true }), 6000, '上傳逾時');
  } catch (e) {
    console.error('標點練習上傳失敗', e);
    toast('點數拿到了，但還沒存到雲端', 2600);
  }
  /* 打完就開放：之後的 gate() 看 punctDone（雲端也有存，換電腦不會不見） */
  if (first && S.NWG) { S.NWG.ticket(); paintNwButton(); }
  setTimeout(() => { if (!PT.active) quitPunctDrill(); }, 2600);
}

export function quitPunctDrill() {
  PT.active = false;
  closePtLesson(false, false);
  if (PT.mini) { PT.mini.stop(); PT.mini = null; }
  show('screen-punct', false);
  gotoLobby();
}
