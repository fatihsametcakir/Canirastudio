// Veri Kontrolü → 'Yeni ödemeyle geri gelen manuel dersler' raporu: doğru öğrencileri, doğru rakamla listeler; hiçbir kaydı değiştirmez (Fatih 23 Aralık).
const { chromium } = require('playwright'); const path = require('path');
async function kos({ dosya = 'test.html' } = {}) {
  const b = await chromium.launch(), hatalar = [];
  try {
    const p = await (await b.newContext({ viewport: { width: 360, height: 780 } })).newPage();
    p.on('pageerror', e => hatalar.push('  ✗ sayfa hatası: ' + e.message.slice(0, 150)));
    await p.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
    await p.goto('file://' + path.resolve(__dirname, '../..', dosya)); await p.waitForFunction(() => typeof veriKontrolHesapla === 'function' && document.readyState === 'complete');
    const o = await p.evaluate(() => {
      simdikiZaman = () => new Date(2026, 11, 23, 12); S.tatiller = []; S.ozelSeanslar = []; S.ozelPaketler = []; S.egitmenler = [];
      const ids = ['nihal', 'devam', 'tek', 'sonra', 'bir', 'tekders', 'duzelmis', 'fazla', 'hepsi'];
      S.ogrenciler = ids.map(i => ({ id: i, ad: i, soyad: '', durum: 'aktif' }));
      S.siniflar = [{ id: 's', ad: 'Çarşamba', gun: 'Çarşamba', saat: '20:00', durum: 'aktif', donemBaslangic: '2026-01-07', kayitlar: ids.map(i => ({ id: 'k' + i, ogrenciId: i, tip: 'paket', manuelHak: { bir: 1, duzelmis: 1, fazla: 0, hepsi: 3 }[i] ?? 5, manuelGecmis: ['duzelmis', 'fazla', 'hepsi'].includes(i) ? [{ tur: 'ekle', adet: 5, tarih: '2026-10-28', zaman: 1 }, { tur: 'cikar', adet: { duzelmis: -4, fazla: -5, hepsi: -2 }[i], tarih: '2026-12-23', zaman: 2 }] : [] })) }];
      const e = (og, t, x) => ({ id: og + t, ogrenciId: og, sinifId: 's', odTip: 'aylik', tutar: 1, tarih: t, ...x }), es = { aylar: ['2026-11'] }, uc = { aylar: ['2027-01', '2027-02', '2027-03'] };
      S.odemeler = []; for (const x of ['nihal', 'sonra', 'bir', 'duzelmis', 'fazla', 'hepsi']) S.odemeler.push(e(x, '2026-10-21', es), e(x, '2026-12-10', uc));
      S.odemeler.push(e('devam', '2026-10-21', es), e('devam', '2026-12-10', { ...uc, zincirDevam: true }), e('tek', '2026-10-21', es), e('tekders', '2026-11-11', { odTip: 'tekders' }), e('tekders', '2026-12-10', uc));
      S.ogrenciGecmisi = []; const g = (og, t, n) => { for (let i = 0; i < n; i++) S.ogrenciGecmisi.push({ ogrenciId: og, sinifId: 's', olay: 'hak_degisti', ozet: '+1 ders hakkı (manuel)', tarih: t, olusturma: +new Date(t) + i, kullanici: 'a@b.c' }); };
      g('nihal', '2026-10-28', 5); g('sonra', '2026-12-15', 5); g('bir', '2026-12-09', 1);
      const once = JSON.stringify([S.siniflar, S.odemeler]); const r = veriKontrolHesapla().manuelGeri.map(x => x.ad + ':' + x.fark + ':' + x.not.split('\n').slice(0, 2).join('|'));
      const ayni = once === JSON.stringify([S.siniflar, S.odemeler]); veriKontrolAc();
      return { r, ayni, tasma: [...document.querySelectorAll('#veri-kontrol div')].filter(x => x.clientWidth && x.scrollWidth > x.clientWidth + 1).length };
    });
    // Kuraldan elle: paket 11 Kasım'da biter; 18, 25 Kasım, 2, 9 Aralık manuelle geçer → 16 yerine 11 paket + 1 manuel = 12
    // Elle düşülenler: 4 düşülmüş → listede yok; 5 düşülmüş → 1 eksik; 2 düşülmüş → 2 fazla
    const bek = ['fazla:-1:Şu an: 11|Olması gereken: 12 (11 paket + 1 manuel)', 'nihal:4:Şu an: 16 (11 paket + 5 manuel)|Olması gereken: 12 (11 paket + 1 manuel)', 'hepsi:2:Şu an: 14 (11 paket + 3 manuel)|Olması gereken: 12 (11 paket + 1 manuel)', 'bir:1:Şu an: 12 (11 paket + 1 manuel)|Olması gereken: 11'];
    if (JSON.stringify(o.r) !== JSON.stringify(bek)) hatalar.push('  ✗ rapor: ' + JSON.stringify(o.r));
    if (!o.ayni) hatalar.push('  ✗ rapor kayıtları değiştirdi'); if (o.tasma) hatalar.push('  ✗ taşma: ' + o.tasma);
  } finally { await b.close(); }
  return { hatalar, ozet: '9 öğrenci tipi' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html' }).then(r => { console.log(r.ozet + '\n' + r.hatalar.join('\n')); process.exit(r.hatalar.length ? 1 : 0); });
