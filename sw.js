const CACHE = 'dans-studio-v698';
const URLS = ['./index.html', './manifest.json'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(URLS)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Önce internetten dene (her zaman en güncel içerik) — internet yoksa önbellekten göster
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // Başka kaynaklara (yazı tipleri, 3B taç kütüphanesi, Firebase) karışma: tarayıcı kendi önbelleğini kullansın.
  // (Önceden bunlar da 'no-store' ile her açılışta yeniden iniyordu: yazı tipi geç gelip 'Management' yazısı genişten daralıyor, taçlar açılış bitince geliyordu.)
  if (new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(e.request, {cache: 'no-store'}).then(res => {
      const clone = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, clone));
      return res;
    }).catch(() =>
      caches.match(e.request, {ignoreSearch: true})
        .then(r => r || (e.request.mode === 'navigate' ? caches.match('./index.html') : null))
        .then(r => r || new Response('Bağlantı yok. İnternete bağlanıp sayfayı yenileyin.', {status: 503, headers: {'Content-Type': 'text/plain; charset=utf-8'}}))
    )
  );
});
