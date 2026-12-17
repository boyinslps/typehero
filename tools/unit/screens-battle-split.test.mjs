/* 戰鬥拆檔（batch-2 G）：battle-css／battle-questions／battle-draw／battle-ui 的基本覆蓋。
   拆檔要求行為不變，所以這裡釘的是搬移前的行為：骨架 id、出題挑法、繪圖與 HUD 的寫入。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BATTLE_CSS, battleHtml } from '../../screens/battle-css.js';
import { createQuestionPicker } from '../../screens/battle-questions.js';
import { createBattleDraw, LANE_C } from '../../screens/battle-draw.js';
import { createBattleUi } from '../../screens/battle-ui.js';

test('battle-css：骨架含 battle.js／battle-ui.js 會找的全部 id，CSS 有關鍵選擇器', () => {
  const html = battleHtml();
  const ids = ['nwb-stage', 'nwb-cvw', 'nwb-cv', 'nwb-ov', 'nwb-quit', 'nwb-snd', 'nwb-mname', 'nwb-mflag',
    'nwb-mhp', 'nwb-tl', 'nwb-time', 'nwb-std', 'nwb-cast', 'nwb-cast-t', 'nwb-cast-h', 'nwb-down',
    'nwb-hpt', 'nwb-st', 'nwb-hp', 'nwb-wlabel', 'nwb-wg', 'nwb-combo', 'nwb-q', 'nwb-bub',
    'nwb-stance', 'nwb-st-name', 'nwb-st-hint', 'nwb-st-i', 'nwb-st-mark', 'nwb-in', 'nwb-fb', 'nwb-hint', 'nwb-flow', 'nwb-side'];
  for (const id of ids) assert.match(html, new RegExp(`id="${id}"`), id);
  assert.match(BATTLE_CSS, /#nwb-root\{/);
  assert.match(BATTLE_CSS, /\.nwb3-dock\{/);
  assert.match(BATTLE_CSS, /@media \(max-width:560px\)/);
});

/* 詞庫 stub：每個層級給不同字，才看得出挑了哪一池 */
const POOLS = {
  common_normal: [{ t: '蘋果', z: 'ㄆㄧㄣˊ ㄍㄨㄛˇ' }, { t: '香蕉', z: 'ㄒㄧㄤ ㄐㄧㄠ' }, { t: '西瓜', z: 'ㄒㄧ ㄍㄨㄚ' }, { t: '葡萄', z: 'ㄆㄨˊ ㄊㄠˊ' }],
  common_fine: [{ t: '鳳梨酥', z: 'ㄈㄥˋ ㄌㄧˊ ㄙㄨ' }],
  common_epic: [], common_legend: [],
  special_staff: [{ t: '風起雲湧', z: 'ㄈㄥ ㄑㄧˇ ㄩㄣˊ ㄩㄥˇ' }, { t: '這是一句太長太長的詠唱詞', z: 'ㄓㄜˋ' }]
};
const pool = name => POOLS[name] || [];
const mkPicker = (over = {}) => createQuestionPicker({
  S: { mon: { angry: false } }, pool, lv: 1, star: 1, weapon: 'sword', chantEvery: 5, rng: () => 0, ...over
});

test('battle-questions：一般題挑詞庫、記 recent；生氣升一層級', () => {
  const S = { mon: { angry: false } };
  const p = mkPicker({ S });
  assert.equal(p.tierIdx(), 0);
  const q = p.pick(1);
  assert.deepEqual(q, { t: '蘋果', z: 'ㄆㄧㄣˊ ㄍㄨㄛˇ', sp: null });
  assert.deepEqual(S.recent, ['蘋果']); assert.equal(S.lastT, '蘋果');
  S.mon.angry = true;
  assert.equal(p.tierIdx(), 1);
  assert.equal(p.pickWord().t, '鳳梨酥');   // 生氣改挑 fine 池
});

test('battle-questions：法杖每 chantEvery 題詠唱（只挑夠短的）、匕首連環斬、其他武器照常', () => {
  const staff = mkPicker({ weapon: 'staff' });
  assert.equal(staff.pick(4).sp, null);
  const chant = staff.pick(5);
  assert.equal(chant.sp, 'chant'); assert.equal(chant.t, '風起雲湧');   // 太長的那句被 CHANT_MAX 濾掉
  const dagger = mkPicker({ weapon: 'dagger' });
  const flurry = dagger.pick(5);
  assert.equal(flurry.sp, 'flurry'); assert.ok([...flurry.t].length >= 4);
  assert.equal(mkPicker({ weapon: 'bow' }).pick(5).sp, null);
});

test('battle-draw：draw 畫背景與角色、勇者往所在線滑、過期特效清掉；LANE_C 三條線', () => {
  assert.deepEqual(LANE_C, [27, 80, 133]);
  const calls = [];
  const g = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (...a) => calls.push([k, ...a])), set: (o, k, v) => (o[k] = v, true) });
  const S = {
    mon: { lungeAt: -9, angry: false, flashUntil: 0 }, me: { down: false, hitAt: -9, atkAt: -9, x: 0 },
    lane: 2, hx: LANE_C[1] - 2, shieldUntil: 0, cast: null, laneFlash: [], dark: [],
    fx: [{ kind: 'spark', t0: 0, dur: .12, x: 80, y: 30 }]
  };
  const art = { bg: 'bg', mon: 'mon', monA: 'monA', monE: null, monW: 'monW', hero: 'hero' };
  const { draw } = createBattleDraw({
    g, S, art, SKY: '#6ec1ee', LW: 160, OX: 0, EXTRA: 20, RM: false, wmod: null, P: null,
    nowS: () => 10, clamp: (v, a, b) => Math.max(a, Math.min(b, v))
  });
  draw(10);
  assert.ok(calls.some(([k, img]) => k === 'drawImage' && img === 'bg'));
  assert.ok(calls.some(([k, img]) => k === 'drawImage' && img === 'hero'));
  assert.ok(S.hx > LANE_C[1] - 2, 'hx 往右線移動');
  assert.equal(S.fx.length, 0, '過期特效被濾掉');
});

/* HUD stub 元素：只記 style／dataset／textContent */
const el = () => ({ style: {}, dataset: {}, textContent: '', innerHTML: '' });
function mkUi({ S: sOver, ...over } = {}) {
  const els = {}; const $q = id => els[id] || (els[id] = el());
  const S = {
    lastUi: 0, T0: 0, mon: { hp: 50, max: 100 }, me: { hp: 30, max: 40, down: false, downUntil: 0, downs: 0 },
    combo: 3, qCount: 1, sharp: 0, gauge: 20, mag: 0, st: { burn: 0, poison: [], ice: 0 },
    cast: null, lane: 1, shieldUntil: 0, vineN: 0, guards: 0, ...sOver
  };
  let T = 10;
  const ui = createBattleUi({
    $q, S, root: { dataset: {} }, nowS: () => T, V2: false, CAP: 300, STD: 0,
    banner: () => {}, FD: null, flow: 'normal', flowActive: () => false,
    weapon: 'bow', CE: 5, enabled: ['single'], clamp: (v, a, b) => Math.max(a, Math.min(b, v)), ...over
  });
  return { ...ui, els, S, setT: v => { T = v; } };
}

test('battle-ui：updateUi 寫血條／連擊／武器條／姿態，節流不重畫', () => {
  const { updateUi, els, setT } = mkUi();
  updateUi(true);
  assert.equal(els['nwb-mhp'].style.width, '50%');
  assert.equal(els['nwb-hpt'].textContent, '30/40');
  assert.equal(els['nwb-combo'].textContent, 3);
  assert.equal(els['nwb-wlabel'].textContent, '力量條');
  assert.equal(els['nwb-st-name'].textContent, '左 Ctrl／右 Ctrl 換線　Alt 舉盾');
  els['nwb-combo'].textContent = 'x';
  setT(10.05); updateUi(false);
  assert.equal(els['nwb-combo'].textContent, 'x', '.08 秒內不重畫');
  setT(10.2); updateUi(false);
  assert.equal(els['nwb-combo'].textContent, 3);
});

test('battle-ui：自己那一線有預警時姿態變 danger 並提示換線', () => {
  const cast = { strikes: [{ lane: 1, warn: 0, hit: 12 }], start: 9, dur: 3, hitAt: 12 };
  const { updateUi, els } = mkUi({ S: { cast } });
  updateUi(true);
  assert.equal(els['nwb-stance'].dataset.state, 'danger');
  assert.match(els['nwb-st-name'].textContent, /你這一線危險/);
});
