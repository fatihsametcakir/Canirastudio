// Öğrenci Detayı → Başka Sınıfa Ekle: çoklu seçim listesinin altında Vazgeç / Tamam hep görünür; Vazgeç açılmadan önceki seçime döner (Fatih 30 Aralık 12:46)
const { tarayici, sayfaAc, bugunKur } = require('./ortak');
async function kos({ dosya = 'test.html', resim } = {}) {
  const b = await tarayici(), H = []; let n = 0; const esit = (ad, v, bek) => { n++; if (JSON.stringify(v) !== JSON.stringify(bek)) H.push(`  ✗ ${ad}: ${JSON.stringify(v)} (beklenen ${JSON.stringify(bek)})`); };
  try {
    for (const [dil, tema, vazgec, tamam] of [['tr', 'white', 'Vazgeç', 'Tamam'], ['en', 'varsayilan', 'Cancel', 'Done'], ['ru', 'white', 'Отмена', 'Готово']]) for (const adet of [2, 7, 14]) {
      const p = await sayfaAc(b, dosya, { genislik: 360, yukseklik: 700 }), et = `${dil}/${adet} sınıf`; await bugunKur(p, '2026-12-30');
      await p.evaluate(([d, t, adet]) => { _poll = () => { }; LANG = d; applyLang(); temaUygula(t); S.egitmenler = [{ id: 'e', ad: 'Can', basEgitmen: true }]; S.ogrenciler = [{ id: 'o', ad: 'Ada', soyad: 'Deneme', durum: 'aktif' }]; S.odemeler = [];
        S.siniflar = Array.from({ length: adet }, (_, i) => ({ id: 's' + i, ad: 'Can & Ira Perşembe 2' + i, gun: 'Perşembe', saat: '20:00', durum: 'aktif', egitmenId: 'e', kayitlar: [] })); openOgDetay('o'); }, [dil, tema, adet]);
      await p.waitForTimeout(700); await p.evaluate(async () => { const g = () => document.querySelector('.oge-kart')?.offsetParent; for (let i = 0; !g() && i < document.querySelectorAll('#m-og-detay .detay-tab').length; i++) { document.querySelectorAll('#m-og-detay .detay-tab')[i].click(); await new Promise(r => setTimeout(r, 150)); } }); await p.waitForTimeout(400);
      const ac = async () => { await p.locator('.oge-kart .field').click(); await p.waitForTimeout(500); }, op = i => p.locator('#cb-ov .cb-op').nth(i).click(), dg = i => p.locator('#cb-ov .cb-alt .btn').nth(i).click(), oku = () => p.evaluate(() => ({ acik: !!document.getElementById('cb-ov'), n: +(document.getElementById('oge-btn').textContent.match(/\((\d+)\)/) || [0, 0])[1] }));
      await ac(); esit(`${et} düğmeler`, await p.locator('#cb-ov .cb-alt .btn').allTextContents(), [vazgec, tamam]); esit(`${et} renk`, await p.locator('#cb-ov .cb-alt .btn').evaluateAll(l => l.map(x => ['b-vz', 'b-ok', 'b-nt'].filter(c => x.classList.contains(c)).join())), ['b-vz', 'b-ok']);
      await op(0); await op(1); esit(`${et} sayı`, await p.locator('#cb-ov .cb-alt .btn').nth(1).textContent(), tamam + ' (2)'); if (resim) await p.screenshot({ path: `${resim}_${dil}_${adet}.png` });
      // liste başında da sonunda da düğmeler kutunun içinde, üstte ve sınıf adını örtmeden durur
      for (const son of [false, true]) esit(`${et} görünür ${son ? 'sonda' : 'başta'}`, await p.evaluate(son => { const d = document.querySelector('.cb-dd'); d.scrollTop = son ? 1e5 : 0; const k = d.getBoundingClientRect(), a = d.querySelector('.cb-alt').getBoundingClientRect(), o = [...d.querySelectorAll('.cb-op')].pop().getBoundingClientRect();
        return [...d.querySelectorAll('.cb-alt .btn')].map(x => { const r = x.getBoundingClientRect(); return r.height >= 36 && r.bottom <= k.bottom && r.right <= k.right && r.bottom <= innerHeight && x.scrollWidth <= x.clientWidth + 1 && x.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); }).concat(!son || o.bottom <= a.top + 1); }, son), [true, true, true]);
      await dg(1); esit(`${et} Tamam`, await oku(), { acik: false, n: 2 });
      await ac(); await p.evaluate(() => { document.querySelector('.cb-dd').scrollTop = 0; }); await op(0); await dg(0); esit(`${et} Vazgeç`, await oku(), { acik: false, n: 2 });
      await ac(); await p.mouse.click(4, 4); await p.waitForTimeout(100); esit(`${et} boşluğa dokunma`, await oku(), { acik: false, n: 2 });
      H.push(...p.hatalar.map(x => `  ✗ ${et} ${x}`)); await p.context().close();
    }
  } finally { await b.close(); }
  return { hatalar: H, ozet: `${n} denetim` };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2], resim: process.argv[3] }).then(r => { console.log(r.hatalar.join('\n') || 'tamam', r.ozet); process.exit(r.hatalar.length ? 1 : 0); });
