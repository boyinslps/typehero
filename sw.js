/* 離線快取 worker（batch-2 E）。旗標 CACHE_ON 預設關，沒開時這支檔案永遠不會被註冊（svc/cache.js）。
   規則只有三條，目的是「第二次開比較快，但永遠不會玩到舊版」：
   1. index.html（與所有頁面導航）一律先抓新的，抓不到才用快取——新版的 importmap 版本戳不會被舊快取蓋掉。
   2. 帶著目前版本戳 ?v=版本 的 js／css 先用快取（同版本內容不會變，發版就換戳）。
   3. 其他同站檔案（題庫 JSON、manifest…）先抓新的，抓不到才用快取。
   跨站請求（Firebase、CDN）完全不碰。快取名帶版本，啟用時刪掉其他版本的快取。 */
const VERSION = new URL(self.location.href).searchParams.get('v') || 'dev';
const CACHE = 'typehero-' + VERSION;

self.addEventListener('install', e => { e.waitUntil(self.skipWaiting()); });
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const name of await caches.keys()) if (name.startsWith('typehero-') && name !== CACHE) await caches.delete(name);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  const stamped = url.searchParams.get('v') === VERSION;   // 與 svc/cache.js 的 cacheFirst 同一條規則
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (stamped) {
      const hit = await cache.match(e.request);
      if (hit) return hit;
    }
    try {
      const fresh = await fetch(e.request);
      if (fresh.ok) cache.put(e.request, fresh.clone());
      return fresh;
    } catch (err) {
      const hit = await cache.match(e.request);
      if (hit) return hit;
      throw err;
    }
  })());
});
