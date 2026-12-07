/* 換線鍵：左 Ctrl 往左一格、右 Ctrl 往右一格（戰鬥畫面與教學大樓共用）。規則是「手指按一次只移一格」。
   為什麼不能每個 keydown 都算：學生回報按一下就衝到最左或最右、停不到中間。一次按壓可能收到兩個以上的
   keydown（輸入法組字中重送、長按沒有標 e.repeat、舊鍵盤彈跳），所以自己記哪幾顆按著、什麼時候放開。
   也不能只靠 e.repeat 丟事件：它可能不分左右，一顆沒放就按另一顆時，第二顆會整下不見。
   held 是呼叫端保管的 Map（每場一個）；keydown 呼叫 laneStep（回 -1／0／1），keyup 呼叫 laneRelease。 */
const BOUNCE_MS = 50;   // 放開後這麼快又按下，手指做不到，是彈跳
const LOST_MS = 1500;   // 這麼久沒有任何事件還算按著＝放開的事件漏掉了（比 Windows 最長的重複延遲 1 秒長）

export function laneStep(held, e) {
  const dir = e.code === 'ControlLeft' ? -1 : e.code === 'ControlRight' ? 1 : 0;
  if (!dir) return 0;
  const t = e.timeStamp, k = held.get(e.code) || {}, other = held.get(dir < 0 ? 'ControlRight' : 'ControlLeft');
  const samePress = k.down && t - k.seen < LOST_MS;
  const bounce = !k.down && t - k.up < BOUNCE_MS;
  const heldFromBefore = e.repeat && !k.down && !(other && other.down);
  held.set(e.code, { down: true, seen: t, up: k.up });
  return samePress || bounce || heldFromBefore ? 0 : dir;
}

export function laneRelease(held, e) {
  const k = held.get(e.code);
  if (k) { k.down = false; k.up = e.timeStamp; }
}
