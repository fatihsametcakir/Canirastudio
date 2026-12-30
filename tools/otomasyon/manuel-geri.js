// Veri Kontrolü → 'Yeni ödemeyle geri gelen manuel dersler' raporu: doğru öğrencileri, doğru rakamla listeler; hiçbir kaydı değiştirmez (Fatih 23 Aralık).
const { chromium } = require('playwright'); const path = require('path');
async function kos({ dosya = 'test.html' } = {}) {
  const b = await chromium.launch(), hatalar = [];
  try {
    const p = await (await b.newContext({ viewport: { width: 360, height: 780 } })).newPage();
    p.on('pageerror', e => hatalar.push('  ✗ sayfa hatası: ' + e.message.slice(0, 150)));
    await p.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : require('./ortak').yaziYolu(r)));
    await p.goto('file://' + path.resolve(__dirname, '../..', dosya)); await p.waitForFunction(() => typeof veriKontrolHesapla === 'function' && document.readyState === 'complete');
    const o = await p.evaluate(() => {
      simdikiZaman = () => new Date(2026, 11, 23, 12); S.tatiller = []; S.ozelSeanslar = []; S.ozelPaketler = []; S.egitmenler = [];
      const ids = ['nihal', 'devam', 'tek', 'sonra', 'bir', 'tekders', 'duzelmis', 'fazla', 'hepsi'];
      S.ogrenciler = ids.map(i => ({ id: i, ad: i, soyad: '', durum: 'aktif' }));
      S.siniflar = [{ id: 's', ad: 'Çarşamba', gun: 'Çarşamba', saat: '20:00', durum: 'aktif', donemBaslangic: '2026-01-07', kayitlar: ids.map(i => ({ id: 'k' + i, ogrenciId: i, tip: 'paket', manuelHak: { bir: 1, duzelmis: 1, fazla: 0, hepsi: 3 }[i] ?? 5, manuelGecmis: ['duzelmis', 'fazla', 'hepsi'].includes(i) ? [{ tur: 'ekle', adet: 5, tarih: '2026-10-28', zaman: 1 }, { tur: 'cikar', adet: { duzelmis: -4, fazla: -5, hepsi: -2 }[i], tarih: '2026-12-23', zaman: 2 }] : [] })) }];
      const e = (og, t, x) => ({ id: og + t, ogrenciId: og, sinifId: 's', odTip: 'aylik', tutar: 1, tarih: t, ...x }), es = { aylar: ['2026-11'] }, uc = { aylar: ['2027-01', '2027-02', '2027-03'] };
      S.odemeler = []; for (const x of ['nihal', 'sonra', 'bir', 'duzelmis', 'fazla', 'hepsi']) S.odemeler.push(e(x, '2026-10-21', es), e(x, '2026-12-10', uc));
      S.odemeler.push(e('devam', '2026-10-21', es), e('devam', '2026-12-10', { ...uc, zincirDevam: true }), e('tek', '2026-10-21', es), e('tekders', '2026-11-11', { odTip: 'tekders' }), e('tekders', '2026-12-10', uc));
      S.ogrenciGecmisi = []; const g = (og, t, n) => { for (let i = 0; i < n; i++) S.ogrenciGecmisi.push({ ogrenciId: og, sinifId: 's', olay: 'hak_degisti', ozet: '+1 ders hakkı (manuel)', tarih: t, olusturma: +new Date(t) + i, kullanici: 'a@b.c' }); };
      g('nihal', '2026-10-28', 5); g('sonra', '2026-12-15', 5); g('bir', '2026-12-09', 1);
      const once = JSON.stringify([S.siniflar, S.odemeler]); const r = veriKontrolHesapla().manuelGeri.map(x => x.ad + ':' + x.fark + ':' + x.not.split('\n').slice(0, 2).join('|'));
      const ayni = once === JSON.stringify([S.siniflar, S.odemeler]); veriKontrolAc();
      return { r, ayni, tasma: [...document.querySelectorAll('#veri-kontrol div')].filter(x => x.clientWidth && x.scrollWidth > x.clientWidth + 1).length };
    });
    // Akın (24 Aralık): 30 Eylül-4 Kasım arası pasifti; o haftalar manuel kullanımı sayılmaz → 2 ders haksız düşülmüş. 25 Kasım'da paket biter, 2 ve 9 Aralık manuel, 16 ve 23 Aralık paket → 24 Aralık'ta 2 kalır
    const ak = await p.evaluate(() => {
      simdikiZaman = () => new Date(2026, 11, 24, 12); const z = (g, s) => +new Date(2026, 11, g, s), k = { id: 'ka', ogrenciId: 'akin', tip: 'paket', manuelHak: 2 };
      S.ogrenciler = [{ id: 'akin', ad: 'akin', soyad: '', durum: 'aktif' }]; S.siniflar = [{ id: 's', ad: 'Çarşamba', gun: 'Çarşamba', saat: '20:00', durum: 'aktif', donemBaslangic: '2026-01-07', kayitlar: [k] }];
      S.ogrenciGecmisi = [{ ogrenciId: 'akin', olay: 'pasif', tarih: '2026-09-30', olusturma: 1 }, { ogrenciId: 'akin', olay: 'aktif', tarih: '2026-11-04', olusturma: 2 }];
      const od = (id, t, x) => ({ id, ogrenciId: 'akin', sinifId: 's', odTip: 'aylik', tutar: 1, tarih: t, dersSayisiOzel: 4, aylar: ['d' + id], olusturma: +id, ...x });
      S.odemeler = [od('1', '2026-09-02'), od('2', '2026-11-04'), od('3', '2026-12-16', { zincirDevam: true })]; const R = () => { const h = hesaplaKayit('akin', 's'); return [h.hak, h.bitisTarih]; }, L = () => veriKontrolHesapla().manuelGeri.map(x => x.fark), o = [];
      o.push(R(), L()); k.manuelHak = 0; k.manuelGecmis = [{ tur: 'cikar', adet: -1, tarih: '2026-12-23', zaman: z(23, 23) }, { tur: 'cikar', adet: -1, tarih: '2026-12-23', zaman: z(23, 23) + 1 }]; o.push(R()[0], L());
      const y = S.odemeler.pop(); Date.now = () => z(24, 11); manuelKuralEkle(y); S.odemeler.push(y); o.push(R()[0], L());
      k.manuelHak = 2; [1, 2].forEach(i => k.manuelGecmis.push({ tur: 'ekle', adet: 1, tarih: '2026-12-24', zaman: z(24, 13) + i })); o.push(R(), L()); return o;
    });
    const akb = [[2, '2027-01-06'], [], 0, [-2], 0, [-2], [2, '2027-01-06'], []];
    if (JSON.stringify(ak) !== JSON.stringify(akb)) hatalar.push('  ✗ Akın: ' + JSON.stringify(ak) + ' beklenen ' + JSON.stringify(akb));
    // 24 Aralık ekran görüntüsündeki dört kayıt (haklar kuraldan elle): Adem 24 Ara+31 Ara+7 Oca=3; Akın 16 ve 23 Aralık paketle geçti, 2 hediye 30 Ara+6 Oca=2; Volkan'ın 3 manueli 18 Kasım'da biter → 5 ders gecikme, −4 ve altı listelenmez
    const dort = await p.evaluate(() => {
      const G = t => { const [y, m, d] = t.split('-').map(Number); return new Date(y, m - 1, d, 12); }, o = []; simdikiZaman = () => G('2026-12-24'); S.tatiller = [];
      const K = (gun, od, man, gir, gec = [], iptal = []) => {
        S.ogrenciler = [{ id: 'o', ad: 'A', durum: 'aktif' }]; S.ogrenciGecmisi = gec.map((g, i) => ({ ogrenciId: 'o', olay: g[0], tarih: g[1], olusturma: i }));
        S.siniflar = [{ id: 's', ad: 'x', gun, saat: '20:00', durum: 'aktif', donemBaslangic: '2026-01-07', iptalTarihleri: iptal, kayitlar: [{ id: 'k', ogrenciId: 'o', tip: 'paket', manuelHak: man, manuelGecmis: gir.map((g, i) => ({ adet: g[0], tarih: g[1], zaman: +G(g[1]) + i })) }] }];
        S.odemeler = od.map(([t, n, e], i) => ({ id: 'p' + i, ogrenciId: 'o', sinifId: 's', odTip: 'aylik', tarih: t, tutar: 1, dersSayisiOzel: n, zincirDevam: true, olusturma: +G(t), ...e }));
        const h = hesaplaKayit('o', 's'); o.push([h.hak, veriKontrolHesapla().manuelGeri.map(x => x.fark)]);
      };
      const ek = n => Array(Math.abs(n)).fill([Math.sign(n), '2026-12-23']), pr = [['2026-09-24', 4], ['2026-12-10', 4]], ilk = [[1, '2026-12-02'], [1, '2026-12-03']], ip = ['2026-10-29', '2026-11-26'];
      K('Perşembe', pr, 1, [...ilk, ...ek(3), ...ek(-8)], [], ip); K('Perşembe', pr, 1, [...ilk, ...ek(-8), ...ek(3)], [], ip); K('Perşembe', pr, 0, [...ilk, ...ek(3), ...ek(-9)], [], ip);
      const g17 = n => Array(Math.abs(n)).fill([Math.sign(n), '2026-12-17']); // 23 Aralık'tan önce aynı gün eklenip geri alınan 3 ders (24 Aralık 14:46 ekranı)
      K('Perşembe', pr, 1, [...ilk, ...g17(3), ...g17(-3), ...ek(-5)], [], ip); K('Perşembe', pr, 1, [...ilk, ...g17(-3), ...g17(3), ...ek(-5)], [], ip);
      const ps = [['pasif', '2026-09-30'], ['aktif', '2026-11-04']], ao = [['2026-09-02', 4], ['2026-11-04', 4], ['2026-12-16', 4]], hd = n => ['2026-12-24', n, { hediye: true, tutar: 0 }];
      K('Çarşamba', [...ao, hd(2)], 0, ek(-2), ps); K('Çarşamba', [...ao, hd(1)], 0, ek(-2), ps);
      K('Çarşamba', [['2026-07-29', 4], ['2026-09-02', 4], ['2026-10-28', 1, { zincirDevam: false }]], 8, []);
      return o;
    });
    const dortB = [[3, []], [3, []], [2, [-1]], [3, []], [3, []], [2, []], [1, [-1]], [0, []]];
    if (JSON.stringify(dort) !== JSON.stringify(dortB)) hatalar.push('  ✗ 24 Aralık kayıtları: ' + JSON.stringify(dort) + ' beklenen ' + JSON.stringify(dortB));
    // Kuraldan elle: paket 11 Kasım'da biter; 18, 25 Kasım, 2, 9 Aralık manuelle geçer → 16 yerine 11 paket + 1 manuel = 12
    // Elle düşülenler: 4 düşülmüş → listede yok; 5 düşülmüş → 1 eksik; 2 düşülmüş → 2 fazla
    const bek = ['fazla:-1:Şu an: 11|Olması gereken: 12 (11 paket + 1 manuel)', 'nihal:4:Şu an: 16 (11 paket + 5 manuel)|Olması gereken: 12 (11 paket + 1 manuel)', 'hepsi:2:Şu an: 14 (11 paket + 3 manuel)|Olması gereken: 12 (11 paket + 1 manuel)', 'bir:1:Şu an: 12 (11 paket + 1 manuel)|Olması gereken: 11'];
    if (JSON.stringify(o.r) !== JSON.stringify(bek)) hatalar.push('  ✗ rapor: ' + JSON.stringify(o.r));
    if (!o.ayni) hatalar.push('  ✗ rapor kayıtları değiştirdi'); if (o.tasma) hatalar.push('  ✗ taşma: ' + o.tasma);
  } finally { await b.close(); }
  return { hatalar, ozet: '18 öğrenci tipi' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html' }).then(r => { console.log(r.ozet + '\n' + r.hatalar.join('\n')); process.exit(r.hatalar.length ? 1 : 0); });
