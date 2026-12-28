// Fatih 28 Aralık 16:05: Altuğ'u Sidar pasife aldı, aynı gün Fatih aktife alıp dondurdu; bildirimlerde yalnız 'Pasife Alındı' görünüyordu.
// Kural: listede HERKESİN işlemi görünür (kendi yaptığı 'Siz'); zil sayısı ve 'Yeni' yalnız başkasının işlemi içindir (teknik adı: activity feed vs. unread counter).
const { tarayici, sayfaAc, bugunKur } = require('./ortak');
async function kos({ dosya = 'test.html' } = {}) {
  const b = await tarayici(), H = []; let n = 0; const esit = (ad, v, bek) => { n++; if (JSON.stringify(v) !== JSON.stringify(bek)) H.push(`  ✗ ${ad}: ${JSON.stringify(v)} (beklenen ${JSON.stringify(bek)})`); };
  try { const p = await sayfaAc(b, dosya, { genislik: 360, yukseklik: 780 }); await bugunKur(p, '2026-12-28');
    const r = await p.evaluate(async () => {
      const bekle = ms => new Promise(r => setTimeout(r, ms)); _poll = () => { }; SAAT_ESIT = true; localStorage.clear(); let no = 0; Object.assign(AUTH, { email: 'sidar@x.y' });
      db = { atomik: async ops => ops.map(o => o.id || 'y' + (++no)), collection: () => ({ doc: () => ({ get: async () => ({ exists: false }), update: async () => { }, set: async () => { } }), add: async () => ({ id: 'y' + (++no) }) }) };
      S.ogrenciler = [{ id: 'o', ad: 'Altuğ', soyad: '', durum: 'aktif', tel: '5551112233', _ct: new Date(2026, 9, 1).getTime() }]; S.ogrenciGecmisi = []; S.yoklamalar = []; S.tatiller = []; S.egitmenler = []; S.ozelPaketler = [];
      S.siniflar = [{ id: 's', ad: 'Çarşamba 20:00', gun: 'Çarşamba', saat: '20:00', durum: 'aktif', donemBaslangic: '2026-09-02', kayitlar: [{ id: 'k', ogrenciId: 'o', tip: 'paket' }] }];
      S.odemeler = [{ id: 'p', ogrenciId: 'o', sinifId: 's', tarih: '2026-12-16', tutar: 2000, odTip: 'aylik', tip: 'grup', zincirDevam: true, sinir4: true, olusturma: 1, aylar: ['d1'] }];
      const A = { email: 'fatih@x.y' }, gor = e => { const y = AUTH.email; AUTH.email = e; const d = document.createElement('div'); d.innerHTML = bildirimHareketHtml('tumu'); const o = { kart: [...d.querySelectorAll('.portal-not-item')].map(c => [c.querySelector('.bld-hp').textContent.trim(), c.querySelector('.bld-alt').textContent.split(' · ')[1], c.classList.contains('bld-yeni')]), sayi: bildirimYeniSayi('ogrenci') }; AUTH.email = y; return o; };
      gor('fatih@x.y'); gor('sidar@x.y'); await bekle(5); const once = hesaplaKayit('o', 's').hak;
      await durumTekKayit('o', { durum: 'pasif' }, [ogrenciOlayKaydi('o', null, null, 'pasif')]); await bekle(5); // Sidar pasife aldı
      AUTH.email = A.email; await toggleOgrenciDurum('o'); await bekle(50); document.getElementById('confirm-ok').click(); await bekle(300); // Fatih aktife aldı
      const pl = donmaPlanla(S.siniflar[0], S.siniflar[0].kayitlar[0], '2026-12-28', '', false); await donmaYaz('s', 'k', { bas: '2026-12-28', son: pl.son, ders: pl.ders, acik: pl.acik, ogr: false }); await bekle(300); // ve dondurdu
      const o = { olay: S.ogrenciGecmisi.filter(g => ['pasif', 'aktif', 'dondur'].includes(g.olay)).map(g => [g.olay, g.kullanici]), once, sonra: hesaplaKayit('o', 's').hak, f: gor('fatih@x.y'), s: gor('sidar@x.y'), u: gor('ira@x.y') };
      LANG = 'en'; o.en = gor('fatih@x.y').kart[0][1]; LANG = 'ru'; o.ru = gor('fatih@x.y').kart[0][1]; LANG = 'tr'; return o; });
    esit('kayıtlar', r.olay, [['pasif', 'sidar@x.y'], ['aktif', 'fatih@x.y'], ['dondur', 'fatih@x.y']]); esit('hak değişmedi', r.sonra, r.once);
    esit('Fatih: üçü de, kendi yaptığı Siz', r.f.kart.map(k => k[1]), ['Siz', 'Siz', 'sidar']); esit('Fatih: yalnız Sidar’ınki yeni', [r.f.kart.map(k => k[2]), r.f.sayi], [[false, false, true], 1]);
    esit('Sidar: üçü de', [r.s.kart.map(k => k[1]), r.s.sayi], [['fatih', 'fatih', 'Siz'], 2]); esit('sıra ve ad', r.s.kart.map(k => k[0]), r.f.kart.map(k => k[0])); esit('başka yönetici', r.u.kart.length, 3); esit('EN/RU', [r.en, r.ru], ['You', 'Вы']);
    p.hatalar.forEach(e => H.push('  ✗ sayfa hatası: ' + e));
  } finally { await b.close(); }
  return { hatalar: H, ozet: `${n} denetim` };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html' }).then(r => { console.log(r.hatalar.join('\n') + '\n' + r.ozet); process.exit(r.hatalar.length ? 1 : 0); });
