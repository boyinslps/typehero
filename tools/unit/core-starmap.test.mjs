/* 星圖台（第 5 段）純函式：形狀、連連看規則、整理存檔、皇冠星互斥與變灰、效果加總。還沒接存檔與戰鬥。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STARS, STAR_ZONES } from '../../data/starmap.js';
import { cleanLit, whyNot, lightStar, resetStars, canLightIds, starEffects, starsLeft, starOf } from '../../core/progress/starmap.js';

test('形狀：47 顆、六個區塊各 7 顆、4 顆皇冠星，每顆都連得回起點、位置在 0～100', () => {
  assert.equal(STARS.length, 47);
  for (const z of Object.keys(STAR_ZONES)) assert.equal(STARS.filter(s => s.zone === z && s.k !== 'crown').length, 7, z);
  assert.equal(STARS.filter(s => s.k === 'crown').length, 4);
  assert.equal(new Set(STARS.map(s => s.id)).size, STARS.length);
  for (const s of STARS) { if (s.id !== 'c') assert.ok(starOf(s.need), s.id); for (const v of s.at) assert.ok(v >= 0 && v <= 100, s.id); }
  assert.ok(STARS.filter(s => s.k === 'crown').every(s => typeof s.cost === 'string' && s.cost));
});
test('連連看：一開始只能點六條路的第一顆；點了才開下一顆；星星不夠不能點', () => {
  assert.deepEqual(canLightIds([], 3).sort(), ['dodge1', 'focus1', 'guard1', 'loot1', 'power1', 'status1']);
  assert.equal(whyNot([], 'dodge2', 3), '要先點亮旁邊連著的星星');
  let lit = lightStar([], 'dodge1', 2); assert.deepEqual(lit, ['dodge1']);
  lit = lightStar(lit, 'dodge2', 2); assert.deepEqual(lit, ['dodge1', 'dodge2']);
  assert.equal(lightStar(lit, 'dodge3', 2), null); assert.match(whyNot(lit, 'dodge3', 2), /星星不夠/);
  assert.equal(whyNot(lit, 'dodge1', 5), '已經亮了'); assert.equal(whyNot(lit, 'c', 5), '這顆不能點');
  assert.deepEqual(resetStars(), []); assert.equal(starsLeft(lit, 5), 3);
});
test('皇冠星：銅牆鐵壁跟風之子不能一起點；拳套拿著時銅牆鐵壁沒有效果', () => {
  const path = z => Array.from({ length: 7 }, (_, i) => `${z}${i + 1}`);
  let lit = [...path('guard'), 'guardC', ...path('dodge')];
  assert.match(whyNot(lit, 'dodgeC', 99), /不能一起點/);
  assert.ok(!cleanLit([...lit, 'dodgeC'], 99).includes('dodgeC'));
  lit = cleanLit(lit, 99);
  assert.equal(starEffects(lit, 'staff').noDodge, 1); assert.equal(starEffects(lit, 'fist').noDodge, undefined);
});
test('整理存檔：不認得、重複、斷掉的都丟掉；超過擁有的星星從外圈退', () => {
  assert.deepEqual(cleanLit(null, 5), []); assert.deepEqual(cleanLit('x', 5), []);
  assert.deepEqual(cleanLit(['power2', 'power1', 'power1', 'nope', 'c', 3, 'loot2'], 9), ['power1', 'power2']);
  assert.deepEqual(cleanLit(['power1', 'power2', 'power3', 'guard1'], 2), ['power1', 'guard1']);
  assert.deepEqual(cleanLit(['power1'], -3), []);
});
test('效果加總：小星相加、倍率相乘', () => {
  const e = starEffects(['power1', 'power2', 'power3', 'loot1', 'loot2', 'loot3']);
  assert.equal(e.dmgPct, 6); assert.equal(e.comboMul, 1.5); assert.equal(e.coinPct, 10); assert.equal(e.matChancePct, 15);
  assert.deepEqual(starEffects([]), {});
});
