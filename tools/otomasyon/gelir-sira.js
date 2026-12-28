// Raporlar → Aylık Gelir: ayın sınıfları gün, saat, ad sırasıyla; günü bilinmeyen sonda, özel ders ve ek gelir altta (Fatih 28 Aralık 22:12)
const { tarayici, sayfaAc, bugunKur } = require('./ortak');
async function kos({ dosya = 'test.html' } = {}) {
  const b = await tarayici(), H = []; let n = 0; const esit = (ad, v, bek) => { n++; if (JSON.stringify(v) !== JSON.stringify(bek)) H.push(`  ✗ ${ad}: ${JSON.stringify(v)} (beklenen ${JSON.stringify(bek)})`); };
  try { const p = await sayfaAc(b, dosya, { genislik: 360, yukseklik: 780 }); await bugunKur(p, '2026-12-28');
    const r = await p.evaluate(async () => {
      _poll = () => { }; GIDER_AYARLARI_YUKLENDI = true; giderAyarlariTazele = async () => false; S.egitmenler = [{ id: 'e', ad: 'Can', basEgitmen: true }];
      const sn = [['Can & Ira Perşembe 20.00', 'Perşembe', '20:00'], ['Can & Ira Perşembe 21:00', 'Perşembe', '21:00'], ['Fatih & Sidar Cuma 20.00', 'Cuma', '20:00'], ['Can & Ira Çarşamba 20:00', 'Çarşamba', '20:00'], ['Günsüz', '', ''], ['Pazar Sınıfı', 'Pazar', '18:00'], ['Ira Ladies Perşembe 19:00', 'Perşembe', '19:00'], ['Can & Ira Çarşamba 21.00', 'Çarşamba', '21:00'], ['Pazartesi Sınıfı', 'Pazartesi', '9:30']];
      S.siniflar = sn.map(([ad, gun, saat], i) => ({ id: 's' + i, ad, gun, saat, durum: 'aktif', egitmenId: 'e', paket: 2000, donemBaslangic: '2026-11-30', acilisTarihi: '2026-11-30', kayitlar: [{ id: 'k' + i, ogrenciId: 'o' + i, tip: 'paket' }] }));
      S.ogrenciler = sn.map((x, i) => ({ id: 'o' + i, ad: 'Ö' + i, soyad: '', durum: 'aktif' })); S.odemeler = sn.map((x, i) => ({ id: 'p' + i, ogrenciId: 'o' + i, sinifId: 's' + i, tutar: 1000 + i, tarih: '2026-12-10', yontem: 'nakit', aylar: ['d1'], tip: 'paket' }));
      const oku = () => [...document.querySelectorAll('#gelir-detay-2026-12 .gelir-detay-item[data-sid]')].map(x => { const a = x.querySelectorAll('.tek-satir-sigdir'); return [x.querySelector('span').textContent, a[0].textContent.replace(/\D/g, '')]; });
      openAylikGelir(); if (!GELIR_ACIK.has('2026-12')) toggleGelirAy('2026-12'); await new Promise(z => setTimeout(z, 150)); const l = oku();
      const ilk = document.querySelector('#gelir-detay-2026-12 .gelir-detay-item[data-sid]'); ilk.click(); await new Promise(z => setTimeout(z, 150)); return { l, l2: oku().map(x => x[0]) }; });
    const bek = [['Pazartesi Sınıfı', 1008], ['Can & Ira Çarşamba 20:00', 1003], ['Can & Ira Çarşamba 21.00', 1007], ['Ira Ladies Perşembe 19:00', 1006], ['Can & Ira Perşembe 20.00', 1000], ['Can & Ira Perşembe 21:00', 1001], ['Fatih & Sidar Cuma 20.00', 1002], ['Pazar Sınıfı', 1005], ['Günsüz', 1004]].map(x => [x[0], String(x[1])]);
    esit('sıra ve kendi tutarı', r.l, bek); esit('sınıf açılınca sıra aynı', r.l2, bek.map(x => x[0]));
    p.hatalar.forEach(e => H.push('  ✗ sayfa hatası: ' + e));
  } finally { await b.close(); }
  return { hatalar: H, ozet: `${n} denetim` };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html' }).then(r => { console.log(r.hatalar.join('\n') + '\n' + r.ozet); process.exit(r.hatalar.length ? 1 : 0); });
