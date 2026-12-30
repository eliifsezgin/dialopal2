// DialoPal servis çalışanı: statik dosyaları önbellekten, sayfaları ağdan sunar.
// Sayfalar kişisel veri içerdiği için ÖNBELLEĞE ALINMAZ; ağ yoksa çevrimdışı sayfası gösterilir.
const CACHE = 'dialopal-v4';
const STATIC = ['offline.html', 'assets/style.css', 'assets/app.js', 'assets/speech.js', 'assets/icon.svg'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(STATIC)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;

  // Sayfa gezintisi: her zaman ağ; başarısızsa çevrimdışı sayfası
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(() => caches.match('offline.html')));
    return;
  }

  // assets/: önce ağ (güncel sürüm), ağ yoksa önbellek
  if (new URL(req.url).pathname.includes('/assets/')) {
    e.respondWith(
      fetch(req).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      }).catch(() => caches.match(req, { ignoreSearch: true }))
    );
  }
});
