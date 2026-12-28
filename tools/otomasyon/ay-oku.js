// Sınıf Detayları / Gider Raporu ay okları (Fatih 28 Aralık 21:33): '!' işaretli ok da bir ay gider, işaret eksik ödemenin ayına varana kadar kalır
const { tarayici, sayfaAc, bugunKur } = require('./ortak');
async function kos({ dosya = 'test.html' } = {}) {
  const b = await tarayici(), H = []; let n = 0; const esit = (ad, v, bek) => { n++; if (JSON.stringify(v) !== JSON.stringify(bek)) H.push(`  ✗ ${ad}: ${JSON.stringify(v)} (beklenen ${JSON.stringify(bek)})`); };
  try { const p = await sayfaAc(b, dosya, { genislik: 360, yukseklik: 780 }); await bugunKur(p, '2026-12-28');
    const r = await p.evaluate(async () => {
      _poll = () => { }; GIDER_AYARLARI_YUKLENDI = true; giderAyarlariTazele = async () => false; S.egitmenler = [{ id: 'e', ad: 'Can', basEgitmen: true }]; S.siniflar = []; S.ogrenciler = []; S.odemeler = [];
      egOdemeBekleyenler = () => [{ siId: 's', siAd: 'S', idx: 1, bas: new Date(2026, 10, 27), bitis: new Date(2026, 11, 24), kisiler: [{ egId: 'e', ad: 'Can', tutar: 5 }] }]; EG_BEKLEYEN = egOdemeBekleyenler(); const o = {};
      for (const [id, ac] of [['sinif-detaylari', openSinifDetaylari], ['gider-rapor', openGiderRaporu]]) { ac(); giderAyDegis('2026-08'); const L = o[id] = []; const ok = i => document.querySelectorAll('#pg-' + id + ' .gider-ay-nav .btn')[i], yaz = () => L.push([GIDER_AY.slice(2), [0, 1].map(i => ok(i).classList.contains('eg-yol') ? '!' : '-').join('')]);
        await new Promise(r => setTimeout(r, 60)); yaz(); for (const i of [1, 1, 1, 1, 1, 0]) { ok(i).click(); await new Promise(r => setTimeout(r, 60)); yaz(); } } return o; });
    const bek = [['26-08', '-!'], ['26-09', '-!'], ['26-10', '-!'], ['26-11', '-!'], ['26-12', '--'], ['27-01', '!-'], ['26-12', '--']]; esit('Sınıf Detayları', r['sinif-detaylari'], bek); esit('Gider Raporu', r['gider-rapor'], bek);
    p.hatalar.forEach(e => H.push('  ✗ sayfa hatası: ' + e));
  } finally { await b.close(); }
  return { hatalar: H, ozet: `${n} denetim` };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html' }).then(r => { console.log(r.hatalar.join('\n') + '\n' + r.ozet); process.exit(r.hatalar.length ? 1 : 0); });
