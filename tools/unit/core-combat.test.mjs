/* core/combat：傷害、血量與出招節奏、V2 流派、菁英魔物階梯。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { goldenSet, sampleNw } from './_golden.mjs';
import { strikeDamage } from '../../core/combat/damage.js';
import * as M from '../../core/combat/monsters.js';
import * as E from '../../core/combat/elite.js';
import { twDay, twWeek } from '../../core/util/time.js';
import { ELITE } from '../../data/side.js';
/* 旗標 __NW_LOOT__ 2026-12-14 起預設開；這份測試測的是「旗標關」的舊行為，所以一開始就強制關（要測旗標開的地方自己設 true，用完 OFF() 回來） */
const OFF = () => { globalThis.location = { hostname: 'localhost' }; globalThis.window = { __NW_LOOT__: false }; }; OFF();

const G = goldenSet('core-combat');
const seq = (...xs) => { let i = 0; return () => xs[i++ % xs.length]; };
const T0 = 1764720000000;

test('strikeDamage：重壓 ×1.5、盔甲無條件進位地減、至少 1', () => {
  assert.equal(strikeDamage(10, 1, false, 0), 10);
  assert.equal(strikeDamage(10, 1, true, 0), 15);
  assert.equal(strikeDamage(10, 0.01, false, 0), 1);
  assert.equal(strikeDamage(50, 1, false, 0.14), 43);              // 0.14 × 50 浮點誤差：不能進位成 8
  assert.equal(strikeDamage(3, 1, false, 0.5), 1);
  G.check('strikeDamage', [[10, 1, false, 0], [10, 1.2, true, 0.05], [47, 1, true, 0.15], [4, 1, false, 0.3], [100, 0.5, false, 0.1]].map(a => strikeDamage(...a)));
});

test('monsters：區域等級、草原沒有特殊能力、說明文字', () => {
  assert.equal(M.regionLv('grass', 1), 1);
  G.check('regionLv', ['grass', 'forest'].flatMap(rk => [1, 2, 3, 4, 5].map(s => M.regionLv(rk, s))));
  assert.equal(M.plainRegion('grass'), true);
  assert.equal(M.plainRegion('forest'), false);
  assert.equal(M.plainRegion('nowhere'), false);
  assert.equal(M.spKeyOf('shroom', 'grass'), '');
  assert.equal(M.spKeyOf('shroom', 'grass', true), M.spKeyOf('shroom', 'forest'));   // 菁英在草原也有能力
  assert.equal(M.statusOf({ status: 'poison' }, 'grass'), undefined);
  assert.equal(M.statusOf({ status: 'poison' }, 'grass', true), 'poison');
  assert.equal(M.monSp('nope'), '');
  assert.equal(M.monSp('coo', 'grass'), '沒有特別的能力，專心打字就好。');
  G.check('monSp', ['coo', 'frog', 'shroom', 'wolf'].flatMap(mk => [M.monSp(mk), M.monSp(mk, 'grass'), M.monSp(mk, 'forest', true)]));
  G.check('spKeyOf/statusOf', [M.spKeyOf('wolf', 'forest'), M.spKeyOf('wolf', 'grass'), M.statusOf({ status: 'x' }, 'forest')]);
  assert.equal(M.attacksOn(), true);
  assert.deepEqual([1, 2, 3, 4, 5].map(M.MAX_CHARS), [4, 4, 6, 6, 8]);
});

test('monsters：血量、傷害、出招節奏（V2 與非 V2）', () => {
  assert.equal(M.hpPlayersMul(1), 1);
  assert.equal(M.hpPlayersMul(99), M.hpPlayersMul(4));
  assert.equal(M.hpPlayersMul('x'), M.hpPlayersMul(1));
  G.check('hpPlayersMul', [1, 2, 3, 4].map(M.hpPlayersMul));
  G.check('monMaxHp', ['coo', 'frog', 'shroom', 'wolf'].flatMap(mk => [['A', 1], ['B', 10], ['C', 30]].map(([tier, lv]) => M.monMaxHp(mk, lv, tier))));
  assert.ok(M.monMaxHp('coo', 5, 'B', 2) > M.monMaxHp('coo', 5, 'B', 1));
  assert.equal(M.monMaxHp('coo', 5, 'ZZ'), M.monMaxHp('coo', 5, 'B'));    // 不認得的層級當 B
  G.check('monDmg', [[1, 1], [10, 1], [30, 1.5], [1, 0.1]].map(a => M.monDmg(...a)));
  G.check('atkInterval', [[1, 'B'], [30, 'B'], [55, 'A'], [30, 'B', true]].map(a => M.atkInterval(...a)));
  G.check('castTime', [[1, 'B'], [30, 'B'], [55, 'C'], [10, 'zz']].map(a => M.castTime(...a)));
  G.check('attacksFor', ['coo', 'frog', 'shroom', 'wolf'].flatMap(mk => [1, 3, 5].flatMap(s => [M.attacksFor(mk, s, true), M.attacksFor(mk, s, false)])));
  G.check('attackMul', ['coo', 'frog', 'shroom', 'wolf'].flatMap(mk => [M.attackMul(mk, true), M.attackMul(mk, false)]));
  assert.equal(M.nwTier('A', true), 'B');
  assert.equal(M.nwTier('A', false), 'A');
  assert.equal(M.nwLaneW('A', true), 3);
  G.check('nwLaneW', ['A', 'B', 'C', 'zz'].map(t => M.nwLaneW(t, false)));
  /* V2：咕咕鳥 ★1 ＝ 157（教學與模擬器都以這個為準） */
  assert.equal(M.nwMaxHp('coo', M.regionLv('grass', 1), 'A', 1, true), 157);
  G.check('nwMaxHp', ['coo', 'wolf'].flatMap(mk => [M.nwMaxHp(mk, 12, 'C', 1, true), M.nwMaxHp(mk, 12, 'C', 2, false)]));
  assert.equal(M.stdSecs('grass', 'coo', 1) > 0, true);
  assert.equal(M.stdSecs('nowhere', 'coo', 1), 0);
  assert.equal(M.stdSecs('grass', 'coo', 99), M.stdSecs('grass', 'coo', 5));
  G.check('stdSecs', ['grass', 'forest'].flatMap(rk => ['coo', 'frog', 'shroom', 'wolf'].map(mk => [1, 3, 5].map(s => M.stdSecs(rk, mk, s)))));
});

test('flowOf：流派由「穿著的裝備」決定，V2 沒開就是空字串', async () => {
  const nw = await sampleNw();
  assert.equal(M.flowOf(nw), '');
  assert.equal(M.flowOf(nw, false), '');
  assert.equal(M.flowOf(null), '');
  nw.gear.push({ id: 'gx', k: 'coo_hat', c: 'green', p: 0, t: 1 }, { id: 'gy', k: 'frog_vest', c: 'green', p: 0, t: 1 });
  nw.eq.helm = 'gx'; nw.eq.armor = 'gy';
  const f = M.flowOf(nw);
  assert.ok(f === '' || typeof f === 'string');
  G.check('flowOf', [f, M.flowOf(nw, false)]);
});

test('elite：實力估計、底、刷出、打完、獎勵', async () => {
  const nw = await sampleNw({ zone: { grass: 5, forest: 1 }, dex: { coo: 3, frog: 2, shroom: 1, wolf: 1 } });
  assert.equal(E.eliteUnlocked(nw), true);
  assert.equal(E.eliteUnlocked(await sampleNw({ zone: { grass: 2 } })), false);
  G.check('eliteArmor', E.eliteArmor(nw));
  const st = E.eliteStrength(nw);
  assert.deepEqual(Object.keys(st), ['phi', 'D']);
  G.check('eliteStrength', st);
  G.check('eliteBase', [20000, 20001, 20002].map(d => E.eliteBase(nw, d)));
  assert.equal(E.eliteBase(await sampleNw({ zone: { grass: 0 }, dex: {} }), 5), null);
  G.check('eliteHm', [0, 1, 40, 120, 1000].map(E.eliteHm));
  assert.equal(E.eliteAm(0), 1);
  G.check('eliteAm', [0, 1, 2, 6].map(E.eliteAm));
  /* 換日／換週：歸零但 s、sm、won 保留 */
  const n1 = await sampleNw(); n1.elite = { ...n1.elite, d: 1, on: 2, n: 3, ent: 1, b: 'x', hm: 2, am: 2, s: 4, sm: 2, won: 7, wk: 1, wn: 2 };
  assert.equal(E.eliteDay(n1, T0), true);
  assert.deepEqual([n1.elite.d, n1.elite.on, n1.elite.n, n1.elite.ent, n1.elite.b, n1.elite.s, n1.elite.sm, n1.elite.won, n1.elite.wk, n1.elite.wn], [twDay(T0), 0, 0, 0, '', 4, 2, 7, twWeek(T0), 0]);
  assert.equal(E.eliteDay(n1, T0), false);
  /* 刷出：enter 要擲 60%、run 一定出現 */
  const a = await sampleNw({ zone: { grass: 5 }, dex: { coo: 3, frog: 2, shroom: 1 } });
  assert.equal(E.eliteRoll(a, T0, seq(0.9), 'enter'), true);       // 擲不中，但 ent 記下來了
  assert.deepEqual([a.elite.ent, a.elite.on], [1, 0]);
  assert.equal(E.eliteRoll(a, T0, seq(0.9), 'enter'), false);      // 今天不再擲
  assert.equal(E.eliteRoll(a, T0, seq(0.9), 'run'), true);         // run：一定出現
  assert.equal(a.elite.on, 1);
  assert.ok(/^\w+:\w+:[1-5]$/.test(a.elite.b));
  G.check('eliteRoll', a.elite);
  const card = E.eliteCard(a);
  assert.equal(card.state, 'on');
  assert.equal(card.left, ELITE.tries);
  G.check('eliteCard', card);
  assert.equal(E.eliteCard(await sampleNw()), null);
  /* 打完一場 */
  assert.equal(E.eliteAfter(a, { valid: false }), 'none');
  const s0 = a.elite.s;
  assert.equal(E.eliteAfter(a, { valid: true, win: false, result: 'retreat', u: 1 }), 'none');
  assert.equal(E.eliteAfter(a, { valid: true, win: false, result: 'lose', u: 0 }), 'none');
  assert.equal(E.eliteAfter(a, { valid: true, win: false, result: 'lose', u: 1 }), 'lose');
  assert.equal(a.elite.n, 1);
  assert.ok(a.elite.s <= s0);
  assert.equal(E.eliteAfter(a, { valid: true, win: true }), 'win');
  assert.deepEqual([a.elite.on, a.elite.won, a.elite.wn], [0, 1, 1]);
  assert.equal(E.eliteCard(a), null);                               // 打贏就離開，不留灰卡
  G.check('eliteAfter', a.elite);
  /* 概率刷新：打贏一般魔物後照 pAgain 再來一隻；週上限照舊 */
  const again = structuredClone(a);
  E.eliteRoll(again, T0, seq(ELITE.pAgain), 'again');
  assert.equal(again.elite.on, 0);                                  // 擲不中
  assert.equal(E.eliteRoll(again, T0, seq(ELITE.pAgain - 0.01), 'again'), true);
  assert.deepEqual([again.elite.on, again.elite.n], [1, 0]);        // 新的一隻，次數重算
  assert.equal(E.eliteRoll(again, T0, seq(0), 'again'), false);     // 板上最多 1 隻
  const full = structuredClone(a); full.elite.wn = ELITE.perWeek;
  E.eliteRoll(full, T0, seq(0), 'again');
  assert.equal(full.elite.on, 0);
  const old = structuredClone(a); old.elite.on = 2;                 // 舊存檔「今天打完了」
  assert.equal(E.eliteCard(old), null);
  E.eliteRoll(old, T0, seq(0), 'again');
  assert.equal(old.elite.on, 1);
  /* 獎勵 */
  const drops = [{ id: 'coo_feather', name: '羽毛', color: 'gray', n: 3 }];
  const r = E.eliteWinReward(nw, 'coo', 5, drops, null);
  assert.equal(r.mats[0].n, Math.ceil(3 * 1.5));
  G.check('eliteWinReward', [r, E.eliteWinReward(await sampleNw({ bp: [] }), 'wolf', 12, drops)]);
  assert.match(E.eliteName('shroom'), /菁英|毒/);
  G.check('eliteName', ['coo', 'frog', 'shroom', 'wolf', 'zzz'].map(E.eliteName));
});
