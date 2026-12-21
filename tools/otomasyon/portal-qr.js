// Portal ana sayfası (Fatih 22 Aralık): en altta öğrencinin QR'ı, onun altında kamera düğmesi; Katılım sekmesinde kart yok.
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
      S.ogrenciler = [og('o1'), og('o2'), og('o3'), og('o4', 'pasif'), og('o5')]; S.odemeler = []; S.yoklamalar = []; S.tatiller = []; S.ogrenciGecmisi = [];
      const si = (id, gun, kayitlar, ek) => ({ id, ad: 'Sınıf ' + id, gun, saat: '20:00', durum: 'aktif', kayitlar, ...ek });
      S.siniflar = [si('car', 'Çarşamba', [K('o1'), K('o3', true), K('o4')]), si('per', 'Perşembe', [K('o1'), K('o2')]), si('kapali', 'Çarşamba', [K('o1')], { durum: 'pasif' })]; // o5 sınıfsız
      window.__yaz = []; window.__u = []; window.showToast = m => __u.push(m); window.toastGoster = m => __u.push(m); window.alert = m => __u.push(m);
      window.db = { collection: k => ({ add: async x => { __yaz.push(k + ':' + x.sinifId + ':' + x.ogrenciId + ':' + x.tarih); return { id: 'y' }; } }) };
      document.body.classList.add('portal-modu'); document.getElementById('app').style.display = 'none'; document.getElementById('portal-screen').style.display = 'flex';
    });
    for (const [dil, tema] of [['tr', 'varsayilan'], ['tr', 'white'], ['en', 'white'], ['ru', 'varsayilan']]) {
      const s = await p.evaluate(async ([d, t]) => {
        LANG = d; applyLang(); temaUygula(t); PORTAL_OG_ID = 'o1'; portalTab('bilgiler'); await new Promise(r => setTimeout(r, 1300)); const h = [];
        const el = document.getElementById('portal-icerik'), img = el.querySelector('.og-qr-img'), btn = el.querySelector('button[onclick="portalYoklamaAc()"]'), sif = el.querySelector('button[onclick="portalSifreDegistirModal()"]');
        if (!img || !btn || !sif) return ['QR ya da kamera düğmesi yok'];
        const y = e => e.getBoundingClientRect().top; if (!(y(sif) < y(img) && y(img) < y(btn))) h.push('sıra yanlış');
        if (img.getBoundingClientRect().width !== 228) h.push('QR boyu ' + img.getBoundingClientRect().width);
        const src = img.src; renderPortalIcerik(); if (el.querySelector('.og-qr-img').src !== src) h.push('yeniden çizimde QR değişti');
        let k = el; while (k && k.scrollHeight <= k.clientHeight + 1) k = k.parentElement; if (k) k.scrollTop = 1e6; await new Promise(r => setTimeout(r, 200));
        const son = el.querySelector('button[onclick="portalYoklamaAc()"]').getBoundingClientRect(), nav = document.getElementById('portal-nav').getBoundingClientRect(); if (son.bottom > nav.top) h.push('düğme alt menünün arkasında: ' + son.bottom + ' > ' + nav.top);
        el.querySelectorAll('.portal-card,.portal-card div,button').forEach(e => { if (e.getBoundingClientRect().right > 390 || e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow === 'hidden') h.push('taşma'); });
        portalTab('yoklama'); if (el.querySelector('button[onclick="portalYoklamaAc()"]')) h.push('Katılım sekmesinde kart duruyor');
        PORTAL_OG_ID = 'o5'; portalTab('bilgiler'); if (!el.querySelector('.og-qr-img') || el.querySelector('button[onclick="portalYoklamaAc()"]')) h.push('sınıfsız öğrencide QR olmalı, kamera olmamalı');
        return h;
      }, [dil, tema]);
      s.forEach(x => hatalar.push(`  ✗ ${dil}/${tema}: ${x}`));
    }
    const m = await p.evaluate(() => __metin); if (m.length && !(m[0].endsWith('?ogQR=o1') && m.length === 2)) hatalar.push('  ✗ QR içeriği: ' + m.join(' , '));
    const r = await p.evaluate(async () => { LANG = 'tr'; const o = {}; for (const i of ['o1', 'o2', 'o3', 'o4']) { __yaz.length = 0; await ogrenciQRYoklama(i); o[i] = __yaz.slice(); } S.tatiller = [{ id: 't', tarih: '2026-12-23' }]; __yaz.length = 0; await ogrenciQRYoklama('o1'); o.tatil = __yaz.slice(); S.siniflar[1].telafiler = [{ tarih: '2026-12-23' }]; __yaz.length = 0; await ogrenciQRYoklama('o2'); o.telafi = __yaz.slice(); return o; });
    const bek = { o1: ['yoklamalar:car:o1:2026-12-23'], o2: [], o3: [], o4: [], tatil: [], telafi: ['yoklamalar:per:o2:2026-12-23'] }; // o2 yarın dersli, o3 donuk, o4 pasif
    for (const k in bek) if (JSON.stringify(r[k]) !== JSON.stringify(bek[k])) hatalar.push(`  ✗ yönetici okutması ${k}: beklenen ${bek[k]}, gelen ${r[k]}`);
    if (p.hatalar.length) hatalar.push('  ✗ sayfa hatası: ' + p.hatalar[0]);
  } finally { await b.close(); }
  return { hatalar, ozet: 'QR + kamera sırası, yalnız bugünkü sınıf' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html' }).then(r => { console.log(r.hatalar.length ? r.hatalar.join('\n') : 'tamam'); process.exit(r.hatalar.length ? 1 : 0); });
