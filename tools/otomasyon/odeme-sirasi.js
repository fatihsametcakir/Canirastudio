// Giriş zamanı kayıtlı olmayan eski ödeme varken de liste en yeni girilenden eskiye sıralanır; zamanı olmayan en sonda (30 Aralık, tür denetimi buldu)
const { tarayici, sayfaAc, bugunKur } = require('./ortak');
async function kos({ dosya = 'test.html' } = {}) {
  const b = await tarayici(), H = []; let n = 0; const esit = (ad, v, bek) => { n++; if (JSON.stringify(v) !== JSON.stringify(bek)) H.push(`  ✗ ${ad}: ${JSON.stringify(v)} (beklenen ${JSON.stringify(bek)})`); };
  try { const p = await sayfaAc(b, dosya, { genislik: 360, yukseklik: 780 }); await bugunKur(p, '2026-12-28');
    const r = await p.evaluate(async () => {
      _poll = () => { }; S.egitmenler = [{ id: 'e', ad: 'Can', basEgitmen: true }];
      S.siniflar = [{ id: 's', ad: 'Salı 20:00', gun: 'Salı', saat: '20:00', durum: 'aktif', egitmenId: 'e', paket: 2000, donemBaslangic: '2026-06-02', acilisTarihi: '2026-06-02', kayitlar: [{ id: 'k', ogrenciId: 'a', tip: 'paket' }] }];
      S.ogrenciler = [{ id: 'a', ad: 'Ada', soyad: '', durum: 'aktif' }];
      // tutar = beklenen sıra; ikisinin giriş zamanı yok
      const od = (tutar, tarih, olusturma) => ({ id: 'o' + tutar, ogrenciId: 'a', sinifId: 's', tutar, tarih, odTip: 'aylik', aylar: [], ...(olusturma ? { olusturma } : {}) });
      const L = [od(3111, '2026-08-04', 100), od(5111, '2026-06-02'), od(1111, '2026-11-03', 300), od(4111, '2026-07-07', 50), od(2111, '2026-09-08', 200)];
      const bek = ms => new Promise(z => setTimeout(z, ms)), oku = kok => [...new Set((document.querySelector(kok).textContent.match(/[1-5]\.111/g) || []))];
      const sonuc = [];
      for (const liste of [L, [...L].reverse()]) { S.odemeler = liste;
        openOdemeDetay('a', 's'); await bek(300); sonuc.push(oku('#m-odeme-detay')); closeModal('m-odeme-detay');
        openOgDetay('a'); ogDetayTab('odemeler'); await bek(300); [...document.querySelectorAll('#m-og-detay button')].filter(x => /Daha Fazla/.test(x.textContent)).forEach(x => x.click()); await bek(300); sonuc.push(oku('#m-og-detay-content')); closeModal('m-og-detay'); }
      return sonuc; });
    const dogru = ['1.111', '2.111', '3.111', '4.111', '5.111'];
    ['ödeme geçmişi', 'öğrenci detayı', 'ödeme geçmişi (kayıt sırası ters)', 'öğrenci detayı (kayıt sırası ters)'].forEach((ad, i) => esit(ad, r[i].filter(x => dogru.includes(x)), dogru));
    p.hatalar.forEach(e => H.push('  ✗ sayfa hatası: ' + e));
  } finally { await b.close(); }
  return { hatalar: H, ozet: `${n} denetim` };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html' }).then(r => { console.log(r.hatalar.join('\n') + '\n' + r.ozet); process.exit(r.hatalar.length ? 1 : 0); });
