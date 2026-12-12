/* 為什麼有這個檔：教師頁榮譽碑的 HR／戰力分頁（即時查 mg_scores，不用按「更新榜單」），
   拆出來是因為 tab-rank.js 是舊大檔、行數只能減不能增。 */
import { readLevelBoard } from '../svc/level-board.js';
import { fb, db } from './fb.js';
import { esc, errText } from './util.js';

const medal = r => (r >= 1 && r <= 3 ? ['🥇', '🥈', '🥉'][r - 1] : String(r));

/** @param {() => void} repaint */
export function createLevels(repaint) {
  const data = new Map(), err = new Map(), busy = new Set();
  const kick = g => {
    if (data.has(g) || err.has(g) || busy.has(g)) return;
    busy.add(g);
    readLevelBoard({ fb, db, withTimeout: p => p }, g === 'all' ? { kind: 'school' } : { kind: 'grade', grade: g }).then(v => data.set(g, v), e => err.set(g, errText(e))).finally(() => { busy.delete(g); repaint(); });
  };
  const reset = g => { data.delete(g); err.delete(g); };
  const html = (g, key) => {
    if (err.has(g)) return `<p class="warn" data-rk-levelerr>讀不到：${esc(err.get(g))}<br>第一次用要到 Firebase 主控台建索引（錯誤訊息裡有連結），建好再按重新整理。</p><button class="px-btn sm" data-rk-levelreload>🔄 重新整理</button>`;
    if (!data.has(g)) { kick(g); return '<p class="dim">讀取中…</p>'; }
    const L = data.get(g)[key], unit = { hr: 'HR ', pw: '戰力 ', main: '主線 ', exp: '探索 ' }[key];
    return `<div class="row" style="margin:4px 0"><span class="dim">即時榜單，學生看到的就是這份。同學要再存檔一次才會有排序欄位。</span><button class="px-btn sm" data-rk-levelreload>🔄 重新整理</button></div>`
      + (L.length ? L.map(r => `<div class="rk-row" data-rk-row="${esc(r.id)}" style="display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center;padding:6px 4px;border-bottom:1px solid var(--line)"><b style="min-width:2.2em">${medal(r.r)}</b><span style="flex:1 1 11em;min-width:0;overflow-wrap:anywhere">${esc(`${r.c}・${r.s}號 ${r.n}`)}</span><b>${unit}${r.v}</b></div>`).join('') : '<p class="dim" data-rk-empty>這個年級還沒有人上榜。學生打完一場、存檔更新後就會出現在這裡。</p>');
  };
  return { html, reset };
}
