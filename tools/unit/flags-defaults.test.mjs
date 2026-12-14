/* 旗標預設值守門（ROADMAP P1x-flags-check）：正式站只讀預設值，改了就是改了給學生的功能。
   這裡把「現在上線的樣子」寫死；有意要改（例如老師同意開下一段、開掉裝備）就連這支一起改，讓改動在審查時看得見。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BOARD_ROT, ELITE_ON, LV_GATE, OPEN_STAGES, SAVE_DELKEYS, SIDE_ON, flag, override } from '../../config/flags.js';
import { lootOn } from '../../core/gear/loot.js';
import { openStages, stageOpen, boardRotOn } from '../../core/util/flags.js';

test('開放的段：1、2a、2b、3a、3s（組隊酒館 3a 已開，3b、5 還沒）', () => {
  assert.deepEqual(OPEN_STAGES, ['1', '2a', '2b', '3a', '3s']);
  assert.deepEqual(openStages(), OPEN_STAGES);
  assert.equal(stageOpen('3a'), true);
  assert.equal(stageOpen('2b'), true);
});
test('其他旗標預設值', () => {
  assert.deepEqual([BOARD_ROT, ELITE_ON, LV_GATE, SAVE_DELKEYS, SIDE_ON], [true, true, true, true, true]);
  assert.equal(boardRotOn(), true);
  assert.equal(lootOn(), true, '掉裝備 2026-12-14 老師決定上線：預設開');
});
test('旗標 __NW_LOOT__：localhost 可以用 window 覆寫關掉（出事要單獨收回時，改預設值重新發版）', () => {
  globalThis.location = { hostname: 'localhost' }; globalThis.window = { __NW_LOOT__: false };
  try { assert.equal(lootOn(), false); } finally { delete globalThis.location; delete globalThis.window; }
  assert.equal(lootOn(), true);
  globalThis.location = { hostname: 'typehero.example.org' }; globalThis.window = { __NW_LOOT__: false };
  try { assert.equal(lootOn(), true, '正式站（不是 localhost）不讀覆寫'); } finally { delete globalThis.location; delete globalThis.window; }
});
test('沒有 window（node）時覆寫一律無效', () => {
  assert.equal(override('__NW_STAGES__'), undefined);
  assert.equal(flag('__NW_LOOT__', false), false);
});
