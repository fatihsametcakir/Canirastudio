// Pasif öğrenci yoklama listesinde çıkmaz (Gül, Fatih 26 Aralık 00:06): aynı gün pasif → aktif → pasif, kayıtlar her sırayla gelse de
const { tarayici, sayfaAc, bugunKur } = require('./ortak');
async function kos({ dosya = 'test.html' } = {}) {
  const b = await tarayici(), H = []; let n = 0; const ok = (k, m) => { n++; if (!k) H.push('  ✗ ' + m); };
  try {
    const p = await sayfaAc(b, dosya, { genislik: 360, yukseklik: 780 }); await bugunKur(p, '2026-12-26');
    const r = await p.evaluate(() => {
      _poll = () => {}; const sonuc = [], P = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
      S.tatiller = []; S.yoklamalar = []; S.odemeler = [];
      const kur = (durum, olaylar, sira) => { S.ogrenciler = [{ id: 'g', ad: 'Gül', soyad: 'K', durum }, { id: 'a', ad: 'Ali', durum: 'aktif' }];
        S.siniflar = [{ id: 's', ad: 'Cuma 20.00', gun: 'Cuma', saat: '20:00', durum: 'aktif', donemBaslangic: '2026-09-04', kayitlar: [{ ogrenciId: 'g', tip: 'paket' }, { ogrenciId: 'a', tip: 'paket' }] }];
        S.ogrenciGecmisi = sira.filter(i => olaylar[i]).map(i => ({ id: 'e' + i, ogrenciId: 'g', ...olaylar[i] })); };
      const liste = t => { yoklamaAlBaslat('s', t); return [...document.querySelectorAll('.yal-cb')].some(c => c.value === 'g'); };
      const o = (olay, tarih, olusturma, x) => ({ olay, tarih, ...(olusturma ? { olusturma } : {}), ...x });
      for (const s of P) {
        kur('pasif', [o('pasif', '2026-11-19', 1), o('aktif', '2026-11-19', 2), o('pasif', '2026-11-19', 3)], s); sonuc.push(['pasif/aktif/pasif 25 Aralık', liste('2026-12-25'), false], ['pasiften önceki ders', liste('2026-11-13'), true]);
        kur('pasif', [o('pasif', '2026-11-19'), o('aktif', '2026-11-19'), o('pasif', '2026-11-19')], s); sonuc.push(['saati kayıtlı olmayan eski olay, şu an pasif', liste('2026-12-25'), false]);
        kur('aktif', [o('pasif', '2026-11-19', 1), o('aktif', '2026-11-19', 2)], s); sonuc.push(['yanlış basma, aktif', liste('2026-12-25'), true]);
        kur('aktif', [o('dondur', '2026-12-20', 1, { sinifId: 's' }), o('coz', '2026-12-20', 2, { sinifId: 's' }), o('dondur', '2026-12-20', 3, { sinifId: 's' })], s); sonuc.push(['dondur/çöz/dondur', liste('2026-12-25'), false]);
        kur('aktif', [o('dondur', '2026-12-20', 1, { sinifId: 's' }), o('coz', '2026-12-20', 2, { sinifId: 's' })], s); sonuc.push(['dondur/çöz', liste('2026-12-25'), true]);
      }
      kur('pasif', [o('aktif', '2026-10-01', 1)], [0]); sonuc.push(['pasife alınma kaydı eksik, bugünkü ders', (S.siniflar[0].gun = 'Cumartesi', liste('2026-12-26')), false]);
      kur('pasif', [o('pasif', '2026-12-26', 1)], [0]); sonuc.push(['ertesi gün pasife alınan, dünkü ders', liste('2026-12-25'), true]);
      kur('pasif', [o('pasif', '2026-11-19', 1)], [0]); S.yoklamalar = [{ id: 'y', sinifId: 's', ogrenciId: 'g', tarih: '2026-12-25' }]; yoklamaAlBaslat('s', '2026-12-25', true); sonuc.push(['zaten geldi yazılmışsa kaybolmaz', [...document.querySelectorAll('.yal-cb')].some(c => c.value === 'g'), true]);
      return sonuc;
    });
    r.forEach(([ad, g, bek]) => ok(g === bek, `${ad}: listede ${g}, beklenen ${bek}`)); H.push(...p.hatalar.map(x => '  ✗ ' + x));
  } finally { await b.close(); }
  return { hatalar: [...new Set(H)], ozet: n + ' denetim' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html' }).then(r => { console.log(r.ozet + '\n' + r.hatalar.join('\n')); process.exit(r.hatalar.length ? 1 : 0); });
