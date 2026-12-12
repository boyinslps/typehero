/* 題庫檢查：assets/banks/*.json（遊戲實際抽題）與 oldworld/banks.js（JSON 讀不到時的後備）要逐題一致，
   每題注音數量對得上字數、共用池不含標點、字數在該池範圍、全部題庫不重複。
   為什麼要有：兩份題庫要手動同步（老師 2026-12-09 決定後備也要完整），沒有檢查就會悄悄分岔；
   遊戲載入時對錯題只會在主控台警告並跳過，平常看不出來。
   用法：node tools/banks/verify.mjs            （npm run check 會跑）
         node tools/banks/verify.mjs --readings （另列「同一個字有兩種以上讀音」，加題後人工核對破音字用） */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const POOLS = { common_normal: 'BANK_COMMON_NORMAL', common_fine: 'BANK_COMMON_FINE', common_epic: 'BANK_COMMON_EPIC', common_legend: 'BANK_COMMON_LEGEND', special_staff: 'BANK_SPECIAL_STAFF', nw_idiom: null, nw_punct: null, nw_english: null };   // nw_idiom、nw_punct、nw_english 只給新世界 3b 用，沒有內建後備
/* 字數範圍照 assets/banks/README.txt；詠唱題長度依「階」不同，不在這裡卡 */
const LEN = { common_normal: [2, 2], common_fine: [2, 2], common_epic: [3, 4], common_legend: [5, 14], nw_idiom: [4, 8] };   // nw_punct 的字數依階，在下面卡
const ZHUYIN = /^˙?[ㄅ-ㄩ]+[ˊˇˋ]?$/;
const PUNCT = /[\p{P}\p{S}\s]/u;

const builtin = await import(pathToFileURL(path.join(ROOT, 'oldworld/banks.js')).href);
const errs = [], seen = new Map(), readings = new Map();
for (const [pool, name] of Object.entries(POOLS)) {
  const json = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/banks', pool + '.json'), 'utf8'))['題目'];
  const back = name ? builtin[name] : json;   // 沒有後備的池（nw_idiom）跟自己比
  if (json.length !== back.length) errs.push(`${pool}：JSON ${json.length} 題，oldworld/banks.js ${back.length} 題（兩邊要一起加）`);
  json.forEach((q, i) => {
    const where = `${pool} 第 ${i + 1} 題「${q.t}」`, b = back[i];
    if (pool === 'nw_english') {   // 英文：z 是中文意思不是注音；只准小寫 a～z、單字間一個空白；低＝1 或 3 字母、中＝4～7 字母單字、高＝2～4 個單字且 16 字元內
      const g = q['階'], w = q.t.split(' ').length, n = q.t.length;
      if (!/^[a-z]+( [a-z]+)*$/.test(q.t)) errs.push(`${where}：只能用小寫英文字母，單字之間一個空白`);
      else if (!{ 低: w === 1 && (n === 1 || n === 3), 中: w === 1 && n >= 4 && n <= 7, 高: w >= 2 && w <= 4 && n <= 16 }[g]) errs.push(`${where}：階要填 低／中／高，而且長度要符合那一階`);
      if (!q.z || !q.z.trim() || /[ㄅ-ㄩ]/.test(q.z)) errs.push(`${where}：z 要寫中文意思`);
      if (seen.has(q.t)) errs.push(`${where}：跟 ${seen.get(q.t)} 重複`); else seen.set(q.t, pool);
      return;
    }
    if (b && (b.t !== q.t || b.z !== q.z)) errs.push(`${where}：跟 oldworld/banks.js 同一位置的「${b.t}」不同`);
    const ch = [...q.t], z = q.z.trim().split(/\s+/);
    if (ch.length !== z.length) { errs.push(`${where}：${ch.length} 個字、${z.length} 個注音`); return; }
    ch.forEach((c, k) => {
      if (PUNCT.test(c)) { if (z[k] !== '-') errs.push(`${where}：標點「${c}」的注音位置要寫 -`); return; }
      if (!ZHUYIN.test(z[k])) errs.push(`${where}：「${c}」的注音「${z[k]}」格式不對`);
      if (z[k].startsWith('˙')) return;   // 輕聲（媽媽的第二個媽）跟著詞走，不算另一種讀音
      if (!readings.has(c)) readings.set(c, new Map());
      const r = readings.get(c); if (!r.has(z[k])) r.set(z[k], q.t);
    });
    if (LEN[pool]) {
      if (ch.some(c => PUNCT.test(c))) errs.push(`${where}：共用題庫不能有標點或空白`);
      if (ch.length < LEN[pool][0] || ch.length > LEN[pool][1]) errs.push(`${where}：${ch.length} 個字，這一池要 ${LEN[pool].join('～')} 字`);
    }
    if (pool === 'nw_idiom') { const g = q['階']; if (!['低', '中', '高'].includes(g)) errs.push(`${where}：階要填 低／中／高`); else if ((g === '高') === (ch.length === 4)) errs.push(`${where}：低、中階要剛好 4 字，高階（含成語的短句）要 5～8 字`); }
    if (pool === 'nw_punct') {   // 標點短句：階決定字數與標點數，標點只用全形 ，。！？、；：（輸入方式跟詠唱題一樣）
      const R = { 低: [6, 9, 1, 1], 中: [9, 14, 1, 2], 高: [12, 20, 2, 3] }[q['階']], k = ch.filter(c => PUNCT.test(c)).length;
      if (!R) errs.push(`${where}：階要填 低／中／高`);
      else if (ch.length < R[0] || ch.length > R[1] || k < R[2] || k > R[3]) errs.push(`${where}：${q['階']}階要 ${R[0]}～${R[1]} 字、${R[2]}～${R[3]} 個標點（現在 ${ch.length} 字、${k} 個）`);
      if (ch.some(c => PUNCT.test(c) && !'，。！？、；：'.includes(c))) errs.push(`${where}：標點只能用 ，。！？、；：`);
    }
    if (seen.has(q.t)) errs.push(`${where}：跟 ${seen.get(q.t)} 重複`); else seen.set(q.t, pool);
  });
}
if (process.argv.includes('--readings')) {
  const multi = [...readings].filter(([, r]) => r.size > 1);
  console.log(`[banks] 有兩種以上讀音的字 ${multi.length} 個（破音字與「一、不」變調是正常的，確認每個讀音都符合那一題的意思）：`);
  for (const [c, r] of multi) console.log(`  ${c}：` + [...r].map(([z, t]) => `${z}（${t}）`).join('、'));
}
console.log(`[banks] 題庫檢查：${seen.size} 題，錯誤 ${errs.length}`);
errs.slice(0, 30).forEach(e => console.log('  ✗ ' + e));
process.exit(errs.length ? 1 : 0);
