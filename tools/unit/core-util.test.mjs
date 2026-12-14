/* core/util：雜湊、台灣時間、名字、旗標函式。黃金值來自搬家前的輸出（函式本體逐字相同）。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { goldenSet } from './_golden.mjs';
import { hash32 } from '../../core/util/hash.js';
import { twDay, twWeek } from '../../core/util/time.js';
import { NICK_EMPTY, clsShort, displayName, normName } from '../../core/util/name.js';
import { NW_V2, boardRotOn, eliteOn, lvGateOn, openStages, saveDelKeysOn, sideOn, stageOpen, v2On } from '../../core/util/flags.js';

const G = goldenSet('core-util');

test('hash32：同樣輸入同樣結果、不同輸入不同結果', () => {
  assert.equal(hash32('a'), hash32('a'));
  assert.notEqual(hash32('a'), hash32('b'));
  assert.ok(Number.isInteger(hash32('')) && hash32('') >= 0 && hash32('') < 2 ** 32);
  G.check('hash32', ['', 'a', 'e20000', 'w2900:w1', '中文', 123, null].map(hash32));
});

test('twDay／twWeek：台灣時間 +8 小時、週一換週', () => {
  const t0 = Date.UTC(2026, 11, 3, 15, 59, 59);   // 台灣 12/3 23:59:59
  assert.equal(twDay(t0 + 1000), twDay(t0) + 1);  // 到 16:00 UTC 台灣就是隔天
  const mon = Date.UTC(2026, 10, 29, 16, 0, 0);   // 台灣週一 11/30 00:00
  assert.equal(twWeek(mon), twWeek(mon - 1) + 1);
  G.check('twDay', [0, 1764720000000, t0, t0 + 1000].map(twDay));
  G.check('twWeek', [0, mon - 1, mon, 1764720000000].map(twWeek));
});

test('normName：去空白、全形轉半形、不分大小寫', () => {
  assert.equal(normName(' Ａｂ　c '), 'abc');
  G.check('normName', ['五年級 4 班', 'ＡＢＣ１２３', null, undefined, '​A b'].map(normName));
});

test('displayName／NICK_EMPTY', () => {
  assert.equal(NICK_EMPTY, '神秘獵人');
  assert.equal(displayName('  小明 '), '小明');
  assert.equal(displayName('   '), NICK_EMPTY);
  assert.equal(displayName(null), NICK_EMPTY);
});

test('clsShort：班級短碼', () => {
  assert.equal(clsShort('五年級4班'), '504');
  assert.equal(clsShort('六年級12班'), '612');
  assert.equal(clsShort('亂寫'), '亂寫');
  G.check('clsShort', ['四年級1班', '五年級 10 班', '5年級3班', '九年級1班', ''].map(clsShort));
});

test('旗標函式：預設值＝config/flags.js；localhost 的 window.__NW_*__ 可覆寫', () => {
  assert.deepEqual(openStages(), ['1', '2a', '2b', '3a', '3s']);
  assert.equal(stageOpen('2b'), true);
  assert.equal(stageOpen(3), false);
  assert.equal(v2On(), true);
  assert.equal(sideOn(), true);
  assert.equal(eliteOn(), true);
  assert.equal(lvGateOn(), true);
  assert.equal(boardRotOn(), true);
  assert.equal(saveDelKeysOn(), true, '存檔刪鍵 diff 預設開');
  assert.equal(NW_V2.on, true);
  assert.ok(NW_V2.laneW > 0 && NW_V2.k > 0);
  G.check('NW_V2', { ...NW_V2 });
  /* 覆寫：node 沒有 window，要自己假一個 localhost */
  const save = { location: globalThis.location, window: globalThis.window };
  try {
    globalThis.location = { hostname: 'localhost' };
    globalThis.window = { __NW_STAGES__: ['1'], __NW_V2__: false, __NW_SIDE__: false, __NW_ELITE__: false, __NW_LVGATE__: false, __BOARD_ROT__: false, __NW_DELKEYS__: false };
    assert.deepEqual(openStages(), ['1']);
    assert.equal(stageOpen('2b'), false);
    assert.equal(v2On(), false);
    assert.equal(NW_V2.on, false);
    assert.equal(sideOn(), false);
    assert.equal(eliteOn(), false);
    assert.equal(lvGateOn(), false);
    assert.equal(boardRotOn(), false);
    assert.equal(saveDelKeysOn(), false);
    /* 不是布林的覆寫值不採用 */
    globalThis.window = { __NW_V2__: 'no' };
    assert.equal(v2On(), stageOpen('2b'));
    /* 正式站（不是 localhost）永遠用預設值 */
    globalThis.location = { hostname: 'boyinslps.github.io' };
    globalThis.window = { __NW_V2__: false };
    assert.equal(v2On(), true);
  } finally {
    for (const [k, v] of Object.entries(save)) { if (v === undefined) delete globalThis[k]; else globalThis[k] = v; }
  }
});
