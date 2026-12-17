/* 學生看得到的字：不准出現用詞表禁用的詞，也不准把「材料」寫成「素材」（docs/GDD-NEWWORLD.md §2.3）。
   為什麼掃原始碼：這些字散在畫面與資料檔裡，沒有一個地方集中；掃檔案才擋得住以後新加的字串。
   先把註解拿掉再比對（註解是寫給開發的人，可以講「詞條」「拆解」）。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const ROOT = new URL('../../', import.meta.url);
const read = p => readFileSync(new URL(p, ROOT), 'utf8');

const FILES = [
  'screens/board-tabs.js', 'screens/gear-compare.js', 'screens/salvage.js', 'screens/result-loot.js', 'screens/result-tips.js',
  'screens/guild.js', 'screens/party.js', 'screens/recruit.js', 'data/recruit.js', 'screens/forge.js', 'screens/bag.js',
  'core/progress/quest-gear.js', 'data/gear-loot.js', 'data/gear-manual.js', 'screens/gear-manual.js', 'art/manual-art.js', 'teacher/manual-mail.js',
  ...readdirSync(new URL('core/gear/', ROOT)).filter(f => f.endsWith('.js')).map(f => 'core/gear/' + f)
];

/** 去掉 // 與 區塊註解，字串（含樣板字串）裡的斜線不動 */
export function stripComments(src) {
  let out = '', i = 0;
  const stack = [];               // 樣板字串裡的 ${ 要記住，回來繼續當字串
  let mode = 'code';
  while (i < src.length) {
    const c = src[i], d = src[i + 1];
    if (mode === 'code') {
      if (c === '/' && d === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
      if (c === '/' && d === '*') { const e = src.indexOf('*/', i + 2); i = e < 0 ? src.length : e + 2; continue; }
      if (c === "'" || c === '"') { mode = c; out += c; i++; continue; }
      if (c === '`') { mode = '`'; out += c; i++; continue; }
      if (c === '{' && stack.length) stack[stack.length - 1]++;
      if (c === '}' && stack.length) { if (stack[stack.length - 1] === 0) { stack.pop(); mode = '`'; out += c; i++; continue; } stack[stack.length - 1]--; }
      out += c; i++;
    } else if (mode === '`') {
      if (c === '\\') { out += c + (d || ''); i += 2; continue; }
      if (c === '$' && d === '{') { stack.push(0); mode = 'code'; out += '${'; i += 2; continue; }
      if (c === '`') mode = 'code';
      out += c; i++;
    } else {
      if (c === '\\') { out += c + (d || ''); i += 2; continue; }
      if (c === mode) mode = 'code';
      out += c; i++;
    }
  }
  return out;
}

// 詞 → 該寫成什麼。「詞條」只在稱號（背包的稱號編輯、舊世界已有的說法）保留，裝備相關檔不准用。
const BANNED = [
  ['素材', '材料'], ['死亡', '倒下'], ['弱點', '怕'], ['抗性', '不怕'],
  ['重鑄', '重新打磨'], ['拆解', '分解'], ['拆掉', '分解'], ['機率', '會掉／有機會掉'], ['鍛造', '打造／鐵匠鋪']
];
const TITLE_OK = new Set(['screens/bag.js']);

for (const f of FILES) {
  test(`學生字串沒有禁用詞：${f}`, () => {
    const code = stripComments(read(f));
    for (const [bad, good] of BANNED) assert.ok(!code.includes(bad), `${f} 出現「${bad}」，改成「${good}」`);
    if (!TITLE_OK.has(f)) assert.ok(!code.includes('詞條'), `${f} 出現「詞條」，裝備上的改成「附加能力」`);
    assert.ok(!/['"`>]2b 先/.test(code), `${f} 學生字串裡不要寫內部代號「2b」`);
  });
}

test('stripComments：註解拿掉、字串裡的斜線留著', () => {
  const s = stripComments("a('甲'); // 拆解\n/* 拆解 */ b(`x ${ '//拆掉' } 素材`);");
  assert.ok(!s.includes('拆解') && s.includes('甲'));
  assert.ok(s.includes('//拆掉') && s.includes('素材'));
});
