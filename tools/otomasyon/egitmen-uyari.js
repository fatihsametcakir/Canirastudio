// Sınıf Detayları'nda '(Ödenmemiş eğitmen tutarı: 5.308 ₺)' tek satır, kutudan taşmaz (Fatih 25 Aralık 15:33: ₺ alt satıra düşüyordu)
const { tarayici, sayfaAc, bugunKur } = require('./ortak');
async function kos({ dosya = 'test.html', resim } = {}) {
  const b = await tarayici(), H = []; let n = 0;
  try {
    for (const dil of ['tr', 'en', 'ru']) for (const tema of ['varsayilan', 'white']) for (const tutar of [5308, 125308, 1250000]) {
      const p = await sayfaAc(b, dosya, { genislik: 360, yukseklik: 780 }), et = `${dil}/${tema}/${tutar}`; await bugunKur(p, '2026-12-25');
      // gerçek yazı tipi (Fraunces) test makinesinde yok: harf aralığıyla en az onun kadar genişletilir
      await p.addStyleTag({ content: '.eg-odenmemis{letter-spacing:.35px}' });
      const r = await p.evaluate(async ([d, t, m]) => {
        _poll = () => {}; LANG = d; applyLang(); temaUygula(t);
        S.egitmenler = [{ id: 'e', ad: 'Fatih Samet ÇAKIR', basEgitmen: false }, { id: 'e2', ad: 'Sidoş' }]; S.ogrenciler = [{ id: 'a', ad: 'A', soyad: 'B', durum: 'aktif' }];
        S.siniflar = [{ id: 's', ad: 'Fatih & Sidar Cuma 20.00', gun: 'Cuma', saat: '20:00', durum: 'aktif', paket: 1500, egitmenId: 'e', egitmen2Id: 'e2', asistanPct: 30, donemBaslangic: '2026-06-05', acilisTarihi: '2026-06-05', kayitlar: [{ ogrenciId: 'a', tip: 'paket' }] }];
        S.odemeler = [{ id: 'p', ogrenciId: 'a', sinifId: 's', tutar: 17800, tarih: '2026-12-04', odTip: 'aylik', aylar: ['d6'], olusturma: 1 }]; egOdenmemisToplam = () => m;
        openSinifDetaylari(); await new Promise(r => setTimeout(r, 1500)); const B = () => { const k = document.querySelector('#pg-sinif-detaylari .gr-kart-baslik .eg-odenmemis'); if (!k) return null; const s = k.querySelector('.tek-satir-sigdir') || k, a = document.createRange(); a.selectNodeContents(s);
          return { satir: new Set([...a.getClientRects()].map(x => Math.round(x.top / 6))).size, tasma: s.scrollWidth > s.clientWidth + 1, kart: k.getBoundingClientRect().right > k.closest('.gr-kart-baslik').lastElementChild.getBoundingClientRect().left + 1, metin: s.textContent, punto: parseFloat(getComputedStyle(s).fontSize) }; };
        return B(); }, [dil, tema, tutar]);
      n++; if (!r) H.push(`  ✗ ${et} etiket çizilmedi`); else { if (r.satir !== 1 || r.tasma || r.kart) H.push(`  ✗ ${et} ${JSON.stringify(r)}`); if (!/₺\)$/.test(r.metin)) H.push(`  ✗ ${et} ₺ yok: ${r.metin}`); if (r.punto < 7.5) H.push(`  ✗ ${et} yazı çok küçük: ${r.punto}`); if (dil !== 'tr' && /Ödenmemiş/.test(r.metin)) H.push(`  ✗ ${et} Türkçe: ${r.metin}`); }
      H.push(...p.hatalar.map(x => `  ✗ ${et} ${x}`)); if (resim && tutar === 5308) await p.screenshot({ path: `${resim}_${dil}_${tema}.png` }); if (process.env.AYRINTI) console.log(et, JSON.stringify(r)); await p.context().close();
    }
    // Eksi kâr notu nedeni doğru söyler (Fatih 26 Aralık 02:13): 27.600−19.600−5.342=2.658 kaldı, 5.308 eğitmen ödemesi −2.650 yaptı
    const p = await sayfaAc(b, dosya, { genislik: 360, yukseklik: 780 });
    const z = await p.evaluate(() => { const d = { sinifGelir: 27600, kira: 19600, pratikPay: 5342, bolunenPay: 0, basEgitmenKar: -2650 }; return ['tr', 'en', 'ru'].map(l => { LANG = l; return [zararNotu(d), zararNotu({ ...d, sinifGelir: 20000, basEgitmenKar: -4942 }) === t('gg_zarar_not'), zararNotu({ ...d, bolunenPay: 3000 }) === t('gg_zarar_not')]; }); });
    n += 3; if (z[0][0] !== '⚠ Bu ay gelir kira ve pratiği karşıladı. Eğitmen ödemeleriyle birlikte 2.650 ₺ eksiye düştü.') H.push('  ✗ eksi notu ' + z[0][0]);
    z.forEach((x, i) => { if (!/2.650 ₺/.test(x[0]) || !x[1] || !x[2] || (i && /[ğış]/.test(x[0]))) H.push('  ✗ eksi notu ' + JSON.stringify(x)); }); await p.context().close();
  } finally { await b.close(); }
  return { hatalar: H, ozet: `${n} denetim` };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2], resim: process.argv[3] }).then(r => { console.log(r.hatalar.join('\n') || 'tamam', r.ozet); process.exit(r.hatalar.length ? 1 : 0); });
