/* 任務面板左邊的分類。要加一類：這裡加一列，再到 screens/quest-panel.js 的 BODY／BADGE 各加一個同 k 的函式。
   side: true＝支線功能（SIDE_ON）關著時整類不出現 */
export const QUEST_CATS = [
  { k: 'main', icon: '📌', name: '主線' },
  { k: 'weekly', icon: '📅', name: '每週', side: true },
  { k: 'side', icon: '🗂', name: '支線', side: true },
  { k: 'done', icon: '✅', name: '完成了' }
];
