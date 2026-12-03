/* core/util/name-rule：改名規則。字串是學生看得到的原句，一個字都不能變。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nameProblem } from '../../core/util/name-rule.js';

test('nameProblem：空白、太長、全數字、只有符號、正常名字', () => {
  assert.equal(nameProblem(''), '請輸入新的名字');
  assert.equal(nameProblem('   '), '請輸入新的名字');
  assert.equal(nameProblem('一二三四五六七八九十一'), '名字太長了（最多 10 個字）');
  assert.equal(nameProblem('一二三四五六七八九十'), '');
  assert.equal(nameProblem('12345'), '名字不能全是數字');
  assert.equal(nameProblem('１２３'), '名字不能全是數字');
  assert.equal(nameProblem('!!!'), '名字不能只有符號');
  assert.equal(nameProblem(' 小明 '), '');
  assert.equal(nameProblem('A1'), '');
});
