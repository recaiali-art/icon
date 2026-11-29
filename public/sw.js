// İCON service worker: uygulamayı internetsiz de açılabilsin diye önbelleğe alır.
// Her derlemede sw.js?v=<derleme> adresiyle yeniden kaydedilir; eski önbellek silinir.
const VERSION = new URL(self.location.href).searchParams.get('v') || 'dev';
const CACHE = `icon-${VERSION}`;
const FONTS = 'icon-fonts';

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      // precache.json derleme sırasında üretilir: tüm JS, CSS, yazı tipi ve resim dosyaları.
      let files = [];
      try {
        files = await (await fetch('precache.json', { cache: 'no-store' })).json();
      } catch {
        /* geliştirme sunucusunda yoktur */
      }
      const own = ['./', 'index.html', 'manifest.webmanifest', 'favicon.svg', 'favicon.ico', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png'];
      await cache.addAll([...own, ...files]);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key !== CACHE && key !== FONTS) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Google yazı tipleri (arayüz yazısı): önbellekten ver, yoksa indirip sakla.
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      caches.open(FONTS).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok || res.type === 'opaque') cache.put(req, res.clone());
        return res;
      }),
    );
    return;
  }

  // Yalnızca bu sitenin dosyaları; YZ sağlayıcılarına giden istekler hiç dokunulmadan geçer.
  if (url.origin !== self.location.origin) return;

  // Sayfa: önce internet, yoksa önbellekteki sürüm.
  if (req.mode === 'navigate') {
    event.respondWith(
      // no-cache: tarayıcının HTTP önbelleğindeki eski sayfa yerine sunucuya sorar (yeni sürüm hemen gelsin).
      fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).catch(async () => (await caches.match('index.html', { ignoreSearch: true })) || Response.error()),
    );
    return;
  }

  // Diğer dosyalar: önce önbellek, yoksa internetten alıp sakla.
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) cache.put(req, res.clone());
      return res;
    }),
  );
});
