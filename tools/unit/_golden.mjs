/* 黃金快照小工具（core-*.test.mjs 共用）：把函式的輸出存成 JSON，之後逐項比對。
   為什麼：D 包只搬家不改邏輯，要證明「輸出逐字不變」，最便宜的是先記下現在的輸出。
   更新（刻意改了邏輯才用）：UPDATE_SNAP=1 node --test tools/unit/core-*.test.mjs
   數字的 NaN／Infinity／undefined 用字串標記保留，不會被 JSON 吃成 null。 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const enc = v => {
  const s = JSON.stringify(v, (k, x) => {
    if (typeof x === 'number' && !Number.isFinite(x)) return `__${x}__`;
    if (x === undefined) return '__undefined__';
    if (typeof x === 'function') return '__function__';
    return x;
  });
  return s === undefined ? '__undefined__' : JSON.parse(s);
};

export function goldenSet(name) {
  const file = path.join(HERE, '__snap__', `${name}.json`);
  const update = !!process.env.UPDATE_SNAP;
  const snap = !update && fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  const out = {};
  if (update) process.on('exit', () => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(out, null, 1) + '\n'); });
  return {
    /** 比對（或在 UPDATE_SNAP=1 時記下）一個值；key 在同一個檔內不能重複 */
    check(key, value) {
      const v = enc(value);
      if (update) { assert.ok(!(key in out), `快照鍵重複：${key}`); out[key] = v; return; }
      assert.ok(key in snap, `快照沒有這個鍵：${key}（新增案例後要 UPDATE_SNAP=1）`);
      assert.deepEqual(v, snap[key], key);
    }
  };
}

/** 一份固定的、有內容的存檔（走 normalizeNw 整理過）。各測試檔共用，改它等於改所有快照。 */
export async function sampleNw(patch = {}) {
  const { normalizeNw } = await import('../../core/save/normalize.js');
  const GEAR = [{ id: 'g1', k: 'w_dagger', c: 'gray', p: 0, s: 1, t: 1 }, { id: 'g2', k: 'cloth_hat', c: 'green', p: 2, t: 2 }, { id: 'g3', k: 'coo_hat', c: 'gray', p: 5, t: 3 }];
  return normalizeNw(Object.assign({
    v: 1, savedAt: 5, look: { style: 1, hair: 2, skin: 1 }, starter: 'dagger', hunts: 12, hr: 5, hrExp: 30, stars: 2, coins: 500,
    mats: { coo_feather: 6, shroom_cap: 3, frog_slime: 2, coo_down: 4, wolf_fang: 5 }, items: { potion: 2, renameCard: 1 },
    bp: ['bp_coo_hat', 'bp_flame_dagger', 'bp_cloth_hat'], zone: { grass: 5, forest: 2 }, dex: { coo: 3, frog: 2, shroom: 1, wolf: 1 },
    fastest: { 'grass:3': 120 }, fastMk: { 'coo:3': 118, 'frog:2': 90 }, quest: { done: ['1-0', '1-0a', '1-1', '1-2', '1-3'] }, questV: 1, words: ['novice'],
    tut: { dodge: 1, defend: 1, attack: 1 }, intro: { hub: 1, notice: 1, forge: 1, storage: 1, shop: 1 }, stat: { dodgeOk: 8, defOk: 7, wins: 12, flowWin: 0 },
    gearV: 1, gear: GEAR, eq: { weapon: 'g1', helm: 'g2', armor: null, gloves: null, boots: null }, forge: { made: 2, ups: 2, top: 5, gift: 0 },
    unl: { storage: 2, forge: 2, shop: 2 }, unlV: 1
  }, patch));
}
