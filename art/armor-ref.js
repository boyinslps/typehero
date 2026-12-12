// 防具外型參考庫：畫新防具前先從這裡抽「還沒用過的樣子」，避免 6 套長得一樣（跟 weapon-ref.js 同一套流程）。
// 為什麼放獨立一檔：只有工具與文件讀它，遊戲本身不載入。用 `node tools/art/armor-pick.mjs <hat|vest|gloves|boots> [套裝id]` 查。
export const ARMOR_REF = {
  hat: [
    { id: 'hood', name: '兜帽', note: '布罩住頭，頂端尖或圓，下緣垂到肩' },
    { id: 'cap', name: '軟帽', note: '半圓小帽，帽簷一圈，最基本' },
    { id: 'helm', name: '碗盔', note: '圓頂鐵盔，鼻樑一道護鼻' },
    { id: 'crest', name: '羽冠盔', note: '頂端一排羽毛或冠，兩側有耳羽' },
    { id: 'horn', name: '角盔', note: '兩側獠牙或角往上翹' },
    { id: 'circlet', name: '頭環', note: '只有一圈額頭環，中間一顆寶石' },
    { id: 'cone', name: '傘帽', note: '大傘蓋像菇，邊緣垂下' }
  ],
  vest: [
    { id: 'robe', name: '長袍', note: '一路垂到下擺，腰帶' },
    { id: 'vest', name: '背心', note: '無袖，前襟開叉' },
    { id: 'leather', name: '皮甲', note: '縫線、肩墊，皮革色塊' },
    { id: 'scale', name: '鱗甲', note: '一片一片的鱗，排成魚鱗紋' },
    { id: 'mail', name: '鎖甲', note: '網狀細格，肩上一塊披肩' },
    { id: 'plate', name: '板甲', note: '大塊胸板，邊緣鉚釘' },
    { id: 'mantle', name: '披肩甲', note: '肩上一圈羽毛或毛皮，往下垂' }
  ],
  gloves: [
    { id: 'wraps', name: '綁手', note: '布條纏手腕，沒有手指' },
    { id: 'glove', name: '手套', note: '五指，袖口翻出一圈' },
    { id: 'gauntlet', name: '護手甲', note: '鐵片分節，指背有片' },
    { id: 'bracer', name: '護腕', note: '只護前臂，手露出來' },
    { id: 'claw', name: '爪套', note: '指尖三根尖爪' },
    { id: 'webbed', name: '蹼手套', note: '指間連著蹼膜' }
  ],
  boots: [
    { id: 'shoes', name: '軟鞋', note: '短、圓頭，鞋帶' },
    { id: 'boots', name: '長靴', note: '到小腿，翻口' },
    { id: 'greaves', name: '脛甲靴', note: '鐵片護小腿，鐵頭' },
    { id: 'talon', name: '爪靴', note: '三根前爪，後爪一根' },
    { id: 'webbed', name: '蹼靴', note: '寬扁、腳尖分瓣' },
    { id: 'sandal', name: '涼鞋', note: '帶子綁腿，腳趾露出' },
    { id: 'fang', name: '獠牙靴', note: '鞋頭兩顆尖牙，鞋面有火焰紋' }
  ]
};
// 目前各套用的樣子（畫完請登記；不同套同一格不要重複）
export const ASSIGNED = {
  hat: { coo_g: 'crest', coo_f: 'helm', shroom_g: 'cone', shroom_f: 'hood', frog_g: 'circlet', wolf_f: 'horn' },
  vest: { coo_g: 'mantle', coo_f: 'plate', shroom_g: 'vest', shroom_f: 'leather', frog_g: 'scale', wolf_f: 'mail' },
  gloves: { coo_g: 'wraps', coo_f: 'glove', shroom_g: 'bracer', shroom_f: 'gauntlet', frog_g: 'webbed', wolf_f: 'claw' },
  boots: { coo_g: 'talon', coo_f: 'boots', shroom_g: 'shoes', shroom_f: 'sandal', frog_g: 'webbed', wolf_f: 'fang' }
};
