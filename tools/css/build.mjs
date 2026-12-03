#!/usr/bin/env node
/* 把 Tailwind 預先編成 assets/app.css（學生不用再下載 cdn.tailwindcss.com 的 300KB 編譯器）。
   用法：node tools/css/build.mjs   （第一次會 npx 下載 tailwindcss@3.4.17，之後走快取）
   改了 class 之後要重編並把 assets/app.css 一起提交，GitHub Pages 不會幫我們編。

   層疊順序（為什麼 index.html 要把 app.css 放在 game.css「前面」）：
   CDN 版 Tailwind 的 script 在 <head> 最前面執行，當場就建立一個 <style>（preflight＋utilities）插進 head，
   之後解析到的遊戲 <style> 排在它後面。同 specificity 時後面的贏，所以遊戲的 body 背景、按鈕等樣式會蓋過 preflight，
   而 utilities（.flex、.hidden…）只贏過 preflight、輸給 game.css 的同權重規則。
   預編後要得到一模一樣的結果，就必須 <link app.css> 在前、<link game.css> 在後。
   （一開始我誤以為 Tailwind 在後面，截圖比對時整頁被 preflight 洗白才發現，別再換回去。） */
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { statSync } from 'node:fs';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '../..');
const out = join(root, 'assets/app.css');
execFileSync('npx', ['--yes', 'tailwindcss@3.4.17', '-c', join(here, 'tailwind.config.cjs'),
  '-i', join(here, 'input.css'), '-o', out, '--minify'], { stdio: 'inherit', cwd: root });
console.log(`assets/app.css ${statSync(out).size} bytes`);
