/* 畫新武器前：從外型參考庫抽「這個類別還沒被用過」的樣子。
   用法：node tools/art/weapon-pick.mjs <staff|bow|dagger|crossbow>     列出全部樣子、已用、可抽
         node tools/art/weapon-pick.mjs <類別> <魔物id>                 抽一個推薦（可抽的第一個）並提醒要寫回 ASSIGNED */
import { WEAPON_REF, ASSIGNED } from '../../art/weapon-ref.js';
const [kind, who] = process.argv.slice(2);
if (!WEAPON_REF[kind]) { console.log('用法：weapon-pick.mjs <staff|bow|dagger|crossbow> [魔物id]'); process.exit(1); }
const used = ASSIGNED[kind] || {}, taken = new Set(Object.values(used));
console.log(`【${kind}】${WEAPON_REF[kind].length} 種樣子；已用：${Object.entries(used).map(([k, v]) => `${k}→${v}`).join('、') || '（無）'}`);
for (const r of WEAPON_REF[kind]) console.log(`${taken.has(r.id) ? '✗' : '○'} ${r.id.padEnd(9)} ${r.name}｜${r.note}`);
const free = WEAPON_REF[kind].filter(r => !taken.has(r.id));
if (who) console.log(free.length ? `\n→ 推薦 ${who}：${free[0].id}（${free[0].name}）。畫完請在 art/weapon-ref.js 的 ASSIGNED.${kind} 加上 ${who}: '${free[0].id}'` : '\n→ 這個類別的樣子都用完了：先到 WEAPON-REF.md 補新樣子，不要重複用。');
