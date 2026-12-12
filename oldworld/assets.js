/* 外部美術與題庫載入器：讀得到 assets/ 就用外部的，讀不到（例如 file:// 開啟）就用內建的。 */
import { CHANT_TIER_BY_NAME, chantTierOf } from './battle.js';
import { BOSSES } from './bosses.js';
import { PERSONAL_MONSTERS } from './monsters.js';
import { BANK, S } from './state.js';
import { VIEWMODEL, WEAPONS, FX } from './tuning.js';

/* ══════════════════════════════════════════════════════════════
   外部美術素材載入器
   讀得到 assets/ 就用外部的，讀不到就用上面內建的那份。
   （用 file:// 直接開啟網頁時，瀏覽器會擋掉本機 fetch，這時就走內建。）
   ══════════════════════════════════════════════════════════════ */

let ASSET_SOURCE = '內建';


export async function loadAssets() {
  const base = 'assets/';
  const grab = async p => {
    const r = await fetch(base + p, { cache: 'no-cache' });
    if (!r.ok) throw new Error(p + ' → HTTP ' + r.status);
    return r.text();
  };

  let mf;
  try {
    mf = JSON.parse(await grab('manifest.json'));
  } catch (e) {
    console.info('[美術] 沒有讀到 assets/manifest.json，改用內建美術。', e.message || e);
    return;
  }

  try {
    /* 個人小怪：manifest 的鍵是「personal」，資料夾也是 assets/personal/
       （舊版這裡讀錯成 mf.monsters／assets/monsters/，所以外部美術從沒生效過）。
       依順序覆蓋 PERSONAL_MONSTERS，內部的 key 不會被換掉——
       怪物區域（ZONES）認的是 key，教師改名字不會連帶把區域配對弄壞。
       hp 這個欄位在新版已經不影響血量計算（血量是算出來的，見 monsterHp()），
       留著只是給還沒更新習慣的教師參考。 */
    if (Array.isArray(mf.personal) && mf.personal.length) {
      await Promise.all(mf.personal.map(async (m, i) => {
        if (!PERSONAL_MONSTERS[i]) return;
        const art = '\n' + await grab('personal/' + m.file) + '\n';
        Object.assign(PERSONAL_MONSTERS[i], {
          name:  m.name  || PERSONAL_MONSTERS[i].name,
          hp:    Number(m.hp) || PERSONAL_MONSTERS[i].hp,
          color: m.color || PERSONAL_MONSTERS[i].color,
          tag:   m.tag   || PERSONAL_MONSTERS[i].tag,
          art
        });
      }));
    }

    /* 大 BOSS：一樣依順序覆蓋，這裡的 hp 仍然有效
       （會再依老師設定的場次長度縮放，見 makeBossRun()）。 */
    if (Array.isArray(mf.bosses) && mf.bosses.length) {
      await Promise.all(mf.bosses.map(async (m, i) => {
        if (!BOSSES[i]) return;
        const art = '\n' + await grab('bosses/' + m.file) + '\n';
        Object.assign(BOSSES[i], {
          name:  m.name  || BOSSES[i].name,
          hp:    Number(m.hp) || BOSSES[i].hp,
          color: m.color || BOSSES[i].color,
          tag:   m.tag   || BOSSES[i].tag,
          art
        });
      }));
    }

    /* 武器第一人稱模型 */
    if (mf.weapons) {
      await Promise.all(Object.entries(mf.weapons).map(async ([k, w]) => {
        if (!VIEWMODEL[k] && !WEAPONS[k]) return;
        VIEWMODEL[k] = '\n' + await grab('weapons/' + w.file) + '\n';
        if (w.name && WEAPONS[k]) WEAPONS[k].name = w.name;
      }));
    }

    /* 攻擊特效：每把武器一組陣列 */
    if (mf.fx) {
      await Promise.all(Object.entries(mf.fx).map(async ([k, files]) => {
        if (!Array.isArray(files) || !files.length) return;
        FX[k] = await Promise.all(files.map(async f => '\n' + await grab('fx/' + f) + '\n'));
      }));
    }

    ASSET_SOURCE = 'assets 資料夾';
    console.info('[美術] 已套用 assets/ 的外部素材');
  } catch (e) {
    // 抓到一半失敗：保留已經換掉的部分，其餘維持內建，不讓遊戲整個壞掉
    console.warn('[美術] assets/ 讀取中斷，部分沿用內建美術。', e.message || e);
    ASSET_SOURCE = 'assets 資料夾（部分）';
  }
}

/* ── 題庫：assets/banks/*.json ─────────────────────────
   三把武器的題庫完全獨立（法杖出標點、弓箭出難字、匕首出短詞），
   所以是九個檔案分開放。讀不到或格式錯就用內建的那一池。 */
export async function loadBanks() {
  const base = 'assets/banks/';
  let idx;
  try {
    const r = await fetch(base + 'index.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    idx = await r.json();
  } catch (e) {
    console.info('[題庫] 沒有讀到 assets/banks/index.json，改用內建題庫。', e.message || e);
    return;
  }

  const pools = (idx && idx['池']) || {};
  let okCount = 0, bad = [];
  await Promise.all(Object.entries(pools).map(async ([key, file]) => {
    if (!BANK[key]) return;                       // 不認得的池名就略過
    try {
      const r = await fetch(base + file, { cache: 'no-cache' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const body = await r.json();
      const raw = body['題目'] || body.items || [];
      const good = [];
      raw.forEach((q, i) => {
        const t = (q.t || '').trim();
        const z = (q.z || '').trim();
        if (!t || !z) { bad.push(`${file} 第${i + 1}題缺 t 或 z`); return; }
        // 最容易出錯的地方：注音數量要跟字數一樣
        if (key === 'nw_english' ? !/^[a-z]+( [a-z]+)*$/.test(t) : [...t].length !== z.split(/\s+/).length) {   // 英文題的 z 是中文意思、不是注音，改查「只有小寫字母與空白」
          bad.push(key === 'nw_english' ? `${file} 第${i + 1}題「${t}」只能用小寫英文字母與空白` : `${file} 第${i + 1}題「${t}」字數 ${[...t].length} ≠ 注音數 ${z.split(/\s+/).length}`);
          return;
        }
        // 法杖詠唱題要標「階」（精良／史詩／傳奇），決定這一題出現在哪個品質。
        // 沒標或標錯就依標點與長度自己判斷，老師只加題目不填階也不會壞。
        const item = { t, z };
        if (key === 'special_staff') {
          const named = CHANT_TIER_BY_NAME[(q['階'] || q.tier || '').trim()];
          if (q['階'] && !named) bad.push(`${file} 第${i + 1}題的「階」是「${q['階']}」，只能填 精良／史詩／傳奇，已改成自動判斷`);
          item.tier = named || chantTierOf(t);
        }
        if (key === 'nw_idiom' || key === 'nw_punct' || key === 'nw_english') item.tier = { 低: 0, 中: 1, 高: 2 }[(q['階'] || '').trim()] || 0; good.push(item);   // 成語、標點、英文池的階（core/combat/idiom.js、punct.js、english.js）
      });
      if (good.length) { BANK[key] = good; okCount++; }
      else bad.push(`${file} 沒有任何有效題目，這一池沿用內建`);
    } catch (e) {
      bad.push(`${file} 讀取失敗：${e.message || e}`);
    }
  }));

  if (bad.length) console.warn('[題庫] 有問題的題目（已跳過）：\n  ' + bad.join('\n  '));
  if (okCount) { S.BANK_SOURCE = 'assets/banks'; console.info(`[題庫] 已套用外部題庫，共 ${okCount} 池`); }
}
