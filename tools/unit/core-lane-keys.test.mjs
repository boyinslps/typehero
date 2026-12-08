/* 換線鍵（core/combat/lane-keys.js）：手指按一次只移一格；多出來的 keydown 要擋掉，另一顆 Ctrl 的按壓不能丟。 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { laneStep, laneRelease } from '../../core/combat/lane-keys.js';

const L = 'ControlLeft', R = 'ControlRight';
const down = (held, code, timeStamp, repeat = false) => laneStep(held, { code, timeStamp, repeat });
const up = (held, code, timeStamp) => laneRelease(held, { code, timeStamp });

test('一按一放：左 −1、右 +1，別的鍵 0', () => {
  const held = new Map();
  assert.equal(down(held, L, 100), -1); up(held, L, 200);
  assert.equal(down(held, R, 300), 1); up(held, R, 400);
  assert.equal(down(held, 'KeyA', 500), 0);
});

test('同一次按壓的第 2 個以後的 keydown 不移動（輸入法重送、長按有標或沒標 repeat）', () => {
  const held = new Map();
  assert.equal(down(held, R, 100), 1);
  assert.equal(down(held, R, 101), 0);
  assert.equal(down(held, R, 600), 0);
  assert.equal(down(held, R, 633, true), 0);
});

test('放開後 50 毫秒內又按下＝彈跳；之後再按照樣移動', () => {
  const held = new Map();
  down(held, R, 100); up(held, R, 180);
  assert.equal(down(held, R, 200), 0);
  up(held, R, 260);
  assert.equal(down(held, R, 400), 1);
});

test('一顆沒放就按另一顆：就算被標成重複也算一下', () => {
  for (const [first, second, want] of [[L, R, 1], [R, L, -1]]) {
    const held = new Map();
    down(held, first, 100);
    assert.equal(down(held, second, 200, true), want);
    assert.equal(down(held, second, 233, true), 0);
  }
});

test('漏掉放開（切視窗）：過 1.5 秒再按照樣移動', () => {
  const held = new Map();
  down(held, L, 100);
  assert.equal(down(held, L, 1700), -1);
});

/* 老師 2026-12-08 用檢查頁抓到的實際順序：注音組字中按一下，Process 與 Control 各送一次按下、一次放開 */
test('注音組字中按一下（2 個按下＋2 個放開）：只移一格', () => {
  const held = new Map();
  let moved = 0;
  for (const t of [1000, 3600, 19000]) {
    moved += down(held, L, t) + down(held, L, t + 1);
    up(held, L, t + 136); up(held, L, t + 137);
  }
  assert.equal(moved, -3);
});

test('戰鬥開始前就按著的長按：不移動', () => {
  assert.equal(down(new Map(), R, 100, true), 0);
});
