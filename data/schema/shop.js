/* 商店、道具、村莊、公告、開放階段、委託板、活動範本的 schema。 */
import { checkFields, isStr, isNum, isStage, uniqueIds, has } from './kit.js';

export function validate(D, bad) {
  const COLORS = Object.keys(D.COLOR_HEX);

  for (const [k, d] of Object.entries(D.ITEM_DEFS)) {
    checkFields('ITEM_DEFS', k, d, { name: 'str', desc: 'str', icon: 'str?', pixel: 'str?' }, bad);
    if (!d.icon && !d.pixel) bad('ITEM_DEFS', k, '要有 icon（文字圖示）或 pixel（像素圖鍵）');
  }
  for (const [k, s] of Object.entries(D.SHOP)) {
    if (s === false) continue;
    checkFields('SHOP', k, s, { price: 'pos', day: 'pos' }, bad);
    if (!COLORS.includes(k) && !has(D.ITEM_DEFS, k)) bad('SHOP', k, '既不是材料顏色也不在 ITEM_DEFS');
  }

  /* 村莊建築 */
  uniqueIds('VILLAGE.buildings', D.VILLAGE.buildings, 'id', bad);
  for (const b of D.VILLAGE.buildings) {
    checkFields('VILLAGE.buildings', b.id, b, { kind: 'str', name: 'str', x: 'num', y: 'num', text: 'str' }, bad);
    if (isNum(b.x) && isNum(b.y) && (b.x < 0 || b.y < 0 || b.x >= D.VILLAGE.cols || b.y >= D.VILLAGE.rows)) bad('VILLAGE.buildings', b.id, '座標超出村莊', 'warn');
    if (b.wip != null && !isStage(b.wip)) bad('VILLAGE.buildings', b.id, `wip=${b.wip} 格式不對`);
  }

  /* 公告 */
  const nids = uniqueIds('NOTICES', D.NOTICES, 'id', bad);
  for (const n of D.NOTICES) {
    checkFields('NOTICES', n.id, n, { id: 'str', date: 'str', title: 'str', items: 'arr' }, bad);
    if (Array.isArray(n.items) && !n.items.every(isStr)) bad('NOTICES', n.id, 'items 每一項要是非空字串');
  }
  void nids;

  /* 階段 */
  for (const s of D.OPEN_STAGES) if (!isStage(s)) bad('OPEN_STAGES', s, '格式不對');

  /* 委託板與活動 */
  if (!Array.isArray(D.BOARD.keys) || !D.BOARD.keys.length) bad('BOARD', 'keys', '要有板位鍵');
  if (!Array.isArray(D.BOARD.swapCost) || !D.BOARD.swapCost.every(isNum)) bad('BOARD', 'swapCost', '要是數字陣列');
  uniqueIds('EVENT_TEMPLATES', D.EVENT_TEMPLATES, 'id', bad);
  for (const t of D.EVENT_TEMPLATES) {
    checkFields('EVENT_TEMPLATES', t.id, t, { name: 'str', days: 'pos', fields: 'obj' }, bad);
    if (t.fields && t.fields.mk && !has(D.MONSTERS, t.fields.mk)) bad('EVENT_TEMPLATES', t.id, `mk=${t.fields.mk} 不在 MONSTERS`);
  }
}
