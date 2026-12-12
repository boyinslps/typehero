/* 結算畫面打輸時的下一步提示（screens/result-tips.js）：純字串，不碰 DOM。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loseTip } from '../../screens/result-tips.js';

const lose = (result, star = 2, extra = {}) => [{ valid: true, result }, { win: false, star, ...extra }];

test('打贏、撤退、不算數、菁英：不出提示', () => {
  assert.equal(loseTip({ valid: true, result: 'win' }, { win: true, star: 2 }, true), '');
  assert.equal(loseTip(...lose('retreat'), true), '');
  assert.equal(loseTip({ valid: false, result: 'fail' }, { win: false, star: 2 }, true), '');
  assert.equal(loseTip(...lose('fail', 2, { elite: 'lose' }), true), '');
});
test('倒下：教怎麼躲（Ctrl 換線、Alt 舉盾）', () => {
  const h = loseTip(...lose('fail'), false);
  assert.match(h, /data-lose-tip/);
  assert.match(h, /Ctrl 換線/);
  assert.match(h, /Alt 舉盾/);
  assert.doesNotMatch(h, /死/);
});
test('魔物逃走：說下次快一點，不教躲', () => {
  const h = loseTip(...lose('escape'), false);
  assert.match(h, /魔物逃走了/);
  assert.doesNotMatch(h, /Ctrl/);
});
test('★2 以上叫你打低一星；★1 沒有更低的，改成多打幾場', () => {
  assert.match(loseTip(...lose('escape', 3), false), /低一星/);
  const h1 = loseTip(...lose('escape', 1), false);
  assert.doesNotMatch(h1, /低一星/);
  assert.match(h1, /多打幾場/);
});
test('鐵匠鋪開了才叫你去強化', () => {
  assert.match(loseTip(...lose('fail'), true), /鐵匠鋪/);
  assert.doesNotMatch(loseTip(...lose('fail'), false), /鐵匠鋪/);
});
