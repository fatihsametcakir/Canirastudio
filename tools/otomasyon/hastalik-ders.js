// Hastalık (raporlu) hediye ders (Fatih 24 Aralık 23:37): 1 ders, her 4 derslik pakette bir kez; hesap normal 1 hediye dersle birebir aynı.
const { tarayici, sayfaAc, bugunKur } = require('./ortak');
async function kos({ dosya = 'test.html' } = {}) {
  const b = await tarayici(); const hatalar = []; let n = 0;
  try {
    for (const dil of ['tr', 'en', 'ru']) {
      const p = await sayfaAc(b, dosya); const js = []; p.on('pageerror', e => js.push(e.message)); await p.setViewportSize({ width: 360, height: 800 }); await bugunKur(p, '2026-12-17');
      if (!await p.evaluate(() => typeof hastaEngel === 'function')) return { hatalar, ozet: 'bu dosyada henüz yok (onay bekliyor)' };
      const r = await p.evaluate(async dil => {
        const H = []; let n = 0; const esit = (ad, x, y) => { n++; if (JSON.stringify(x) !== JSON.stringify(y)) H.push(`  ✗ [${dil}] ${ad}: beklenen ${JSON.stringify(y)}, gelen ${JSON.stringify(x)}`); };
        LANG = dil; applyLang(); const bekle = ms => new Promise(r => setTimeout(r, ms)), el = i => document.getElementById(i), tost = []; showToast = m => tost.push(m); _poll = () => {}; yazabilir = () => true;
        const od = (id, tarih, ek) => ({ id, ogrenciId: 'o', sinifId: 's', tarih, tutar: 2000, odTip: 'aylik', tip: 'grup', zincirDevam: true, sinir4: true, olusturma: +id.slice(1), aylar: ['d' + id.slice(1)], ...ek });
        const hed = (id, tarih, ek) => od(id, tarih, { tutar: 0, hediye: true, odTip: 'tekders', aylar: [], dersSayisiOzel: 1, ...ek });
        S.ogrenciler = [{ id: 'o', ad: 'Aleksandra', soyad: 'Karaosmanoğlu', durum: 'aktif', tel: '5551112233' }]; S.tatiller = []; S.ogrenciGecmisi = []; S.yoklamalar = []; S.egitmenler = []; S.ozelPaketler = [];
        S.siniflar = [{ id: 's', ad: 'Can & Ira Çarşamba 20:00', gun: 'Çarşamba', saat: '20:00', durum: 'aktif', donemBaslangic: '2026-09-02', kayitlar: [{ id: 'k', ogrenciId: 'o', tip: 'paket' }] }];
        // paket 1: 25 Kasım, 2, 9, 16 Aralık · paket 2: 23, 30 Aralık, 6, 13 Ocak
        S.odemeler = [od('p1', '2026-11-25'), od('p2', '2026-12-17')];
        esit('paketler', ['2026-11-24', '2026-11-25', '2026-12-17', '2026-12-22', '2026-12-23', '2027-03-01'].map(t => (hastaPaketi('o', 's', t) || [])[0] || null), [null, '2026-11-25', '2026-11-25', '2026-11-25', '2026-12-23', '2026-12-23']);
        esit('ilk kez serbest', hastaEngel('o', 's', '2026-12-17'), ''); esit('paketsiz', hastaEngel('o', 's', '2026-11-20') !== '', true);
        const olc = () => { const h = hesaplaKayit('o', 's'); return [h.hak, h.bitisTarih, h.hediye, hesaplaOdemeDersTarihleri('o', 's').map(x => x.tarihler)]; };
        S.odemeler.push(hed('p3', '2026-12-17')); const duz = olc(); S.odemeler[2].hastalik = true; esit('hediye dersle aynı hesap', olc(), duz); esit('5 ders, 20 Ocak', duz.slice(0, 2), [5, '2027-01-20']);
        esit('aynı pakette ikinci yok', hastaEngel('o', 's', '2026-12-10') !== '' && hastaEngel('o', 's', '2026-12-17') !== '', true); esit('yeni pakette var', hastaEngel('o', 's', '2026-12-23'), ''); esit('kendisini düzenlerken', hastaEngel('o', 's', '2026-12-17', 'p3'), '');
        S.odemeler[2].hastalik = false; esit('normal hediye saymaz', hastaEngel('o', 's', '2026-12-17'), ''); S.odemeler.pop();
        // 12 derslik tek ödeme: her 4 derste bir
        S.odemeler = [od('p1', '2026-11-25', { aylar: ['d1', 'd2', 'd3'] }), hed('p3', '2026-12-10', { hastalik: true })]; esit('12 derslikte 4 dersin içi', hastaEngel('o', 's', '2026-12-16') !== '', true); esit('sonraki 4 ders', hastaEngel('o', 's', '2026-12-23'), '');
        // ekran
        S.odemeler = [od('p1', '2026-11-25'), od('p2', '2026-12-17')]; openOdemeModal('o', 's'); await bekle(700);
        const gor = i => el(i).getBoundingClientRect().height > 0; esit('hediyesiz gizli', gor('od-hasta-satir'), false);
        el('od-hediye').checked = true; odHediyeDegisti(); esit('dönemde gizli', gor('od-hasta-satir'), false); document.querySelector('#od-hediye-tur [data-t=tekders]').click(); await bekle(200); esit('1–3 derste görünür', [gor('od-hasta-satir'), gor('od-th-adet-satir')], [true, true]);
        odThAdetSec(3); el('od-hasta').click(); await bekle(300); esit('1 derse sabit', [el('od-th-adet').value, gor('od-th-adet-satir')], ['1', false]);
        const sat = el('od-hasta-satir'), kut = () => { const r = sat.getBoundingClientRect(); return [...sat.querySelectorAll('b,small')].filter(e => e.getBoundingClientRect().right > r.right || e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display === 'block').length; }; esit('taşma', [kut(), sat.getBoundingClientRect().right <= 360], [0, true]); if (dil !== 'tr') esit('çeviri', /Hastalık|pakette|ders\b/.test(sat.innerText), false);
        const v = odemeFormVeri('s', 'o', 0); esit('kayıt', [v.hastalik, v.hediye, v.dersSayisiOzel, v.odTip, v.tutar], [true, true, 1, 'tekders', 0]);
        S.odemeler.push({ ...v, id: 'p3', tarih: '2026-12-17' }); el('od-tarih').value = '2026-12-17'; odHastaCiz(); esit('uyarı görünür', !!sat.querySelector('.od-hasta-yok'), true); esit('uyarıda taşma', kut(), 0); el('od-not').value = 'Rapor'; await saveOdeme(); esit('kaydetmez', [S.odemeler.length, tost.length], [3, 1]);
        closeModal('m-odeme'); openOdemeModal('o', 's', 'p3'); await bekle(500); esit('düzenlemede işaretli', [el('od-hasta').checked, odemeFormVeri('s', 'o', 0).hastalik], [true, true]); esit('farksız', onayFarklar(S.odemeler[2], { ...odemeFormVeri('s', 'o', 0) }).length, 0);
        el('od-hasta').click(); esit('kaldırılınca fark', onayFarklar(S.odemeler[2], odemeFormVeri('s', 'o', 0)).length, 1);
        esit('etiket', odTutarMetni(S.odemeler[2]), { tr: '🎁 Hastalık (Raporlu)', en: '🎁 Sick (With Report)', ru: '🎁 Болезнь (со справкой)' }[dil]);
        S.siniflar[0].kayitlar[0].tip = 'tek'; closeModal('m-odeme'); openOdemeModal('o', 's'); el('od-hediye').checked = true; odHediyeDegisti(); esit('tek ders öğrencisinde yok', gor('od-hasta-satir'), false);
        return { H, n };
      }, dil);
      hatalar.push(...r.H, ...js.map(x => `  ✗ [${dil}] sayfa hatası: ${x}`)); n += r.n;
      if (process.env.EKRAN) { await p.evaluate(() => { S.siniflar[0].kayitlar[0].tip = 'paket'; S.odemeler.pop(); openOdemeModal('o', 's'); const h = document.getElementById('od-hediye'); h.checked = true; odHediyeDegisti(); document.querySelector('#od-hediye-tur [data-t=tekders]').click(); document.getElementById('od-hasta').click(); }); await p.waitForTimeout(900); await p.screenshot({ path: `/tmp/hs-${dil}.png` }); }
      await p.close();
    }
  } finally { await b.close(); }
  return { hatalar, ozet: n + ' denetim' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html' }).then(r => { console.log(r.ozet); r.hatalar.forEach(h => console.log(h)); process.exit(r.hatalar.length ? 1 : 0); });
