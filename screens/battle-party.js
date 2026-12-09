/* 組隊戰鬥接進 battle.js 的接口（GDD §17.3、§23.3）。
   為什麼獨立一檔：battle.js 有行數上限、只准減不准增；組隊要的東西（共用血條、全隊共用倒下次數、每 3 秒回報、隊友小面板）全收在這裡，
   battle.js 只在 tick／倒下／結束／結果四處各留一小段呼叫。
   魔物血量＝最大血量 − 全員累計傷害：每個人只回報自己的累計傷害，所以不會有人覆蓋別人的寫入。
   誰先把血打到 0 誰就 finish('win') 並回報 over:'win'，其他人在下一次收到時一起結束；隊友的傷害晚幾秒才看到，只影響血條，不影響輸贏。 */
import { BAL } from '../data/balance.js';

const REPORT_S = 3;

/**
 * @param {any} S  戰鬥狀態（battle.js 的 S）
 * @param {any} cfg  startBattle 的設定；cfg.party＝{ n, guest, others(), peers(), report(snap) }
 * @param {{ finish: (r: string) => void, banner: (t: string, c?: string, small?: boolean) => void, root: HTMLElement }} api
 */
export function partyHooks(S, cfg, api) {
  const P = cfg.party;
  let nextReport = 0, nextHud = 0, hud = null;
  const dealt = () => Math.round(S.dmgType + S.dmgFlow);
  const snap = over => ({ dmg: dealt(), hp: Math.max(0, Math.round(S.me.hp)), max: S.me.max, downs: S.me.downs, down: S.me.down ? 1 : 0, over: over || '', acc: S.typed ? Math.round(S.correct / S.typed * 100) : 0, ok: S.dodgeOk + S.defOk });

  function paintHud() {
    if (!hud) {
      hud = document.createElement('div');
      hud.className = 'px-panel'; hud.style.cssText = 'position:absolute;left:8px;top:64px;z-index:5;padding:6px 8px;font-size:.78em;min-width:128px;pointer-events:none';
      api.root.appendChild(hud);
    }
    hud.innerHTML = P.peers().map(m => `<div style="margin:2px 0;${m.down ? 'opacity:.55' : ''}"><div class="px-text">${m.down ? '💤' : '🛡'} ${String(m.name).replace(/[<>&]/g, '')}</div><div class="px-bar"><i style="width:${m.max ? Math.max(0, Math.min(100, m.hp / m.max * 100)) : 0}%"></i></div></div>`).join('');
  }

  return {
    n: P.n,
    /** 回傳 true＝這一格已經結束戰鬥，battle.js 的 tick 不用再往下跑 */
    tick(T) {
      const o = P.others();
      S.mon.hp = Math.max(0, S.mon.max - dealt() - o.dmg);
      if (!S.mon.angry && S.mon.hp > 0 && S.mon.hp <= S.mon.max * BAL.angryAt) { S.mon.angry = true; api.banner('吼！牠生氣了！', '#ff6a4a'); }
      if (S.mon.hp <= 0 || o.over === 'win') { api.finish('win'); return true; }
      if (o.over === 'fail' || S.me.downs + o.downs >= BAL.downMax) { api.finish('fail'); return true; }
      if (T >= nextReport) { nextReport = T + REPORT_S; P.report(snap('')); }
      if (T >= nextHud) { nextHud = T + 0.5; paintHud(); }
      return false;
    },
    othersDowns: () => P.others().downs,
    /** 結束時多寫一次最後的狀態（含輸贏），隊友才會一起結束；撤退只記自己的傷害，不影響別人 */
    final(result) { P.report(snap(result === 'win' || result === 'fail' ? result : 'out')); if (hud) hud.remove(); }
  };
}
