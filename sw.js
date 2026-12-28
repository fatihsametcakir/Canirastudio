const CACHE = 'dans-studio-v760';
const PARCA = 'dans-parca'; // bölünmüş sayfanın dosyaları (canli-parca/, test-parca/): adı içeriğine bağlı, içeriği hiç değişmez; sürümler arasında kalır
const URLS = ['./index.html', './manifest.json'];
const PARCA_RE = /\/(canli|test)-parca\/[^/]+\.(js|css)$/;
const parcalar = t => [...t.matchAll(/(?:src|href)="((?:canli|test)-parca\/[^"]+)"/g)].map(m => new URL(m[1], self.registration.scope).href);
const saglam = r => r && r.ok && /javascript|css/.test(r.headers.get('Content-Type') || '');

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE); await c.addAll(URLS.map(u => new Request(u, {cache: 'reload'}))); // 'reload': tarayıcının ≈10 dk'lık eski kopyası saklanmasın
    // Sayfanın dosyalarını da sakla (çevrimdışı açılsın). Biri inmezse kurulum yine biter.
    const p = await caches.open(PARCA), l = parcalar(await (await c.match('./index.html')).text());
    const isci = async () => { for (let u; (u = l.pop());) try { if (!(await p.match(u))) { const r = await fetch(u); if (saglam(r)) await p.put(u, r); } } catch (_) {} };
    await Promise.all([1, 2, 3, 4, 5, 6].map(isci));
  })());
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE && k !== PARCA) await caches.delete(k);
    // Artık hiçbir saklı sayfanın kullanmadığı eski dosyaları temizle
    const c = await caches.open(CACHE), p = await caches.open(PARCA), kalsin = new Set();
    for (const q of await c.keys()) { const r = await c.match(q); if (/html/.test(r.headers.get('Content-Type') || '')) parcalar(await r.text()).forEach(u => kalsin.add(u)); }
    for (const q of await p.keys()) if (!kalsin.has(q.url)) await p.delete(q);
  })());
  self.clients.claim();
});

// Önce internetten dene (her zaman en güncel içerik) — internet yoksa önbellekten göster
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // Başka kaynaklara (yazı tipleri, 3B taç kütüphanesi, Firebase) karışma: tarayıcı kendi önbelleğini kullansın.
  // (Önceden bunlar da 'no-store' ile her açılışta yeniden iniyordu: yazı tipi geç gelip 'Management' yazısı genişten daralıyor, taçlar açılış bitince geliyordu.)
  const u = new URL(e.request.url);
  if (u.origin !== self.location.origin) return;
  // Bölünmüş dosyalar: önce önbellek (cache-first), yoksa internet. Adı içeriğe bağlı olduğundan eskimez; her açılışta yeniden inmez.
  if (PARCA_RE.test(u.pathname)) {
    e.respondWith((async () => {
      const p = await caches.open(PARCA).catch(() => null), v = p && await p.match(u.href).catch(() => null);
      if (v) return v;
      const r = await fetch(e.request);
      if (p && saglam(r)) p.put(u.href, r.clone()).catch(() => {});
      return r;
    })());
    return;
  }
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
