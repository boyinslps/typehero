/* 強化石（data/ust.js）的規則，純函式。為什麼獨立一檔：forge.js／materials.js 有行數上限，規則放一起比較好對。
   · 那隻魔物的裝備（掉落的 29 件、主題武器）：+1～+4 缺的材料，最多補 floor(要幾個 × UST_CAP) 個；+5 不能補。所以 +1、+2（要 1 個）還是一定要打那隻魔物。
   · 沒有魔物的裝備（初心武器、布套、舊打造、老師送的）：照舊「同色以上任意材料」，不夠的整份都能用強化石補。
   · 只能用同色以上的石頭，先用顏色低的。一般的「任意材料」不會挑到強化石（materials.js 的 pickAny 會跳過），免得不知不覺被用掉。 */
import { UST_COLORS, UST_ID, UST_CAP } from '../../data/ust.js';

export const isUst = id => typeof id === 'string' && id.startsWith('ust_');
const rank = c => Math.max(0, UST_COLORS.indexOf(c));

/**
 * 這次強化可以用多少強化石補。
 * @param {any} nw
 * @param {{ c: string, p: number }} it
 * @param {{ have: number }} pk  這次那份材料（upMaterial 或 pickAny 的結果）
 * @param {number} n  要幾個
 * @param {boolean} mon  是那隻魔物的材料（upMaterial 有結果）
 * @returns {{ use: Record<string, number>, n: number, max: number, have: number, color: string }}
 */
export function ustFill(nw, it, pk, n, mon) {
  const color = it.c, ids = UST_COLORS.includes(color) ? UST_COLORS.slice(rank(color)).map(c => UST_ID[c]) : [];   // 紫以上的裝備沒有對應的強化石
  const max = !ids.length ? 0 : mon ? (it.p >= 4 ? 0 : Math.floor(n * UST_CAP)) : n;
  const have = ids.reduce((a, id) => a + ((nw.mats && nw.mats[id]) || 0), 0);
  let left = Math.min(max, have, Math.max(0, n - (pk.have || 0)));
  const out = { use: {}, n: left, max, have, color };
  for (const id of ids) { if (left <= 0) break; const t = Math.min(left, (nw.mats && nw.mats[id]) || 0); if (t) { out.use[id] = t; left -= t; } }
  return out;
}

/** 分解多掉的強化石：綠色以上的裝備掉一顆低一階的（低一階沒有對應的石頭時給最高的藍）；灰色的不掉 */
export function ustSalvage(color) {
  const q = ['gray', 'green', 'blue', 'purple', 'orange', 'gold'].indexOf(color);
  return q >= 1 ? { [UST_ID[UST_COLORS[Math.min(q - 1, UST_COLORS.length - 1)]]]: 1 } : {};
}
