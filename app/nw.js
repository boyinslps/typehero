/* 新世界控制器：建立 context X（共享狀態都放在 X 的欄位上）、依序安裝各畫面、處理畫面切換與進出，
   回傳給 index.html 的公開物件跟拆檔前完全一樣。畫面內容在 screens/，約定的欄位在 app/ctx.js。 */
import { injectUi } from '../art/ui.js';
import { heroOf, mountSprites as mountSpritesPx } from '../art/card.js';
import { PX } from '../art/px.js';
import { openNwRank } from '../screens/rank.js';
import { installStore } from './store.js';
import { installReward } from './reward.js';
import { installAccess } from '../screens/access.js';
import { installQuests } from '../screens/quests.js';
import { installHub } from '../screens/hub.js';
import { installCreator } from '../screens/creator.js';
import { installWorkshop } from '../screens/workshop.js';
import { installBag } from '../screens/bag.js';
import { installGift } from '../screens/gift.js';
import { installIntro } from '../screens/intro.js';
import { installNoticeUi } from '../screens/notice-ui.js';
import { installEventsUi } from '../screens/events-ui.js';
import { installMissions } from '../screens/missions.js';
import { installFeedback } from '../screens/feedback.js';
import { installMail } from '../screens/mail.js';
import { installName } from '../screens/name.js';
import { installPack } from '../screens/pack.js';
import { installGuild } from '../screens/guild.js'; import { installParty } from '../screens/party.js'; import { installRecruit } from '../screens/recruit.js';
import { installHunt } from '../screens/hunt.js';
import { installRuns } from '../screens/runs.js';
import { installResult } from '../screens/result.js';
import { CSS } from './css.js';
import { throughPortal } from '../screens/loading.js';

export function initNewWorld(C) {
  /** @type {import('./ctx.js').NwContext} */
  const X = /** @type {any} */ ({
    C, $: C.$, show: C.show, toast: C.toast, escHtml: C.escHtml, ME: C.ME,
    mailCount: 0,
    mailList: [],
    mailAt: 0,
    nw: null,
    root: null,
    view: '',
    cur: { rk: '', mk: '' },
    board: null,
    nameBase: '',
    pendingGreen: [],
    village: null,
    questTab: 'main',
    stateGifted: false,
    nflags: { news: false, ev: false, bug: false, any: false },
    boardChanged: {},
    boardToast: ''
  });
  const { show, toast, ME } = X;

  injectUi();
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  X.root = document.createElement('div');
  X.root.id = 'nw-root';
  X.root.className = 'hidden px-bg';
  document.body.appendChild(X.root);

  installStore(X);
  installReward(X);
  installAccess(X);
  installQuests(X);
  installHub(X);
  installCreator(X);
  installWorkshop(X);
  installBag(X);
  installGift(X);
  installIntro(X);
  installNoticeUi(X);
  installEventsUi(X);
  installMissions(X);
  installFeedback(X);
  installMail(X);
  installName(X);
  installPack(X);
  installGuild(X); installParty(X); installRecruit(X);
  installHunt(X); installRuns(X); installResult(X);

  const tier = () => (C.getHist() && C.getHist().tier) || 'B';
  const myHero = (weapon, gear) => heroOf(X.nw, weapon, gear);

  function setView(name, html, mount) {   // 從等待室走到別的畫面＝離開隊伍，不然組隊狀態留著，下次開房會指到舊房間
    if (X.view === 'room' && name !== 'room' && X.closeRoom) X.closeRoom(); X.view = name;
    if (X.village) { X.village.destroy(); X.village = null; }
    X.root.innerHTML = `<div class="${name === 'hub' || name === 'board' ? 'nwv-wide' : 'max-w-5xl mx-auto p-4 pb-16'} nwv" data-view="${name}">${html}</div>`;
    X.root.scrollTo({ top: 0 });
    if (mount) mount(X.root.firstElementChild);
  }
  const topbar = (title, back, backTxt) => `
    <div class="flex items-center justify-between gap-2 mb-4">
      <h2 class="text-2xl font-black">${title}</h2>
      <button class="px-btn text-sm px-4 py-2" data-act="${back}">${backTxt || '← 回獵人村'}</button>
    </div>`;
  const cv = (host, canvas) => { host.replaceChildren(canvas); return host; };
  const mountSprites = scope => mountSpritesPx(PX, scope);

  async function enter() {
    const g = X.gate();
    if (!g.ok) { toast(g.why, 3600); return; }
    await throughPortal(X, async progress => {
      progress(30, '正在讀你的存檔…'); await X.loadNw();
      progress(65, '正在看今天有什麼活動…'); await X.EV.load(true); progress(90, '快好了…');
      show('screen-lobby', false); show('btn-verlog', false); show('app-header', false); show('nw-root', true);
      if (!X.nw.look) X.viewCreator(true);
      else if (!X.nw.starter) X.viewStarter();
      else X.viewHub();
      X.eventsCheck();
    });
  }
  function leave() {
    X.stopAnims(); if (X.view === 'room') X.closeRoom();   // 在等待室直接回舊世界：房間跟隊伍一起收掉
    show('nw-root', false);
    C.gotoLobby();
  }

  function openRank() { openNwRank(C, ME, { nw: X.nw }); }

  function env() {
    return {
      C, PX, NW: () => X.nw, tier, myHero, hist: C.getHist, ME,
      saveRun: run => C.saveRun && C.saveRun(run)
    };
  }

  X.root.addEventListener('click', e => {
    const a = e.target.closest('[data-act]');
    if (a) {
      const act = a.dataset.act;
      ({ leave, gift: X.openGiftInput, book: X.openTesterBook, bug: X.openBugReport, notice: () => X.openNotice(false), hub: X.viewHub, map: X.viewBoard, bagopen: () => X.openBackpack('equip'), bagq: () => X.openQuests('main'),
         bag: () => { X.viewHub(); X.openBackpack('equip'); }, creator: () => X.viewCreator(false),
         leaveroom: () => { X.closeRoom(); X.viewBoard(); }, startroom: () => X.launch(X.cur.q),
         starter: X.viewStarter, rank: () => openRank() }[act] || (() => {}))();
      return;
    }
  });

  const giftPending = () => { if (!X.gate().early) return false; try { const l = X.save.readLocal(); return !(l && (l.giftedEarly || (l.gw || []).includes('testblade'))); } catch (e) { return true; } };

  Object.assign(X, { myHero, setView, topbar, mountSprites, leave, openRank, env });
  return { enter, gate: X.gate, leave, now: X.now, events: X.EV, notice: X.NT, noticeFlags: () => X.nflags, noticeRefresh: X.noticeRefresh, eventsCheck: X.eventsCheck, finishHunt: X.finishHunt, queueRun: X.queueRun, flushRuns: X.flushRuns, afterHunt: X.afterHunt, checkQuests: X.checkQuests, sideEv: X.sideEv, nameBase: () => X.nameBase, ticket: X.showTicket, giftPending, refresh: X.refreshAccess, openCode: X.openCodeSheet, get nw() { return X.nw; }, isOpen: () => !X.root.classList.contains('hidden') };
}
