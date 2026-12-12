/* 畫新防具前：列出某一格（hat 頭盔／vest 盔甲／gloves 護手／boots 護腳）所有外型、已用、可抽。
   用法：node tools/art/armor-pick.mjs <hat|vest|gloves|boots> [套裝id]
   有給套裝 id 會推薦第一個沒人用的；畫完到 art/armor-ref.js 的 ASSIGNED 登記。 */
import { ARMOR_REF, ASSIGNED } from '../../art/armor-ref.js';
const [slot, who] = process.argv.slice(2);
if (!ARMOR_REF[slot]) { console.log('用法：armor-pick.mjs <hat|vest|gloves|boots> [套裝id]'); process.exit(1); }
const used = ASSIGNED[slot] || {}, taken = new Set(Object.values(used));
console.log(`【${slot}】${ARMOR_REF[slot].length} 種樣子；已用：${Object.entries(used).map(([k, v]) => `${k}→${v}`).join('、') || '（無）'}`);
for (const r of ARMOR_REF[slot]) console.log(`${taken.has(r.id) ? '✗' : '○'} ${r.id.padEnd(9)} ${r.name}｜${r.note}`);
const free = ARMOR_REF[slot].filter(r => !taken.has(r.id));
if (who) console.log(free.length ? `\n→ 推薦 ${who}：${free[0].id}（${free[0].name}）。畫完到 art/armor-ref.js 的 ASSIGNED.${slot} 加上 ${who}: '${free[0].id}'` : '\n→ 這一格的樣子都用完了：先補新樣子，不要重複用。');
