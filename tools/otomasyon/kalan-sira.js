// Sınıf detayı ve Ödemeler (Fatih 11:05) öğrenci listeleri kalan derse göre azdan çoğa (Fatih 28 Aralık 11:00): −2, −1, 0, 1 … 4; eşitse ada göre; Tek Ders en altta
const { tarayici, sayfaAc, bugunKur } = require('./ortak');
async function kos({ dosya = 'test.html', resim } = {}) {
  const b = await tarayici(), H = []; let n = 0; const ok = (k, m) => { n++; if (!k) H.push('  ✗ ' + m); };
  try {
    for (const [dil, tema] of [['tr', 'varsayilan'], ['ru', 'white']]) {
      const p = await sayfaAc(b, dosya, { genislik: 360, yukseklik: 780 }); await bugunKur(p, '2026-12-28');
      if (!await p.evaluate(() => typeof sinifKalanSira === 'function')) return { hatalar: ['  ✗ sinifKalanSira yok'], ozet: '' };
      await p.evaluate(([d, t]) => {
        _poll = () => {}; LANG = d; applyLang(); temaUygula(t);
        // ad: [kalan, borç, tip, ödemesi var mı, donuk]
        window.__V = { Dort: [4, 0, 'paket', 1], Tekin: [4, 0, 'tek', 1], Sifir: [0, 0, 'paket', 1], Nilay: [0, 0, 'paket', 0], EksiBir: [0, 1, 'paket', 1], Zeki: [1, 0, 'paket', 1], Ali: [1, 0, 'paket', 1], EksiIki: [0, 2, 'paket', 1], Derya: [2, 0, 'paket', 1, 1], Uc: [3, 0, 'paket', 1], Pasif: [0, 3, 'paket', 1] };
        S.ogrenciler = Object.keys(__V).map(a => ({ id: a, ad: a, soyad: '', durum: a === 'Pasif' ? 'pasif' : 'aktif', cinsiyet: 'k' })); S.egitmenler = [{ id: 'e', ad: 'Can', basEgitmen: true }];
        S.siniflar = [{ id: 's', ad: 'Salı 21.00', gun: 'Salı', saat: '21:00', durum: 'aktif', egitmenId: 'e', paket: 2000, tekders: 600, donemBaslangic: '2026-10-06', acilisTarihi: '2026-10-06', kayitlar: Object.entries(__V).map(([a, v]) => ({ id: 'k' + a, ogrenciId: a, tip: v[2], hak: v[0], donduruldu: !!v[4] })) }];
        S.odemeler = Object.entries(__V).filter(x => x[1][3]).map(([a]) => ({ id: 'o' + a, ogrenciId: a, sinifId: 's', tarih: '2026-12-01', tutar: 2000, tip: 'paket', donemler: [] }));
        hesaplaKayit = o => ({ hak: __V[o][0], borc: __V[o][1], bitisTarih: '2027-01-12' });
        window.__once = JSON.stringify(S.siniflar[0].kayitlar); openSinifDetay('s');
      }, [dil, tema]);
      await p.waitForTimeout(1200);
      const r = await p.evaluate(() => ({ L: [...document.querySelectorAll('#sinif-detay-content .cs-item')].map(x => x.querySelector('.og-ad-r').textContent.trim()), R: [...document.querySelectorAll('#sinif-detay-content .cs-item .badge')].map(x => x.textContent.trim()), ayni: JSON.stringify(S.siniflar[0].kayitlar) === __once, tas: document.documentElement.scrollWidth > innerWidth + 1 }));
      ok(r.L.join() === 'EksiIki,EksiBir,Nilay,Sifir,Ali,Zeki,Derya,Uc,Dort,Tekin', dil + ' sıra: ' + r.L); if (dil === 'tr') ok(/^−2 .*−1 /.test(r.R.join(' ')), 'rozetler: ' + r.R);
      await p.evaluate(() => { goTo('odemeler'); ODEME_ACIK.add('s'); renderOdemeler(); }); await p.waitForTimeout(900);
      const o = await p.evaluate(() => ({ L: [...document.querySelectorAll('#odeme-content .odeme-card .og-ad-r')].map(x => x.textContent.trim()), dug: [...document.querySelectorAll('#odeme-content .odeme-card')].map(c => { const g = c.querySelector('.btn.b-ok'); return [c.querySelector('.og-ad-r').textContent.trim(), c.className.match(/oc-(odendi|bekliyor|dondu)/)[1], g ? getComputedStyle(g).backgroundColor : '']; }), et: document.querySelectorAll('#odeme-content .oy-etiket').length, tas: document.documentElement.scrollWidth > innerWidth + 1 }));
      ok(o.L.join() === r.L.join() && !o.et && !o.tas, dil + ' Ödemeler sırası: ' + o.L + ' başlık ' + o.et);
      // Fatih 28 Aralık 11:57: bu ay ödemesi olsa da paketi bitenin kartı ve 'Ödeme Al' düğmesi, ödeme bekleyeninkiyle aynı
      const D = Object.fromEntries(o.dug.map(x => [x[0], x])); ok(['EksiIki', 'EksiBir', 'Sifir'].every(a => D[a][1] === 'bekliyor' && D[a][2] && D[a][2] === D.Nilay[2]) && ['Ali', 'Dort', 'Tekin'].every(a => D[a][1] === 'odendi' && D[a][2] !== D.Nilay[2]), dil + ' kart/düğme: ' + JSON.stringify(o.dug));
      if (resim) await p.screenshot({ path: `${resim}_od_${dil}.png`, fullPage: true });
      ok(r.ayni && await p.evaluate(() => JSON.stringify(S.siniflar[0].kayitlar) === __once), 'kayıtların saklanan sırası değişti'); ok(!r.tas && !p.hatalar.length, dil + ' taşma/hata ' + p.hatalar); if (resim) await p.screenshot({ path: `${resim}_${dil}.png`, fullPage: true });
    }
  } finally { await b.close(); }
  return { hatalar: H, ozet: `${n} denetim` };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html', resim: process.argv[3] }).then(r => { console.log(r.hatalar.join('\n') || 'tamam', r.ozet); process.exit(r.hatalar.length ? 1 : 0); });
