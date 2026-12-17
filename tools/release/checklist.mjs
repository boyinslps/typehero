#!/usr/bin/env node
/* 發版清單（CLAUDE.md「每次發版都要做」的可執行版）。
   能自動驗的會驗、失敗 exit 1；不能自動驗的（pcclass 入口頁、完整瀏覽器測試、對外開放同意）只印提醒，
   因為那些在別的 repo 或要人判斷，假裝驗過比不驗更危險。 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { ROOT, PAGES, readVersion, stampHtml } from './stamp.mjs';

let bad = 0;
const ok = (c, m) => { console.log(`${c ? '✓' : '✗'} ${m}`); if (!c) bad++; };

const version = readVersion();
const { VERSION_LOG } = await import(pathToFileURL(path.join(ROOT, 'data/versions.js')).href);
const { NOTICES } = await import(pathToFileURL(path.join(ROOT, 'data/notices.js')).href);

ok(VERSION_LOG[0]?.v === version, `VERSION_LOG[0].v（${VERSION_LOG[0]?.v}）＝APP_VERSION（${version}）`);
const top = /^## v([\d.]+)/m.exec(fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8'));
ok(top?.[1] === version, `CHANGELOG 最上面一筆（${top?.[1]}）＝APP_VERSION（${version}）`);

/* NOTICES 的 id 以日期開頭（同一天加 -2、-3），字串比較即時間比較；新的必須在前 */
const ids = NOTICES.map((n) => n.id);
const sorted = ids.every((id, i) => i === 0 || ids[i - 1].localeCompare(id) >= 0);
ok(sorted, `NOTICES 由新到舊（最新 ${ids[0]}）`);

for (const page of PAGES) {
  const html = fs.readFileSync(path.join(ROOT, page), 'utf8');
  const r = stampHtml(html, version);
  ok(html.includes('<!-- importmap:start -->') && r.html === html && !r.problems.length,
    `${page} 的 importmap 戳記是 v${version} 且模組清單最新（不是的話：npm run release:stamp）`);
}

/* 型別檢查另外明列一項：CI 以前單獨跑 typecheck，本機 check 沒含，出現過本機綠、CI 紅。
   現在 check 已含 typecheck，這裡再跑一次是發版清單的明示把關，不靠別人記得。 */
console.log('… 執行 npm run typecheck');
const tc = spawnSync('npm', ['run', '--silent', 'typecheck'], { cwd: ROOT, stdio: 'inherit' });
ok(tc.status === 0, 'npm run typecheck 通過');

console.log('… 執行 npm run check');
const chk = spawnSync('npm', ['run', '--silent', 'check'], { cwd: ROOT, stdio: 'inherit' });
ok(chk.status === 0, 'npm run check 通過');

console.log(`
── 以下無法自動檢查，請人工確認 ──
 ☐ pcclass（boyinslps/pcclass）games/index.html 的 TYPEHERO_UPDATES 已更新（3～5 則、20 字內、只寫已上線功能）
 ☐ 相關的瀏覽器測試通過（只測改到的節點，見 docs/development/WORKFLOW.md §4；全套只在老師要求時跑）
 ☐ 學生看得到的變化已照 docs/ANNOUNCEMENT-GUIDE.md 寫；有新世界改動也加了 NOTICES
 ☐ 改了企畫書規格 → docs/GDD-NEWWORLD.md；進度 → docs/HANDOFF.md
 ☐ 新世界相關提交推上 main 前，老師說可以`);
console.log(bad ? `\n自動檢查失敗 ${bad} 項` : '\n自動檢查全過');
process.exit(bad ? 1 : 0);
