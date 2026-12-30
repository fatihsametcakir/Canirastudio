// Hız testi (Fatih 22 Aralık: 'Rusça ve İngilizceye geçince kart açmak çok yavaş'). 210 öğrenci, 10 sınıf; RU/EN'de kart açınca ekranın donma süresi.
// Eski kodda ikinci Ödemeler kartı ≈14.000 ms donuyordu (yazılar tek tek sığdırılıyordu: layout thrashing), yenisinde ≈250 ms. Sınır geniş tutuldu (yavaş GitHub makinesi).
const { chromium } = require('playwright'); const path = require('path');
const KOK = path.resolve(__dirname, '..', '..'), SINIR = 2500;
async function kos({ dosya = 'index.html', diller = ['ru', 'en'] } = {}) {
  const b = await chromium.launch(), hatalar = []; let enCok = 0;
  try {
    for (const dil of diller) {
      const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await ctx.newPage();
      p.on('pageerror', e => hatalar.push('  ✗ sayfa hatası: ' + e.message.slice(0, 150)));
      await p.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : require('./ortak').yaziYolu(r)));
      await p.goto('file://' + path.join(KOK, dosya)); await p.waitForFunction(() => typeof hesaplaKayit === 'function');
      await p.evaluate(d => {
      ['splash', 'login-screen'].forEach(i => { const e = document.getElementById(i); if (e) e.remove ? e.style.display = 'none' : 0; }); document.getElementById('app').style.display = 'block';
      simdikiZaman = () => new Date(2026, 11, 22, 12);
      const G = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma'];
      S.egitmenler = [{ id: 'e1', ad: 'Can Yiğit', tip: 'bas' }, { id: 'e2', ad: 'Yasemin', tip: 'asistan' }];
      S.ogrenciler = []; S.odemeler = []; S.siniflar = []; S.yoklamalar = []; S.tatiller = []; S.ogrenciGecmisi = [];
      for (let i = 0; i < 210; i++) S.ogrenciler.push({ id: 'o' + i, ad: ['Ayşe', 'Mehmet', 'Zeynep', 'Murat'][i % 4] + ' ' + i, soyad: ['Karahasanoğlu', 'Demir', 'Yılmaz'][i % 3], cinsiyet: i % 2 ? 'e' : 'k', tel: '555' + (1000000 + i), durum: i % 5 === 4 ? 'pasif' : 'aktif', _ct: 1.79e12 + i });
      for (let c = 0; c < 10; c++) { const k = []; for (let i = c * 21; i < c * 21 + 21; i++) if (i % 5 !== 4) k.push({ id: 'k' + i, ogrenciId: 'o' + i, tip: i % 9 ? 'paket' : 'tek' }); S.siniflar.push({ id: 's' + c, ad: 'Can & Ira ' + G[c % 5] + ' ' + (c < 5 ? '20:00' : '21:00'), gun: G[c % 5], saat: c < 5 ? '20:00' : '21:00', durum: 'aktif', egitmenId: 'e1', egitmenIds: ['e1'], acilisTarihi: '2026-09-07', donemBaslangic: '2026-09-07', aylikUcret: 2000, tekUcret: 600, kayitlar: k }); }
      S.siniflar.forEach(s => s.kayitlar.forEach((k, j) => { for (let m = 0; m < 3; m++) S.odemeler.push({ id: 'p' + k.id + m, ogrenciId: k.ogrenciId, sinifId: s.id, tutar: 2000, tip: k.tip === 'tek' ? 'tek' : 'paket', tarih: ['2026-10-05', '2026-11-02', j % 3 ? '2026-12-07' : '2026-11-30'][m], olusturma: 1.79e12 + m }); }));
      LANG = d; applyLang(); renderAll();
    }, dil);
      await p.waitForTimeout(3000);
      await p.evaluate(() => { window.__LT = []; new PerformanceObserver(l => l.getEntries().forEach(e => __LT.push(e.duration))).observe({ type: 'longtask' }); });
      for (const [ad, js] of [['Öğrenciler', "goTo('ogrenciler')"], ['öğrenci grubu', 'toggleOgGrupByIdx(1)'], ['Ödemeler', "goTo('odemeler')"], ['ödeme kartı', "toggleOdemeSinif('s1')"], ['ikinci ödeme kartı', "toggleOdemeSinif('s3')"], ['Sınıf detayı', "openSinifDetay('s2')"]]) {
        await p.evaluate(j => { __LT.length = 0; (0, eval)(j); }, js); await p.waitForTimeout(2000);
        const ms = await p.evaluate(() => Math.round(Math.max(0, ...__LT))); enCok = Math.max(enCok, ms);
        if (ms > SINIR) hatalar.push(`  ✗ ${dil} ${ad}: ekran ${ms} ms dondu (sınır ${SINIR})`);
      }
      await ctx.close();
    }
  } finally { await b.close(); }
  return { hatalar, ozet: 'en uzun donma ' + enCok + ' ms' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'index.html' }).then(r => { console.log(r.ozet, r.hatalar.join('\n')); process.exit(r.hatalar.length ? 1 : 0); });
