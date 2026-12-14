/* 教師頁寄信分頁的「📖 寄出裝備手冊給全班」：一顆按鈕寄一封固定 ID 的信（全校都收得到）。
   為什麼用固定 ID（MANUAL_MAIL_ID）：寄過就是那一個文件，再按也不會多一封；按之前還要直接讀那一個文件確認，
   不靠「寄出紀錄」清單（清單只載最新 300 封，日子久了這封會被擠掉，會誤以為沒寄過）。
   為什麼不自動寄：老師按了才寄，而且要多確認一次（寄給全校，收件匣會冒小紅點）。
   為什麼學生端還沒開掉裝備時要擋：手冊講的是「掉裝備、分解」，旗標沒開時學生看了會對不起來。
   信的格式照一般手動寄的信（aud／title／body／items／from／sendAt／expireAt／t／src），沒有新欄位；
   「打開手冊」的按鈕是學生端用這個固定 ID 認出來畫的（screens/mail.js）。 */
import { db, fb } from './fb.js';
import * as P from '../svc/paths.js';
import { MANUAL_MAIL_ID, MANUAL_MAIL } from '../data/gear-manual.js';
import * as TNW from './nw.js';   // 用命名空間：Pages 快取到舊的 nw.js（還沒有 lootOn）時只是按鈕灰掉，不會讓整個寄信分頁載入失敗（R6）
import { esc, log, ask, toast, errText } from './util.js';

/**
 * @param {HTMLElement} box  放按鈕的容器
 * @param {() => Promise<void>} [after]  寄出後讓寄信分頁重讀紀錄
 * @returns {Promise<void>}
 */
export async function mountManualMail(box, after) {
  if (!box) return;
  const lootOn = () => typeof TNW.lootOn === 'function' && TNW.lootOn();
  let busy = false;
  const exists = async () => { try { return (await fb.get(db, P.mail(MANUAL_MAIL_ID))).exists(); } catch (e) { console.warn('讀手冊信失敗', e); return null; } };
  const paint = (sent, msg = '') => {
    const off = !lootOn();
    box.innerHTML = `<div class="px-panel in" style="margin-bottom:10px" data-manual-box><b>📖 裝備手冊</b>
      <span class="dim">　寄一封信給全班，告訴大家背包和鐵匠鋪有「📖 裝備手冊」。只會有一封，不會重寄。</span>
      <div class="row" style="margin-top:6px"><button class="px-btn ${sent ? '' : 'gold'}" data-send-manual ${sent || off || sent === null ? 'disabled' : ''}>${sent ? '✓ 已寄出' : '📖 寄出裝備手冊給全班'}</button>
        ${off && !sent ? '<span class="warn">裝備掉落還沒對學生開放，先不要寄（手冊講的是掉裝備與分解）。</span>' : ''}
        ${sent === null ? '<span class="warn">讀不到寄信紀錄，等一下重新整理。</span>' : ''}${msg ? `<span class="dim">${esc(msg)}</span>` : ''}</div></div>`;
  };
  paint(await exists());
  box.addEventListener('click', async e => {
    if (!(e.target instanceof Element) || !e.target.closest('[data-send-manual]') || busy) return;
    busy = true;
    try {
      if (await exists()) { paint(true, '已經寄過了。'); return; }
      const ok = await ask('寄出裝備手冊？', `<p>標題：「<b>${esc(MANUAL_MAIL.title)}</b>」</p><p>收件人：<b>全校</b>。沒有禮物，只有文字和打開手冊的按鈕。</p><p class="warn">只能寄一次，寄出後學生下次進新世界就收得到。</p>`, '確認寄出', '先不要');
      if (!ok) return;
      if (await exists()) { paint(true, '已經寄過了。'); return; }
      const now = Date.now();
      await fb.set(db, P.mail(MANUAL_MAIL_ID), { aud: ['all'], title: MANUAL_MAIL.title, body: MANUAL_MAIL.body, items: [], from: '老師', sendAt: now, expireAt: 0, t: now, src: 'manual' });
      await log('寄信', MANUAL_MAIL_ID, `全校（「${MANUAL_MAIL.title}」）`);
      paint(true); toast('寄出了，學生下次進新世界就收得到');
      if (after) await after();
    } catch (err) { toast('寄出失敗：' + errText(err), true); }
    finally { busy = false; }
  });
}
