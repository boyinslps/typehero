/* 世界頻道徵召（data/recruit.js 短語表、core/board/recruit.js 篩選）。跑法：node --test tools/unit/core-recruit.test.mjs */
import test from 'node:test';
import assert from 'node:assert/strict';
import { RECRUIT_MSGS, recruitMsgText } from '../../data/recruit.js';
import { filterRecruits, recruitGrade } from '../../core/board/recruit.js';

test('短語表：0 是不加，1～4 照規格，超出範圍當不加', () => {
  assert.deepEqual(RECRUIT_MSGS, ['', '新手歡迎', '只打一場', '快下課了', '想要高星']);
  assert.equal(recruitMsgText(0), '');
  assert.equal(recruitMsgText(1), '新手歡迎');
  assert.equal(recruitMsgText(4), '想要高星');
  for (const bad of [5, -1, 1.5, '1', undefined, null]) assert.equal(recruitMsgText(bad), '');
});

test('recruitGrade：去掉班級，只比年級', () => {
  assert.equal(recruitGrade('五年級3班'), '五年級');
  assert.equal(recruitGrade('六年級10班'), '六年級');
  assert.equal(recruitGrade(''), '');
  assert.equal(recruitGrade(undefined), '');
});

const NOW = 1_000_000_000;
const room = (id, over = {}) => Object.assign({ id, host: '同學', cls: '五年級1班', mk: 'coo', star: 1, state: 'open', n: 1, rc: true, msg: 1, t: NOW - 1000 }, over);
const me = (over = {}) => Object.assign({ myId: '五年級3班_5號', myCls: '五年級3班', partyOn: true, now: NOW }, over);

test('filterRecruits：只留徵召中、開著、沒滿、同年級、不是自己的', () => {
  const rooms = [
    room('a'),
    room('b', { rc: false }), room('c', { state: 'fighting' }), room('d', { n: 4 }),
    room('e', { cls: '六年級1班' }), room('五年級3班_5號'), room('f', { me: true }),
    room('g', { rc: undefined }), room('h', { t: NOW - 6 * 60 * 1000 })
  ];
  assert.deepEqual(filterRecruits(rooms, me()).map(r => r.id), ['a']);
});

test('filterRecruits：partyOn 關著、partyRooms 沒通過、按過 ✕ 都不顯示；戰力不夠照樣顯示', () => {
  assert.deepEqual(filterRecruits([room('a')], me({ partyOn: false })), []);
  assert.deepEqual(filterRecruits([room('a', { low: true })], me()).map(r => r.id), ['a']);
  assert.deepEqual(filterRecruits([room('a'), room('b')], me({ okIds: new Set(['b']) })).map(r => r.id), ['b']);
  assert.deepEqual(filterRecruits([room('a'), room('b')], me({ hidden: new Set(['a']) })).map(r => r.id), ['b']);
});

test('filterRecruits：最多 2 條，新的在前面', () => {
  const rooms = [room('old', { t: NOW - 3000 }), room('new', { t: NOW - 1000 }), room('mid', { t: NOW - 2000 })];
  assert.deepEqual(filterRecruits(rooms, me()).map(r => r.id), ['new', 'mid']);
});
