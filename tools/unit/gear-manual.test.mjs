/* 裝備手冊（data/gear-manual.js）：頁面完整、每頁有圖、文字是白話、說明跟遊戲資料對得上。
   為什麼測「對得上」：手冊文字是人寫的，裝備改名、強化上限改了，這裡會先紅燈提醒去改手冊。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MANUAL_PAGES, MANUAL_MAIL, MANUAL_MAIL_ID, DROPS_BY_MON, MANUAL_ART_KEYS } from '../../data/gear-manual.js';
import { hasManualArt, manualGrid } from '../../art/manual-art.js';
import { LOOT_TABLE } from '../../core/gear/loot-table.js';
import { GEAR_MAX_P, GEAR_COLORS } from '../../data/gear.js';
import { COLOR_NAME } from '../../data/mats.js';
import { MONSTERS } from '../../data/monsters.js';

const allText = [...MANUAL_PAGES.flatMap(p => [p.title, ...p.lines]), MANUAL_MAIL.title, MANUAL_MAIL.body];

test('每頁有標題、插圖鍵、1～6 句話，頁碼 id 不重複', () => {
  assert.ok(MANUAL_PAGES.length >= 10);
  assert.equal(new Set(MANUAL_PAGES.map(p => p.id)).size, MANUAL_PAGES.length);
  for (const p of MANUAL_PAGES) {
    assert.ok(p.title && p.art, p.id);
    assert.ok(p.lines.length >= 1 && p.lines.length <= 6, `${p.id} 有 ${p.lines.length} 句`);
    for (const l of p.lines) assert.ok(l.trim() && l.length <= 60, `${p.id} 的句子太長或空白：${l}`);
  }
});

test('每頁的插圖都畫得出來（128 格寬）', () => {
  for (const k of MANUAL_ART_KEYS) {
    assert.ok(hasManualArt(k), `缺插圖：${k}`);
    const g = manualGrid(k);
    assert.equal(g.w, 128, k); assert.ok(g.h >= 40 && g.h <= 100, `${k} 高 ${g.h}`);
    assert.ok(g.d.filter(Boolean).length > g.w * g.h * 0.3, `${k} 幾乎是空的`);
  }
  assert.ok(!hasManualArt('nope') && !hasManualArt('mon:nope'));
});

test('「誰掉什麼」涵蓋掉落表的每一件，名字都對得上', () => {
  const got = Object.values(DROPS_BY_MON).flat().map(x => x.k).sort();
  assert.deepEqual(got, Object.keys(LOOT_TABLE).sort());
  for (const [mk, list] of Object.entries(DROPS_BY_MON)) for (const x of list) assert.equal(LOOT_TABLE[x.k].mk, mk, x.k);
  for (const mk of ['coo', 'shroom', 'frog', 'wolf']) {
    const page = MANUAL_PAGES.find(p => p.id === 'mon_' + mk), txt = page.lines.join('');
    assert.ok(page.title.includes(MONSTERS[mk].name));
    for (const x of DROPS_BY_MON[mk]) assert.ok(txt.includes(x.name), `${mk} 頁少了 ${x.name}`);
  }
});

test('文字是白話：沒有禁用詞、內部代號、機率與倍率數字', () => {
  const BAD = ['素材', '死亡', '弱點', '抗性', '拆解', '詞條', '機率', '鍛造', '重鑄', '保底', '郵筒', '__NW', 'lootOn', 'LOOT', '旗標'];
  for (const t of allText) {
    for (const b of BAD) assert.ok(!t.includes(b), `「${t}」含「${b}」`);
    assert.ok(!/[a-z]+_[a-z_]+/i.test(t), `「${t}」像內部代號`);
    assert.ok(!/%|％|×\d|倍/.test(t), `「${t}」寫死了機率或倍率`);
  }
});

test('說明跟遊戲資料一致：強化上限、顏色', () => {
  const forge = MANUAL_PAGES.find(p => p.id === 'forge').lines.join('');
  assert.ok(forge.includes(`+${GEAR_MAX_P}`), `強化上限是 +${GEAR_MAX_P}，手冊要同步`);
  assert.ok(!/\+(6|7|8|9|10)/.test(forge));
  const colors = MANUAL_PAGES.find(p => p.id === 'colors').lines.join('');
  const names = GEAR_COLORS.slice(0, 5).map(c => COLOR_NAME[c]);
  names.forEach(n => assert.ok(colors.includes(n), `顏色頁少了「${n}」`));
  assert.ok(colors.includes('金') && colors.includes('掉不到'));
});

test('寄給全班的信：固定 ID、標題 20 字內、內文 200 字內', () => {
  assert.match(MANUAL_MAIL_ID, /^manual_gear_v\d+$/);
  assert.ok(MANUAL_MAIL.title.length <= 20 && MANUAL_MAIL.body.length <= 200);
  assert.ok(MANUAL_MAIL.body.includes('裝備手冊'));
});
