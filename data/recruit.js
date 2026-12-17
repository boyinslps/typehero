/* 世界頻道徵召的固定短語（docs/SPEC-RECRUIT.md）：房間文件只存編號 msg，不存字，
   同學不能自己打字，所以這裡就是全部能說的話。0＝不加短語，之後要加句子往後加、不要改舊編號的意思。 */
export const RECRUIT_MSGS = ['', '新手歡迎', '只打一場', '快下課了', '想要高星'];

/** 編號 → 短語；不是整數、超出範圍都當 0（舊房間沒有 msg、或資料怪怪的都不顯示） */
export function recruitMsgText(msg) {
  return Number.isInteger(msg) && msg > 0 && msg < RECRUIT_MSGS.length ? RECRUIT_MSGS[msg] : '';
}
