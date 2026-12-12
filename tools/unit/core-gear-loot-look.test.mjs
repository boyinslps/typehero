/* 整合試玩發現（docs/research/INTEGRATION-PLAYTEST.md B1）：穿在人物身上的顏色（look.color）要跟背包圖示的主色一樣，
   不然背包裡是深綠的疾風盔、人物頭上卻戴藍色的。同一套裝（含已上線的舊裝備）要同一個顏色，不然穿「已上線的蘑菇帽＋新菇菇背心」會是兩種紅。
   art 的調色盤沒有 export，這裡直接讀原始檔的 m 欄位（只讀不改）。
   已上線的舊裝備人物色先不動（老師的決定）：套裝裡有舊裝備的，新裝備跟著舊裝備；沒有舊裝備的（疾風、森菇）才用圖示主色。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { LOOT_DEFS } from '../../data/gear-loot.js';
import { GEAR_DEFS } from '../../data/gear.js';

const src = fs.readFileSync(new URL('../../art/gear-sets.js', import.meta.url), 'utf8');
const PAL_M = Object.fromEntries([...src.matchAll(/^\s+(\w+):\s+\{ m: '(#[0-9a-fA-F]{6})'/gm)].map(m => [m[1], m[2].toLowerCase()]));
/* 已上線的舊裝備屬於哪一套（docs/research/GEAR-KEY-MAP.md） */
const LIVE_SET = { coo_hat: 'coo_g', coo_gloves: 'coo_g', shroom_cap: 'shroom_g', frog_vest: 'frog_g', frog_boots: 'frog_g', wolf_mail: 'wolf_f' };

test('同一套裝的人物顏色一致；沒有舊裝備的套裝＝圖示主色', () => {
  assert.ok(Object.keys(PAL_M).length >= 6, '讀得到 6 套調色盤：' + Object.keys(PAL_M));
  const bySet = {};
  for (const [k, d] of Object.entries(LOOT_DEFS)) if (d.slot !== 'weapon') (bySet[d.set] = bySet[d.set] || []).push([k, d.look.color.toLowerCase()]);
  for (const [k, s] of Object.entries(LIVE_SET)) (bySet[s] = bySet[s] || []).push([k, GEAR_DEFS[k].look.color.toLowerCase()]);
  for (const [set, list] of Object.entries(bySet)) {
    assert.ok(PAL_M[set], `${set} 有調色盤`);
    const hasLive = list.some(([k]) => LIVE_SET[k]);
    const want = hasLive ? list.find(([k]) => LIVE_SET[k])[1] : PAL_M[set];
    for (const [k, c] of list) assert.equal(c, want, `${k}（${set}）人物顏色`);
  }
});
