// Ödemeler → Özel Dersler: ödemesi eksik → devam eden → paketi biten, her grupta ada göre; Özel Dersler sayfasıyla aynı sıra (Fatih 30 Aralık 14:47)
const { tarayici, sayfaAc } = require('./ortak');
async function kos({ dosya = 'test.html', resim } = {}) {
  const b = await tarayici(), H = [];
  try { const p = await sayfaAc(b, dosya, { genislik: 360 });
    const r = await p.evaluate(() => { _poll = () => { }; const pk = (og, yap, od, id = og) => ({ id: 'p' + id, ogrenciId: og, egitmenIds: ['e1'], toplamSaat: 5, yapilanSaat: yap, aktif: yap < 5, tutar: 1000, tarih: '2026-12-01', olusturma: 1, odemeler: [{ id: 'x' + id, tutar: od, tarih: '2026-12-01' }] });
      // Şule, Can: eksik (Can'ın paketi bitmiş) · Zeki, Çiğdem: devam · Ali, Işık: bitti · Bora: eski paketi bitmiş, yenisi sürüyor
      const L = [['Zeki', 1, 1000], ['Ali', 5, 1000], ['Şule', 1, 400], ['Işık', 5, 1000], ['Çiğdem', 0, 1000], ['Can', 5, 100], ['Bora', 5, 1000]];
      S.egitmenler = [{ id: 'e1', ad: 'Yiğit', tip: 'bas', basEgitmen: true }]; S.siniflar = []; S.odemeler = []; S.ozelSeanslar = []; S.ogrenciler = L.map(([a]) => ({ id: a, ad: a, soyad: 'S', durum: 'aktif', cinsiyet: 'k' })); S.ozelPaketler = [...L.map(([a, y, o]) => pk(a, y, o)), pk('Bora', 1, 1000, 'Bora2')];
      ODEME_ACIK.add('_ozel_'); goTo('odemeler'); renderAll(); const oku = s => [...document.querySelectorAll(s)].map(e => L.map(x => x[0]).find(a => e.textContent.includes(a + ' S'))).filter(Boolean);
      const o = oku('#odeme-body-_ozel_ .odeme-card'); goTo('ozel'); ozelSekme('liste'); return [o, oku('#ozel-list .ozel-og-kart')]; });
    const bek = 'Can Şule Bora Çiğdem Zeki Ali Işık'; if (r[0].join(' ') !== bek) H.push(`  ✗ ${dosya} Ödemeler sırası: ${r[0].join(' ')} (beklenen ${bek})`); if (r[1].join(' ') !== bek) H.push(`  ✗ ${dosya} Özel Dersler sırası: ${r[1].join(' ')}`);
    if (resim) { await p.evaluate(() => goTo('odemeler')); await p.waitForTimeout(900); await p.screenshot({ path: resim, fullPage: true }); } if (p.hatalar.length) H.push('  ✗ sayfa hatası: ' + p.hatalar[0]);
  } finally { await b.close(); }
  return { hatalar: H, ozet: dosya + ': iki sayfada da aynı sıra' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv.find(x => x.endsWith('.html')), resim: process.argv.find(x => x.startsWith('--resim='))?.slice(8) }).then(r => { console.log(r.hatalar.join('\n') + '\n' + r.ozet); process.exit(r.hatalar.length ? 1 : 0); });
