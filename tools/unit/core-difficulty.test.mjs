import test from 'node:test'; import assert from 'node:assert/strict';
import { DIFFICULTIES, difficultyOf, hardUnlocked } from '../../data/difficulty.js';
import { DIFFICULTY_ON } from '../../config/flags.js';
import { difficultyOn } from '../../core/util/flags.js';
test('困難模式旗標預設關', () => { assert.equal(DIFFICULTY_ON, false); assert.equal(difficultyOn(), false); });
test('一般模式倍率全 1，未知難度退回一般', () => {
  assert.deepEqual([DIFFICULTIES.normal.hpMul, DIFFICULTIES.normal.dmgMul, DIFFICULTIES.normal.rewardMul], [1, 1, 1]);
  assert.equal(difficultyOf('nope').id, 'normal'); assert.equal(difficultyOf(undefined).id, 'normal');
});
test('困難倍率：血 1.5、傷 1.3、獎勵 1.5', () => {
  const h = difficultyOf('hard'); assert.deepEqual([h.hpMul, h.dmgMul, h.rewardMul], [1.5, 1.3, 1.5]);
});
test('解鎖＝主線全通關', () => {
  assert.equal(hardUnlocked(['a', 'b'], ['a', 'b']), true);
  assert.equal(hardUnlocked(['a'], ['a', 'b']), false);
  assert.equal(hardUnlocked([], []), false); assert.equal(hardUnlocked(null, ['a']), false);
});
