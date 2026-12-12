/* 英文魔物（機械蟹、海盜章魚，ask:'english'，GDD §9.3）接進戰鬥：出題、一個字母一格、大小寫不分、注音輸入法的提醒。
   為什麼獨立一檔：battle.js 有行數上限、只准減不准增；英文要的出題、畫面、輸入法偵測全收在這裡，battle.js 只留幾處呼叫。
   只有題庫真的載到英文題時 battle.js 才會建這個（mode＝'english'）；載不到就整場照舊打詞語，提示也不會出現。 */
import { englishPool, englishFlurry, englishChant, englishUnits, enCanon, enJudge } from '../core/combat/english.js';

const CSS = `
#nwb-q[data-mode=english] .zy-han{font-family:ui-monospace,Consolas,"Courier New",monospace;font-size:1.3em;line-height:1.1}
#nwb-q[data-mode=english] .en-sp .zy-han{display:inline-block;min-width:.6em;white-space:pre;border-bottom:3px dotted #6a6f98}
#nwb-q[data-mode=english][data-mean]::after{content:attr(data-mean);flex-basis:100%;font-size:.42em;color:#aab0d8;font-family:inherit}
.nwb-en-warn{animation-duration:2.6s!important;font-size:2em;white-space:normal;text-align:center;width:90%;color:#ffd98a}`;
const IME = /[㄀-ㄯˊˇˋ˙一-鿿]/;   // 注音符號、聲調、漢字：輸入框裡出現這些＝還在注音輸入法
const WARN = '這隻要打英文！按 Shift 切換';

/** @param {{ C: any, inp: HTMLInputElement, host: HTMLElement, ov: HTMLElement, side: HTMLElement, tierIdx: () => number, maxChars: number }} o */
export function englishHooks(o) {
  const { C, inp, host, ov, side } = o, bank = () => C.q.pool('nw_english');
  if (!document.getElementById('nwb-en-style')) { const st = document.createElement('style'); st.id = 'nwb-en-style'; st.textContent = CSS; document.head.appendChild(st); }
  let warnAt = -9;
  /* 大字、停久一點（一般 banner 1.1 秒就消失，孩子來不及看） */
  const warn = () => {
    const t = performance.now() / 1000; if (t - warnAt < 3) return; warnAt = t;
    const b = document.createElement('div'); b.className = 'nwb2-banner nwb-en-warn'; b.textContent = '⌨ ' + WARN;
    ov.appendChild(b); setTimeout(() => b.remove(), 2600);
  };
  inp.addEventListener('compositionstart', warn);
  inp.addEventListener('input', () => { if (IME.test(inp.value)) warn(); });   // 有些輸入法不送 composition 事件，直接把字放進來
  side.insertAdjacentHTML('beforeend', '<br><b style="color:#ffd98a">這隻打英文</b><br>大寫小寫都可以');
  setTimeout(warn, 300);   // 一場開始先提醒一次
  return {
    q: Object.assign({}, C.q, { canon: enCanon(C.q.canon), judge: enJudge(C.q.judge) }),
    pool: () => englishPool(bank(), o.tierIdx(), o.maxChars),
    flurry: (/** @type {number} */ n, /** @type {string} */ sp) => englishFlurry(bank(), o.tierIdx(), o.maxChars, n, sp),
    chant: () => englishChant(bank()),
    units: (/** @type {any} */ q) => englishUnits(q) || C.q.questionUnits(q, 'hanzi'),
    /* 題目畫好之後：下面一行小字中文意思、空白那一格畫底線（不能多塞子元素：paintProgress 用 children[i] 對第 i 個字母） */
    shown: (/** @type {any} */ q) => {
      host.dataset.mean = q && q.z && q.z !== '-' ? q.z : '';
      [...host.children].forEach((el, i) => el.classList.toggle('en-sp', [...q.t][i] === ' '));
    }
  };
}
