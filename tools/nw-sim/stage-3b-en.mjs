/* 第 3b 段「英文魔物」（機械蟹、海盜章魚）校準：比較 EN_DMG（英文每格傷害倍率）取不同值時的打贏秒數與勝率，對照同區中文魔物（熔岩龜、墨鱗龍）。報告：docs/research/STAGE-3B-BALANCE.md
   用法：node tools/nw-sim/stage-3b-en.mjs <std|real|route> [選項]
     std   標準人（11 字/分、97%、沒裝備、四種武器）：各 EN_DMG 的打贏秒數中位，對 STD_SECS_3B
     real  284 人（data-public/ 匿名名單）分四組：勝率／打贏秒數中位；--group 0..3 只跑一組（可平行）
   選項：--n 每人每格場數（real 預設 8、std 預設 40）、--en 0.3,0.4,…、--gear none|green5、--kpc 每個中文字約幾個鍵（預設 3）、
         --enf 英文打字速度相對係數（預設 1＝一個字母跟一個按鍵一樣快）、--errmul 每個字母打錯機率相對中文字的係數（預設 0.5；1＝每個字母跟一個中文字一樣容易錯，最保守；0.33＝一個中文字的錯誤平分到 3 個鍵）、
         --shield 0 把機械蟹的護盾關掉（看護盾佔多少）、--shn 盾要連續全對幾題（遊戲現況 3）、--shgap 盾破了多少秒後再長（現況 30）、--xbfix 弩的連射也乘 EN_DMG（遊戲現況不乘；看補洞後的樣子）
   做法：跟 starmap-check.mjs 一樣不改 sim.mjs（有 golden 守著）：讀它的文字加掛鉤、寫成暫存檔 import 完就刪，每處替換必須剛好命中一次。
   掛鉤（只在 A.EN 有給時啟動；沒給＝跟 sim.mjs 逐位元相同）：
     題目長度  改用真實英文題（core/combat/english.js 的 englishPool／englishFlurry／englishChant，題庫 assets/banks/nw_english.json）
     打字時間  字母數 ×60/(cpm×kpc×enf)＋0.5 秒（跟中文一樣的每題固定耗時）
     打錯      每個字母打錯機率＝中文字的 errmul 倍
     傷害      打字傷害 ×EN_DMG（跟 screens/battle.js 一樣，弩的連射不乘 EN_DMG）
     海盜章魚  一次兩題短單字（3～5 字母＋空白）算一下
     弩連射  遊戲現況不乘 EN_DMG、不受盾影響、彈藥（mag）一個字母算一發，所以英文比中文多約 3 倍的發數；--xbfix 才乘
     機械蟹盾  開場 30 秒後長盾、盾在時打字傷害為 0、連續 shn（現況 3）題全對才破、沒全對重來、破了再 shgap（現況 30）秒（battle.js 第 354、656 行；弩連射不受盾影響）
   沒有模擬的：墨鱗龍噴墨、熔岩龜閉殼（中文對照組不含這兩招；實際會更難一點）。 */
import { readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { toProfiles } from './load-real.mjs';
import { englishPool, englishFlurry, englishChant, EN_TIERS } from '../../core/combat/english.js';

globalThis.location = { hostname: 'localhost' }; globalThis.window = globalThis;
const { OPEN_STAGES } = await import('../../config/flags.js');
globalThis.__NW_STAGES__ = [...OPEN_STAGES, '3b'];

const args = process.argv.slice(2), mode = args[0], opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args[i + 1]; };
const KPC = +opt('--kpc', 3), ENF = +opt('--enf', 1), ERRMUL = +opt('--errmul', 0.5), SHIELD = opt('--shield', '1') !== '0', XBFIX = args.includes('--xbfix'), SHN = +opt('--shn', 3), SHGAP = +opt('--shgap', 30);
const EN_LIST = opt('--en', '0.3,0.4,0.5,0.7,1').split(',').map(Number);

const SIM_URL = new URL('./sim.mjs', import.meta.url), TMP_URL = new URL('./.stage3b-en-sim.' + process.pid + '.gen.mjs', import.meta.url);
let src = readFileSync(SIM_URL, 'utf8');
const swap = (a, b) => { if (src.split(a).length !== 2) throw new Error('sim.mjs 找不到掛鉤位置：' + a); src = src.replace(a, () => b); };
swap('const wordLen = () => {', 'const wordLen = () => {\n    if (A.EN) return A.EN.word(r, tierIdx(), maxChars);');
swap("if (special === 'chant') { const f", "if (special === 'chant' && A.EN) qLen = A.EN.chant(r);\n    else if (special === 'chant') { const f");
swap("else if (special === 'flurry') { let n", "else if (special === 'flurry' && A.EN) qLen = A.EN.flurry(r, tierIdx(), maxChars, 3);\n    else if (special === 'flurry') { let n");
swap('else qLen = wordLen();', 'else if (A.EN && A.EN.octo) qLen = A.EN.flurry(r, tierIdx(), maxChars, 2);\n    else qLen = wordLen();');
swap('qEnd = S.T + qLen * 60 / cpm * Math.exp', 'qEnd = S.T + qLen * 60 / (A.EN ? cpm * A.EN.kpc * A.EN.enf : cpm) * Math.exp');
swap('for (let i = 0; i < qLen; i++) if (r() < errRate) wrong++;', 'for (let i = 0; i < qLen; i++) if (r() < errRate * (A.EN ? A.EN.errMul : 1)) wrong++;');
swap("const secs = Math.max(.6, qLen * 60 / cpm);", "const secs = Math.max(.6, qLen * 60 / (A.EN ? cpm * A.EN.kpc * A.EN.enf : cpm));");
swap('dmgOnMon(Math.round(n * BAL.arrowDmg * (1 + BAL.arrowBonusPer * n) * angryMul()));', 'dmgOnMon(Math.round(n * BAL.arrowDmg * (1 + BAL.arrowBonusPer * n) * angryMul() * (A.EN && A.EN.xbfix ? A.EN.dmg : 1)));');
swap("let qEnd = 0, qLen = 2, special = null;", "let qEnd = 0, qLen = 2, special = null;\n  const ENS = A.EN ? { shield: 0, base: 0 } : null;");
swap("if (mon.hp <= 0) return out('win');\n    if (AFK", "if (mon.hp <= 0) return out('win');\n    if (ENS && A.EN.crab && !ENS.shield && S.T - ENS.base > A.EN.shgap) ENS.shield = A.EN.shn;\n    if (AFK");
swap('dmgOnMon(Math.round(BAL.perChar * correct * mul * comboMul * angryMul()));',
  'let enM = 1; if (ENS) { enM = A.EN.dmg; if (A.EN.crab && ENS.shield > 0) { enM = 0; if (!perfect) ENS.shield = A.EN.shn; else if (--ENS.shield === 0) ENS.base = S.T; } }\n    dmgOnMon(Math.round(BAL.perChar * correct * mul * comboMul * angryMul() * enM));');
writeFileSync(TMP_URL, src);
const { simulate, DEFAULT_ASSUME } = await import(TMP_URL.href).finally(() => unlinkSync(TMP_URL));
const { v2Rules } = await import('./rules-v2.mjs');
const { REGIONS, STD_SECS, slotValue } = await import('../../nw-data.js');
const { STD_SECS_3B } = await import('../../data/stage-3b.js');

/* 題庫：assets/banks/nw_english.json 的「階」低／中／高＝0／1／2（跟遊戲載入時一樣） */
const BANK = JSON.parse(readFileSync(new URL('../../assets/banks/nw_english.json', import.meta.url), 'utf8'))['題目'].map(q => ({ t: q.t, z: q.z, tier: EN_TIERS[q['階']] ?? 0 }));
const lenOf = q => [...q.t].length;
const mkEN = (dmg, crab, octo) => ({
  dmg, crab: crab && SHIELD, octo, xbfix: XBFIX, shn: SHN, shgap: SHGAP, kpc: KPC, enf: ENF, errMul: ERRMUL,
  word: (r, tIdx, maxChars) => { const p = englishPool(BANK, tIdx, maxChars); return lenOf(p[Math.floor(r() * p.length)]); },
  flurry: (r, tIdx, maxChars, n) => lenOf({ t: englishFlurry(BANK, tIdx, maxChars, n, 'x', r).t }),
  chant: r => lenOf(englishChant(BANK, r))
});

const W = ['staff', 'bow', 'dagger', 'crossbow'], A0 = { ...DEFAULT_ASSUME, attendDodge: 0.11, attendDef: 0.73, cpmFloor: 0.3, sigmaB: 0.2 };
const CN = ['gray', 'green', 'blue'];
const gearOf = (c, p) => ({ atk: slotValue('weapon', CN[c], p), elem: null, hp: slotValue('helm', CN[c], p), cut: slotValue('armor', CN[c], p), shield: slotValue('gloves', CN[c], p), warn: slotValue('boots', CN[c], p) });
const GEAR = opt('--gear', 'none') === 'green5' ? gearOf(1, 5) : null;
/* 對照組＝中文魔物，不掛 EN；英文＝同區的機械蟹（volcano）、海盜章魚（coast） */
const CELLS = [['coast', 'ink', null], ['coast', 'octo', 'octo'], ['volcano', 'lava', null], ['volcano', 'crab', 'crab']];
const run = (p, mk, rk, st, seed, en, cap) => simulate(p, mk, rk, st, 0.5, seed, { ...A0, rules: v2Rules({ over: cap ? { cap } : {} }), EN: en ? mkEN(en.dmg, en.kind === 'crab', en.kind === 'octo') : null }, GEAR && GEAR.atk ? { gear: GEAR } : {});
const med = a => { a = a.slice().sort((x, y) => x - y); return a.length ? Math.round(a[Math.floor(a.length / 2)]) : 0; };
const variants = [['中文對照', null], ...EN_LIST.map(d => [`EN ${d}`, d])];

if (mode === 'std') {
  const N = +opt('--n', 40);
  const out = {};
  for (const [rk, mk, kind] of CELLS) for (const [vn, d] of variants) {
    if ((kind === null) !== (d === null)) continue;   // 中文魔物只跑一次；英文魔物每個 EN_DMG 跑一次
    const per = { all: [[], [], [], [], []] }, tot = [0, 0, 0, 0, 0];
    for (const weapon of W) per[weapon] = [[], [], [], [], []];
    for (let st = 1; st <= 5; st++) for (const [wi, weapon] of W.entries()) for (let k = 0; k < N / 4; k++) {
      const r = run({ wpm: 11, acc: 97, weapon }, mk, rk, st, st * 7919 + wi * 104729 + k * 13 + 5, kind ? { dmg: d, kind } : null, 3000);
      tot[st - 1]++;
      if (r.result === 'win') { per.all[st - 1].push(r.secs); per[weapon][st - 1].push(r.secs); }
    }
    out[`${mk}|${vn}`] = per.all.map(med);
    out[`${mk}|${vn}|勝率%`] = per.all.map((a, i) => Math.round(a.length / tot[i] * 100));   // 沒有上限的標準人，輸只會是倒下 3 次   // 四種武器合在一起的中位（STD_SECS_3B 的定義）
    for (const weapon of W) out[`${mk}|${vn}|${weapon}`] = per[weapon].map(med);   // 分武器：看弩有沒有繞過 EN_DMG 與盾
  }
  console.log(JSON.stringify({ kind: 'std', opts: { N, KPC, ENF, ERRMUL, SHIELD, SHN, SHGAP, XBFIX }, out }));
} else if (mode === 'real') {
  const N = +opt('--n', 8), G = +opt('--group', -1);
  const GR = [['極慢', 0, 4], ['慢', 5, 8], ['中', 9, 17], ['快', 18, 999]];
  const profiles = toProfiles(JSON.parse(readFileSync(new URL('../../data-public/typehero-speed-20261120.json', import.meta.url), 'utf8')), { unknownAs: '五年級' });
  const out = {};
  for (const [gi, [gn, lo, hi]] of GR.entries()) {
    if (G >= 0 && G !== gi) continue;
    const ps = profiles.filter(p => p.wpm >= lo && p.wpm <= hi);
    for (const [rk, mk, kind] of CELLS) for (const [vn, d] of variants) {
      if ((kind === null) !== (d === null)) continue;
      out[`${gn}|${ps.length}|${mk}|${vn}`] = [1, 2, 3, 4, 5].map(st => { let w = 0, n = 0; const t = [];
        ps.forEach((p, pi) => { for (let k = 0; k < N; k++) { n++; const r = run({ wpm: p.wpm, acc: p.acc, weapon: W[(pi + k) % 4] }, mk, rk, st, 900 + pi * 131 + k * 31 + st, kind ? { dmg: d, kind } : null); if (r.result === 'win') { w++; t.push(r.secs); } } });
        return [Math.round(w / n * 100), med(t)]; });
    }
  }
  console.log(JSON.stringify({ kind: 'real', opts: { N, G, gear: opt('--gear', 'none'), KPC, ENF, ERRMUL, SHIELD, SHN, SHGAP, XBFIX }, out }));
} else if (mode === 'diag') {   // 一格的細節：結果、為什麼輸、剩血（--mk crab --star 3 --weapon staff --wpm 11 --acc 97 --d 0.5）
  const mk = opt('--mk', 'crab'), kind = mk === 'crab' || mk === 'octo' ? mk : null, rk = mk === 'crab' || mk === 'lava' ? 'volcano' : 'coast', c = {};
  for (let k = 0; k < +opt('--n', 100); k++) { const r = run({ wpm: +opt('--wpm', 11), acc: +opt('--acc', 97), weapon: opt('--weapon', 'staff') }, mk, rk, +opt('--star', 3), 5 + k * 17, kind ? { dmg: +opt('--d', 0.5), kind } : null, +opt('--cap', 3000)); const key = r.result + '/' + r.why; c[key] = c[key] || { n: 0, secs: 0, left: 0, downs: 0 }; c[key].n++; c[key].secs += r.secs; c[key].left += r.monLeft; c[key].downs += r.downs; }
  for (const [k, v] of Object.entries(c)) console.log(k, v.n, '場 平均', Math.round(v.secs / v.n), '秒、剩血', (v.left / v.n * 100).toFixed(0) + '%、倒下', (v.downs / v.n).toFixed(1));
} else if (mode === 'ref') {
  console.log(JSON.stringify({ STD_SECS_3B, forest: STD_SECS['forest:wolf'] }));
} else { console.error('用法：node tools/nw-sim/stage-3b-en.mjs <std|real|ref> [選項]（看檔頭）'); process.exit(1); }
