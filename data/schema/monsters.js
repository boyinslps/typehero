/* 魔物、區域、世界地圖、標準時間、材料的 schema。
   規則：掉落的材料要在 MAT_INFO；每個開放的區域要有地圖座標、每隻魔物要有 5 個星級的標準秒數與地圖定位、區域要有圖示。 */
import { checkFields, isStr, isNum, uniqueIds, has } from './kit.js';

export function validate(D, bad) {
  const ELEMS = Object.keys(D.ELEM), COLORS = Object.keys(D.COLOR_HEX), MATS = D.MAT_INFO;

  /* 材料 */
  for (const [id, v] of Object.entries(MATS)) {
    if (!Array.isArray(v) || !isStr(v[0]) || !COLORS.includes(v[1])) bad('MAT_INFO', id, '要是 [名字, 顏色]');
  }

  /* 魔物 */
  for (const [k, m] of Object.entries(D.MONSTERS)) {
    checkFields('MONSTERS', k, m, { name: 'str', elem: { enum: ELEMS }, fear: { enum: ELEMS }, resist: { enum: ELEMS }, ask: { enum: ['word', 'zhuyin', 'idiom', 'punct', 'english'] }, sp: 'str', spKey: 'str', hpMul: 'pos', attacks: 'arr', drops: 'arr' }, bad);
    if (!Array.isArray(m.attacks) || !m.attacks.length) bad('MONSTERS', k, '沒有 attacks');
    else for (const a of m.attacks) {
      if (!isStr(a.name) || !['dodge', 'defend'].includes(a.type) || !isNum(a.mul)) bad('MONSTERS', k, `attack 欄位不全：${JSON.stringify(a)}`);
      if (a.status && !has(D.STATUS, a.status)) bad('MONSTERS', k, `attack status=${a.status} 不在 STATUS`);
    }
    for (const d of m.drops || []) {
      const [id, name, color, lo, hi] = d;
      if (!has(MATS, id)) bad('MONSTERS', k, `掉落 ${id} 不在 MAT_INFO`);
      else if (MATS[id][0] !== name || MATS[id][1] !== color) bad('MONSTERS', k, `掉落 ${id} 的名字／顏色跟 MAT_INFO 不同`, 'warn');
      if (String(id).startsWith('bp_')) bad('MONSTERS', k, `drops 裡的 ${id} 是圖紙，圖紙要放 rare`);
      if (!COLORS.includes(color)) bad('MONSTERS', k, `掉落 ${id} 顏色 ${color} 不在 COLOR_HEX`);
      if (!isNum(lo) || !isNum(hi) || lo > hi || lo < 0) bad('MONSTERS', k, `掉落 ${id} 數量範圍 [${lo},${hi}] 不合理`);
    }
    for (const r of m.rare || []) {
      if (!has(MATS, r[0])) bad('MONSTERS', k, `稀有掉落 ${r[0]} 不在 MAT_INFO`);
      else if (!String(r[0]).startsWith('bp_')) bad('MONSTERS', k, `稀有掉落 ${r[0]} 不是圖紙（bp_ 開頭）`, 'warn');
      if (!COLORS.includes(r[2])) bad('MONSTERS', k, `稀有掉落 ${r[0]} 顏色 ${r[2]} 不在 COLOR_HEX`);
    }
    if (!isNum(D.FASTEST_FLOOR[k])) bad('MONSTERS', k, 'FASTEST_FLOOR 沒有這隻（排行榜最快討伐的下限）');
    if (!D.ELITE.names[k]) bad('MONSTERS', k, 'ELITE.names 沒有菁英名字', 'warn');
    if (!Object.keys(D.BIGMAP.spots).some(s => s.split(':')[1] === k)) bad('MONSTERS', k, 'BIGMAP.spots 沒有這隻的定位', 'warn');
    if (!has(D.ATTACKS_V2, k)) bad('MONSTERS', k, 'ATTACKS_V2 沒有這隻的攻擊表', 'warn');
  }
  for (const k of Object.keys(D.ATTACKS_V2)) if (!has(D.MONSTERS, k)) bad('ATTACKS_V2', k, '不在 MONSTERS');
  for (const k of Object.keys(D.ELITE.names)) if (!has(D.MONSTERS, k)) bad('ELITE.names', k, '不在 MONSTERS');

  /* 區域 */
  for (const [k, r] of Object.entries(D.REGIONS)) {
    checkFields('REGIONS', k, r, { name: 'str', icon: 'str' }, bad);
    if (!has(D.MAP_POS, k)) bad('REGIONS', k, 'MAP_POS 沒有座標');
    if (!has(D.BIGMAP.sites, k)) bad('REGIONS', k, 'BIGMAP.sites 沒有座標');
    if (!has(D.BIGMAP.areas, k)) bad('REGIONS', k, 'BIGMAP.areas 沒有名字');
    if (r.wip) { if (r.mons) bad('REGIONS', k, '施工中的區域卻有 mons', 'warn'); continue; }
    if (!Array.isArray(r.lv) || r.lv.length !== 2 || r.lv[0] > r.lv[1]) bad('REGIONS', k, 'lv 要是 [低, 高]');
    if (!Array.isArray(r.mons) || !r.mons.length) bad('REGIONS', k, '開放中的區域沒有 mons');
    for (const mk of r.mons || []) {
      if (!has(D.MONSTERS, mk)) bad('REGIONS', k, `mons 的 ${mk} 不在 MONSTERS`);
      const sec = D.STD_SECS[`${k}:${mk}`];
      if (!Array.isArray(sec) || sec.length !== 5 || !sec.every(isNum)) bad('REGIONS', k, `STD_SECS 缺 ${k}:${mk}（要 5 個星級的標準秒數）`);
      if (!has(D.BIGMAP.spots, `${k}:${mk}`)) bad('REGIONS', k, `BIGMAP.spots 缺 ${k}:${mk}`, 'warn');
    }
    if (r.needs && !has(D.REGIONS, r.needs)) bad('REGIONS', k, `needs=${r.needs} 不在 REGIONS`);
  }
  for (const key of Object.keys(D.STD_SECS)) {
    const [rk, mk] = key.split(':');
    if (!D.REGIONS[rk] || !(D.REGIONS[rk].mons || []).includes(mk)) bad('STD_SECS', key, '對不到區域的 mons');
  }
  for (const key of Object.keys(D.BIGMAP.spots)) {
    const [rk, mk] = key.split(':');
    if (!D.REGIONS[rk] || !D.MONSTERS[mk]) bad('BIGMAP.spots', key, '對不到區域或魔物');
  }
  for (const k of Object.keys(D.MAP_POS)) if (!has(D.REGIONS, k)) bad('MAP_POS', k, '不在 REGIONS');
  for (const [k, p] of Object.entries(D.MAP_POS)) if (!Array.isArray(p) || p.length !== 2 || !p.every(isNum)) bad('MAP_POS', k, '要是 [x, y]');
  uniqueIds('REGIONS', Object.keys(D.REGIONS).map(id => ({ id })), 'id', bad);
}
