/* 圖鑑魔物卡的「掉落物」：每一項有圖案、圖案框用最高品質的顏色、旁邊小字寫品質範圍。
   預期值從掉落表（LOOT_TABLE、魔物 drops）現算，不寫死「灰～橙」，掉落表改了這支不用改。
   圖鑑不登入，直接開 wiki.html；截圖：OUT/nw60-mon.png */
const { chromium } = require('playwright'); const path = require('path');
const OUT = process.argv[2] || require('os').tmpdir(); const BASE = process.env.TH_BASE || 'http://localhost:8765';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1000, height: 1100 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(BASE + '/wiki.html#mon'); await p.waitForSelector('.wk-sec.on .wk-tile');
  /* 預期值：每隻魔物的材料與裝備，最高色與範圍 */
  const exp = await p.evaluate(async () => {
    const { MONSTERS } = await import('./data/monsters.js'); const { stageOpen } = await import('./core/util/flags.js'); const { dropList, rangeText } = await import('./core/gear/drop-list.js');
    const { COLOR_HEX } = await import('./data/mats.js');
    return Object.keys(MONSTERS).filter(mk => MONSTERS[mk].wip == null || stageOpen(MONSTERS[mk].wip)).map(mk => { const l = dropList(mk); return { mk, name: MONSTERS[mk].name,
      items: [...l.mats.map(m => ({ kind: 'mat', k: m.id, hi: m.hi, range: rangeText(m.lo, m.hi), hex: COLOR_HEX[m.hi] })), ...l.gear.map(g => ({ kind: 'gear', k: g.k, hi: g.hi, range: rangeText(g.lo, g.hi), hex: COLOR_HEX[g.hi], region: g.region }))] }; });
  });
  ok(exp.length >= 4 && exp.every(e => e.items.length > 0), '掉落表算得出每隻魔物的掉落物（' + exp.map(e => e.name + e.items.length).join('、') + '）');
  let shot = false;
  for (const e of exp) {
    const tile = await p.$(`.wk-sec.on .wk-tile[data-search*="${e.name}"]`);
    if (!tile) { ok(false, e.name + '：找不到圖鑑卡'); continue; }
    await tile.click(); await p.waitForSelector('.wk-modal [data-drop]');
    const got = await p.$$eval('.wk-modal [data-drop]', cs => cs.map(c => ({ k: c.dataset.kind + ':' + c.dataset.drop, hi: c.dataset.hi, range: c.querySelector('[data-range]').textContent, img: !!c.querySelector('img') && c.querySelector('img').naturalWidth > 0 || !!c.querySelector('span'), frame: getComputedStyle(c.firstChild).borderTopColor })));
    const hex2rgb = h => { const n = parseInt(h.slice(1), 16); return `rgb(${n >> 16}, ${n >> 8 & 255}, ${n & 255})`; };
    /* 圖鑑裝備只列「區域有開」的；這裡要求：畫出來的每一項都在預期裡、材料全有 */
    const byK = Object.fromEntries(e.items.map(i => [i.kind + ':' + i.k, i]));
    ok(got.length > 0 && got.every(g => byK[g.k]), `${e.name}：畫出的掉落物都在掉落表裡（${got.length} 項）`);
    ok(got.every(g => g.img), `${e.name}：每一項都有圖案`);
    ok(got.every(g => g.range === byK[g.k].range && g.range.length > 0), `${e.name}：每一項旁邊有品質範圍（${[...new Set(got.map(g => g.range))].join('、')}）`);
    ok(got.every(g => g.frame === hex2rgb(byK[g.k].hex) && g.hi === byK[g.k].hi), `${e.name}：圖案框用最高品質的顏色`);
    ok(e.items.filter(i => !i.region).every(i => got.some(g => g.k === i.kind + ':' + i.k)), `${e.name}：材料與主題武器都有列`);
    if (!shot) { await p.screenshot({ path: path.join(OUT, 'nw60-mon.png') }); shot = true; }
    await p.keyboard.press('Escape');
  }
  const top = exp.flatMap(e => e.items).find(i => i.hi === 'orange');
  if (top) ok(top.hex !== '#9aa3ad', '最高品質是橙的項目，框不是灰色');
  /* 暫代（wip:true）的魔物、裝備、材料與圖紙：每個分頁都不能出現名字，魔物頁要有 8 張「？？？」剪影卡 */
  const tabs = await p.$$eval('#wk-tabs > *', els => els.length), leaks = [];
  for (let i = 1; i <= tabs; i++) {
    await p.click(`#wk-tabs > :nth-child(${i})`); await p.waitForTimeout(250);
    const t = await p.$eval('#wk-main', m => m.innerText); if (/暫代|影爪|麒麟|機械蟹|章魚|熔岩龜|雪羽鶴|天空龍|墨鱗龍|影貓|蟹齒輪|吸盤/.test(t)) leaks.push(i);
  }
  ok(leaks.length === 0, '暫代內容的名字沒有漏到圖鑑任何分頁' + (leaks.length ? '（第 ' + leaks.join('、') + ' 個分頁）' : ''));
  await p.click('#wk-tabs > :has-text("魔物")'); await p.waitForSelector('.wk-sec.on .wk-tile');
  const wipN = await p.evaluate(async () => { const { MONSTERS } = await import('./data/monsters.js'); return Object.values(MONSTERS).filter(m => m.wip === true).length; });
  const myst = await p.$$eval('.wk-sec.on .wk-lock', ts => ts.filter(t => t.querySelector('.wk-tname').textContent === '？？？' && t.querySelector('.wk-art canvas, .wk-art img, .wk-art svg, .wk-art span')).length);
  ok(wipN > 0 && myst === wipN, `魔物頁：${wipN} 隻暫代魔物各有一張「？？？」剪影卡（看到 ${myst} 張）`);
  ok(errs.length === 0, 'no page errors' + (errs.length ? '：' + errs.join(' | ') : ''));
  await b.close(); console.log(fails ? `\n${fails} 個失敗` : '\n全部通過'); process.exit(fails ? 1 : 0);
})();
