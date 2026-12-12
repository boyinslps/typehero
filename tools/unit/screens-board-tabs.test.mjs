/* 委託板區域分頁（screens/board-tabs.js）：純字串，不碰 DOM。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { regionTabsHtml } from '../../screens/board-tabs.js';

const esc = s => s;
const goalFrog = { building: 'board', match: x => x.mk === 'frog' && x.star === 1 };

test('只開一區：沒有分頁', () => assert.equal(regionTabsHtml(['grass'], 'grass', null, [], esc), ''));
test('開兩區：兩個分頁，現在這區是按下去的', () => {
  const h = regionTabsHtml(['grass', 'forest'], 'forest', null, [], esc);
  assert.match(h, /data-rgn="grass" aria-pressed="false"/);
  assert.match(h, /data-rgn="forest" aria-pressed="true"/);
  assert.doesNotMatch(h, /任務目標的單子在/);
});
test('目標任務的魔物只住在另一區：提醒去那一區（泡泡蛙只住草原）', () => {
  const h = regionTabsHtml(['grass', 'forest'], 'forest', goalFrog, [{ rk: 'forest', mk: 'wolf', star: 1 }], esc);
  assert.match(h, /任務目標的單子在「新芽草原」/);
});
test('目標單子就在這一區的板子上：不提醒；目標不是委託板的事：不提醒', () => {
  assert.doesNotMatch(regionTabsHtml(['grass', 'forest'], 'grass', goalFrog, [{ rk: 'grass', mk: 'frog', star: 1 }], esc), /任務目標的單子在/);
  assert.doesNotMatch(regionTabsHtml(['grass', 'forest'], 'forest', { building: 'forge', match: () => false }, [], esc), /任務目標的單子在/);
});
