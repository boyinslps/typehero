/* 世界頻道徵召（docs/SPEC-RECRUIT.md）：房主在等待室按「📢 徵召」，獵人村上方出現徵召條，
   同年級的同學點「加入」就進房。只用固定短語（data/recruit.js），沒有打字、沒有聊天。
   徵召條只監聽 5 分鐘內的房間（最多 8 筆），離開獵人村就取消監聽，不用定時去讀。 */
import { RECRUIT_MSGS, recruitMsgText } from '../data/recruit.js';
import { filterRecruits, recruitGrade } from '../core/board/recruit.js';
import { MONSTERS } from '../data/monsters.js';
import * as P from '../svc/paths.js';

/** @param {import('../app/ctx.js').NwContext} X */
export function installRecruit(X) {
  const { C, toast, escHtml, ME } = X;
  let unsub = null, observer = null, bar = null, lastRooms = [], hidden = new Set();

  function stop() {
    if (unsub) unsub(); unsub = null;
    if (observer) observer.disconnect(); observer = null;
  }

  /* 獵人村的徵召條：hub.js 載入後掛上（只加一行）。條子插在地圖上方、任務條下面，
     村莊是直向 flex，地圖會自己縮，所以不會多出整頁捲軸。 */
  function mountRecruit(el) {
    stop(); hidden = new Set(); lastRooms = [];
    if (!X.partyOn || !X.partyOn()) return;
    bar = document.createElement('div');
    bar.id = 'nw-recruit'; bar.style.display = 'none';
    const stage = el.querySelector('.nwh-stage');
    if (stage) el.insertBefore(bar, stage); else el.appendChild(bar);
    /* 離開獵人村時 setView 會把整個畫面換掉，條子不在文件裡了就取消監聽，
       不然人在別的畫面，房間的心跳還一直送更新過來、白花讀取量 */
    observer = new MutationObserver(() => { if (!bar.isConnected) stop(); });
    observer.observe(X.root, { childList: true, subtree: true });
    const q = C.fb.query(C.db, P.roomsCol(), C.fb.where('t', '>', Date.now() - 5 * 60 * 1000), C.fb.limit(8));
    unsub = C.fb.onSnap(C.db, q, snap => {
      if (!bar.isConnected) { stop(); return; }
      const rooms = [];
      snap.forEach(d => { const r = d.data(); if (r && r.mk) rooms.push(Object.assign({ id: d.id, me: d.id === ME.docId }, r)); });
      lastRooms = rooms; draw();
    }, e => { console.warn('徵召監聽失敗', e); stop(); if (bar) bar.style.display = 'none'; });
    if (location.hostname === 'localhost') window.__NW_RECRUIT = { active: () => !!unsub };   // 瀏覽器測試用（離開村莊有沒有取消監聽）
  }

  function draw() {
    if (!bar || !bar.isConnected) return;
    /* partyRooms() 會把進不去的房間篩掉、順便算戰力夠不夠（low）；給它複本，原本的列表不要被它改到 */
    const ok = X.partyRooms ? X.partyRooms(lastRooms.map(r => Object.assign({}, r))) : lastRooms;
    const show = filterRecruits(ok, { myId: ME.docId, myCls: ME.className, partyOn: !!(X.partyOn && X.partyOn()), okIds: new Set(ok.map(r => r.id)), hidden, now: Date.now() });
    if (!show.length) { bar.style.display = 'none'; bar.innerHTML = ''; return; }
    bar.style.display = '';
    bar.innerHTML = show.map(r => {
      const msg = recruitMsgText(r.msg), mon = (MONSTERS[r.mk] || {}).name || '魔物';
      return `<div class="px-panel" data-recruit="${escHtml(r.id)}" style="display:flex;align-items:center;gap:10px;margin-top:6px;padding:6px 10px;flex-wrap:wrap">
        <span class="px-text" style="flex:1;min-width:220px">📢 ${escHtml(recruitGrade(r.cls))} ${escHtml(r.host || '同學')} 找人打 ${escHtml(mon)} ★${+r.star || 1}${msg ? '・' + escHtml(msg) : ''}　${+r.n || 1}/4</span>
        <button class="px-btn gold" data-recruit-join="${escHtml(r.id)}" style="padding:6px 18px">加入</button>
        <button class="px-btn" data-recruit-close="${escHtml(r.id)}" title="先不要看這一條" style="padding:6px 12px">✕</button></div>`;
    }).join('');
    bar.querySelectorAll('[data-recruit-join]').forEach(b => { b.onclick = () => join(b); });
    bar.querySelectorAll('[data-recruit-close]').forEach(b => { b.onclick = () => { hidden.add(b.dataset.recruitClose); draw(); }; });
  }

  async function join(b) {
    const r = lastRooms.find(x => x.id === b.dataset.recruitJoin);
    if (!r || b.disabled) return;
    b.disabled = true;
    const joined = await X.joinRoom(r).catch(() => false);   // 進不去的原因 joinRoom 自己會跳提示
    if (!joined && b.isConnected) b.disabled = false;
  }

  /* 等待室（房主）：徵召按鈕＋短語下拉。寫房間文件的 rc／msg（merge），離開房間時房間文件會被刪，
     徵召就跟著消失，不用另外清。 */
  function mountRecruitControls(box, roomId) {
    if (!box) return;
    let on = false, msg = 0, touched = false;
    box.innerHTML = `<button class="px-btn" data-recruit-toggle style="padding:10px 20px">📢 徵召</button>
      <select class="px-btn" data-recruit-msg aria-label="徵召短語" style="padding:8px 10px">
        ${RECRUIT_MSGS.map((t, i) => `<option value="${i}">${i ? escHtml(t) : '不加短語'}</option>`).join('')}
      </select>
      <span class="px-text" data-recruit-note style="font-size:.9em">按徵召，同年級的同學在獵人村看得到你的房間。</span>`;
    const btn = box.querySelector('[data-recruit-toggle]'), sel = box.querySelector('[data-recruit-msg]'), note = box.querySelector('[data-recruit-note]');
    const paint = () => {
      btn.textContent = on ? '📢 徵召中（按一下關掉）' : '📢 徵召';
      btn.classList.toggle('gold', on); sel.value = String(msg);
      note.textContent = on ? '徵召中！同年級的同學在獵人村看得到，點一下就能進來。' : '按徵召，同年級的同學在獵人村看得到你的房間。';
    };
    const write = data => C.withTimeout(C.fb.set(C.db, P.roomDoc(roomId), data, { merge: true }), 4000, 'nw-room-recruit');
    btn.onclick = async () => {
      if (btn.disabled) return; touched = true; btn.disabled = true;
      try { await write({ rc: !on, msg }); on = !on; paint(); }
      catch (e) { console.warn('徵召寫入失敗', e); toast('徵召沒有送出去，再按一次。', 2400); }
      btn.disabled = false;
    };
    sel.onchange = async () => {
      touched = true; msg = +sel.value || 0;
      try { await write({ msg }); } catch (e) { console.warn('徵召短語寫入失敗', e); toast('短語沒有送出去，再選一次。', 2400); }
    };
    /* 重新進等待室時，房間文件裡可能已經是徵召中，先讀回來對齊，不然按鈕會跟真的狀態相反 */
    C.withTimeout(C.fb.get(C.db, P.roomDoc(roomId)), 4000, 'nw-room-recruit-get').then(snap => {
      const d = snap.exists() ? snap.data() : null;
      if (!touched && d && box.isConnected) { on = d.rc === true; msg = Number.isInteger(d.msg) ? d.msg : 0; paint(); }
    }).catch(() => {});
    paint();
  }

  Object.assign(X, { mountRecruit, mountRecruitControls });
}
