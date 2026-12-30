// Tek satırlık yazı kutusuna sığıyor mu: ekran gizliyken çizilmişse de, yazı tipi sonradan inmişse de (Özel Dersler'deki 'eksik ödemesi var · toplam 128.899 ₺' bandı
// kesiliyordu, 30 Aralık; teknik adı: stale measurement / font loading race.) 360px, her sayfa ve Özel Dersler → Öğrenciler, TR/EN/RU.
const { tarayici, sayfaAc } = require('./ortak'), { veriKur } = require('./duman');
async function kos(dosya = 'test.html') {
  const b = await tarayici(), hatalar = []; let n = 0, bant = 0;
  try {
    for (const dil of ['tr', 'en', 'ru']) {
      const p = await sayfaAc(b, dosya, { genislik: 360 });
      await p.evaluate(() => { _poll = () => {}; }); await p.evaluate(veriKur);
      await p.evaluate(d => {
        LANG = d; applyLang(); temaUygula('white');
        S.ozelPaketler = S.ogrenciler.slice(0, 6).map((o, i) => ({ id: 'zz' + i, ogrenciId: o.id, toplamSaat: 10, yapilanSaat: 2, tutar: 41483, odemeler: [{ id: 'q' + i, tutar: i ? 20000 : 19999, tarih: '2026-12-01' }], olusturma: i, egitmenIds: ['e1'], tarih: '2026-12-01' }));
        goTo('anasayfa'); renderAll(); renderOzel();
      }, dil);
      await p.waitForTimeout(700);
      const tara = () => p.evaluate(() => [...document.querySelectorAll('.tek-satir-sigdir')].filter(e => e.offsetWidth).map(e => [e.textContent.trim().slice(0, 60), e.scrollWidth - e.clientWidth]));
      for (const s of [...(await p.evaluate(() => [...document.querySelectorAll('.page')].map(x => x.id.replace('pg-', '')))), 'ozel>ogrenci']) {
        const [ad, alt] = s.split('>'); await p.evaluate(([a, k]) => { try { goTo(a); if (k) ozelSekme(k); } catch (e) { showPage(a); } }, [ad, alt]);
        await p.waitForTimeout(250); const l = await tara(); n += l.length;
        if (alt) bant += l.filter(x => x[0].includes('128')).length;
        l.filter(x => x[1] > 1).forEach(x => hatalar.push(`${dosya} ${dil} ${s}: '${x[0]}' ${x[1]}px kesiliyor`));
      }
      // Yazı tipi sonradan inince (ğ, ş, ₺ ayrı dosyadadır) ölçü tazelenir: dar yazıyla ölç, sonra gerçek yazı 'indi' de
      const gec = await p.evaluate(async () => {
        const st = document.createElement('style'); st.textContent = '.tek-satir-sigdir{letter-spacing:-1.2px!important}'; document.head.appendChild(st);
        const e = [...document.querySelectorAll('.tek-satir-sigdir')].find(x => x.offsetWidth && x.textContent.includes('128')); if (!e) return 'bant yok';
        e.__tk = ''; odemeSatirSigdir(); const once = e.style.fontSize; st.remove(); document.fonts.dispatchEvent(new Event('loadingdone'));
        await new Promise(r => setTimeout(r, 100)); return e.scrollWidth > e.clientWidth + 1 ? `${once} → ${e.style.fontSize}, ${e.scrollWidth - e.clientWidth}px kesiliyor` : '';
      });
      if (gec) hatalar.push(`${dosya} ${dil}: yazı tipi sonradan inince bant: ${gec}`);
      await p.context().close();
    }
    if (bant !== 3) hatalar.push(`${dosya}: eksik ödeme bandı ${bant}/3 dilde görüldü`);
  } finally { await b.close(); }
  return { hatalar, ozet: `${dosya}: ${n} tek satırlık yazı, kesilen yok` };
}
module.exports = { kos };
if (require.main === module) kos(process.argv[2]).then(r => { console.log(r.hatalar.length ? r.hatalar.join('\n') : r.ozet); process.exit(r.hatalar.length ? 1 : 0); });
