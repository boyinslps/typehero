/* DOM 小工具（$、show、toast…）與字串工具。 */

/* ── 小工具 ─────────────────────────────────────────── */
export const $ = id => document.getElementById(id);
export const setTxt = (id, v) => { const e = $(id); if (e) e.textContent = v; };
export const show = (id, on = true) => { const e = $(id); if (e) e.classList.toggle('hidden', !on); };
export function toast(msg, ms = 2200) {
  $('toast-body').textContent = msg;
  show('toast', true);
  clearTimeout(toast._t);
  toast._t = setTimeout(() => show('toast', false), ms);
}
const safeId = s => String(s).replace(/[\/\\.#$\[\]]/g, '_').trim();
export const fmt = n => Math.round(n).toLocaleString();

/* ══════════════════════════════════════════════════════════════
   身分：班級＋座號
   識別碼從「班級_姓名」改成「班級_座號」，同班同名不會再互相蓋掉，
   學生也不必記得上次打的名字長什麼樣。姓名只是顯示用，第二次登入
   會自動帶出來，學生改掉就以新填的為準覆蓋回紀錄。
   ══════════════════════════════════════════════════════════════ */
export const normSeat = v => {
  const n = parseInt(String(v).replace(/[^0-9]/g, ''), 10);
  return Number.isFinite(n) && n >= 1 && n <= 60 ? String(n) : '';
};
export const seatDocId = (className, seat) => safeId(`${className}_${seat}號`);

/* Firestore 離線時，setDoc 的 promise 會一直吊著（它要等伺服器回應才算數），
   getDoc / getDocs 也可能重試很久。結算流程不能卡在網路上等，所以每個
   呼叫都給一個上限，超時就當作失敗往下走。寫入仍然留在 SDK 的離線佇列，
   之後連回線還是會自己補送。 */
export function withTimeout(p, ms, label) {
  let t;
  return Promise.race([
    p.finally(() => clearTimeout(t)),
    new Promise((_, rej) => {
      t = setTimeout(() => rej(Object.assign(new Error(label), { code: 'unavailable' })), ms);
    })
  ]);
}
export const escHtml = v => String(v ?? '').replace(/[&<>"]/g,
  c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
