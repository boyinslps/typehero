/* 離線快取的註冊（batch-2 E）：旗標 CACHE_ON 預設關，關著時完全不註冊 service worker，
   跟沒有這支檔案時一模一樣。老師確認要開、改 config/flags.js 重新發版後才會生效；
   localhost 測試可用 window.__TH_CACHE__ = true 覆寫（flag() 只在 localhost 讀覆寫）。
   快取本體在根目錄 sw.js：快取名帶版本號、index.html 一律先抓新的，
   所以舊快取蓋不掉新版的 importmap 版本戳（細節看 sw.js 檔頭）。 */
import { CACHE_ON, flag } from '../config/flags.js';
import { APP_VERSION } from '../config/version.js';

/* 快取名：一個版本一份，sw.js 啟用時把其他版本的都刪掉 */
export const cacheName = version => 'typehero-' + version;

/* 哪些網址可以「先用快取」：只有帶著目前版本戳 ?v=APP_VERSION 的檔案。
   沒帶戳或帶舊戳的一律先抓新的——這是「舊快取不能蓋掉版本戳」的守門，sw.js 照同一條規則做。 */
export function cacheFirst(url, version) {
  try { return new URL(url).searchParams.get('v') === version; } catch (e) { return false; }
}

export function registerCache() {
  if (!flag('__TH_CACHE__', CACHE_ON)) return;
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  /* sw.js 的網址帶版本號：發新版時瀏覽器才會發現 worker 換了，舊 worker 不會一直留著 */
  navigator.serviceWorker.register('sw.js?v=' + APP_VERSION).catch(e => console.warn('[快取] 註冊失敗，照常用網路版', e));
}
