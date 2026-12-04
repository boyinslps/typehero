/* 獵人村主畫面：頂部資訊列、進建築、等級不夠的提示、解鎖慶祝、施工中提示、進村後依序跳出的視窗（hubStart）。 */
import { chibiOf } from '../art/card.js';
import { doorTile, buildingLocked, buildingOpen, nextLock, lvBuildings } from '../core/progress/unlocks.js';
import { boardRotOn, lvGateOn } from '../core/util/flags.js';
import { checkWords } from '../core/progress/words.js';
import { hrNeed, expTotal } from '../core/progress/hr.js';
import { HR_MAX } from '../data/balance.js';
import { currentQuest, qText, goalOf } from '../core/progress/quests.js';
import { PX } from '../art/px.js';
import { mountVillage } from './village.js';
import { VILLAGE } from '../data/village.js';
import { craftList } from '../core/gear/forge.js';
import { LS } from '../svc/paths.js';

/** @param {import('../app/ctx.js').NwContext} X */
export function installHub(X) {
  const { toast, escHtml, ME } = X;
  let guideNew = null;

  const FAST = location.hostname === 'localhost' && (() => { try { return localStorage.getItem(LS.nwFast) === '1'; } catch (e) { return false; } })();
  /* 村莊地圖版本：2＝32×22 的新地圖。存檔裡 posV 不是 2 的舊座標（舊 22×15 地圖）一律回出生點 */
  const POS_V = 2;
  const myChibi = () => chibiOf(X.nw);

  function enterBuilding(b) {
    if (b.id === 'gate') { X.leave(); return; }
    if (b.id === 'mail') {
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      /* 領完信會重畫村莊（更新字元數），先記下站的位置，才不會被送回出生點 */
      if (X.village && X.village.pos) { X.nw.pos = X.village.pos(); X.nw.posV = POS_V; }
      X.openMail(); return;
    }
    /* 點過的按鈕會一直拿著焦點，之後在建築裡按 Enter 會被瀏覽器當成又點了一次 */
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    const d = doorTile(b);
    X.nw.pos = [d[0], d[1] + 1]; X.nw.posV = POS_V;
    if (buildingLocked(X.nw, b)) { openLocked(b); return; }
    if (buildingOpen(X.nw, b)) { const go = { map: X.viewBoard, rank: X.openRank, academy: X.openAcademyUI, notice: () => X.openNotice(false), forge: X.openForgeUI, storage: X.openStorageUI, shop: X.openShopUI }[b.act] || (() => {}); X.introOnce(b.id === 'board' ? 'board' : b.id).then(() => (b.id === 'board' && boardRotOn() ? X.introOnce('board2') : null)).then(() => go()); return; }
    openWip(b);
  }

  function viewHub() {
    X.stopAnims();
    /* 任務改版前就上完教學課的人、或在別台電腦補到進度的人：存檔裡有進度，但任務沒人替他算，會一直卡在「到教學大樓」。進村時補算一次 */
    const caught = X.checkQuests();
    /* 補發的任務（例如 1-3 → 見習）要連稱號詞條一起給，不然要等下一次狩獵才拿到 */
    if (caught.length && checkWords(X.nw).length) X.saveNw();
    X.sideEv('');   // 收集、探索、經濟這類「看存檔就知道」的支線，進村時補算一次
    const need = hrNeed(X.nw.hr), pct = X.nw.hr >= HR_MAX ? 100 : Math.min(100, X.nw.hrExp / need * 100);
    const matN = Object.values(X.nw.mats).reduce((a, b) => a + b, 0);
    const q = currentQuest(X.nw);
    X.setView('hub', `
      <div class="px-panel" style="position:sticky;top:6px;z-index:5;margin-bottom:12px;padding:10px 14px">
        <div class="flex gap-3 items-center flex-wrap">
          <div class="px-img" data-hero="1" style="background:#0e0b16;padding:4px;border:3px solid #0a0714"></div>
          <div class="flex-1 min-w-[200px]">
            <div class="text-xl px-text font-black">${escHtml(ME.name)} ${X.nw.title ? `<span class="px-chip" style="color:var(--gold)">${escHtml(X.nw.title)}</span>` : ''}</div>
            <div class="flex items-center gap-2 mt-1"><b class="px-text" style="color:#ffd98a">獵人 Lv ${X.nw.hr}</b>
              <div class="px-bar xp flex-1"><i style="width:${pct}%"></i></div>
              <span class="text-xs mono">${X.nw.hr >= HR_MAX ? '滿級' : `${X.nw.hrExp}/${need}`}</span></div>
            <div class="flex gap-4 mt-1 text-sm flex-wrap px-text"><span>🪙 ${X.nw.coins}</span><span>📦 ${matN}</span><span>⭐ ${X.nw.stars}</span>
              ${q ? `<button class="px-chip" data-act="bagq" style="color:#ffd98a;cursor:pointer">📌 ${escHtml(qText(X.nw, q))}</button>` : ''}</div>
            ${(nl => nl && lvGateOn() ? `<div class="text-xs px-text mt-1" data-nextlock style="color:#aab0d8">下一個：🔒 ${nl.b.name} Lv ${nl.b.lv}（再 ${nl.need} 經驗）</div>` : '')(nextLock(X.nw))}
          </div>
          <button class="px-btn gold" data-act="bagopen" style="position:relative">🎒 背包<i data-bagdot style="display:${X.mailCount > 0 ? 'block' : 'none'};position:absolute;top:-5px;right:-5px;width:14px;height:14px;background:#d83a3a;border:2px solid #0a0714"></i></button>
          <button class="px-btn" data-act="gift">🎁 序號</button>
          <button class="px-btn" data-act="notice" style="position:relative">📢 佈告欄<i data-noticedot style="display:${X.nflags.any ? 'block' : 'none'};position:absolute;top:-5px;right:-5px;width:14px;height:14px;background:#d83a3a;border:2px solid #0a0714"></i></button>
          <button class="px-btn" data-act="book">📓 測試員手冊</button>
          <button class="px-btn" data-act="bug">🐛 回報問題</button>
          <button class="px-btn" data-act="leave">← 回舊世界</button>
        </div>
      </div>
      <div id="vmap"></div>
      <p class="px-text text-sm mt-3 text-center" style="padding-right:min(190px,30vw)">電腦：用 WASD 或方向鍵走路，走到建築旁邊按 Enter 進去，也可以直接點建築。按 B 打開背包。手機：點建築或點地面。右下角的小地圖，點建築就傳送到它的門口。灰色的建築還在施工中。</p>`, el => {
      el.querySelector('[data-hero]').replaceChildren(PX.chibi(myChibi(), 'down', 0, 3));
      X.village = mountVillage(el.querySelector('#vmap'), {
        PX, look: myChibi(), open: VILLAGE.buildings.filter(b => buildingOpen(X.nw, b)).map(b => b.id),
        locked: VILLAGE.buildings.filter(b => buildingLocked(X.nw, b)).map(b => ({ id: b.id, lv: b.lv })),
        fresh: VILLAGE.buildings.filter(b => X.nw.unl && X.nw.unl[b.id] && !X.nw.intro[b.id] && buildingOpen(X.nw, b)).map(b => b.id),
        start: X.nw.posV === POS_V && X.nw.pos ? X.nw.pos : VILLAGE.start, scroller: X.root, fast: FAST, onEnter: enterBuilding, onTp: () => X.sideEv('tp'), guide: guideBuilding(), mailN: () => X.mailCount, noticeBang: () => X.nflags.any, forgeFx: () => craftList(X.nw).some(x => x.can)
      });
      if (location.hostname === 'localhost') window.__NWV = X.village;   // 瀏覽器測試用（讀位置、傳送、走路）
      caught.forEach((q, i) => setTimeout(() => toast(`任務完成：${q.t}　獎勵：${q.rewardText}`, 3600), 600 + i * 3800));
      setTimeout(X.flushPending, 500);
      hubStart();
    });
  }

  /* 🔒 等級不夠：門口的提示。跟「施工中」（段沒開）不一樣，這個是自己努力就打得開的 */
  const BLD_ICON = { forge: '⚒', shop: '🛒', storage: '📦', rank: '🏆', rooms: '🍻', armor: '🛡', star: '⭐' };
  function openLocked(b) {
    if (document.getElementById('nw-locked')) return;
    const need = Math.max(0, expTotal(b.lv) - expTotal(X.nw.hr, X.nw.hrExp)), lvNeed = hrNeed(b.lv - 1);
    const pct = Math.max(0, Math.min(100, (expTotal(X.nw.hr, X.nw.hrExp) - expTotal(b.lv - 1)) / lvNeed * 100));
    const sheet = document.createElement('div');
    sheet.id = 'nw-locked'; sheet.className = 'nw-sheet fixed inset-0 z-[80] grid place-items-center p-4';
    sheet.style.background = 'rgba(9,8,18,.88)';
    sheet.innerHTML = `<div class="px-panel w-full max-w-md text-center" style="max-width:min(28rem,100%)">
      <div class="px-img mx-auto mb-3" data-bld style="display:inline-block;background:#0e0b16;padding:8px;border:3px solid #0a0714"></div>
      <div class="text-2xl px-title">${BLD_ICON[b.id] || '🔒'} ${b.name}</div>
      <div class="text-sm mb-3 px-text" style="color:#ffd98a">🔒 Lv ${b.lv} 才開張</div>
      <p class="text-base px-text" data-lockmsg style="line-height:1.6">${b.name}要獵人等級 ${b.lv} 才開張。你現在 Lv ${X.nw.hr}，再拿 <b style="color:#ffd98a">${need}</b> 點經驗就好！</p>
      <div class="px-bar xp mt-2"><i data-lockbar style="width:${pct}%"></i></div>
      <div class="text-xs mono mt-1" style="color:#aab0d8">經驗 ${Math.max(0, Math.min(lvNeed, expTotal(X.nw.hr, X.nw.hrExp) - expTotal(b.lv - 1)))}／${lvNeed}</div>
      <div class="flex gap-3 justify-center flex-wrap mt-4"><button class="px-btn gold" data-tobd>去委託板</button><button class="px-btn" data-close>好</button></div></div>`;
    const close = () => { sheet.remove(); removeEventListener('keydown', kd); };
    const kd = e => { if (e.key === 'Escape') close(); };
    sheet.addEventListener('click', e => {
      if (e.target.closest('[data-tobd]')) { close(); X.viewBoard(); return; }
      if (e.target === sheet || e.target.closest('[data-close]')) close();
    });
    addEventListener('keydown', kd);
    document.body.appendChild(sheet);
    sheet.querySelector('[data-bld]').replaceChildren(PX.building(b.kind, 4));
    const bt = sheet.querySelector('[data-tobd]'); if (bt) bt.focus();
  }

  /* 解鎖慶祝（SPEC-UNLOCK-ROUTE D）：回到村莊時跳一次，看完把 unl 記成 2。不跟教學、領信、導覽同時出現 */
  const UNL_LINE = { forge: '用打到的材料做裝備，穿上就變強！', storage: '你打到的材料和圖紙都放在這裡。', shop: '用字元買材料。一天能買的數量有限喔。' };
  const UNL_FIRST = ['forge', 'shop', 'storage'];
  const pendingUnl = () => lvBuildings().filter(b => X.nw.unl && X.nw.unl[b.id] === 1 && buildingOpen(X.nw, b)).sort((a, b) => a.lv - b.lv);
  const overlayUp = () => !!document.querySelector('#nw-intro, #nw-gift, #nw-tour, #nw-unlock, #nw-locked, #nw-mail, #nw-bag, #nw-acad, #nw-fb, #nw-title, .nw-sheet');
  async function unlockCelebrate() {
    if (!lvGateOn() || !pendingUnl().length) return;
    for (let i = 0; i < 100 && overlayUp(); i++) await new Promise(r => setTimeout(r, 300));
    const list = pendingUnl();
    if (!list.length || X.view !== 'hub' || overlayUp()) return;
    const one = list.length === 1 ? list[0] : null;
    const sheet = document.createElement('div');
    sheet.id = 'nw-unlock'; sheet.className = 'nw-sheet fixed inset-0 grid place-items-center p-3'; sheet.style.zIndex = 99; sheet.style.background = 'rgba(9,8,18,.88)';
    sheet.innerHTML = `<div class="px-panel text-center" style="max-width:min(460px,100%);width:100%;padding:20px">
      <div data-arts style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap"></div>
      <div class="px-title px-cursor mt-2" style="font-size:1.5em">🎉 ${one ? `${one.name}開張了！` : '新的地方開張了！'}</div>
      <div class="px-text mt-3" style="font-size:1.05em;line-height:1.6;text-align:left">${list.map(b => `<p style="margin:4px 0">${one ? '' : `<b style="color:#ffd98a">🔓 ${b.name}</b>：`}${escHtml(UNL_LINE[b.id] || b.text)}</p>`).join('')}</div>
      <div class="flex gap-3 justify-center flex-wrap mt-4"><button class="px-btn gold" data-go style="padding:8px 26px">現在就去</button><button class="px-btn" data-later style="padding:8px 26px">等一下</button></div></div>`;
    const arts = sheet.querySelector('[data-arts]');
    list.forEach(b => { const c = PX.building(b.kind, list.length > 1 ? 3 : 4); c.style.maxWidth = '100%'; arts.appendChild(c); });
    const target = (UNL_FIRST.map(id => list.find(b => b.id === id)).find(Boolean) || list[0]).id;
    const finish = go => {
      removeEventListener('keydown', kd); sheet.remove();
      list.forEach(b => { X.nw.unl[b.id] = 2; });
      if (go) guideNew = target;
      X.saveNw();
      if (X.view === 'hub') viewHub();
    };
    const kd = e => { if (e.key === 'Enter') { e.preventDefault(); finish(true); } else if (e.key === 'Escape') finish(false); };
    sheet.addEventListener('click', e => { if (e.target.closest('[data-go]')) finish(true); else if (e.target.closest('[data-later]')) finish(false); });
    addEventListener('keydown', kd);
    document.body.appendChild(sheet);
    sheet.querySelector('[data-go]').focus();
  }

  function openWip(b) {
    const matN = Object.values(X.nw.mats).reduce((a, c) => a + c, 0);
    const extra = (b.id === 'forge' || b.id === 'storage')
      ? `<p class="text-sm mt-2" style="color:#ffd98a">你已經存了 ${matN} 個材料、${X.nw.bp.length} 張圖紙，開張那天就能用！</p>` : '';
    const sheet = document.createElement('div');
    sheet.className = 'nw-sheet fixed inset-0 z-[80] grid place-items-center p-4';
    sheet.style.background = 'rgba(9,8,18,.88)';
    sheet.innerHTML = `<div class="px-panel w-full max-w-md text-center">
      <div class="px-img mx-auto mb-3" data-bld style="display:inline-block;background:#0e0b16;padding:8px;border:3px solid #0a0714"></div>
      <div class="text-2xl px-title">${b.name}</div>
      <div class="text-sm mb-3 px-text" style="color:#aab0b8">🔗 施工中</div>
      <p class="text-base px-text">${b.text}</p>${extra}
      <button class="px-btn gold mt-4" data-close>知道了</button></div>`;
    sheet.addEventListener('click', e => { if (e.target === sheet || e.target.closest('[data-close]')) sheet.remove(); });
    document.body.appendChild(sheet);
    sheet.querySelector('[data-bld]').replaceChildren(PX.building(b.kind, 4, true));
  }

  const guideBuilding = () => (guideNew && !X.nw.intro[guideNew] ? guideNew : (goalOf(X.nw) ? goalOf(X.nw).building : null));
  async function hubStart() { const fresh = !X.nw.intro.hub; X.refreshMail(); await X.introOnce('hub'); await X.nameFirst(); await X.starterPack(); await X.noticeOnce(fresh); await X.earlyGift(); await unlockCelebrate(); X.refreshBoard(); }

  Object.assign(X, { FAST, myChibi, viewHub, pendingUnl });
}
