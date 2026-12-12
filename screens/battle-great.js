/* 大劍的力量條接進戰鬥（GDD §10.3；規則與參數在 core/combat/great.js、data/weapon-great.js）。
   為什麼獨立一檔：battle.js 有行數上限、只准減不准增；力量條要的狀態、畫面、計時全收在這裡，battle.js 只留幾處呼叫。
   流程：整題打對 → 這一下的傷害先記著（S.great）、跳出左右擺的力量條 → 按 Enter 停下，停在哪格就乘幾倍 → 才真的打到魔物。
   沒全對照一般打，不出力量條；擺超過 timeout 沒按、倒下了，一律當 ×1，不會卡住下一題。 */
import { GREAT } from '../data/weapon-great.js';
import { greatPos, greatZone, greatStop, canDodge } from '../core/combat/great.js';

const COLOR = { gray: '#8a949e', yellow: '#f2d94a', gold: '#ff9f1c' };
/** 力量條的格子（寬度照 zones，每格寫倍數，色弱的人也看得出哪格最大） @returns {string} */
export const greatBarHtml = (zones = GREAT.zones) => zones.map(([w, mul, c]) => `<i style="flex:${w};background:${COLOR[c]}">×${mul}</i>`).join('');
/** 停下來時的 [倍率, 顏色]；t＝力量條出現後過了幾秒 @param {number} t @returns {[number, string]} */
export const greatResult = t => [greatStop(t), t >= GREAT.timeout ? 'gray' : greatZone(greatPos(t))[1]];

/**
 * @param {any} S  戰鬥狀態（battle.js 的 S）；S.great＝{ t0, dmg, note }，沒有力量條時是 null
 * @param {{ root: HTMLElement, nowS: () => number, hit: (dmg: number, note?: string, color?: string) => void, banner: (t: string, c?: string, small?: boolean) => void }} api
 */
export function greatHooks(S, api) {
  S.great = null;
  let el = null, mk = null;
  const show = () => {
    if (!el) {
      el = document.createElement('div'); el.id = 'nwb-great'; el.className = 'px-panel';
      el.style.cssText = 'position:absolute;left:50%;bottom:10px;transform:translateX(-50%);width:min(520px,84%);z-index:6;padding:6px 10px;text-align:center';
      el.innerHTML = `<div class="px-text" style="font-size:.85em;margin-bottom:4px">力量條！在金色的地方按 <b style="color:#ffd98a">Enter</b></div>
        <div style="position:relative;display:flex;height:22px;border:2px solid #1a1208;font-size:.8em;line-height:18px;color:#1a1208;font-weight:bold">${greatBarHtml()}<b id="nwb-great-mk" style="position:absolute;top:-4px;bottom:-4px;width:4px;margin-left:-2px;background:#fff;border:1px solid #000;left:0"></b></div>`;
      api.root.appendChild(el); mk = el.querySelector('#nwb-great-mk');
    }
    el.style.display = 'block';
  };
  /* 停下：算倍率、才真的打到魔物 */
  function resolve(T, noPress) {
    const g = S.great; if (!g) return;
    S.great = null; if (el) el.style.display = 'none';
    const [mul, c] = greatResult(noPress ? GREAT.timeout : T - g.t0);   // 沒按就送出下一題＝沒按，當 ×1
    if (S.over) return;
    if (mul > 1) api.banner(mul >= 3 ? '金色！力量 ×3' : `力量 ×${mul}`, c === 'gold' ? '#ffb020' : '#f2d94a', true);
    api.hit(Math.max(1, Math.round(g.dmg * mul)), `力量 ×${mul}${g.note ? '　' + g.note : ''}`, c === 'gold' ? '#ffb020' : undefined);
  }
  return {
    /** 大劍不能換線閃避（只能舉盾） */
    noDodge: !canDodge('great'),
    /** 一下打擊要出手時：全對才跳力量條，其他照一般打 */
    hit(perfect, dmg, note) {
      if (S.great) resolve(api.nowS(), true);
      if (!perfect || S.over) { api.hit(dmg, note); return; }
      S.great = { t0: api.nowS(), dmg, note: note || '' }; show();
    },
    /** 輸入框空著按 Enter：有力量條就停下並回傳 true（這下 Enter 不當送出，空不空由 battle.js 判斷）；按住不放的連發不算 */
    stop(T, repeat) { if (!S.great) return false; if (!repeat) resolve(T); return true; },
    /** 每格呼叫：移動標記；逾時、倒下、戰鬥結束就當 ×1 停下 */
    tick(T) {
      const g = S.great; if (!g) return;
      if (S.over || S.me.down || T - g.t0 >= GREAT.timeout) { resolve(T); return; }
      if (mk) mk.style.left = (greatPos(T - g.t0) * 100) + '%';
    },
    /** 底下那條小條的位置與文字 */
    label: () => S.great ? '力量條　按 Enter 停下' : '打對整題 → 力量條'
  };
}
