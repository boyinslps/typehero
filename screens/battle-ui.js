/* 戰鬥 HUD 更新（batch-2 G 從 battle.js 拆出，逐字搬移）：時間、血條、武器條、
   姿態提示（哪一線危險／舉盾）、流派狀態、倒下提示。
   為什麼獨立一檔：battle.js 有行數上限；這裡只把狀態 S 畫到 DOM，不改規則數值，
   唯一寫回 S 的是 lastUi（節流）與 tired（逃走預告只跳一次），跟拆檔前一樣。 */
import { BAL } from '../data/balance.js';
import { NW_V2 } from '../core/util/flags.js';

/**
 * @param { $q: (id: string) => any, S: any, root: any, nowS: () => number, V2: boolean,
 *           CAP: number, STD: number, banner: Function, FD: any, flow: string,
 *           flowActive: (T: number) => boolean, weapon: string, CE: number,
 *           enabled: string[], clamp: Function } o
 *   $q＝在戰鬥根節點裡找元素；FD＝流派參數（一般打法為 null）；CE＝詠唱／連環斬間隔題數
 */
export function createBattleUi({ $q, S, root, nowS, V2, CAP, STD, banner, FD, flow, flowActive, weapon, CE, enabled, clamp }) {
  function laneStance(T, stEl, nm, ht, fl, mkr) {
    mkr.style.display = 'none';
    const c = S.cast, shieldLeft = Math.max(0, S.shieldUntil - T);
    const live = c ? c.strikes.filter(x => !x.done && !(x.cancel && T >= x.cancel) && T >= x.warn) : [];
    if (c && live.length) {
      const slam = live.some(x => x.slam), here = live.some(x => x.lane === S.lane);
      stEl.dataset.state = slam ? 'defend' : here ? 'danger' : 'go';
      nm.textContent = slam ? '🛡 整排都危險！按 Alt 舉盾' : here ? '⚠ 你這一線危險！用 Ctrl 換線' : '✅ 你這一線安全';
      ht.textContent = `出手倒數 ${Math.max(0, c.hitAt - T).toFixed(1)} 秒`;
    } else if (c) {
      stEl.dataset.state = 'wait'; nm.textContent = '⏳ 魔物在蓄力…先專心打字';
      ht.textContent = `出手倒數 ${Math.max(0, c.hitAt - T).toFixed(1)} 秒`;
    } else { stEl.dataset.state = 'idle'; nm.textContent = enabled.length ? '左 Ctrl／右 Ctrl 換線　Alt 舉盾' : '這隻魔物還不會攻擊，專心打字！'; ht.textContent = ''; }
    if (shieldLeft > 0) ht.textContent += `　🛡 盾 ${shieldLeft.toFixed(1)} 秒`;
    fl.style.width = c ? (clamp((T - c.start) / c.dur, 0, 1) * 100) + '%' : '0';
    root.dataset.lane = S.lane; root.dataset.shield = shieldLeft > 0 ? '1' : '0';
    root.dataset.danger = live.map(x => x.lane).join(','); root.dataset.kind = c ? c.kind : '';
  }

  function updateUi(force) {
    const T = nowS();
    if (!force && T - S.lastUi < .08) return;
    S.lastUi = T;
    /* V2 寫「已經打了」往上數、標準時間照著比，不倒數、不變紅（研究：兒童時間壓力；舊的 5:00 倒數維持原樣） */
    const mmss = x => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, '0')}`;
    if (V2) {
      $q('nwb-tl').textContent = '已經打了'; $q('nwb-time').textContent = mmss(Math.min(CAP, T - S.T0));
      if (STD) { const sd = $q('nwb-std'); sd.style.display = 'block'; sd.textContent = `⚡ 標準 ${mmss(STD)}`; }
      if (!S.tired && T - S.T0 >= NW_V2.warnAt && !S.over) { S.tired = true; banner('魔物累了，再 1 分鐘就會逃走', '#ffd98a', true); }
    } else {
      const left = Math.max(0, CAP - (T - S.T0));
      $q('nwb-time').textContent = mmss(left);
    }
    $q('nwb-mhp').style.width = (S.mon.hp / S.mon.max * 100) + '%';
    $q('nwb-hp').style.width = (Math.max(0, S.me.hp) / S.me.max * 100) + '%';
    $q('nwb-hpt').textContent = `${Math.max(0, Math.round(S.me.hp))}/${S.me.max}`;
    $q('nwb-combo').textContent = S.combo;
    if (FD) {
      const on = flowActive(T), fe = $q('nwb-flow'), wilt = flow === 'vine' && S.vineN > 0 && !on;
      fe.style.display = 'block'; fe.style.color = wilt || !on ? '#e5a95f' : '#8ec96b';
      fe.textContent = flow === 'guard' ? `🛡 守護流　反擊 ×${S.guards}${on ? '' : '　（要一直打字才會反擊）'}`
        : S.vineN ? (wilt ? '🥀 藤蔓枯了　（打對字就恢復）' : `🌿 藤蔓 ${S.vineN} 根　每題全對種一根`) : '🌿 藤蔓流　每題全部打對就種一根藤蔓';
      root.dataset.flow = flow; root.dataset.guards = S.guards; root.dataset.vines = S.vineN; root.dataset.wilt = wilt ? '1' : '0';
    }
    const stIcons = [];
    if (S.st.burn > T) stIcons.push('🔥'); if (S.st.poison.some(u => u > T)) stIcons.push('☠'.repeat(S.st.poison.filter(u => u > T).length)); if (S.st.ice > T) stIcons.push('❄');
    $q('nwb-st').textContent = stIcons.join(' ');
    let wg = 0, wl = '';
    if (weapon === 'staff') { const k = S.qCount % CE; wg = k / CE * 100; wl = `詠唱還要 ${CE - k} 題`; }
    else if (weapon === 'bow') { wg = S.sharp > 0 ? 100 : S.gauge; wl = S.sharp > 0 ? `神射手！還有 ${S.sharp} 題` : '力量條'; }
    else if (weapon === 'dagger') { const k = S.qCount % CE; wg = k / CE * 100; wl = `連環斬還要 ${CE - k} 題`; }
    else { wg = S.mag / BAL.magMax * 100; wl = `彈匣 ${S.mag}/${BAL.magMax}　空白時按 Enter 射出`; }
    $q('nwb-wg').style.width = wg + '%'; $q('nwb-wlabel').textContent = wl;
    const stEl = $q('nwb-stance'), nm = $q('nwb-st-name'), ht = $q('nwb-st-hint'), fl = $q('nwb-st-i'), mkr = $q('nwb-st-mark');
    laneStance(T, stEl, nm, ht, fl, mkr);
    if (S.cast) $q('nwb-cast-i').style.width = (clamp((T - S.cast.start) / S.cast.dur, 0, 1) * 100) + '%';
    if (S.me.down) {
      const d = $q('nwb-down'); d.style.display = 'grid';
      d.innerHTML = `<div>倒下了…<div style="font-size:.7em;color:var(--dim)">${Math.ceil(S.me.downUntil - T)} 秒後起來（${S.me.downs}/${BAL.downMax}）</div></div>`;
    } else $q('nwb-down').style.display = 'none';
  }
  return { updateUi };
}
