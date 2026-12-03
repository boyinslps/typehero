/* 測試員任務的完成通知、教學大樓入口與上完課的獎勵、換裝備導覽、抓蟲榜同步後的通知。 */
import { checkMissions } from '../core/progress/quests.js';
import { checkWords } from '../core/progress/words.js';
import { openAcademy, tour } from './academy.js';
import { PX } from '../art/px.js';
import { v2On } from '../core/util/flags.js';
import { lessonCoins } from '../core/economy/rewards.js';
import { weaponInfo, curWeapon } from '../core/gear/weapons.js';
import { gearDef } from '../core/gear/items.js';

/** @param {import('../app/ctx.js').NwContext} X */
export function installMissions(X) {

  async function awardMissions() {
    const ms = checkMissions(X.nw);
    if (!ms.length) return;
    /* 抓蟲分剛解鎖的詞條（wordNotes）併進同一則通知，不要連跳兩個視窗 */
    const ws = [...new Set([...checkWords(X.nw), ...X.wordNotes.splice(0)])]; X.saveNw();
    for (const m of ms) await X.showGift({ icon: m.icon, title: `🏅 任務完成：${m.t}`, note: `${m.how}。得到 🪙 ${m.coins} 字元（新世界的貨幣）。${ws.length ? '新的稱號詞條：' + ws.join('、') + '。' : ''}` });
  }

  function openAcademyUI() {
    openAcademy({ PX, NW: () => X.nw, look: () => X.myHero(), close: () => X.viewHub(), weaponTour, lessonDone, v2: () => v2On() });
  }
  async function lessonDone(id) {
    if (X.nw.tut[id]) return;
    const lc = lessonCoins(id);
    X.nw.tut[id] = 1; X.nw.coins += lc; X.saveNw();
    await X.showGift({ icon: '🏫', title: `字元 ×${lc}`, note: '學會了新本領！字元是新世界的貨幣，之後可以買東西、打造裝備。' });
    await awardMissions();
    /* 第三堂課一做完就算主線：以前要等下一場狩獵打完才會算，同學做完了任務卻不跳下一個 */
    for (const q of X.checkQuests()) await X.showGift({ icon: '📌', title: `任務完成：${q.t}`, note: `獎勵：${q.rewardText}。` });
  }
  async function weaponTour() {
    const key = X.nw.gw[X.nw.gw.length - 1] || X.nw.starter;
    const name = (weaponInfo(key) || {}).name || '新武器';
    const wi = [...X.nw.gear].reverse().find(g => (gearDef(g.k) || {}).wk === key), wid = wi ? wi.id : '';
    const bagOpen = () => !!document.getElementById('nw-bag'), equipped = () => curWeapon(X.nw) === key;
    const equipBtn = () => document.querySelector(`#nw-bag [data-equip="${wid}"]`);
    const ok = await tour([
      { text: '先打開背包：按這個「🎒 背包」按鈕（也可以按鍵盤的 B）。', target: () => document.querySelector('[data-act="bagopen"]'), done: () => bagOpen() || equipped() },
      /* 背包可能被開在「任務」那一頁，或太快又被關掉，所以要能指到別的地方、也能退回第 1 步 */
      { text: () => equipBtn() || !bagOpen() ? `點一下「${name}」，把它換到手上！` : '先點上面的「⚔ 裝備背包」那一頁。',
        target: () => equipBtn() || document.querySelector('#nw-bag [data-bag-tab="equip"]'), done: () => equipped(), back: () => !bagOpen() && !equipped() },
      { text: '換好了！看看左邊的角色，手上換成新武器了。按「關閉」回到村莊。', target: () => document.querySelector('#nw-bag [data-bag-close]'), done: () => !document.getElementById('nw-bag') }
    ], { title: '換裝備教學' });
    if (ok && !X.nw.tut.equip) { X.nw.tut.equip = 1; X.saveNw(); }
  }

  /* 以前 claimBugs()／claimAwards() 要讀 mg_nw_flags 領「回報被確認」的字元和「職業除錯師」，正式規則學生讀不到，已拿掉。
     現在由老師（教師頁，第 7 步做）確認回報／頒發時寄信：固定 ID bug_{flagID}／award_{flagID}，信的 src 是 'bug'／'award'，
     學生從信箱領（字元用 coins、職業除錯師用 word bugking）。教師頁做好之前這兩種獎勵沒人寄，件數、抓蟲分、
     稱號詞條（除蟲員、蟲蟲剋星）照常從 mg_bugboard 同步。 */
  async function refreshBoard(force) {
    await X.syncBoard(!!force);
    await awardMissions();   // 進村時已同步過件數，這裡補發「除蟲員」等任務完成通知；沒有新任務就什麼都不做
    if (X.wordNotes.length) {
      const ws = X.wordNotes.splice(0);
      await X.showGift({ icon: '🏅', title: `新的稱號詞條：${ws.join('、')}`, note: '到背包點名字下面的稱號，自己拚拚看。' });
    }
  }

  Object.assign(X, { awardMissions, openAcademyUI, weaponTour, refreshBoard });
}
