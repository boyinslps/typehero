// 新舊 PX 像素比對：同一組參數各畫一次，canvas 逐位元組比、字串（SVG／dataURL）逐字比。
// 用法（先把舊版 pixel.js 放到 repo 根目錄，例如 git show <基準>:pixel.js > pixel.orig.js）：
//   python3 -m http.server 8813 &
//   NODE_PATH=$(npm root -g) node tools/art/px-compare.mjs [舊檔路徑，預設 pixel.orig.js] [新檔路徑，預設 art/px.js]
// 環境變數 TH_BASE 可換伺服器位址（預設 http://localhost:8813）。
// 為什麼從舊檔「原始碼」抓鍵名：W／RG／M／IT／GR 表在 IIFE 裡沒有對外，只能用原始碼比對，
// 這樣新增圖的時候舊檔沒有的鍵不會被漏比，也不會用新檔的鍵去問舊檔。
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const BASE = process.env.TH_BASE || 'http://localhost:8813';
const OLD = '/' + (process.argv[2] || 'pixel.orig.js').replace(/^\//, '');
const NEW = '/' + (process.argv[3] || 'art/px.js').replace(/^\//, '');

const HTML = `<!doctype html><meta charset=utf-8><body><script type="module">
import { PX as OLD } from '${OLD}';
import { PX as NEW } from '${NEW}';
import { LOOK, GEAR_DEFS, VILLAGE, BIGMAP, heroLook } from '/nw-data.js';
const src = await (await fetch('${OLD}')).text();
const keysOf = t => [...src.matchAll(new RegExp('^' + t + '\\\\.([A-Za-z_0-9]+) =', 'gm'))].map(m => m[1]);
const KIND = { weapon: keysOf('W'), region: keysOf('RG'), monster: keysOf('M'), item: keysOf('IT'), gear: keysOf('GR') };

let n = 0, bad = [];
const byGroup = {};
const bytes = c => c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
function same(a, b) {
  if (typeof a === 'string' || typeof b === 'string') return a === b;
  if (typeof a === 'number' || typeof b === 'number') return a === b;
  if (a.width !== b.width || a.height !== b.height) return false;
  const x = bytes(a), y = bytes(b);
  for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return false;
  return true;
}
function cmp(group, label, f) {
  const run = P => { try { const r = f(P); return r && r.toDataURL ? r : r; } catch (e) { return 'THROW:' + e.constructor.name; } };
  const a = run(OLD), b = run(NEW);
  n++; byGroup[group] = (byGroup[group] || 0) + 1;
  let ok;
  if (typeof a === 'string' && a.startsWith('THROW:')) ok = a === b;
  else ok = same(a, b);
  if (!ok) bad.push(group + ' ' + label);
}
// 成員清單相同
const ko = Object.keys(OLD).sort().join(), kn = Object.keys(NEW).sort().join();
n++; byGroup.members = 1; if (ko !== kn) bad.push('members ' + ko + ' vs ' + kn);

// canvas / ink / width：每種類每個名字，倍率 1～4，生氣開關
for (const [kind, keys] of Object.entries(KIND)) for (const key of keys.concat(kind === 'gear' ? ['__nope__'] : [])) {
  for (const sc of [1, 2, 3, 4]) for (const ang of [false, true]) cmp('canvas:' + kind, kind + ':' + key + ' x' + sc + (ang ? ' angry' : ''), P => P.canvas(kind, key, sc, ang));
  cmp('width', kind + ':' + key, P => P.width(kind, key));
  for (const sc of [1, 2, 4]) cmp('ink', kind + ':' + key + ' x' + sc, P => P.ink(kind, key, sc));
}
for (const sc of [1, 2, 3]) cmp('canvas:special', 'portal', P => P.canvas('portal', '-', sc, false)), cmp('canvas:special', 'hunter', P => P.canvas('hunter', '-', sc, false)), cmp('canvas:special', 'battle', P => P.canvas('battle', '-', sc, false));
cmp('width', 'portal', P => P.width('portal', '-')); cmp('width', 'battle', P => P.width('battle', '-'));
cmp('canvas:error', 'weapon:__nope__', P => P.canvas('weapon', '__nope__', 1, false));

// 菁英魔物：每隻 × 兩種閃色 × 單色版 × 生氣
for (const mk of KIND.monster) for (const ph of [0, 1]) for (const ink of [false, true]) for (const ang of [false, true]) for (const sc of [1, 2, 4]) cmp('elite', mk + ' ph' + ph + ' ink' + ink + ' angry' + ang + ' x' + sc, P => P.elite(mk, sc, ph, ink, ang));

// 勇者：造型 × 髮色 × 膚色 × 髮型；每種武器；每件裝備的 look；倍率 1、5、9
const weapons = KIND.weapon.concat(['flame_dagger', 'testblade', 'staff']);
for (const [si] of LOOK.styles.entries()) for (const h of LOOK.hairColors.keys()) for (const sk of LOOK.skins.keys())
  cmp('hero:look', si + '/' + h + '/' + sk, P => P.hero(heroLook({ style: si, hair: h, skin: sk }, 'staff'), 1));
for (const w of weapons) for (const sc of [1, 5, 9]) cmp('hero:weapon', w + ' x' + sc, P => P.hero(heroLook({ style: 0, hair: 0, skin: 1 }, w), sc));
const gearLooks = Object.entries(GEAR_DEFS).filter(([, d]) => d.look).map(([k, d]) => [k, d.look]);
for (const [k, lk] of gearLooks) for (const w of ['staff', 'bow', 'dagger', 'crossbow']) for (const sc of [1, 4]) cmp('hero:gear', k + ' ' + w + ' x' + sc, P => P.hero(heroLook({ style: 1, hair: 2, skin: 2 }, w, lk), sc));
cmp('hero:default', 'heroLook(null,none)', P => P.hero(heroLook(null, 'none'), 3));
cmp('hero:default', 'raw empty look', P => P.hero({}, 2));
// 全身裝備一起穿
const allGear = {}; for (const [, lk] of gearLooks) Object.assign(allGear, lk);
cmp('hero:gear', 'all merged', P => P.hero(heroLook(null, 'staff', allGear), 3));

// 小人：方向 × 影格 × 髮型 × 每件裝備
const looksC = gearLooks.map(([k, lk]) => [k, lk]).concat([['none', {}]]);
for (const dir of ['down', 'left', 'right', 'up']) for (const f of [0, 1, 2, 3]) for (const [si] of LOOK.styles.entries()) for (const [k, lk] of looksC)
  cmp('chibi', dir + f + ' s' + si + ' ' + k, P => P.chibi(heroLook({ style: si, hair: si, skin: si }, 'staff', lk), dir, f, 3));
cmp('chibi', 'scale default', P => P.chibi(heroLook(null, 'staff'), 'down', 0));

// 建築：村莊資料裡每個 kind，加上程式裡有畫的 kind；倍率、灰階
const bKinds = new Set(VILLAGE.buildings.map(b => b.kind).concat(['board', 'notice', 'rank', 'star', 'forge', 'storage', 'academy', 'quest', 'equip', 'shop', 'armor', 'rooms', '__nope__']));
for (const k of bKinds) for (const sc of [1, 3, 4]) for (const gray of [false, true]) cmp('building', k + ' x' + sc + (gray ? ' gray' : ''), P => P.building(k, sc, gray));
// 門：狀態 × 相位
for (const st of ['open', 'closed', 'locked', 'shut', 'ajar']) for (const ph of [undefined, 0, 0.25, 0.5, 1, 2]) for (const sc of [1, 2]) cmp('door', st + ' ' + ph + ' x' + sc, P => P.door(st, ph, sc));

// 背景／落點區／木板／紙／圖釘
for (const k of ['grass', 'forest', 'x']) for (const w of [undefined, 160, 220, 320]) cmp('bg', k + ' ' + w, P => P.bg(k, w));
for (const k of ['defend', 'attack']) for (const w of [undefined, 160, 220, 320]) cmp('zone', k + ' ' + w, P => P.zone(k, w));
cmp('wood', '-', P => P.wood());
cmp('wood', 'dataURL', P => P.wood().toDataURL());
for (const t of ['#e8d8b0', '#e0cfa0', '#ead9b8', '#dccb9a', '#fff']) { cmp('paper', t, P => P.paper(t)); cmp('paper', t + ' url', P => P.paper(t).toDataURL()); }
for (const c of ['#d83a3a', '#e8453a', '#3a7ad8']) { cmp('pin', c, P => P.pin(c)); cmp('pin', c + ' url', P => P.pin(c).toDataURL()); }

// 徽章 SVG 字串
for (const t of [1, 2, 3, 4, 0, undefined]) for (const px of [undefined, 2, 3, 4, 5]) cmp('badge', t + '/' + px, P => P.badge(t, px));

// 村莊整張圖與大地圖
const ids = VILLAGE.buildings.map(b => b.id);
cmp('village', 'open all', P => P.village(VILLAGE, ids));
cmp('village', 'open board only', P => P.village(VILLAGE, ['board']));
cmp('village', 'locked all', P => P.village(VILLAGE, [], ids));
cmp('village', 'mixed', P => P.village(VILLAGE, ids.filter((_, i) => i % 2), ids.filter((_, i) => !(i % 2))));
cmp('village', 'no open', P => P.village(VILLAGE, []));
cmp('bigMap', 'BIGMAP', P => P.bigMap(BIGMAP));

window.__RESULT = { n, bad, byGroup };
</script>`;

const browser = await chromium.launch();
const page = await browser.newPage();
const errs = [];
page.on('pageerror', e => errs.push(e.message));
page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await page.route(BASE + '/__px-compare.html', r => r.fulfill({ contentType: 'text/html', body: HTML }));
await page.goto(BASE + '/__px-compare.html');
await page.waitForFunction(() => window.__RESULT, null, { timeout: 600000 }).catch(() => {});
const res = await page.evaluate(() => window.__RESULT);
await browser.close();
if (!res) { console.error('頁面沒有產生結果，錯誤：', errs.join('\n')); process.exit(2); }
console.log('比對項目數：', res.n);
console.log('各組：', JSON.stringify(res.byGroup));
console.log('不一致：', res.bad.length);
res.bad.slice(0, 40).forEach(b => console.log('  MISMATCH', b));
if (errs.length) console.log('頁面錯誤：', errs.slice(0, 5).join(' | '));
process.exit(res.bad.length || errs.length ? 1 : 0);
