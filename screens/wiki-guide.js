/* 冒險者圖鑑：新手指南。
   為什麼獨立一檔：這一頁是「操作與規則」的白話文字，不是資料表產生的；按鍵說明對照 screens/battle.js 的提示（Enter 送出、Esc 換題、
   左右 Ctrl 換線、Alt 舉盾），武器說明直接讀 data/weapons.js 的 desc，題目長度讀 core/combat/monsters.js 的 MAX_CHARS，改了遊戲這裡才會跟著變。 */
import { STARTERS } from '../data/weapons.js';
import { MAX_CHARS } from '../core/combat/monsters.js';
import { ZONE_STAR_MAX } from '../data/regions.js';
import { esc, pxArt, section } from './wiki-ui.js';

export function guideSection() {
  const root = section('新手指南');
  const box = document.createElement('div');
  box.className = 'px-panel in wk-guide';
  const stars = Array.from({ length: ZONE_STAR_MAX }, (_, i) => i + 1);
  const lenOf = n => stars.filter(s => MAX_CHARS(s) === n).map(s => '★' + s).join('、');
  const lens = [...new Set(stars.map(MAX_CHARS))];
  box.innerHTML = `
    <h3>怎麼打</h3>
    <ol>
      <li>畫面出現一個詞，用注音打出來，按 <b>Enter</b> 送出。</li>
      <li>打對了魔物就受傷；太難可以按 <b>Esc</b> 換一題。</li>
      <li>魔物生命歸零就贏了，會掉材料和圖紙。</li>
    </ol>
    <h3>閃避和舉盾</h3>
    <p>魔物攻擊時，一邊打字一邊看地上的線：</p>
    <ul class="wk-keys">
      <li>某一條線變<b style="color:#ff7a6a">紅色</b>：用 <kbd>左 Ctrl</kbd> 或 <kbd>右 Ctrl</kbd> 換到沒有紅色的線。</li>
      <li>整排變<b style="color:#6aa8e8">藍色</b>：沒地方躲！按 <kbd>Alt</kbd> 舉盾擋住（盾可以舉 1.5 秒）。</li>
            <li>想練習？去村莊西邊的「教學大樓」。</li>
    </ul>
    <h3>武器的特殊攻擊</h3>
    <div id="wk-weapons" style="display:grid;gap:8px"></div>
    <h3>題目會越來越難</h3>
    <p>星級越高，詞越長：${lens.map(n => `${lenOf(n)} 最多 ${n} 個字`).join('；')}。魔物等級越高（Lv 10、Lv 20 以上）或魔物生氣時，詞也會變難。</p>
    <h3>打不贏怎麼辦</h3>
    <p>倒下不會扣東西，再挑戰一次。到鐵匠鋪打造更強的裝備也有幫助。</p>`;
  const list = box.querySelector('#wk-weapons');
  for (const [k, w] of Object.entries(STARTERS)) {
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:10px;align-items:center';
    const art = document.createElement('div'); art.className = 'wk-art'; art.appendChild(pxArt('weapon', k, 2, '⚔'));
    const txt = document.createElement('div'); txt.innerHTML = `<b>${esc(w.name)}</b>（${esc(w.kind)}）<br>${esc(w.desc)}`;
    row.append(art, txt); list.appendChild(row);
  }
  root.appendChild(box);
  return root;
}
