import { MONSTERS } from '../../data/monsters.js';
import { UST_COLORS, UST_ID } from '../../data/ust.js';
import { bugCoins } from './rewards.js';

/* 抓蟲獎勵（老師 2026-12-17：照他現在的進度，強化石、材料這類隨機給，不發武器）。
   為什麼獨立一檔：rewards.js 是共用的小檔，這裡要看魔物資料表，不想讓它多一條依賴。
   進度只看圖鑑（dex）：打過哪些魔物，就只給那些魔物掉的材料，強化石的顏色最高到他拿得到的那一階。
   種類：材料、強化石、字元；嚴重度 1／2／3 決定從這三種裡隨機抽幾種（小 1、中 2、大 3），所以大問題三種都有。 */
const COLOR_RANK = { gray: 0, green: 1, blue: 2 };

/**
 * @param {any} nw 學生存檔（只讀 dex）
 * @param {any} sev 嚴重度 1～3
 * @param {() => number} [rnd] 測試用，預設 Math.random
 * @returns {{ type: string, key?: string, n: number }[]}
 */
export function bugRewardItems(nw, sev, rnd = Math.random) {
  const pick = a => a[Math.min(a.length - 1, Math.floor(rnd() * a.length))];
  const dex = Object.keys((nw && nw.dex) || {}).filter(id => MONSTERS[id] && Array.isArray(MONSTERS[id].drops) && MONSTERS[id].drops.length);
  const drops = dex.flatMap(id => MONSTERS[id].drops);
  const top = drops.reduce((m, d) => Math.max(m, COLOR_RANK[d[2]] ?? 0), 0);
  const colors = UST_COLORS.filter(c => COLOR_RANK[c] <= top);
  const kinds = { coins: () => ({ type: 'coins', n: bugCoins(sev) }), ust: () => ({ type: 'mat', key: UST_ID[pick(colors)], n: 1 }) };
  if (drops.length) kinds.mat = () => { const d = pick(drops); return { type: 'mat', key: d[0], n: d[3] + Math.floor(rnd() * (d[4] - d[3] + 1)) }; };
  const names = Object.keys(kinds), want = Math.min(names.length, Math.max(1, Math.min(3, Math.floor(+sev) || 1))), out = [];
  while (out.length < want) { const k = names.splice(Math.floor(rnd() * names.length), 1)[0]; out.push(kinds[k]()); }
  return out;
}

/** 信裡與紀錄用的文字：「狼毛 ×2、藍強化石 ×1、30 字元」。matName 由呼叫端傳（教師頁用 MAT_INFO） */
export const bugRewardText = (items, matName) => items.map(r => (r.type === 'coins' ? `${r.n} 字元` : `${matName(r.key)} ×${r.n}`)).join('、');
