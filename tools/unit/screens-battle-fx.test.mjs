/* 戰鬥打字回饋（batch-2 F）：錯字／連擊／完成的文字判斷，音效預設關。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { submitFeedback, COMBO_MILESTONES, soundOn, playFeedback } from '../../screens/battle-fx.js';

test('submitFeedback：全對、連擊里程碑、部分打對、全錯講不同的話', () => {
  assert.equal(submitFeedback({ perfect: true, correct: 5, wrong: 0, combo: 1 }).kind, 'perfect');
  assert.deepEqual(COMBO_MILESTONES, [3, 5, 10, 15, 20]);
  for (const c of COMBO_MILESTONES) {
    const fb = submitFeedback({ perfect: true, correct: 5, wrong: 0, combo: c });
    assert.equal(fb.kind, 'combo'); assert.match(fb.text, new RegExp(`${c} 連擊`));
  }
  assert.equal(submitFeedback({ perfect: true, correct: 5, wrong: 0, combo: 4 }).kind, 'perfect');
  assert.match(submitFeedback({ perfect: false, correct: 3, wrong: 2, combo: 0 }).text, /打對 3 個字，有 2 個字不對/);
  assert.equal(submitFeedback({ perfect: false, correct: 0, wrong: 5, combo: 0 }).kind, 'wrong');
  assert.equal(submitFeedback({}).kind, 'wrong');
});

test('音效預設關：讀不到設定（node 沒有 localStorage）也當關，關著播也不出錯', () => {
  assert.equal(soundOn('someone'), false);
  assert.doesNotThrow(() => playFeedback('combo', false));
  assert.doesNotThrow(() => playFeedback('nope', true));
});
