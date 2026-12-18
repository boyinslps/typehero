/* 第一次進各建築與功能的白話導覽視窗（INTROS 文字表＋introOnce）。看過就記在 nw.intro，不再跳。 */
import { lootOn } from '../core/gear/formula.js'; import { FORGE_INTRO_LOOT } from '../data/intro-loot.js'; import { monIntros } from './intro-mon.js';
/** @param {import('../app/ctx.js').NwContext} X */
export function installIntro(X) {

  const INTROS = { ...monIntros(),
    hub: [
      { icon: '🏘', title: '歡迎來到獵人村', text: '這裡是新世界的大廳。用 W A S D 或方向鍵走路，也可以用滑鼠點想去的地方。想進房子：點一下房子，或站在門口按 Enter。灰色的房子還在施工中。' },
      { icon: '📌', title: '任務系統', text: '上面金色的「📌」那一行就是你現在的任務，做完會有獎勵。按「📍 帶我去」會直接送你到要去的地方，地上黃色的箭頭也會帶路。按 J 或「📜 任務」看全部任務：主線、每週、支線，做完的會收到「完成了」。現在的第一個任務：到教學大樓學會三堂課！' },
      { icon: '🧰', title: '上面的按鈕', text: '📜 任務（J）：主線、每週、支線任務。🎒 背包（B）：看裝備、道具、材料、稱號。📢 佈告欄：活動、老師的公告、新世界改了什麼（廣場上也有一座佈告欄）。🎁 序號：輸入老師給的序號領禮物。📓 手冊：測試員手冊，新世界還在試玩，完成測試任務有獎勵。🐛 回報：回報問題，發現哪裡怪怪的，告訴我們。🚪 舊世界：回到原本的打字練習。✉ 老師寄的信放在廣場旁邊的郵筒。' }
    ],
    academy: [{ icon: '🏫', title: '教學大樓', text: '這裡有閃避、防禦、打字三堂課。每一堂都是先看示範，再自己一步一步做；沒做對會一直等你，做對才換下一步；最後還要把稻草魔物打倒（打 5 下）。學會一堂送 200 字元！' }],
    board: [{ icon: '📜', title: '委託板', text: '選一張委託單，右邊的大地圖會亮起魔物住的地方。有紅色「任務目標」標籤的，就是現在任務要打的魔物。按「狩獵」開房間，再按「出發」就開打。★ 越多越難，打贏低星才會開高星。' }],
    board2: [{ icon: '📜', title: '委託板改版了', text: '委託板一次只貼 4 張單子，每張上面寫著「輕鬆」「剛好」「挑戰」。🔥 挑戰是你還沒打過的星級，打贏就開放下一顆星。打贏的單子會撤下來，只剩 📌 任務單和 🔥 挑戰單，就會送來新的一批。不想打的單子，可以按「🔄 刷新」整批換新：每天前 2 次免費，一天最多 4 次。' }],
    bag: [{ icon: '🎒', title: '背包', text: '左邊是你的角色和 5 個裝備格，點名字下面的稱號可以自己拚稱號。右邊的分頁看裝備、道具、材料、圖紙、圖鑑和信箱。任務在上面的「📜 任務」（按 J）。拿到新武器，點格子裡的武器就能換上。' }],
    title: [{ icon: '🏅', title: '自己拚稱號', text: '稱號是用「詞條」拚的：一次選 1～3 個，順序自己決定。灰色的詞條還沒解鎖，會寫怎麼拿。打贏魔物、完成任務、抓蟲都能解鎖新詞條。' }],
    book: [{ icon: '📓', title: '測試員手冊', text: '新世界還在試玩，你是第一批冒險者！每完成一個任務就蓋一個章，拿字元和稱號詞條。字元是新世界的貨幣，之後可以買東西、打造裝備。' }],
    mail: [{ icon: '✉', title: '郵筒與信箱', text: '老師寄給你的信和禮物，都會放在信箱裡。村莊廣場旁的藍色郵筒冒出 ✉ 和數字，就是有信還沒領！走到郵筒旁邊按 Enter，或點背包裡的「✉ 信箱」，都能打開。按「領取」就能收下禮物，領過的信會留著，可以再看。' }],
    notice: [{ icon: '📢', title: '佈告欄', text: '活動、老師的公告、抓蟲榜，都貼在這裡！有新東西，木板上方會跳出「！」。🎪 活動：看現在有什麼活動、自己做到哪裡。🐛 抓蟲榜：發現遊戲怪怪的地方告訴老師，確認以後就會上榜。' }],
    forge: lootOn() ? FORGE_INTRO_LOOT : [
      { icon: '⚒', title: '鐵匠鋪', text: '這裡可以用打魔物拿到的材料，打造武器和裝備！做出來的東西穿上去，角色也會跟著變。' },
      { icon: '✨', title: '會發亮的圖紙', text: '材料夠了，圖紙就會發亮 ✨。帽子、衣服、手套、鞋子，對「會攻擊你的魔物」才有用喔。打造一定會成功，強化也一定會成功，不會壞掉。' },
      { icon: '📜', title: '先做一件試試看', text: '鐵匠送你一套布裝圖紙：布帽、布衣、布手套、布鞋。用灰色的材料就能做，先做一件試試看！' }
    ],
    rank: [{ icon: '🏆', title: '榮譽碑', text: '這裡是榮譽碑。（魔物的最快紀錄在委託板喔！）🌱 進步：跟以前的自己比；⭐ 獵人等級、⚒ 戰力：看誰最強；🎯 神準：夠準就上名單。正確率要 90% 以上才會算喔！' }],
    storage: [{ icon: '📦', title: '倉庫', text: '你的材料和圖紙都放在這裡，一目了然。點一下材料，會告訴你哪裡掉、可以做什麼。做好的裝備放在「裝備背包」。' }], shop: [{ icon: '🛒', title: '商店', text: '用字元買材料和改名卡。灰色材料比較便宜，綠色材料比較貴；每天能買的數量有限，買不了的時候按鈕上會寫原因。' }],
    gift: [{ icon: '🎁', title: '序號禮物', text: '老師會發序號給你。在這裡輸入（輸入的字會藏起來），就能領禮物，領到會跳出通知。每組序號每個人只能領一次。' }], battle: /* 第一次進戰鬥才跳（看過記在 nw.intro.battle，不再吵；可以按「跳過」直接開打） */ [{ icon: '⌨', title: '第一次打魔物', text: '下面的框框會出現題目。照著題目打字，打完按 Enter 送出，就會打到魔物。打對的字會變綠色，打錯的字會變紅色，改回來就好。' }, { icon: '🔥', title: '連續打對有獎勵', text: '一題全部打對，叫做「連擊」。連續好幾題都全對，打得會越來越痛。有一個字打錯，連擊就會從頭算，所以慢慢打、打對最重要。' }, { icon: '🛡', title: '魔物會攻擊你', text: '地上出現紅色的線，就是魔物要打那一條：按左 Ctrl 或右 Ctrl 換到安全的線。整排變藍色時，按 Alt 舉盾擋住。打不贏也沒關係，撤退回村莊，下次再來。' }]
  };
  function introOnce(key) {
    return new Promise(res => {
      const pages = INTROS[key];
      if (!pages || X.nw.intro[key] || window.__NW_NOINTRO__ || (key === 'battle' && X.nw.hunts > 0)) { if (X.nw && !X.nw.intro[key] && (!pages || key === 'battle')) X.nw.intro[key] = 1; return res(); }   // 戰鬥提示只給真的第一次的人：打過場次的老手直接記看過，不吵他
      let i = 0;
      const sheet = document.createElement('div');
      sheet.id = 'nw-intro'; sheet.className = 'nw-sheet fixed inset-0 grid place-items-center p-3'; sheet.style.zIndex = 99; sheet.style.background = 'rgba(9,8,18,.88)';
      const draw = () => {
        const p = pages[i];
        sheet.innerHTML = `<div class="px-panel nw-small text-center">
          <div style="font-size:48px;line-height:1.1">${p.icon}</div>
          <div class="px-title mt-2" style="font-size:1.5em">${p.title}</div>
          <p class="px-text mt-3" style="font-size:1.05em;line-height:1.6;text-align:left">${p.text}</p>
          <div class="flex items-center justify-between mt-4"><span class="px-text text-sm" style="color:#aab0d8">${pages.length > 1 ? `${i + 1} / ${pages.length}` : ''}</span>
            <span>${i + 1 < pages.length ? '<button class="px-btn" data-skip style="padding:8px 14px;margin-right:8px">跳過</button>' : ''}<button class="px-btn gold" data-next style="padding:8px 26px">${i + 1 < pages.length ? '下一頁 ▶' : '知道了 ✓'}</button></span></div></div>`;
      };
      sheet.addEventListener('click', e => {
        if (e.target.closest('[data-skip]')) i = pages.length;   // 跳過＝看完了，照樣記起來不再跳
        else if (!e.target.closest('[data-next]')) return; else if (++i < pages.length) { draw(); return; }
        X.nw.intro[key] = 1; X.saveNw(); sheet.remove(); res();
      });
      draw(); document.body.appendChild(sheet);
    });
  }

  Object.assign(X, { introOnce });
}
