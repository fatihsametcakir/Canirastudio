// Özel Dersler → 'Öğrenciler N': aktif özel ders öğrencisi sayısı, Öğrenciler'deki 'Özel Ders Öğrencileri' ile aynı (Fatih 30 Aralık 14:35)
const { tarayici, sayfaAc } = require('./ortak');
async function kos({ dosya = 'test.html', resim } = {}) {
  const b = await tarayici(), H = []; let n = 0;
  try { for (const [dil, tema] of [['tr', 'white'], ['en', 'varsayilan'], ['ru', 'white']]) {
    const p = await sayfaAc(b, dosya, { genislik: 360 }), bek = (a, x, y) => { n++; if (JSON.stringify(x) !== JSON.stringify(y)) H.push(`  ✗ ${dosya} ${dil} ${a}: beklenen ${JSON.stringify(y)}, gelen ${JSON.stringify(x)}`); };
    await p.evaluate(([d, t]) => { _poll = () => { }; LANG = d; applyLang(); temaUygula(t); const o = (id, x) => ({ id, ad: id, soyad: 'S', durum: 'aktif', cinsiyet: 'k', tel: '555' + id, ...x }), pk = (id, og, eg, top, yap) => ({ id, ogrenciId: og, egitmenIds: [eg], toplamSaat: top, yapilanSaat: yap, aktif: yap < top, tutar: 1000, tarih: '2026-12-01', olusturma: 1, odemeler: [{ id: 'x' + id, tutar: 1000, tarih: '2026-12-01' }] });
      S.egitmenler = [{ id: 'e1', ad: 'Can', tip: 'bas', basEgitmen: true }, { id: 'e2', ad: 'Sidar', tip: 'asistan' }]; S.siniflar = []; S.odemeler = []; S.ozelSeanslar = [];
      S.ogrenciler = [o('a'), o('b'), o('iki'), o('biten'), o('pasif', { durum: 'pasif' }), o('asis', { asistan: true }), o('isaretli', { sadeceOzelDers: true }), o('grup')];
      S.ozelPaketler = [pk('1', 'a', 'e1', 10, 3), pk('2', 'b', 'e2', 10, 0), pk('3', 'iki', 'e1', 5, 5), pk('4', 'iki', 'e2', 5, 1), pk('5', 'biten', 'e1', 5, 5), pk('6', 'pasif', 'e1', 10, 2), pk('7', 'asis', 'e1', 10, 2)]; renderAll(); goTo('ozel'); }, [dil, tema]);
    await p.waitForTimeout(900); const oku = () => p.evaluate(() => { const e = document.getElementById('ozsek-liste'); return [e.innerText.replace(/\s+/g, ' ').trim(), e.scrollWidth - e.clientWidth, e.offsetHeight, document.getElementById('ozsek-takvim').offsetHeight]; });
    const ad = { tr: 'Öğrenciler', en: 'Students', ru: 'Ученики' }[dil]; let x = await oku(); bek('a, b, iki, isaretli = 4', x[0], ad + ' 4'); bek('taşma yok, boy takvim düğmesiyle aynı', [x[1], x[2]], [0, x[3]]);
    await p.evaluate(() => ozelSekme('liste')); await p.waitForTimeout(700); if (resim) await p.screenshot({ path: `${resim}_${dil}.png` }); bek('liste açıkken', (await oku())[0], ad + ' 4');
    await p.evaluate(() => ozelOgEgitmenSec('e1')); bek('Can seçili: yalnız a', (await oku())[0], ad + ' 1'); await p.evaluate(() => ozelOgEgitmenSec('e2')); bek('Sidar: b, iki', (await oku())[0], ad + ' 2'); await p.evaluate(() => ozelOgEgitmenSec('hepsi'));
    await p.evaluate(() => { goTo('ogrenciler'); renderAll(); }); await p.waitForTimeout(500); bek('Öğrenciler sayfasındaki kartla aynı', await p.evaluate(() => { const k = [...document.querySelectorAll('.og-grup-bas')].find(e => /Özel Ders|Private Lesson|частных/i.test(e.innerText)); return parseInt(k.innerText.replace(/\D+/g, '')); }), 4);
    if (p.hatalar.length) H.push('  ✗ sayfa hatası: ' + p.hatalar[0]); await p.context().close(); }
  } finally { await b.close(); }
  return { hatalar: H, ozet: `${dosya}: ${n} denetim` };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv.find(x => x.endsWith('.html')), resim: process.argv.find(x => x.startsWith('--resim='))?.slice(8) }).then(r => { console.log(r.hatalar.join('\n') + '\n' + r.ozet); process.exit(r.hatalar.length ? 1 : 0); });
