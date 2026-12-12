// 第 2 段新套裝與主題武器的圖。放獨立一檔：icons.js／weapons.js 已經很長，這裡只加新東西，載入時登記進 GR／W。
// 防具用「半邊文字畫」：每列 8 個字元（左半邊），左右鏡射成 16 寬，再自動加輪廓；
// 同一套用同一組顏色，但 6 套的「形狀」各照魔物特性畫（鳥＝羽毛與爪、菇＝傘蓋與孢子、蛙＝眼睛與蹼、狼＝耳朵與獠牙），不是同一個模板換色。
import { put, rect, outline, OL } from './core.js';
import { GR, g16 } from './icons.js';
import { W } from './weapons.js';

// 顏色代號：m 主色、d 暗、l 亮、t 配色、a 點綴、b 點綴二
const PAL = {
  coo_g:    { m: '#7fbf5a', d: '#4f8a3a', l: '#a9de84', t: '#f0eee8', a: '#e8a23c', b: '#d8d4c8' },   // 咕咕套：草綠＋羽毛白＋橘色嘴
  coo_f:    { m: '#3fa8a0', d: '#2a7a78', l: '#7fd8cc', t: '#e8fbf8', a: '#ffffff', b: '#b8ece4' },   // 疾風套：青綠＋風的白
  shroom_g: { m: '#d04a3a', d: '#962a22', l: '#ee7a64', t: '#f6f0e0', a: '#e8d8b0', b: '#c8b890' },   // 菇菇套：紅傘白點＋米色菇柄
  shroom_f: { m: '#8a52a8', d: '#5a3278', l: '#b884d0', t: '#e8d4f4', a: '#ffd24a', b: '#5a8a4a' },   // 森菇套：紫傘＋金孢子＋青苔
  frog_g:   { m: '#3aa8b8', d: '#1f6f84', l: '#7fd8e8', t: '#bfe8ff', a: '#f0e8a0', b: '#ffffff' },   // 泡泡套：青藍＋米黃肚皮＋泡泡白
  wolf_f:   { m: '#b0502a', d: '#6e2a14', l: '#d8804c', t: '#e8dcc0', a: '#ff8a3c', b: '#ffd24a' }    // 炎牙套：赭紅＋獠牙象牙白＋火
};
// 圖形（上到下，垂直置中）。字元不在 PAL 裡＝透明
const ART = {
  coo_g: {
    hat: ['.......t', '......tt', '.....mml', '...mmlll', '..mmllll', '..mmlmmm', '.mmmmmmm', '.mmmmmmm', '.ddmmmmm', '.ttttttt', '..ttaaaa', '....aaaa'],
    vest: ['..mmmm..', '.mmllmt.', 'mmmllttt', 'mmmlttbt', 'dmmmtttt', 'dmmmttbt', '.dmmtttt', '.dmmtbtt', '.dmttttt', '..tt.tt.'],
    gloves: ['.m.m....', '.mlmm...', '.mmmmm..', '.mmmmm..', '.dmmmd..', '.ttttt..', 'tbtbtb..', '.t.t.t..'],
    boots: ['.mmmm...', '.mlmm...', '.mmmm...', 'bmmmm...', 'bbmmm...', 'bbmmmm..', '.bmmmmm.', '.bbbbbb.', '..d.d.d.']
  },
  coo_f: {
    hat: ['.t......', 'tt......', 'tbt.....', '.tbbmmm.', '..bmmmml', '..mmmlll', '.mmmllll', '.mmmmmmm', '.ddmmmmm', '..ddddd.'],
    vest: ['t.mmmm..', 'tbmllm..', 'tbmlllmt', 'ttmmllmt', '.tmmmmmt', '..dmmmmm', '..dmmmmm', '..ddmmmm', '...dmmmm', '...ddmmm'],
    gloves: ['..t.....', '.tbt....', '.tbmm...', '.mmmmm..', '.mlmmm..', '.mmmmm..', '.dmmmd..', '.ttttt..'],
    boots: ['.mmmm...', '.mlmm...', '.mmmm...', 'tdmmm...', 'tbmmm...', 'tbbmmm..', '.tbmmmm.', '..ddddd.', '..tt....']
  },
  shroom_g: {
    hat: ['....mmmm', '..mmmmtm', '.mmmtmmm', '.mmmmmmm', 'mmtmmmmm', 'mmmmmtmm', 'mmmmmmmm', 'ddddddmm', '.aaaaaaa', '..bbbbbb'],
    vest: ['..tmmmmm', '.mmmtmmt', 'mmmmmmmm', 'tmaaaaaa', '.maaabaa', '.maaaaaa', '.maabaaa', '.maaaaaa', '.mbaaaaa', '.dbbbbbb'],
    gloves: ['.mmmm...', 'mmtmmm..', 'mmmmmm..', 'mmmmmm..', '.mmmm...', 'aaaaaa..', 'aabaaa..', '.bbbb...'],
    boots: ['aaaaa...', 'aaaaa...', 'aabaa...', 'aaaaa...', 'abaaa...', 'mmmmmm..', 'mtmmtm..', 'mmmmmmm.', 'ddddddd.']
  },
  shroom_f: {
    hat: ['.....aaa', '....mmmm', '..mmmlmm', '.mmltmmm', '.mmmmmma', 'mmmmtmmm', 'mmmmmmmm', 'dmmmmmmm', 'ddddddbd', '.bdbdbdb', '..b.b.b.'],
    vest: ['b.mmmm..', 'bbmllmm.', 'bmmlmmmm', 'bbmmmmab', '.bmmmmmm', '.bbmmbmm', '..bmmmmm', '..bbmbmm', '...dddmd', '...ddddd'],
    gloves: ['.a.a....', '.mmmm...', '.mlmmm..', '.mmmmm..', '.mmmmm..', '.dmmmd..', '.bbbbb..', '.b.b.b..'],
    boots: ['.mmmm...', '.mlmm...', '.mmmm...', 'bmmmm...', 'bbmmm...', 'bbmmmm..', '.bmmmmm.', '.bbbbbbb', '..d.d.d.']
  },
  frog_g: {
    hat: ['.tttt...', 'ttbbtt..', 'ttbdtt..', '.tttt.mm', '..mmmmmm', '.mmmlmmm', '.mmlllmm', '.mmmmmmm', '.mmmmmmm', '.dddddmm', '..aaaaaa'],
    vest: ['..mmmm..', '.mmllmm.', 'mmmlllmm', 'mmaaaaaa', 'mmaabaaa', 'dmaaaaaa', 'dmabaaaa', '.maaaaba', '.daaaaaa', '..ddaadd'],
    gloves: ['.mm.mm..', '.mm.mm..', '.mmmmmm.', '.mlmmmm.', '.mmmmmm.', '.dmmmmd.', '.dtttd..', '.tbtbt..'],
    boots: ['.mmmm...', '.mlmm...', '.mmmm...', '.mmmm...', 'dmmmmm..', 'mmmmmmm.', 'mmlmmmm.', 'dmmmmmm.', 'tdtdtdt.', '.t.t.t..']
  },
  wolf_f: {
    hat: ['d.......', 'dd......', 'dmd.....', 'dmmd....', 'dmmmmmmm', 'dmmmlmmm', '.mmmmmmm', '.mmaammm', '.mmmmmmm', '.mtmmtmm', '.mt.mt..'],
    vest: ['dmmmmm..', 'dmllmmtd', 'mmmlmmtt', 'dmmmmmtb', 'mmdmmmtt', 'dmmmmmmd', 'dmmmaamm', '.dmmaamm', '.dmmmmmm', '..dddddd'],
    gloves: ['..t.t.t.', '.mmmmmm.', '.mlmmmm.', '.mmmmmm.', '.mmmmmm.', '.dmmmmd.', '.dddddd.', '..dd.dd.'],
    boots: ['.dmmm...', '.dmlm...', '.dmmm...', '.dmmm...', 'dmmmmm..', 'dmmmmmm.', 'ddmmmmm.', 'ddddddd.', 'tt.tt.t.']
  }
};
const SLOT = { hat: 'hat', vest: 'vest', gloves: 'gloves', boots: 'boots' };
function draw(rows, pal) {
  const s = g16(), top = Math.floor((16 - rows.length) / 2);
  rows.forEach((r, j) => [...r].forEach((ch, i) => { const c = pal[ch]; if (!c) return; put(s, i, top + j, c); put(s, 15 - i, top + j, c); }));
  return outline(s, OL);
}
for (const [id, pieces] of Object.entries(ART)) for (const slot of Object.keys(SLOT)) GR[`${id}_${slot}`] = () => draw(pieces[slot], PAL[id]);

/* 主題武器：外觀有屬性、數字沒有差別（SPEC-GEAR-LOOP §2.7，老師 2026-12-12：只留換色，不加屬性記號）。拿基本款換色。 */
const ELEM = {
  wood: { '#e3e9ef': '#b8e0a0', '#8e9aa6': '#5a9a46', '#cfd6dc': '#b8e0a0', '#8d96a0': '#5a9a46', '#6a42e8': '#4f9a3a', '#8f6bff': '#9fdc7a', '#4a2bb0': '#2e6a24', '#f1e8ff': '#effbe0', '#d9c8ff': '#cdeeb0', '#e6d9ff': '#dff5c8', '#9d80ff': '#7cc05a', '#5a35c9': '#3e7a2e' },
  water: { '#e3e9ef': '#bfe8ff', '#8e9aa6': '#3e86c8', '#cfd6dc': '#bfe8ff', '#8d96a0': '#3e86c8', '#a8763c': '#4a86c4', '#74491f': '#2e5a8c', '#6a42e8': '#3e9ad8', '#8f6bff': '#7fcaf0', '#4a2bb0': '#2a6ab0', '#f1e8ff': '#effaff', '#d9c8ff': '#bfe8ff', '#e6d9ff': '#dff4ff', '#9d80ff': '#6ab4e8', '#5a35c9': '#2a6ab0' },
  fire: { '#e3e9ef': '#ffb04a', '#8e9aa6': '#b8401a', '#cfd6dc': '#ffb04a', '#8d96a0': '#b8401a', '#6a42e8': '#e8601c', '#8f6bff': '#ffa040', '#4a2bb0': '#9a2a10', '#f1e8ff': '#fff4d8', '#d9c8ff': '#ffd890', '#e6d9ff': '#ffe8b0', '#9d80ff': '#ff9a40', '#5a35c9': '#b8401a' }
};
export function elemWeapon(kind, elem) {
  const s = W[kind](), map = ELEM[elem];
  s.d = s.d.map(v => (v && map[v]) || v);
  return s;
}
for (const el of Object.keys(ELEM)) for (const k of ['bow', 'dagger', 'staff', 'crossbow']) W[`${el}_${k}`] = () => elemWeapon(k, el);
