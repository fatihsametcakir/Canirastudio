// Özel ders paketi düzenlenip kaydedilince 'Saat Düş/Ekle' penceresi kendiliğinden açılmaz (Fatih 28 Aralık 10:57); saatler değişmez
const { tarayici, sayfaAc, bugunKur } = require('./ortak');
async function kos({ dosya = 'test.html' } = {}) {
  const b = await tarayici(), H = []; let n = 0; const ok = (k, m) => { n++; if (!k) H.push('  ✗ ' + m); };
  try {
    const p = await sayfaAc(b, dosya, { genislik: 360, yukseklik: 780 }); await bugunKur(p, '2026-12-28');
    await p.evaluate(() => {
      _poll = () => {}; window.__yaz = []; ozelPaketTazele = async () => {};
      db.collection = k => ({ doc: id => ({ update: async v => { __yaz.push([k, id, v]); } }), add: async v => { __yaz.push([k, null, v]); return { id: 'y' }; } });
      S.ogrenciler = [{ id: 'a', ad: 'Ayşe', soyad: 'Kaya', durum: 'aktif' }]; S.egitmenler = [{ id: 'e', ad: 'Can', basEgitmen: true }]; S.ozelSeanslar = [];
      S.ozelPaketler = [{ id: 'p', ogrenciId: 'a', toplamSaat: 10, yapilanSaat: 3, tutar: 10000, tarih: '2026-12-01', egitmenIds: ['e'], aktif: true, olusturma: 1, odemeler: [{ id: '1', tarih: '2026-12-01', tutar: 4000, yontem: 'Nakit' }] }];
      openOzelPaketModal('a', 'p');
    });
    await p.waitForTimeout(500); await p.fill('#op-tutar', '12000'); await p.evaluate(() => { opKaydetKontrol(); return saveOzelPaket(); }); await p.waitForTimeout(1800);
    const r = await p.evaluate(() => ({ acik: [...document.querySelectorAll('.overlay.open')].map(x => x.id), yaz: __yaz.filter(x => x[0] === 'ozelPaketler') }));
    ok(r.yaz.length === 1 && r.yaz[0][2].tutar === 12000, 'tutar kaydedilmedi: ' + JSON.stringify(r.yaz)); const v = (r.yaz[0] || [])[2] || {};
    ok(v.toplamSaat === 10 && v.yapilanSaat === 3 && !v.saatGecmis, 'saatler değişti: ' + JSON.stringify(v)); ok(!r.acik.length, 'kaydedince pencere açık: ' + r.acik);
    await p.evaluate(() => openOzelSaatModal('p')); ok(await p.evaluate(() => document.getElementById('m-ozel-saat').classList.contains('open')), "düğmeyle 'Saat Düş/Ekle' açılmıyor");
    ok(!p.hatalar.length, 'sayfa hatası: ' + p.hatalar);
  } finally { await b.close(); }
  return { hatalar: H, ozet: `${n} denetim` };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html' }).then(r => { console.log(r.hatalar.join('\n') || 'tamam', r.ozet); process.exit(r.hatalar.length ? 1 : 0); });
