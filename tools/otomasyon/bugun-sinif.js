// Ana Sayfa → Aktif Sınıf kartı 'Bugün N Sınıf': tatil olan sınıf sayılmaz, telafi sayılır (Fatih 31 Aralık 11:36/11:37; teknik adı: derived count / exclusion filter)
const { tarayici, sayfaAc, bugunKur } = require('./ortak');
const G = '2026-12-31'; // Perşembe
// [ad, genel tatiller, bugün iptal sınıflar, beklenen, telafiler [sınıf, tarih]]
const DURUM = [['tatil yok', [], [], 3], ['biri tatil', [], ['s1'], 2], ['ikisi tatil', [], ['s1', 's3'], 1], ['üçü de tatil', [], ['s1', 's2', 's3'], 0], ['genel tatil', [G], [], 0], ['genel tatil başka gün', ['2027-01-01'], [], 3], ['kapalı ve Cuma sınıfı tatil', [], ['s4', 's5'], 3],
  ['başka günün sınıfına bugün telafi', [], [], 4, [['s4', G]]], ['aynı gün 2. saat telafi', [], [], 4, [['s1', G]]], ['iptal + bugün telafi', [], ['s1'], 3, [['s1', G]]], ['genel tatilde telafi', [G], [], 1, [['s2', G]]], ['telafi başka gün', [], [], 3, [['s1', '2027-01-02']]], ['kapalı sınıfın telafisi', [], [], 3, [['s5', G]]]];
async function kos({ dosya = 'test.html' } = {}) {
  const b = await tarayici(), H = []; let n = 0;
  try {
    const p = await sayfaAc(b, dosya, { genislik: 360 }); await bugunKur(p, G);
    for (const [ad, tatil, iptal, bek, telafi = []] of DURUM) for (const dil of ['tr', 'en', 'ru']) {
      const r = await p.evaluate(([g, tatil, iptal, dil, telafi]) => {
        _poll = () => { }; S.ogrenciler = []; S.odemeler = []; S.egitmenler = []; S.ozelPaketler = []; S.yoklamalar = [];
        S.siniflar = ['s1', 's2', 's3', 's4', 's5'].map(id => ({ id, ad: id, gun: id === 's4' ? 'Cuma' : 'Perşembe', saat: '20:00', durum: id === 's5' ? 'pasif' : 'aktif', kayitlar: [], telafiler: telafi.filter(x => x[0] === id).map((x, i) => ({ id: 'f' + i, tarih: x[1], saat: '21:00', tur: 'ayri' })), iptalTarihleri: iptal.includes(id) ? ['2026-12-24', g] : ['2026-12-24'] }));
        S.ozelSeanslar = [{ id: 'z1', tarih: g, saat: '12:00', sure: 1 }, { id: 'z2', tarih: g, saat: '14:00', sure: 1 }]; S.tatiller = tatil.map((t, i) => ({ id: 't' + i, tarih: t, ad: 'T' }));
        LANG = dil; applyLang(); goTo('anasayfa'); renderAll(); const akis = [...document.querySelectorAll('#bugun-akis .ba-satir')].filter(e => e.querySelector('.ba-grup')).length;
        return [...[...document.querySelectorAll('#st-sinif-detay .bil-hap')].map(e => parseInt(e.textContent.replace(/[^\d]/g, ''), 10)), akis];
      }, [G, tatil, iptal, dil, telafi]);
      n++; if (r[0] !== bek || r[1] !== 2 || r[2] !== bek) H.push(`  ✗ ${dosya} ${dil} ${ad}: beklenen ${bek} sınıf + 2 özel (akışta da ${bek} grup), çıkan ${r}`);
    }
    if (p.hatalar.length) H.push('  ✗ sayfa hatası: ' + p.hatalar[0]);
  } finally { await b.close(); }
  return { hatalar: H, ozet: `${dosya}: ${n} durum` };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv.find(x => x.endsWith('.html')) }).then(r => { console.log(r.hatalar.join('\n') + '\n' + r.ozet); process.exit(r.hatalar.length ? 1 : 0); });
