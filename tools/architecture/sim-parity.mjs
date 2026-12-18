/* 模擬器不手抄守門（ROADMAP P2-sim-import）：tools/nw-sim/*.mjs 不准自己定義
   魔物／區域／裝備數值表，要 import data/（或 core/）的同一份。
   模型假設（速度分布、掉落期望等）不在此限；擋的是跟遊戲資料同名的表被手寫一份。
   跑法：node tools/architecture/sim-parity.mjs（exit 0 通過，違規列檔名 exit 1） */
import { readdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const dir = join(root, 'tools', 'nw-sim');
/* 跟 data/ 同名的表：出現在 nw-sim 裡只能是 import，不能是字面定義 */
const TABLES = ['MONSTERS', 'REGIONS', 'GEAR_TB', 'POWER_BASE', 'GEAR_DEFS', 'MAIN_QUESTS', 'STD_SECS'];
const bad = [];
for (const f of readdirSync(dir).filter(x => x.endsWith('.mjs'))) {
  /* 去掉字串與註解再查：印建議表的字串（loot-term）不是手寫表 */
  const src = readFileSync(join(dir, f), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
    .replace(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/g, "''");
  for (const t of TABLES) {
    const re = new RegExp(`(?:const|let|var)\\s+${t}\\s*=\\s*[{[]`);
    if (re.test(src)) bad.push(`${f}：手寫了 ${t} 表，請改 import data/`);
  }
  /* 魔物數值表的手寫樣子：coo: { hp: … } 這類 */
  if (/\b(?:coo|frog|shroom|wolf)\s*:\s*\{[^}]*\b(?:hp|dmg)\s*:/.test(src))
    bad.push(`${f}：疑似手寫魔物 hp/dmg 表，請改 import data/monsters.js`);
}
if (bad.length) { console.error('sim-parity 違規：\n' + bad.join('\n')); process.exit(1); }
console.log(`✓ sim-parity：tools/nw-sim 沒有手寫魔物／區域／裝備數值表`);
