/* 世界頻道徵召：哪些房間要出現在獵人村的徵召條（docs/SPEC-RECRUIT.md §3.3）。
   純函式，畫面（screens/recruit.js）先用 partyRooms() 篩掉進不去的，再把通過的房號傳進來；
   戰力不夠（low）的房間照樣顯示，點加入時 joinRoom 會擋並跳「戰力還不夠」（夜黎 2026-12-17）。
   這裡只判斷「要不要顯示」，不碰畫面與 Firebase，所以單元測試直接測這支。 */

/** 同年級判斷，照 screens/party.js 的 gradeOf：「五年級3班」→「五年級」。party.js 那支沒有 export，
    這裡照同樣規則寫一份，兩邊要一起改（joinRoom 也是用同一個規則擋不同年級）。 */
export function recruitGrade(cls) {
  return String(cls || '').replace(/\d+班.*$/, '');
}

/**
 * 徵召條要顯示的房間，最多 2 間，新的在前面。
 * @param {any[]} rooms 房間列表（id、host、cls、mk、star、state、n、rc、msg、t、low）
 * @param {{ myId: string, myCls: string, partyOn: boolean, okIds?: Set<string>|null,
 *           hidden?: Set<string>|null, now?: number }} me
 *   okIds＝partyRooms() 通過的房號（沒給就不看這一項）；hidden＝這次進村按過 ✕ 的房號；
 *   now 給了就再擋一次 5 分鐘前的房間（查詢本來就只讀 5 分鐘內，這是第二道）。
 */
export function filterRecruits(rooms, me) {
  if (!me || !me.partyOn || !Array.isArray(rooms)) return [];
  const myGrade = recruitGrade(me.myCls);
  return rooms
    .filter(r => r && r.rc === true && r.state === 'open' && (r.n || 1) < 4
      && r.id !== me.myId && !r.me && recruitGrade(r.cls) === myGrade
      && (!me.okIds || me.okIds.has(r.id))
      && !(me.hidden && me.hidden.has(r.id))
      && (!me.now || (r.t || 0) > me.now - 5 * 60 * 1000))
    .sort((a, b) => (b.t || 0) - (a.t || 0))
    .slice(0, 2);
}
