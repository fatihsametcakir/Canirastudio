// Pratik kirası Cumartesi Cumartesi, o gün açık olan sınıflara eşit bölünür (Fatih 26 Aralık 13:02). Beklenen rakamlar KURALDAN elle türetildi.
// Cumartesi 8.400 ₺. Aralık 2026 Cumartesileri: 5, 12, 19, 26. 7. sınıf 23 Aralık'ta açıldı.
const { tarayici, sayfaAc, bugunKur } = require('./ortak');
async function kos({ dosya = 'test.html' } = {}) {
  const b = await tarayici(), H = []; let n = 0; const es = (ad, x, y) => { n++; if (JSON.stringify(x) !== JSON.stringify(y)) H.push(`  ✗ ${ad}: ${JSON.stringify(x)}, beklenen ${JSON.stringify(y)}`); };
  try {
    const p = await sayfaAc(b, dosya, { genislik: 360, yukseklik: 780 }); await bugunKur(p, '2026-12-26');
    if (!(await p.evaluate(() => typeof pratikCmtPay === 'function'))) return { hatalar: [], ozet: 'kural bu sürümde yok, atlandı' };
    const r = await p.evaluate(() => {
      const R = {}, C = (id, x) => ({ id, ad: id, durum: 'aktif', gun: 'Cuma', saat: '20:00', acilisTarihi: '2026-06-05', donemBaslangic: '2026-06-05', egitmenId: 'e', egitmen2Id: 'e2', asistanPct: 50, asistan2Pct: 50, kayitlar: [], ...x });
      const duz = x => x.replace(/<[^>]*>/g, '').trim(), D = (a, b, c) => new Date(a, b - 1, c), ab = D(2026, 12, 1), as = D(2026, 12, 31); LANG = 'tr'; _poll = () => {};
      S.egitmenler = [{ id: 'e', ad: 'F' }, { id: 'e2', ad: 'Si' }, { id: 'b', ad: 'Can', basEgitmen: true }]; S.ogrenciler = [{ id: 'o', ad: 'A', durum: 'aktif' }]; S.odemeler = []; S.ogrenciGecmisi = []; S.tatiller = [];
      const kur = () => { S.siniflar = ['s1', 's2', 's3', 's4', 's5', 's6'].map(i => C(i)); S.siniflar[0] = C('s1', { acilisTarihi: '2026-09-04', donemBaslangic: '2026-09-04', kayitlar: [{ ogrenciId: 'o', tip: 'paket' }] }); S.siniflar.push(C('s7', { acilisTarihi: '2026-12-23', donemBaslangic: '2026-12-23', gun: 'Çarşamba' })); };
      GIDER_AYARLARI = { kira: 0, basEgitmenPayPct: 30, grupKiraGecmisi: [{ tarih: '2026-01-01', tutar: 19600 }], pratikKiraGecmisi: [{ tarih: '2026-01-01', saat: 3, saatlikUcret: 2800, bol: true }], pratikIptalTarihleri: [], ozelKiraGecmisi: [], egOdemeler: {} }; GIDER_AYARLARI_YUKLENDI = true;
      sinifGelirDonemProrated = () => 28200; kur(); const P = (id, a = ab, z = as) => pratikCmtPay(S.siniflar.find(s => s.id === id), a, z, 8400), top = () => S.siniflar.reduce((t, s) => t + P(s.id), 0), don = (id, i) => sinifDonemPayHesapla(S.siniflar.find(s => s.id === id), i, 7);
      R.ay = [P('s1'), P('s7'), top()]; R.not = duz(pratikHesapNot(S.siniflar[0], ab, as, 33600, 5400)); R.not7 = duz(pratikHesapNot(S.siniflar[6], ab, as, 33600, 1200));
      R.ocak = [P('s1', D(2027, 1, 1), D(2027, 1, 31)), P('s7', D(2027, 1, 1), D(2027, 1, 31))]; // 5 Cumartesi ÷ 7 = 6.000
      const d = don('s1', 3); R.dorduncu = [d.donemAralik.bas.getDate(), d.donemAralik.bas.getMonth() + 1, d.kira, d.pratikPay, d.asistanOdeme, d.asistan2Odeme]; R.dNot = duz(pratikHesapNot(d.si, d.donemAralik.bas, d.donemAralik.bitis, 33600, d.pratikPay));
      R.besinci = don('s1', 4).pratikPay; // 26 Aralık, 2, 9, 16 Ocak: hepsi 7 sınıf = 4.800
      const oncekiFark = () => egTutarFarklari().length;
      // Ay ve dönem aynı Cumartesiye aynı payı yazar
      R.tekCmt = [P('s1', D(2026, 12, 19), D(2026, 12, 19)), P('s1', D(2026, 12, 26), D(2026, 12, 26)), P('s1', D(2026, 12, 20), D(2026, 12, 25))];
      // Kural gelmeden ödenen dönem eski tutarda (33.600 ÷ 7 = 4.800), fark uyarısı çıkmaz; kuraldan sonra ödenen yeni tutarda kalır
      GIDER_AYARLARI.egOdemeler = { 's1|3|e': PRATIK_CMT_ZAMAN - 1000 }; GIDER_AYARLARI.egOdemeTutarlari = { 's1|3|e': 2654 }; R.eskiOdendi = [don('s1', 3).pratikPay, don('s1', 3).asistanOdeme, oncekiFark(), don('s1', 2).pratikPay];
      GIDER_AYARLARI.egOdemeler = { 's1|3|e': PRATIK_CMT_ZAMAN + 1000 }; GIDER_AYARLARI.egOdemeTutarlari = { 's1|3|e': 2254 }; R.yeniOdendi = [don('s1', 3).pratikPay, oncekiFark()]; GIDER_AYARLARI.egOdemeler = {}; GIDER_AYARLARI.egOdemeTutarlari = {};
      // Asistanı olmayan sınıf: bitmiş dönem eski, süren dönem yeni
      Object.assign(S.siniflar[0], { egitmenId: 'b', egitmen2Id: '', asistan2Pct: 0 }); R.bas = [don('s1', 3).pratikPay, don('s1', 4).pratikPay]; kur();
      // Pratik yapılmayan Cumartesi (12 Aralık) hiç sayılmaz
      GIDER_AYARLARI.pratikIptalTarihleri = ['2026-12-12']; R.iptal = [P('s1'), P('s7'), top(), don('s1', 3).pratikPay]; GIDER_AYARLARI.pratikIptalTarihleri = [];
      // s2 14 Aralık'ta kapandı: 5 ve 12'ye ortak, 19'da 5, 26'da 6 sınıf → s1 = 1400+1400+1680+1400
      Object.assign(S.siniflar[1], { durum: 'pasif', kapanisTarihi: '2026-12-14' }); R.kapanan = [P('s1'), P('s2'), P('s7'), top()]; kur();
      // Kapanış/açılış Cumartesinin kendisiyse o gün sayılır
      S.siniflar[1].kapanisTarihi = '2026-12-12'; S.siniflar[1].durum = 'pasif'; S.siniflar[6].acilisTarihi = '2026-12-26'; R.sinir = [P('s2'), P('s7')]; kur();
      GIDER_AYARLARI.pratikKiraGecmisi[0].bol = false; R.bolunmez = don('s1', 3).pratikPay; GIDER_AYARLARI.pratikKiraGecmisi[0].bol = true;
      // Ay raporu: sınıf payları toplamı = ayın pratik kirası
      const a = ayHesapla('2026-12', S.siniflar.map(si => ({ si, n: { '2026-12': { toplam: 27600 } }, h: {}, ilk: '2026-06' }))); R.rapor = [a.pratik, a.siniflar.reduce((t, x) => t + x.pratikPay, 0), a.siniflar[0].pratikPay];
      // Rastgele: toplam her zaman tam, hiçbir pay eksi değil
      let bozuk = 0; for (let k = 0; k < 2000; k++) { const g = () => new Date(2026, 9, 1 + Math.floor(Math.random() * 120)), y = x => x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
        S.siniflar = [C('x0')]; for (let i = 1; i < 2 + Math.random() * 11; i++) { const u = g(), z = g(); S.siniflar.push(C('x' + i, { acilisTarihi: y(u), ...(Math.random() < .3 ? { durum: 'pasif', kapanisTarihi: y(z) } : {}) })); }
        const u = g(), z = new Date(u.getFullYear(), u.getMonth(), u.getDate() + 27), t = 1 + Math.floor(Math.random() * 9999), pay = S.siniflar.map(s => pratikCmtPay(s, u, z, t)); if (pay.some(x => x < 0 || !Number.isInteger(x)) || pay.reduce((a, b) => a + b, 0) !== t * 4) bozuk++; }
      R.rastgele = bozuk; kur();
      R.dil = ['en', 'ru'].map(l => { LANG = l; return duz(pratikHesapNot(S.siniflar[0], ab, as, 33600, 5400)); });
      return R; });
    es('Aralık kasası', r.ay, [5400, 1200, 33600]); es('Aralık parantezi', r.not, '(3 Cumartesi × 8.400 ÷ 6 sınıf + 1 Cumartesi × 8.400 ÷ 7 sınıf)'); es('yeni sınıfın parantezi', r.not7, '(1 Cumartesi × 8.400 ÷ 7 sınıf)');
    es('Ocak, 5 Cumartesi', r.ocak, [6000, 6000]); es('4. dönem (27 Kasım–24 Aralık)', r.dorduncu, [27, 11, 18092, 5600, 2254, 2254]); es('4. dönem parantezi', r.dNot, '(4 Cumartesi × 8.400 ÷ 6 sınıf)'); es('5. dönem', r.besinci, 4800);
    es('tek Cumartesi', r.tekCmt, [1400, 1200, 0]); es('eskiden ödenen dönem', r.eskiOdendi, [4800, 2654, 0, 5600]); es('kuraldan sonra ödenen', r.yeniOdendi, [5600, 0]); es('asistansız sınıf', r.bas, [4800, 4800]);
    es('pratik yapılmayan gün', r.iptal, [4000, 1200, 25200, 4200]); es('kapanan sınıf', r.kapanan, [5880, 2800, 1400, 33600]); es('sınır günleri', r.sinir, [2800, 1400]); es('bölünmez', r.bolunmez, 0);
    es('ay raporu', r.rapor, [33600, 33600, 5400]); es('rastgele 2000', r.rastgele, 0); n++; if (r.dil.some(x => /Cumartesi|sınıf/.test(x) || !/8.400/.test(x))) H.push('  ✗ çeviri ' + r.dil);
    H.push(...p.hatalar.map(x => '  ✗ ' + x)); if (process.env.AYRINTI) console.log(r);
    // Uzun parantez tutarın üstüne binmez (360px, 26 Aralık'ta ekranda yakalandı)
    const c = await p.evaluate(() => { LANG = 'tr'; const k = document.createElement('div'); k.className = 'hs-kutu'; k.style.cssText = 'position:fixed;left:34px;top:0;width:295px;z-index:99999'; k.innerHTML = hesapSatir('Pratik kirası payı' + pratikHesapNot(S.siniflar[0], new Date(2026, 11, 1), new Date(2026, 11, 31), 33600, 5400), -5400); document.body.appendChild(k);
      const t = k.querySelector('b').getBoundingClientRect(), R = [...k.querySelectorAll('small span')].map(x => x.getBoundingClientRect()); return R.length === 2 && R.every(x => x.right <= t.left + .5); }); n++; if (!c) H.push('  ✗ parantez tutarın üstüne biniyor');
  } finally { await b.close(); }
  return { hatalar: H, ozet: `${n} denetim` };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] }).then(r => { console.log(r.hatalar.join('\n') || 'tamam', r.ozet); process.exit(r.hatalar.length ? 1 : 0); });
