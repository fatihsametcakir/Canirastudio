// Sınıf Detayı → Eski Öğrenciler: çıkış kaydı olmayan öğrencide 'Son ödeme', kayıtların sırası ne olursa olsun EN YENİ ödemenin tarihidir (Fatih 29 Aralık 23:07)
const { tarayici, sayfaAc, bugunKur } = require('./ortak');
async function kos({ dosya = 'test.html' } = {}) {
  const b = await tarayici(), H = []; let n = 0; const esit = (ad, v, bek) => { n++; if (JSON.stringify(v) !== JSON.stringify(bek)) H.push(`  ✗ ${ad}: ${JSON.stringify(v)} (beklenen ${JSON.stringify(bek)})`); };
  try { const p = await sayfaAc(b, dosya, { genislik: 360, yukseklik: 780 }); await bugunKur(p, '2026-12-28');
    const r = await p.evaluate(async () => {
      _poll = () => { }; S.egitmenler = [{ id: 'e', ad: 'Can', basEgitmen: true }];
      S.siniflar = [{ id: 's', ad: 'Salı 20:00', gun: 'Salı', saat: '20:00', durum: 'aktif', egitmenId: 'e', paket: 2000, donemBaslangic: '2026-06-02', acilisTarihi: '2026-06-02', kayitlar: [{ id: 'k', ogrenciId: 'simdiki', tip: 'paket' }] }];
      S.ogrenciler = [['simdiki', 'Şimdiki'], ['a', 'Ada'], ['b', 'Berk'], ['c', 'Cem'], ['d', 'Deniz'], ['x', 'Eda']].map(([id, ad]) => ({ id, ad, soyad: '', durum: 'aktif' }));
      const od = (ogrenciId, ...t) => t.map(tarih => ({ id: ogrenciId + tarih, ogrenciId, sinifId: 's', tutar: 1, tarih, odTip: 'aylik', aylar: [] }));
      // a: eskiden yeniye, b: yeniden eskiye, c: karışık + yıl değişimi, d: tarihsiz ödeme sonda; x: çıkış kaydı var; başka sınıftaki ödeme sayılmaz
      S.odemeler = [...od('simdiki', '2026-12-01'), ...od('a', '2026-06-02', '2026-09-08'), ...od('b', '2026-10-06', '2026-06-09'), ...od('c', '2026-01-13', '2026-11-03', '2025-12-30'), ...od('d', '2026-07-07', ''), ...od('x', '2026-08-04'), { ...od('a', '2026-12-20')[0], id: 'baska', sinifId: 'z' }];
      S.ogrenciGecmisi = [{ id: 'g', ogrenciId: 'x', sinifId: 's', olay: 'cikis', tarih: '2026-08-18', olusturma: 5 }];
      const oku = () => Object.fromEntries([...document.querySelectorAll('.eski-og-satir')].map(e => [e.querySelector('.og-ad-r').textContent.trim(), [...e.querySelectorAll('div')].pop().textContent.trim()]));
      openSinifDetay('s'); await new Promise(z => setTimeout(z, 600)); const ilk = oku(); S.odemeler = [...S.odemeler].reverse(); renderSinifDetay('s'); await new Promise(z => setTimeout(z, 300)); return { ilk, ters: oku() }; });
    const bek = { Eda: 'Sınıftan Ayrılış: 18 Ağustos 2026', Ada: 'Son ödeme: 8 Eylül 2026', Berk: 'Son ödeme: 6 Ekim 2026', Cem: 'Son ödeme: 3 Kasım 2026', Deniz: 'Son ödeme: 7 Temmuz 2026' };
    esit('en yeni ödeme', r.ilk, bek); esit('kayıt sırası tersken de aynı', r.ters, bek);
    // Her tarihin başında ne tarihi olduğu yazar; üç dilde de tek satırdır ve sağdaki neden hapına değmez (Fatih 29 Aralık)
    for (const [d, ayrilis, odeme] of [['tr', 'Sınıftan Ayrılış: ', 'Son ödeme: '], ['en', 'Left Class: ', 'Last payment: '], ['ru', 'Выход из группы: ', 'Посл. оплата: ']]) {
      await p.evaluate(d => { LANG = d; applyLang(); __eskiOgAcik.s = true; openSinifDetay('s'); renderSinifDetay('s'); }, d); await p.waitForTimeout(1800);
      const l = await p.evaluate(() => [...document.querySelectorAll('.eski-og-satir')].map(e => { const a = [...e.querySelectorAll('div')].pop(), g = document.createRange(); g.selectNodeContents(a); const k = g.getBoundingClientRect(); return { y: a.textContent, bos: e.querySelector('.bil-hap').getBoundingClientRect().left - k.right, satir: k.height / parseFloat(getComputedStyle(a).fontSize) }; }));
      esit(`${d}: satır sayısı`, l.length, 5);
      esit(`${d}: etiketsiz tarih`, l.filter(x => !x.y.startsWith(ayrilis) && !x.y.startsWith(odeme)).map(x => x.y), []);
      esit(`${d}: ayrılış etiketi`, l.filter(x => x.y.startsWith(ayrilis)).length, 1);
      esit(`${d}: hapa değen ya da iki satır`, l.filter(x => !x.satir || x.bos < 6 || x.satir > 2).map(x => x.y), []);
    }
    p.hatalar.forEach(e => H.push('  ✗ sayfa hatası: ' + e));
  } finally { await b.close(); }
  return { hatalar: H, ozet: `${n} denetim` };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html' }).then(r => { console.log(r.hatalar.join('\n') + '\n' + r.ozet); process.exit(r.hatalar.length ? 1 : 0); });
