/* batch-1 C 新魔物材料圖（暫代）：用既有像素形狀換色，等老師定名後再逐顆畫專屬圖。 */
import { mk, put, rect, ell, poly, outline, OL, lt, dk } from './core.js';
const gem = c => () => { const s = mk(16, 16); poly(s, [[8, 2], [13, 6], [11, 13], [5, 13], [3, 6]], c); poly(s, [[8, 2], [3, 6], [8, 6]], lt(c, .5)); poly(s, [[8, 2], [13, 6], [8, 6]], lt(c, .2)); put(s, 6, 4, '#fff'); return outline(s, OL); };
const blob = c => () => { const s = mk(16, 16); ell(s, 8, 9, 6, 5, dk(c, .15)); ell(s, 7, 8, 4, 3, c); put(s, 5, 6, '#fff'); rect(s, 4, 13, 8, 1, dk(c, .3)); return outline(s, OL); };
export const MT_EXTRA = {
  cat_fur: blob('#5a4a6a'), cat_claw: gem('#8a7ab8'), qilin_scale: gem('#d8b84a'), qilin_horn: gem('#f0e0a0'),
  crab_shell: blob('#c85a3a'), crab_gear: gem('#9aa4ae'), octo_ink: blob('#3a3a6a'), octo_sucker: blob('#d88ab0'),
  lava_shell: blob('#8a3a22'), lava_core: gem('#ff7a2e'), crane_feather: blob('#eef2f6'), crane_down: blob('#dfe8f0'),
  dragon_scale: gem('#7ab8d8'), dragon_horn: gem('#f0ead8'), ink_scale: gem('#2e2e4a'), ink_pearl: gem('#6a5a9a'),
};
