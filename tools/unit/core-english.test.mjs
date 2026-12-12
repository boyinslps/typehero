/* 英文題庫（nw_english.json）與出題、比對：格式、只含小寫字母與空白、分階長度、不重複、星級上限、章魚的兩個短單字、大小寫不分。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { englishPool, englishFlurry, englishChant, englishUnits, enCanon, enJudge, EN_CAP, isEnglish } from '../../core/combat/english.js';
import { canon, judge, questionUnits } from '../../oldworld/questions.js';
import { MONSTERS_3B } from '../../data/stage-3b.js';
import { MAX_CHARS } from '../../core/combat/monsters.js';

const read = f => JSON.parse(fs.readFileSync(new URL('../../assets/banks/' + f, import.meta.url), 'utf8'));
const Q = read('nw_english.json')['題目'];
const TIER = { 低: 0, 中: 1, 高: 2 };
const load = Q.map(q => ({ t: q.t, z: q.z, tier: TIER[q['階']] }));   // 跟 oldworld/assets.js 載入後的形狀一樣
const seq = (...xs) => { let i = 0; return () => xs[i++ % xs.length]; };

test('已登記進 index.json，約 250～300 題，三階都有', () => {
  assert.equal(read('index.json')['池'].nw_english, 'nw_english.json');
  assert.ok(Q.length >= 250 && Q.length <= 300, String(Q.length));
  for (const g of Object.keys(TIER)) assert.ok(Q.filter(q => q['階'] === g).length >= 60, g);
});

test('每題：只有小寫字母與單字間一個空白、長度符合那一階、有中文意思、不重複', () => {
  const seen = new Set();
  for (const q of Q) {
    assert.match(q.t, /^[a-z]+( [a-z]+)*$/, q.t);
    const w = q.t.split(' ').length, n = q.t.length;
    if (q['階'] === '低') assert.ok(w === 1 && (n === 1 || n === 3), q.t);
    else if (q['階'] === '中') assert.ok(w === 1 && n >= 4 && n <= 7, q.t);
    else { assert.equal(q['階'], '高', q.t); assert.ok(w >= 2 && w <= 4 && n <= 16, q.t); }
    assert.ok(q.z && q.z.trim() && !/[ㄅ-ㄩ]/.test(q.z), q.t + ' 的 z 要是中文意思');
    assert.ok(!seen.has(q.t), '重複 ' + q.t); seen.add(q.t);
  }
  assert.equal(Q.filter(q => q.t.length === 1).length, 26, '26 個字母都有');
});

test('englishPool：星級決定最高抽到哪一階，發怒也不會超過', () => {
  const ids = new Set(Q.map(q => q.t));
  for (const star of [1, 2, 3, 4, 5]) for (const tier of [0, 1, 2, 3]) {
    const p = englishPool(load, tier, MAX_CHARS(star));
    assert.ok(p.length > 0 && p.every(q => ids.has(q.t) && q.t.length <= EN_CAP(MAX_CHARS(star))), `★${star} 階${tier}`);
  }
  assert.ok(englishPool(load, 3, MAX_CHARS(1)).every(q => q.tier === 0), '★1～2：只有字母與三字母單字');
  assert.ok(englishPool(load, 2, MAX_CHARS(3)).every(q => q.tier === 1), '★3～4：最多到單字');
  assert.ok(englishPool(load, 1, MAX_CHARS(5)).every(q => q.tier === 1));
  assert.ok(englishPool(load, 2, MAX_CHARS(5)).every(q => q.tier === 2 && q.t.includes(' ')), '★5 且高階才有短句');
});

test('沒有英文題庫（載入失敗）：回 null，戰鬥退回詞語池', () => {
  assert.equal(englishPool([], 1, 6), null);
  assert.equal(englishPool(undefined, 1, 6), null);
  assert.equal(englishPool([{ t: '媽媽', z: 'ㄇㄚ ˙ㄇㄚ' }], 1, 6), null);
  assert.equal(englishFlurry([], 1, 6, 2, 'octo'), null);
  assert.equal(englishChant([]), null);
});

test('englishFlurry（章魚、連環斬）：n 個不同的 3～5 字母短單字，用一個空白隔開', () => {
  const words = new Set(Q.filter(q => !q.t.includes(' ')).map(q => q.t));
  for (const star of [1, 3, 5]) for (let k = 0; k < 40; k++) {
    const f = englishFlurry(load, 2, MAX_CHARS(star), 2, 'octo');
    const ws = f.t.split(' ');
    assert.equal(ws.length, 2, f.t); assert.equal(f.sp, 'octo'); assert.notEqual(ws[0], ws[1]);
    assert.ok(ws.every(w => words.has(w) && w.length >= 3 && w.length <= 5), f.t);
    if (star <= 2) assert.ok(ws.every(w => w.length === 3), '★1～2 只用三字母單字');
  }
  assert.equal(englishFlurry(load, 1, 6, 3, 'flurry').t.split(' ').length, 3);
  assert.deepEqual(englishFlurry([{ t: 'cat', z: '貓', tier: 0 }, { t: 'dog', z: '狗', tier: 0 }], 0, 4, 2, 'octo', seq(0)), { t: 'cat dog', z: '貓・狗', sp: 'octo' });
});

test('englishChant：法杖詠唱改出英文短句', () => {
  for (let k = 0; k < 20; k++) { const c = englishChant(load); assert.equal(c.sp, 'chant'); assert.ok(c.t.includes(' ') && isEnglish(c.t), c.t); }
});

test('englishUnits：一個字母（含空白）一格、沒有注音；不是英文回 null', () => {
  const u = englishUnits({ t: 'good night', z: '晚安' });
  assert.equal(u.length, 10); assert.ok(u.every(x => x.zy === null && x.show === x.want));
  assert.equal(u[4].want, ' ');
  assert.equal(englishUnits({ t: '媽媽', z: 'ㄇㄚ ˙ㄇㄚ' }), null);
  assert.deepEqual(questionUnits({ t: '媽媽', z: 'ㄇㄚ ˙ㄇㄚ' }, 'hanzi').map(x => x.zy), ['ㄇㄚ', '˙ㄇㄚ'], '原本的拆法不變');
});

test('比對大小寫不分（含全形字母），空白照算；原本的 canon／judge 不變', () => {
  const c = enCanon(canon), j = enJudge(judge), u = englishUnits({ t: 'see you', z: '再見' });
  assert.equal(c('A'), 'a'); assert.equal(c('Ａ'), 'a'); assert.equal(c('a'), 'a'); assert.equal(c(' '), c('　'));
  for (const s of ['see you', 'SEE YOU', 'See You', 'ＳＥＥ ＹＯＵ']) assert.ok(j(u, s).perfect, s);
  const bad = j(u, 'SEE YOX'); assert.equal(bad.perfect, false); assert.equal(bad.correct, 6); assert.equal(bad.wrong, 1);
  assert.equal(canon('A'), 'A', '一般模式的 canon 沒有被改成不分大小寫');
  assert.equal(judge(u, 'SEE YOU').perfect, false);
});

test('不跟其他題庫重複', () => {
  const ex = new Set();
  for (const f of ['common_normal', 'common_fine', 'common_epic', 'common_legend', 'special_staff', 'nw_idiom', 'nw_punct']) read(f + '.json')['題目'].forEach(q => ex.add(q.t));
  for (const q of Q) assert.ok(!ex.has(q.t), q.t);
});

test('機械蟹與海盜章魚問英文', () => {
  assert.equal(MONSTERS_3B.crab.ask, 'english'); assert.equal(MONSTERS_3B.octo.ask, 'english');
});

test('englishPool：低階有足夠三字母單字時，不出單一字母（打錯一個字母就整題錯）', async () => {
  const { englishPool } = await import('../../core/combat/english.js');
  const mk = (t, tier) => ({ t, z: 'x', tier });
  const pool = [...'abcdefghijkl'].map(c => mk(c, 0)).concat(['cat', 'dog', 'sun', 'run', 'big', 'red', 'hat', 'pen', 'box', 'bed', 'cup'].map(t => mk(t, 0)));
  assert.ok(englishPool(pool, 0, 4).every(q => q.t.length > 1));
  const few = [...'abc'].map(c => mk(c, 0)).concat(['cat', 'dog'].map(t => mk(t, 0)));
  assert.ok(englishPool(few, 0, 4).some(q => q.t.length === 1), '三字母單字太少時才用單字母，不會沒題可出');
});

test('EN_DMG：英文每格傷害縮小（0～1 之間）；模擬校準 0.3，要用模擬器校準', async () => {
  const { EN_DMG } = await import('../../core/combat/english.js');
  assert.ok(EN_DMG > 0 && EN_DMG < 1);
});
