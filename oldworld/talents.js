/* 天賦面板與天賦介紹：花成長點數點亮節點，重置免費。 */
import { TALENTS, TALENT_TREES } from './combat.js';
import { db, serverTimestamp, deleteField } from './fb.js';
import { fb } from '../svc/fb.js';
import * as P from '../svc/paths.js';
import { writeLocalHist } from './hist.js';
import { hydrateIcons } from './icons.js';
import { talentCost } from './rank.js';
import { ME, S } from './state.js';
import { show, setTxt, $, escHtml, toast, withTimeout } from './ui.js';

/* ══════════════════════════════════════════════════════════════
   天賦面板：花成長點數點亮節點

   花費規則一句話講得完：**第 n 個點亮的節點要 (20n − 10) 點**
   （10、30、50、70…，大節點兩倍），所以累計剛好 10n²。
   第一個特別便宜，是為了讓班上最慢的孩子打完第一場就點得到一個。

   前置：要先點亮同一棵樹外圈的任一個節點，才點得到內圈。
   重置：免費、隨時可以——對國小生來說「試試看別的」比「懲罰換路線」重要。
   ══════════════════════════════════════════════════════════════ */
function myTalents() { return (S.MY_HIST && S.MY_HIST.talents) || {}; }
function myTalentCount() {
  const t = myTalents();
  return Object.values(t).filter(Boolean).length;
}
/* 這一棵樹的這一圈解鎖了沒：ring 1 一律開，其餘要外一圈有點亮任一個 */
function ringUnlocked(tree, ring) {
  if (ring <= 1) return true;
  const owned = myTalents();
  return Object.entries(TALENTS).some(([id, t]) =>
    t.tree === tree && t.ring === ring - 1 && owned[id]);
}
function nextTalentCost(big) { return talentCost(myTalentCount() + 1, big); }

export function openTalentPanel() {
  show('talent-modal', true);
  renderTalentPanel();
}
function renderTalentPanel() {
  const owned = myTalents();
  const pts = (S.MY_HIST && S.MY_HIST.growthPts) || 0;
  const n = myTalentCount();
  setTxt('tal-pts', pts);
  $('tal-hint').innerHTML =
    `已經點亮 <b style="color:var(--ink)">${n}</b> 個，下一個要 ` +
    `<b style="color:var(--gold)">${nextTalentCost(false)}</b> 點` +
    `（大節點 <b style="color:var(--gold)">${nextTalentCost(true)}</b> 點）。` +
    `天賦只在使用對應武器時生效。`;

  $('tal-trees').innerHTML = Object.entries(TALENT_TREES).map(([tree, meta]) => {
    const rings = [1, 2, 3].map(ring => {
      const nodes = Object.entries(TALENTS).filter(([, t]) => t.tree === tree && t.ring === ring);
      const open = ringUnlocked(tree, ring);
      return `<div class="tal-ring">第 ${ring} 圈${open ? '' : '（要先點亮外一圈）'}</div>` +
        nodes.map(([id, t]) => {
          const on = !!owned[id];
          const cost = nextTalentCost(!!t.big);
          const can = !on && open && pts >= cost;
          const cls = on ? 'tn-on' : can ? 'tn-can' : 'tn-no';
          return `<button class="tal-node ${cls}${t.big ? ' tn-big' : ''}"
                    data-tal="${id}" ${on || !can ? 'disabled' : ''}>
            <span class="tn-top">
              ${t.big ? `<span class="tn-tag" style="color:${meta.color}">大</span>` : ''}
              <span class="tn-name">${escHtml(t.name)}</span>
              <span class="tn-cost">${on ? '已點亮' : cost + ' 點'}</span>
            </span>
            <span class="tn-desc">${escHtml(t.desc)}</span>
          </button>`;
        }).join('');
    }).join('');
    return `<div class="tal-tree">
      <h3 style="color:${meta.color}">${meta.name}</h3>
      ${rings}
    </div>`;
  }).join('');

  [...document.querySelectorAll('[data-tal]')].forEach(b =>
    b.addEventListener('click', () => buyTalent(b.dataset.tal)));
}

async function buyTalent(id) {
  const t = TALENTS[id];
  if (!t || myTalents()[id]) return;
  if (!ringUnlocked(t.tree, t.ring)) { toast('要先點亮外面那一圈'); return; }
  const cost = nextTalentCost(!!t.big);
  const pts = (S.MY_HIST && S.MY_HIST.growthPts) || 0;
  if (pts < cost) { toast(`還差 ${cost - pts} 點`); return; }

  /* 值存「這個節點實際花的點數」：雲端的 map 不保留順序，重置時才退得準 */
  const talents = Object.assign({}, myTalents(), { [id]: cost });
  S.MY_HIST = Object.assign({}, S.MY_HIST, {
    talents, talentCount: myTalentCount() + 1,
    growthPts: pts - cost, lastPlayedMs: Date.now()
  });
  writeLocalHist(ME.docId, S.MY_HIST);        // 先寫本機，斷線也不會白點
  renderTalentPanel();
  paintTalentDot();
  toast(`點亮「${t.name}」！`);
  try {
    await withTimeout(fb.set(db, P.scoreDoc(ME.docId), {
      className: ME.className, seat: ME.seat, name: ME.name,
      talents, talentCount: S.MY_HIST.talentCount, growthPts: S.MY_HIST.growthPts,
      lastPlayedAt: serverTimestamp()
    }, { merge: true }), 6000, '上傳逾時');
  } catch (e) {
    console.error('天賦上傳失敗', e);
    toast('點亮了，但還沒存到雲端——等一下網路好了會再試', 3000);
  }
}

export async function resetTalents() {
  const n = myTalentCount();
  if (!n) { toast('還沒點亮任何天賦'); return; }
  if (!confirm(`要把已經點亮的 ${n} 個天賦全部收回來嗎？
點數會全部還給你，可以重新分配。`)) return;
  /* 退款＝實際花掉的。以前用「現在 key 的順序」重算價錢，但雲端 map 的 key 是照字母排、不是照買的順序，
     大節點（兩倍價）被算在別的位置，退回來的點數就跟花掉的不一樣。現在每個節點的值就是當時付的點數；
     舊存檔的值是 1（順序已經不可考），照「大節點最後買」算，只會多退、不會少退。 */
  let refund = 0;
  const owned = myTalents();
  const ids = Object.keys(owned).filter(id => owned[id]);
  const paid = ids.filter(id => typeof owned[id] === 'number' && owned[id] > 1);
  paid.forEach(id => { refund += owned[id]; });
  const legacy = ids.filter(id => !paid.includes(id));
  const small = legacy.filter(id => !(TALENTS[id] && TALENTS[id].big)), bigs = legacy.filter(id => TALENTS[id] && TALENTS[id].big);
  [...small, ...bigs].forEach((id, k) => { refund += talentCost(k + 1, !!(TALENTS[id] && TALENTS[id].big)); });
  S.MY_HIST = Object.assign({}, S.MY_HIST, {
    talents: {}, talentCount: 0,
    growthPts: ((S.MY_HIST && S.MY_HIST.growthPts) || 0) + refund,
    lastPlayedMs: Date.now()
  });
  writeLocalHist(ME.docId, S.MY_HIST);
  renderTalentPanel();
  paintTalentDot();
  toast(`已經重置，還你 ${refund} 點`);
  try {
    /* 不能送 talents: {}：merge 會把 map 往下合併，空 map 等於什麼都沒做，舊天賦鍵留在雲端，
       換電腦（或雲端較新）載入時天賦連同已退還的點數一起復活。deleteField() 直接刪掉整個欄位
       （連別台電腦剛點亮、這裡沒看過的鍵也一起清掉）；讀取端本來就把缺欄位當 {}（hist.js histFromDoc）。 */
    await withTimeout(fb.set(db, P.scoreDoc(ME.docId), {
      className: ME.className, seat: ME.seat, name: ME.name,
      talents: deleteField(), talentCount: 0, growthPts: S.MY_HIST.growthPts,
      lastPlayedAt: serverTimestamp()
    }, { merge: true }), 6000, '上傳逾時');
  } catch (e) { console.error('天賦重置上傳失敗', e); }
}

/* 有點數沒花就在營地的「天賦」按鈕上點一顆紅點 */
export function paintTalentDot() {
  const dot = $('talent-dot');
  if (!dot) return;
  const pts = (S.MY_HIST && S.MY_HIST.growthPts) || 0;
  const can = pts >= nextTalentCost(false);
  dot.classList.toggle('on', can);
  const btn = $('btn-talent');
  if (btn) btn.classList.toggle('can-buy', can);
}

/* ══════════════════════════════════════════════════════════════
   天賦介紹：第一次進營地時跳出來，一頁一頁講完天賦怎麼玩。
   看過就記在歷史（本機＋雲端）的 talentIntroDone，換電腦也不會再跳；
   天賦面板右上角的「說明」隨時可以再看一次。
   費用的數字直接從 BALANCE 算，改平衡時這裡不用跟著改。
   ══════════════════════════════════════════════════════════════ */
function talentIntroPages() {
  const c1 = talentCost(1, false), c2 = talentCost(2, false), c3 = talentCost(3, false);
  const trees = Object.values(TALENT_TREES);
  const chip = (text, color) =>
    `<span class="px-3 py-1 rounded-lg text-sm font-black" style="border:2px solid ${color};color:${color}">${text}</span>`;
  return [
    { title: '天賦：讓你的武器變強',
      art: `<span class="ico-slot" data-ico="sparkle" data-ico-size="44" style="color:var(--gold)"></span>`,
      body: '每打完一場（練習也算），都會拿到「成長點數」。點數可以拿來點亮天賦，' +
            '讓你的武器更厲害。天賦會一直留著，不會因為換學期就不見。' },
    { title: '三把武器，三棵樹',
      art: trees.map(t => chip(t.name, t.color)).join(''),
      body: '法杖、弓箭、匕首各有一棵天賦樹。天賦只有在拿那把武器出戰時才有效，' +
            '所以先想好你最常用哪一把，再決定要點哪一棵。' },
    { title: '從外圈點到內圈',
      art: [1, 2, 3].map(r => chip(`第 ${r} 圈`, r === 1 ? 'var(--gold)' : 'var(--line2)')).join(''),
      body: `每棵樹有三圈，要先點亮外面那一圈的任何一個，才點得到裡面那一圈。` +
            `第一個天賦只要 ${c1} 點，之後會越來越貴（${c2}、${c3}…），` +
            `標著「大」的大節點要兩倍。` },
    { title: '不滿意？隨時免費重置',
      art: `<span class="ico-slot" data-ico="back" data-ico-size="40" style="color:var(--gold)"></span>`,
      body: '點錯了、想換一把武器練，都可以按「重置天賦」把點數全部拿回來，重新分配。' +
            '營地右上角的「天賦」按鈕出現紅點，就代表你的點數夠點下一個了！',
      cta: '打開天賦看看' }
  ];
}
const TI = { idx: 0, pages: [] };

export function openTalentIntro() {
  TI.pages = talentIntroPages();
  TI.idx = 0;
  show('talent-intro', true);
  paintTalentIntro();
}
function paintTalentIntro() {
  const p = TI.pages[TI.idx];
  setTxt('ti-step', `${TI.idx + 1} / ${TI.pages.length}`);
  setTxt('ti-title', p.title);
  setTxt('ti-body', p.body);
  $('ti-art').innerHTML = p.art || '';
  hydrateIcons($('ti-art'));
  setTxt('ti-next', p.cta || '繼續');
  show('ti-prev', TI.idx > 0);
}
export function talentIntroStep(d) {
  const i = TI.idx + d;
  if (i < 0) return;
  if (i >= TI.pages.length) { closeTalentIntro(true); return; }
  TI.idx = i;
  paintTalentIntro();
}
/* 看完或按「之後再看」都算看過了，不然每次回營地都跳一次會很煩 */
export function closeTalentIntro(openPanel) {
  show('talent-intro', false);
  markTalentIntroDone();
  if (openPanel) openTalentPanel();
}
function markTalentIntroDone() {
  if (!ME || !ME.docId || (S.MY_HIST && S.MY_HIST.talentIntroDone)) return;
  S.MY_HIST = Object.assign({}, S.MY_HIST, { talentIntroDone: true });
  writeLocalHist(ME.docId, S.MY_HIST);
  fb.set(db, P.scoreDoc(ME.docId), {
    className: ME.className, seat: ME.seat, name: ME.name, talentIntroDone: true
  }, { merge: true }).catch(e => console.error('天賦介紹狀態上傳失敗', e));
}
/* 營地叫這個：新手教學做完、還沒看過介紹，才跳 */
export function maybeShowTalentIntro() {
  if (!ME || !S.MY_HIST || !S.MY_HIST.tutorialDone || S.MY_HIST.talentIntroDone) return;
  clearTimeout(maybeShowTalentIntro._t);
  // 等營地畫面跟「準備好了」的提示先出來，不要一進來就被卡片蓋住
  maybeShowTalentIntro._t = setTimeout(() => {
    if ($('screen-lobby').classList.contains('hidden')) return;   // 這段時間已經被拉去開戰了
    if (!$('talent-intro').classList.contains('hidden')) return;
    openTalentIntro();
  }, 700);
}
