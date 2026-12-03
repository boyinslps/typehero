/* 舊控制台：注音校對台。 */
import { loadXlsx } from '../svc/lazy.js';
import { IS_PUNCT } from './questions.js';
import { POOL_LABEL_HTML, POOL_LABEL } from './result.js';
import { POOL_KEYS, BANK, S } from './state.js';
import { $, toast } from './ui.js';

/* ── 注音校對台 ─────────────────────────────────────── */
let polyOnly = false;
function polyMap() {
  const m = new Map();
  POOL_KEYS.forEach(k => BANK[k].forEach(q => {
    const cs = [...q.t], zs = q.z.trim().split(/\s+/);
    cs.forEach((c, i) => {
      if (IS_PUNCT(c) || zs[i] === '-') return;
      if (!m.has(c)) m.set(c, new Set());
      m.get(c).add(zs[i]);
    });
  }));
  return m;
}
export function buildProofreader() {
  const pm = polyMap();
  let total = 0, missing = 0;
  const polySet = new Set([...pm.entries()].filter(([, s]) => s.size > 1).map(([c]) => c));

  const host = $('proof-list');
  host.innerHTML = '';
  POOL_KEYS.forEach(k => {
    const block = document.createElement('div');
    let rows = '';
    BANK[k].forEach((q, qi) => {
      const cs = [...q.t], zs = q.z.trim().split(/\s+/);
      let cells = '', hasPoly = false;
      cs.forEach((c, ci) => {
        const isP = IS_PUNCT(c);
        const z = zs[ci] || '';
        if (!isP) { total++; if (!z || z === '-') missing++; }
        const bad = polySet.has(c);
        if (bad) hasPoly = true;
        cells += `<div class="text-center shrink-0" style="width:62px">
          <div class="text-xl leading-tight">${c}</div>
          <div class="w-full text-center text-[11px] p-1 rounded mono"
               style="border:1px solid ${bad ? '#ff6b81' : 'var(--line)'};
                      color:${isP ? 'var(--dim2)' : 'var(--ink)'}">${z || '—'}</div></div>`;
      });
      if (polyOnly && !hasPoly) return;
      rows += `<div class="mb-3">
        <div class="text-[11px] mb-1" style="color:var(--dim)">${q.t}</div>
        <div class="flex flex-wrap gap-1">${cells}</div></div>`;
    });
    if (!rows) return;
    block.innerHTML = `<div class="font-bold text-sm mb-2 pb-1"
      style="border-bottom:1px solid var(--line)">${POOL_LABEL_HTML(k)}</div>${rows}`;
    host.appendChild(block);
  });

  $('proof-total').textContent   = total;
  $('proof-uniq').textContent    = pm.size;
  $('proof-poly').textContent    = polySet.size;
  $('proof-missing').textContent = missing;
  $('proof-only-poly').style.background = polyOnly ? 'var(--gold)' : 'transparent';
  $('proof-only-poly').style.color      = polyOnly ? '#1b1830' : 'var(--ink)';
  $('proof-msg').textContent =
    `題目來源：${S.BANK_SOURCE}　·　要修改請編輯 assets/banks/ 底下的 JSON 檔`;
}
export function togglePolyFilter() { polyOnly = !polyOnly; buildProofreader(); }

export async function exportProofSheet() {
  const pm = polyMap();
  const polySet = new Set([...pm.entries()].filter(([, s]) => s.size > 1).map(([c]) => c));
  const rows = [['題庫', '題號', '題目', '第幾字', '字', '注音', '是否破音字']];
  POOL_KEYS.forEach(k => BANK[k].forEach((q, qi) => {
    const cs = [...q.t], zs = q.z.trim().split(/\s+/);
    cs.forEach((c, ci) => {
      if (IS_PUNCT(c)) return;
      rows.push([POOL_LABEL(k), qi + 1, q.t, ci + 1, c, zs[ci] || '', polySet.has(c) ? '★ 請確認' : '']);
    });
  }));
  const XLSX = await loadXlsx().catch(() => null);
  if (!XLSX) { toast("Excel 工具載入失敗，請確認網路後再試"); return; }
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [{ wch: 16 }, { wch: 6 }, { wch: 34 }, { wch: 7 }, { wch: 6 }, { wch: 12 }, { wch: 12 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '注音校對表');
  XLSX.writeFile(wb, `注音校對表_${new Date().toLocaleDateString('zh-TW').replace(/\//g, '-')}.xlsx`);
}
