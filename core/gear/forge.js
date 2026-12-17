import { BP_PITY, BP_RATE } from '../../data/rewards.js'; import { upMaterial } from './up-mat.js'; import { ustFill } from './ust.js'; import { lootOn } from './formula.js';
import { CLOTH_BPS, COLOR_MUL, GEAR_COLORS, GEAR_DEFS, GEAR_MAX, GEAR_MAX_P, UP_COINS, UP_MATS } from '../../data/gear.js';
import { COLOR_NAME, MAT_INFO } from '../../data/mats.js';
import { MONSTERS } from '../../data/monsters.js';
import { defColors, equippedItem, gearDef, gearItem, itemPower } from './items.js';
import { gearStats } from './stats.js';
import { bpKnown, pickAny } from './materials.js';
import { syncLegacy } from './legacy.js'; import { GIFT_LV_MAX } from '../../data/gear-loot.js';
import { gearFields } from './fields.js';
/** @typedef {import('../save/types.js').NwSave} NwSave */
/** @typedef {import('../save/types.js').GearItem} GearItem */
/* newGearId／doCraft／giveGear 的 now 預設值＝原本函式裡直接呼叫的 Date.now()，輸出不變；
   做成參數是為了讓測試能凍結時間，也讓 core 不直接讀時鐘。 */

/* 打造前檢查：回 { ok, why, lack:[{what, need, have}], use, coins, rec }。lack 的 what 寫給孩子看：「柔軟絨毛」「字元」 */
/**
 * @param {NwSave} nw
 * @param {string} key
 * @param {string} c
 * @param {any} [prefer]
 * @returns {any}
 */
export function craftCheck(nw, key, c, prefer) {
  const d = Object.prototype.hasOwnProperty.call(GEAR_DEFS, key) ? GEAR_DEFS[key] : null;
  const rec = d && d.ver[c];
  const out = { ok: false, why: '', lack: [], use: {}, coins: 0, rec: rec || null, def: d };
  if (!d || !rec) { out.why = '這個做不出來'; return out; }
  /* 圖紙沒學、裝備滿了：材料還是照算（畫面要列），但不能做（blocked） */
  const blocked = !bpKnown(nw, d) ? '還沒學會這張圖紙' : (nw.gear || []).length >= GEAR_MAX ? `裝備已經 ${GEAR_MAX} 件了，之後開放「分解」就能整理` : '';
  out.coins = rec.coins; out.blocked = !!blocked;
  if (nw.coins < rec.coins) out.lack.push({ what: '字元', need: rec.coins, have: nw.coins, short: rec.coins - nw.coins });
  if (rec.mats) {
    for (const [id, n] of rec.mats) {
      const have = (nw.mats && nw.mats[id]) || 0; out.use[id] = n;
      if (have < n) out.lack.push({ what: (MAT_INFO[id] || [id])[0], need: n, have, short: n - have });
    }
  }
  if (rec.any) {
    const [col, n] = rec.any, pk = pickAny(nw, col, n, { exact: true, prefer });
    Object.assign(out.use, pk.use); out.any = pk;
    if (!pk.ok) out.lack.push({ what: `${COLOR_NAME[col]}色材料`, need: n, have: pk.have, short: pk.short });
  }
  out.ok = !out.lack.length && !blocked;
  out.why = blocked || (out.ok ? '' : '材料或字元還不夠');
  return out;
}
/**
 * @param {NwSave} nw
 * @param {number} [now]
 * @returns {string}
 */
export function newGearId(nw, now = Date.now()) {
  const used = new Set((nw.gear || []).map(g => g.id));
  for (let i = 0; i < 50; i++) {
    const id = 'g' + Math.floor(Math.random() * 36 ** 4).toString(36).padStart(4, '0');
    if (!used.has(id)) return id;
  }
  return 'g' + now.toString(36);
}
/* 照 craftCheck 扣材料與字元、放進一件 +0 的新裝備；不夠就回 null、什麼都不動 */
/**
 * @param {NwSave} nw
 * @param {string} key
 * @param {string} c
 * @param {any} [prefer]
 * @param {number} [t]
 * @param {number} [now]
 * @returns {GearItem|null}
 */
export function doCraft(nw, key, c, prefer, t, now = Date.now()) {
  const ck = craftCheck(nw, key, c, prefer);
  if (!ck.ok) return null;
  nw.coins -= ck.coins;
  for (const [id, n] of Object.entries(ck.use)) { nw.mats[id] -= n; if (nw.mats[id] <= 0) delete nw.mats[id]; }
  const it = gearFields({ id: newGearId(nw), k: key, c, p: 0, t: t || now });
  nw.gear.push(it);
  nw.forge.made = (nw.forge.made || 0) + 1;
  return it;
}
/* ── 強化 +1～+5：一定成功、不會壞、不會掉級（SPEC §3.6）── */
/**
 * @param {GearItem} it
 * @returns {{ coins: number, mats: number }|null}
 */
export const upCost = it => it.p >= GEAR_MAX_P ? null : { coins: UP_COINS[it.p] * (COLOR_MUL[it.c] || 1), mats: UP_MATS[it.p] };
/**
 * @param {NwSave} nw
 * @param {string} id
 * @param {any} [prefer]
 * @returns {any}
 */
export function upCheck(nw, id, prefer) {
  const it = gearItem(nw, id), out = { ok: false, why: '', lack: [], use: {}, coins: 0, it, cost: null };
  if (!it) { out.why = '找不到這件裝備'; return out; }
  out.cost = upCost(it);
  if (!out.cost) { out.why = '現在最高強化到 +5，+6 以上之後開放'; return out; }
  out.coins = out.cost.coins;
  if (nw.coins < out.coins) out.lack.push({ what: '字元', need: out.coins, have: nw.coins, short: out.coins - nw.coins });
  /** @type {any} */
  const mon = upMaterial(nw, it, out.cost.mats), pk = mon || pickAny(nw, it.c, out.cost.mats, { prefer });   // 旗標 __NW_LOOT__ 開了：那隻魔物的材料；不夠的用強化石補（core/gear/ust.js）
  const u = out.ust = ustFill(nw, it, pk, out.cost.mats, !!mon), got = Math.min(out.cost.mats, pk.have) + u.n; if (got >= out.cost.mats) Object.assign(out.use, pk.ok ? pk.use : Object.assign({}, pk.use, u.use)); out.any = pk;
  if (got < out.cost.mats) out.lack.push({ what: pk.label || `${COLOR_NAME[it.c]}色以上的材料`, need: out.cost.mats, have: got, short: out.cost.mats - got });
  out.ok = !out.lack.length;
  if (!out.ok) out.why = '材料或字元還不夠';
  return out;
}
/**
 * @param {NwSave} nw
 * @param {string} id
 * @param {any} [prefer]
 * @returns {GearItem|null}
 */
export function doUpgrade(nw, id, prefer) {
  const ck = upCheck(nw, id, prefer);
  if (!ck.ok) return null;
  nw.coins -= ck.coins;
  for (const [m, n] of Object.entries(ck.use)) { nw.mats[m] -= n; if (nw.mats[m] <= 0) delete nw.mats[m]; }
  ck.it.p++;
  nw.forge.ups = (nw.forge.ups || 0) + 1;
  nw.forge.top = Math.max(nw.forge.top || 0, ck.it.p);
  return ck.it;
}
/* 穿上：放進它的那一格。回 false＝找不到或格子不對 */
/**
 * @param {NwSave} nw
 * @param {string} id
 * @returns {boolean}
 */
export function doEquip(nw, id) {
  const it = gearItem(nw, id), d = it && gearDef(it.k);
  if (!d) return false;
  nw.eq[d.slot] = it.id;
  syncLegacy(nw);
  return true;
}
/* 穿上之後戰力變多少（「穿上」按鈕在比較高時變金色） */
/**
 * @param {NwSave} nw
 * @param {string} id
 * @returns {number}
 */
export const powerGain = (nw, id) => { const it = gearItem(nw, id), d = it && gearDef(it.k); if (!d) return 0; const cur = equippedItem(nw, d.slot); return itemPower(it) - (cur ? itemPower(cur) : 0); };
/* 這個人的戰力（五格加總）；教師頁表格排序用 */
/**
 * @param {NwSave} nw
 * @returns {number}
 */
export const gearPower = nw => gearStats(nw).pw;

/* 現在材料夠不夠做：回每一件的狀態，「做得出來的排前面」用。cloth 之類只有灰色版的只看灰色版 */
/**
 * @param {NwSave} nw
 * @returns {any[]}
 */
export function craftList(nw) {
  const out = [];
  for (const [key, d] of Object.entries(GEAR_DEFS)) {
    if (d.wip || !bpKnown(nw, d)) continue;   // wip 裝備（batch-1 D 暫代）不上鐵匠鋪
    const vers = defColors(d).map(c => ({ c, ck: craftCheck(nw, key, c) }));
    out.push({ key, def: d, vers, can: vers.some(v => v.ck.ok) });
  }
  return out.sort((a, b) => (b.can ? 1 : 0) - (a.can ? 1 : 0));
}
/* 「再 1 個柔軟絨毛就能做咕咕帽」：挑最接近完成的一件，結算畫面用。回 null＝沒什麼可說 */
/**
 * @param {NwSave} nw
 * @returns {{ can: number, text: string }|null}
 */
export function forgeHint(nw) { if (lootOn()) return { can: 0, text: '材料夠了就去強化裝備，用不到的裝備可以分解' };   // 旗標開：沒有打造了
  const list = craftList(nw), can = list.filter(x => x.can).length;
  if (can) return { can, text: `現在可以做 ${can} 件！` };
  let best = null;
  for (const x of list) for (const v of x.vers) {
    const ls = v.ck.lack; if (!ls.length) continue;
    const items = ls.filter(l => l.what !== '字元'), coin = ls.find(l => l.what === '字元');
    const score = items.reduce((a, l) => a + l.short, 0) + (coin ? 1 : 0);
    if (!best || score < best.score) best = { score, x, items, coin };
  }
  if (!best) return null;
  const parts = best.items.map(l => `${l.short} 個${l.what}`);
  if (best.coin) parts.push(`${best.coin.short} 字元`);
  return { can: 0, text: `再 ${parts.join('、')}就能做${best.x.def.name}` };
}
/**
 * @param {NwSave} nw
 * @param {string} mk
 * @param {() => number} [rnd]
 * @returns {{ id: string, name: string, color: string }[]}
 */
export function rollBlueprints(nw, mk, rnd = Math.random) {
  const m = MONSTERS[mk], left = ((m && m.rare) || []).filter(([id]) => !nw.bp.includes(id));
  if (!left.length) return [];
  const got = left.filter(() => rnd() < BP_RATE);
  if (!got.length && (nw.bpDry[mk] || 0) >= BP_PITY) got.push(left[Math.floor(rnd() * left.length)]);
  nw.bpDry[mk] = got.length ? 0 : (nw.bpDry[mk] || 0) + 1;
  got.forEach(([id]) => nw.bp.push(id));
  return got.map(([id, name, color]) => ({ id, name, color }));
}
/**
 * @param {NwSave} nw
 * @returns {string[]}
 */
export function giveClothBps(nw) {
  if (nw.forge.gift) return [];
  nw.forge.gift = 1;
  const got = CLOTH_BPS.filter(b => !nw.bp.includes(b));
  nw.bp.push(...got);
  return got;
}
/* 換初心武器（前 3 場免費）：把那件初心武器的種類換掉；第一次選就放進去並穿上 */
/**
 * @param {NwSave} nw
 * @param {string} wk
 * @returns {void}
 */
export function setStarter(nw, wk) {
  nw.starter = wk;
  let s = (nw.gear || []).find(g => g.s);
  if (!s) { s = gearFields({ id: 'g0', k: 'w_' + wk, c: 'gray', p: 0, t: 0, s: 1 }); if ((nw.gear || []).some(g => g.id === 'g0')) s.id = newGearId(nw); nw.gear.push(s); if (!nw.eq.weapon) nw.eq.weapon = s.id; }
  else s.k = 'w_' + wk;
  syncLegacy(nw);
}
/* 老師送的裝備（信箱 gear）：強化 0～5，滿了回 'full'、不認得回 null。2026-12-17 起帶 gift（{ lv }）的＝信箱送的，顏色不限做得出的、lv 照給；其他呼叫（任務獎勵、起手禮）顏色仍限制在做得出的清單 */
/**
 * @param {NwSave} nw
 * @param {string} key
 * @param {string} c
 * @param {number} p
 * @param {number} [t]
 * @param {number} [now]
 * @returns {GearItem|string|null}
 */
export function giveGear(nw, key, c, p, t, now = Date.now(), gift = undefined) {
  const d = Object.prototype.hasOwnProperty.call(GEAR_DEFS, key) ? GEAR_DEFS[key] : gearDef(key);
  if (!d) return null;
  if ((nw.gear || []).length >= GEAR_MAX) return 'full';
  const cols = defColors(d), col = gift && GEAR_COLORS.includes(c) ? c : cols.includes(c) ? c : cols[0]; if (!col) return null;
  const it = gearFields({ id: newGearId(nw), k: key, c: col, p: Math.max(0, Math.min(GEAR_MAX_P, p | 0)), t: t || now, ...(gift && gift.lv ? { lv: gift.lv } : {}) });
  nw.gear.push(it);
  return it;
}
/**
 * @param {any} r
 * @returns {boolean}
 */
export const giftGearOk = r => !!r && typeof r.key === 'string' && !!gearDef(r.key) && GEAR_COLORS.includes(r.c) && Number.isInteger(r.p) && r.p >= 0 && r.p <= GEAR_MAX_P && (r.lv === undefined || (Number.isInteger(r.lv) && r.lv >= 1 && r.lv <= GIFT_LV_MAX));
