// Portal ana sayfası (Fatih 22 Aralık): Kayıtlı Sınıflar'ın hemen altında tek kart, kamera düğmesi + altında öğrencinin QR'ı; Katılım sekmesinde kart yok.
// Yönetici öğrenci QR'ını okutunca yoklama yalnızca bugün dersi olan sınıfa yazılır. (QR kütüphanesi ağdan geldiği için burada yerine sahte çizici konur.)
const { tarayici, sayfaAc, bugunKur } = require('./ortak');
async function kos({ dosya = 'test.html' } = {}) {
  const b = await tarayici(); const hatalar = [];
  try {
    const p = await sayfaAc(b, dosya); await bugunKur(p, '2026-12-23'); // Çarşamba
    await p.evaluate(() => {
      window.__metin = []; if (typeof QRCode === 'undefined') { window.QRCode = function (d, o) { __metin.push(o.text); const c = document.createElement('canvas'); c.width = c.height = 60; c.getContext('2d').fillRect(0, 0, 30, 30); d.appendChild(c); }; QRCode.CorrectLevel = { M: 0 }; }
      const K = (o, d) => ({ id: 'k' + o, ogrenciId: o, tip: 'paket', donduruldu: d });
      const og = (id, durum = 'aktif') => ({ id, ad: 'Ad ' + id, soyad: 'T', tel: '5551112233', durum });
      S.ogrenciler = [og('o1'), og('o2'), og('o3'), og('o4', 'pasif'), og('o5')]; S.ogrenciler[0].not = 'Deneme notu'; S.odemeler = []; S.yoklamalar = []; S.tatiller = []; S.ogrenciGecmisi = [];
      const si = (id, gun, kayitlar, ek) => ({ id, ad: 'Sınıf ' + id, gun, saat: '20:00', durum: 'aktif', kayitlar, ...ek });
      S.siniflar = [si('car', 'Çarşamba', [K('o1'), K('o3', true), K('o4')]), si('per', 'Perşembe', [K('o1'), K('o2')]), si('kapali', 'Çarşamba', [K('o1')], { durum: 'pasif' })]; // o5 sınıfsız
      window.__yaz = []; window.__u = []; window.showToast = m => __u.push(m); window.toastGoster = m => __u.push(m); window.alert = m => __u.push(m);
      window.db = { collection: k => ({ add: async x => { __yaz.push(k + ':' + x.sinifId + ':' + x.ogrenciId + ':' + x.tarih); return { id: 'y' }; } }) };
      document.body.classList.add('portal-modu'); document.getElementById('app').style.display = 'none'; document.getElementById('portal-screen').style.display = 'flex';
    });
    for (const [dil, tema] of [['tr', 'varsayilan'], ['tr', 'white'], ['en', 'white'], ['ru', 'varsayilan']]) {
      const s = await p.evaluate(async ([d, t]) => {
        LANG = d; applyLang(); temaUygula(t); PORTAL_OG_ID = 'o1'; portalTab('bilgiler'); await new Promise(r => setTimeout(r, 1300)); const h = [];
        const el = document.getElementById('portal-icerik'), img = el.querySelector('.og-qr-img'), btn = el.querySelector('button[onclick="portalYoklamaAc()"]'), sif = document.querySelector('#portal-hos-geldin button[onclick="portalSifreDegistirModal()"]');
        if (!img || !btn || !sif) return ['QR ya da kamera düğmesi yok'];
        const y = e => e.getBoundingClientRect().top; if (!(y(sif) < y(btn) && y(btn) < y(img))) h.push('sıra yanlış'); const KK = [...el.querySelectorAll('.portal-card')]; if (KK.length !== 3 || !KK[0].textContent.includes('Sınıf car') || !KK[1].contains(img) || !KK[1].contains(btn) || !KK[2].textContent.includes('Deneme notu')) h.push('kart düzeni yanlış: ' + KK.length);
        if (el.querySelector('button[onclick="portalSifreDegistirModal()"]')) h.push('Şifre düğmesi sayfada da duruyor');
        for (const [ad, en] of [['Ali', 1], ['Murat Erkan', 1], ['Murat Erkan Karahasanoğlu', 2]]) { // kısa ad tam boy, uzun ad küçülür; tek satır, düğmeye binmez (Fatih 22 Aralık 09:14)
          const o = S.ogrenciler[0], y0 = o.ad; o.ad = ad; o.soyad = ''; portalAc(); await new Promise(r => setTimeout(r, 300)); const A = document.getElementById('portal-ad'), rr = document.createRange(); rr.selectNodeContents(A); const m = rr.getBoundingClientRect(), b = sif.getBoundingClientRect(), f = parseFloat(getComputedStyle(A).fontSize);
          if (m.right > b.left - 4 || b.right > 390 - 12 || b.height !== 32 || m.height > f * 1.45 * en || f < 14 || (ad === 'Ali' && LANG !== 'ru' && f !== 21)) h.push('selamlama/şifre düğmesi: ' + ad + ' ' + [f, m.right, b.left, b.right, b.height, m.height].join(' ')); o.ad = y0; }
        portalAc(); await new Promise(r => setTimeout(r, 300));
        if (el.querySelector('.og-qr-img').getBoundingClientRect().width !== 228) h.push('QR boyu ' + img.getBoundingClientRect().width);
        const src = img.src; renderPortalIcerik(); if (el.querySelector('.og-qr-img').src !== src) h.push('yeniden çizimde QR değişti');
        let k = el; while (k && k.scrollHeight <= k.clientHeight + 1) k = k.parentElement; if (k) k.scrollTop = 1e6; await new Promise(r => setTimeout(r, 200));
        const son = el.lastElementChild.getBoundingClientRect(), nav = document.getElementById('portal-nav').getBoundingClientRect(); if (son.bottom > nav.top) h.push('kart alt menünün arkasında: ' + son.bottom + ' > ' + nav.top);
        el.querySelectorAll('.portal-card,.portal-card div,button').forEach(e => { if (e.getBoundingClientRect().right > 390 || e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow === 'hidden') h.push('taşma'); });
        portalTab('yoklama'); if (el.querySelector('button[onclick="portalYoklamaAc()"]')) h.push('Katılım sekmesinde kart duruyor');
        PORTAL_OG_ID = 'o5'; portalTab('bilgiler'); if (!el.querySelector('.og-qr-img') || el.querySelector('button[onclick="portalYoklamaAc()"]')) h.push('sınıfsız öğrencide QR olmalı, kamera olmamalı');
        return h;
      }, [dil, tema]);
      s.forEach(x => hatalar.push(`  ✗ ${dil}/${tema}: ${x}`));
    }
    // Üst bölüm (Fatih 22 Aralık 01:57): ad kartı yok, selamlamanın altında sınıf değil telefon (yoksa boş)
    const u = await p.evaluate(() => {
      const h = [], alt = () => document.getElementById('portal-siniflar').textContent, ic = document.getElementById('portal-icerik');
      for (const ac of ['portalAc', 'demoOgrenciSec']) { if (typeof window[ac] !== 'function') continue; PORTAL_OG_ID = 'o1'; ac === 'portalAc' ? portalAc() : demoOgrenciSec('o1'); if (alt() !== '5551112233') h.push(ac + ' alt satır: ' + alt()); if (ic.textContent.includes('Ad o1')) h.push('ad kartı duruyor'); if (ic.textContent.includes(t('iletisim')) || ic.textContent.includes('5551112233')) h.push('İletişim kartı duruyor'); if (!ic.textContent.includes('Sınıf car')) h.push('Kayıtlı Sınıflar kayboldu'); }
      const o = S.ogrenciler.find(x => x.id === 'o1'), y = o.tel; o.tel = ''; PORTAL_OG_ID = 'o1'; portalAc(); if (alt() !== '') h.push('telefonsuz satır: ' + alt()); o.tel = y; return h;
    });
    u.forEach(x => hatalar.push('  ✗ üst bölüm: ' + x));
    if (process.env.GORUNTU) for (const [d, t] of [['tr', 'varsayilan'], ['ru', 'white'], ['en', 'varsayilan']]) { await p.evaluate(([d, t]) => { LANG = d; applyLang(); temaUygula(t); PORTAL_OG_ID = 'o1'; portalAc(); document.querySelectorAll('#portal-screen,#portal-screen *').forEach(e => { if (e.scrollTop) e.scrollTop = 0; }); }, [d, t]); await p.waitForTimeout(1500); await p.screenshot({ path: `${process.env.GORUNTU}/p-${d}.png` }); }
    const m = await p.evaluate(() => __metin); if (m.length && !(m[0].endsWith('?ogQR=o1') && m.length === 2)) hatalar.push('  ✗ QR içeriği: ' + m.join(' , '));
    const r = await p.evaluate(async () => { LANG = 'tr'; const o = {}; for (const i of ['o1', 'o2', 'o3', 'o4']) { __yaz.length = 0; await ogrenciQRYoklama(i); o[i] = __yaz.slice(); } S.tatiller = [{ id: 't', tarih: '2026-12-23' }]; __yaz.length = 0; await ogrenciQRYoklama('o1'); o.tatil = __yaz.slice(); S.siniflar[1].telafiler = [{ tarih: '2026-12-23' }]; __yaz.length = 0; await ogrenciQRYoklama('o2'); o.telafi = __yaz.slice(); return o; });
    const bek = { o1: ['yoklamalar:car:o1:2026-12-23'], o2: [], o3: [], o4: [], tatil: [], telafi: ['yoklamalar:per:o2:2026-12-23'] }; // o2 yarın dersli, o3 donuk, o4 pasif
    for (const k in bek) if (JSON.stringify(r[k]) !== JSON.stringify(bek[k])) hatalar.push(`  ✗ yönetici okutması ${k}: beklenen ${bek[k]}, gelen ${r[k]}`);
    // Aynı gün iki ders: okutunca pencere, yalnız seçilene yazılır (Fatih 22 Aralık 01:54)
    for (const [dil, tema] of [['tr', 'varsayilan'], ['ru', 'white'], ['en', 'varsayilan']]) {
      const h = await p.evaluate(async ([d, t]) => {
        const h = [], bekle = ms => new Promise(r => setTimeout(r, ms)), M = document.getElementById('m-ders-sec');
        LANG = d; applyLang(); temaUygula(t); document.body.classList.remove('portal-modu'); document.getElementById('portal-screen').style.display = 'none'; document.getElementById('app').style.display = 'block';
        S.tatiller = []; S.yoklamalar = []; __yaz.length = 0;
        const si = (id, saat, ek) => ({ id, ad: 'Can & Ira Uzun İsimli Çarşamba ' + saat, gun: 'Çarşamba', saat, durum: 'aktif', kayitlar: [{ id: 'k', ogrenciId: 'o1', tip: 'paket' }], ...ek });
        S.siniflar = [si('b', '20:00'), si('a', '19:00'), { ...si('p', '21:00'), gun: 'Perşembe' }];
        const _s = window.simdikiZaman; const saatKur = (x, y) => { window.simdikiZaman = () => new Date(2026, 11, 23, x, y); };
        const sec = () => [...M.querySelectorAll('.dsc-satir')].map(e => (e.disabled ? 'A' : e.classList.contains('sec') ? '1' : '0')).join('');
        const bek = (ad, g, b) => { if (JSON.stringify(g) !== JSON.stringify(b)) h.push(ad + ': beklenen ' + JSON.stringify(b) + ', gelen ' + JSON.stringify(g)); };
        try {
          saatKur(19, 5); await ogrenciQRYoklama('o1'); await bekle(700);
          bek('pencere açık', M.classList.contains('open'), true); bek('seçmeden yazılmaz', __yaz.slice(), []); bek('19:05 seçimi (saat sırası)', sec(), '10');
          const sh = M.querySelector('.sheet').getBoundingClientRect(); M.querySelectorAll('.dsc-satir>*,#ders-sec-kaydet,#ders-sec-baslik').forEach(e => { const r = e.getBoundingClientRect(); if (r.right > sh.right || r.left < sh.left) h.push('taşma ' + e.className); });
          M.querySelector('[data-i="0"]').click(); bek('seçim yokken Kaydet kapalı', document.getElementById('ders-sec-kaydet').disabled, true);
          M.querySelector('[data-i="0"]').click(); dersSecKaydet(); await dersSecKaydet(); await bekle(900);
          bek('yalnız seçilen, bir kez', __yaz.slice(), ['yoklamalar:a:o1:2026-12-23']); bek('pencere kapandı', M.classList.contains('open'), false);
          __yaz.length = 0; await ogrenciQRYoklama('o1'); await bekle(500); bek('yakın ders alınmışsa seçim boş', sec(), 'A0'); closeModal('m-ders-sec'); await bekle(500); bek('kapatınca yazılmaz', __yaz.slice(), []);
          saatKur(19, 55); await ogrenciQRYoklama('o1'); await bekle(300); bek('19:55 seçimi', sec(), 'A1'); await dersSecKaydet(); await bekle(900); bek('ikinci ders', __yaz.slice(), ['yoklamalar:b:o1:2026-12-23']);
          __yaz.length = 0; await ogrenciQRYoklama('o1'); bek('hepsi alınmış: pencere yok, yazma yok', [M.classList.contains('open'), __yaz.length], [false, 0]);
          S.yoklamalar = []; await ogrenciQRYoklama('o1'); await bekle(300); M.querySelector('[data-i="0"]').click(); await dersSecKaydet(); await bekle(900); bek('ikisi birden', __yaz.slice().sort(), ['yoklamalar:a:o1:2026-12-23', 'yoklamalar:b:o1:2026-12-23']);
        } finally { window.simdikiZaman = _s; }
        return h;
      }, [dil, tema]);
      h.forEach(x => hatalar.push(`  ✗ iki ders ${dil}: ${x}`));
      if (process.env.GORUNTU) { await p.evaluate(async () => { S.yoklamalar = [{ id: 'x', sinifId: 'a', ogrenciId: 'o1', tarih: '2026-12-23' }]; S.siniflar.push({ ...S.siniflar[0], id: 'c', ad: 'Ira Ladies', saat: '21:00' }); await ogrenciQRYoklama('o1'); if (!DERS_SEC.sec.size) dersSecDegis(1); }); await p.waitForTimeout(900); await p.screenshot({ path: `${process.env.GORUNTU}/${dil}.png` }); await p.evaluate(() => closeModal('m-ders-sec')); await p.waitForTimeout(500); }
    }
    if (p.hatalar.length) hatalar.push('  ✗ sayfa hatası: ' + p.hatalar[0]);
  } finally { await b.close(); }
  return { hatalar, ozet: 'QR + kamera sırası, yalnız bugünkü sınıf, iki derste seçim' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html' }).then(r => { console.log(r.hatalar.length ? r.hatalar.join('\n') : 'tamam'); process.exit(r.hatalar.length ? 1 : 0); });
