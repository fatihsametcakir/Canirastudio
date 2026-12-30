// KURAL (Fatih 23 Aralık): günü geçen manuel ders yeni ödemeyle GERİ GELMEZ. Rakamlı senaryolar + rastgele denge denetimi:
// ödemeden sonraki hak = önceki hak + ödenen ders − gecikmede yanan ders. Mevcut (alanı olmayan) ödemelerin hesabı değişmez.
const { chromium } = require('playwright'); const path = require('path');
async function kos({ dosya = 'test.html' } = {}) {
  const b = await chromium.launch(), hatalar = []; let sayi = 0;
  try {
    const p = await (await b.newContext()).newPage(); p.on('pageerror', e => hatalar.push('  ✗ sayfa hatası: ' + e.message.slice(0, 150)));
    await p.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : require('./ortak').yaziYolu(r)));
    await p.goto('file://' + path.resolve(__dirname, '../..', dosya)); await p.waitForFunction(() => typeof hesaplaKayit === 'function' && document.readyState === 'complete');
    if (!await p.evaluate(() => typeof manuelKuralEkle === 'function')) return { hatalar, ozet: 'kural bu dosyada henüz yok (onay bekliyor)' };
    const r = await p.evaluate(async () => {
      const H = []; let n = 0, saat = 1e12; Date.now = () => (saat += 1000); _poll = () => {}; renderAll = () => {};
      const G = t => { const [y, m, d] = t.split('-').map(Number); return new Date(y, m - 1, d, 12); }, ds = d => bugunTarihDe(d), art = (t, k) => { const d = G(t); d.setDate(d.getDate() + k); return ds(d); };
      let bugun; simdikiZaman = () => G(bugun);
      const kur = ({ od, manuel = 0, tatil = [], gecmis = [], iptal = [] }) => {
        S.ogrenciler = [{ id: 'o', ad: 'A', soyad: 'B', durum: 'aktif' }]; S.tatiller = tatil.map(t => ({ id: t, tarih: t })); S.yoklamalar = [];
        S.ogrenciGecmisi = gecmis.map((g, i) => ({ id: 'g' + i, ogrenciId: 'o', olay: g[0], tarih: g[1], olusturma: i, ...(g[2] ? { sinifId: 's' } : {}) }));
        S.siniflar = [{ id: 's', ad: 'Çarşamba', gun: 'Çarşamba', saat: '20:00', durum: 'aktif', donemBaslangic: '2026-01-07', iptalTarihleri: iptal, kayitlar: [{ id: 'k', ogrenciId: 'o', tip: 'paket', manuelHak: manuel }] }];
        S.odemeler = od.map((o, i) => ({ id: 'p' + i, ogrenciId: 'o', sinifId: 's', odTip: 'aylik', tutar: 1, zincirDevam: true, olusturma: i, ...o }));
      };
      const h = () => { const x = hesaplaKayit('o', 's'); return { hak: x.hak, m: x.manuel || 0, borc: x.borc || 0, bitis: x.bitisTarih }; };
      const ode = (tarih, ders, ek) => { const d = { id: 'y' + S.odemeler.length, ogrenciId: 'o', sinifId: 's', odTip: 'aylik', tutar: 1, zincirDevam: true, tarih, dersSayisiOzel: ders, aylar: ['d1'], olusturma: Date.now(), ...ek }; manuelKuralEkle(d); S.odemeler.push(d); return d; };
      const man = a => { const k = S.siniflar[0].kayitlar[0]; k.manuelHak = (k.manuelHak || 0) + a; k.manuelGecmis = [...(k.manuelGecmis || []), { tur: a > 0 ? 'ekle' : 'cikar', adet: a, tarih: bugun, zaman: Date.now() }]; };
      const esit = (ad, x, y) => { n++; if (JSON.stringify(x) !== JSON.stringify(y)) H.push(`  ✗ ${ad}: beklenen ${JSON.stringify(y)}, gelen ${JSON.stringify(x)}`); };
      const eski = { tarih: '2026-10-21', dersSayisiOzel: 4 }; // 21 Ekim-11 Kasım (4 çarşamba)
      // 1) Nihal: 5 manuel, 4'ünün günü geçti; 10 Aralık'ta 12 ders ödendi → 12 paket + 1 manuel = 13; 23 Aralık'ta 12
      bugun = '2026-12-10'; kur({ od: [eski], manuel: 5 }); esit('ödeme öncesi 1 manuel', [h().hak, h().m], [1, 1]);
      ode('2026-12-10', 12); esit('Nihal: ödeme günü 13 (12+1)', [h().hak, h().m], [13, 1]); bugun = '2026-12-23'; esit('Nihal: 23 Aralık 12 (12+0; manuel 16 Aralıkta bitti)', [h().hak, h().m, h().bitis], [12, 0, '2027-03-10']);
      S.odemeler.pop(); esit('ödeme silinince eski hali', [h().hak, h().bitis], [0, '2026-12-16']);
      // 2) Hepsi tükenmiş, ödeme bir hafta geç: −1 yanar; 2 manuel 18 ve 25 Kasım'da bitti, 2 Aralık −1, 3 Aralık'ta 4 ders → 3
      bugun = '2026-12-03'; kur({ od: [eski], manuel: 2 }); esit('−1', [h().hak, h().borc], [0, 1]); ode('2026-12-03', 4); esit('geç ödeme: 3 ders, manuel 0', [h().hak, h().m], [3, 0]);
      // 3) Erken ödeme (paket bitmeden): manuele dokunulmaz → 1 + 4 + 2 = 7
      bugun = '2026-11-10'; kur({ od: [eski], manuel: 2 }); ode('2026-11-10', 4); esit('erken ödeme 7 (5+2)', [h().hak, h().m], [7, 2]);
      // 4) Ödemeden sonra verilen manuel boşluğa gitmez; düşülen tam 1 düşer
      bugun = '2026-12-10'; kur({ od: [eski], manuel: 5 }); ode('2026-12-10', 12); man(1); esit('sonradan +1', [h().hak, h().m], [14, 2]); man(-1); man(-1); esit('sonradan −1', [h().hak, h().m], [12, 0]); man(-1); man(-1); esit('manuel kalmayınca paketin sonundan', [h().hak, h().m, h().bitis], [10, 0, '2027-02-17']);
      // 4b) uzun pasif (28+ gün) manuel + paketi sıfırlar, geri gelmez; kısa pasif dondurur
      bugun = '2026-12-10'; kur({ od: [eski], manuel: 8, gecmis: [['pasif', '2026-12-19'], ['aktif', '2027-01-30']] }); ode('2026-12-10', 4); bugun = '2027-01-30'; esit('uzun pasif sonrası 0', [h().hak, h().m], [0, 0]); ode('2027-01-30', 4); esit('sonra yeni ödeme 4', [h().hak, h().m], [4, 0]);
      bugun = '2026-12-10'; kur({ od: [eski], manuel: 8, gecmis: [['pasif', '2026-12-18'], ['aktif', '2026-12-28']] }); ode('2026-12-10', 4); bugun = '2026-12-17'; const k1 = h(); bugun = '2026-12-28'; esit('kısa pasif donar', [h().hak, h().m], [k1.hak, k1.m]);
      // 5) Düzeltme yapılmış mevcut öğrenci: eski (alansız) ödeme aynen; bir sonraki ödemede de geri gelmez
      bugun = '2026-12-23'; kur({ od: [eski, { tarih: '2026-12-10', dersSayisiOzel: 4, zincirDevam: false }], manuel: 1 }); esit('mevcut kayıt 3+1', [h().hak, h().m], [4, 1]);
      bugun = '2027-01-14'; const o5 = h(); ode('2027-01-14', 4); esit('sonraki ödeme', h().hak, o5.hak + 4);
      // 6) Üst üste iki yeni ödeme: her boşluk bir kez düşer. 16 Aralık-6 Ocak paket; kalan 1 manuel 13 Ocak'ta biter; 14 Ocak'ta 4 ders → 4
      bugun = '2026-12-10'; kur({ od: [eski], manuel: 5 }); ode('2026-12-10', 4); bugun = '2027-01-14'; esit('ikinci boşluk öncesi 0', [h().hak, h().borc], [0, 0]); ode('2027-01-14', 4); esit('ikinci yeni ödeme 4', [h().hak, h().m], [4, 0]);
      // 7) Öğrenci sınıftan çıkınca eğitmen ders tarihleri kaymaz
      bugun = '2026-12-10'; kur({ od: [{ ...eski, paketTipi: true }], manuel: 3 }); ode('2026-12-10', 4, { paketTipi: true }); const t1 = JSON.stringify(hesaplaOdemeDersTarihleri('o', 's').map(x => x.tarihler)); S.siniflar[0].kayitlar = []; esit('çıkınca ders tarihleri aynı', JSON.stringify(hesaplaOdemeDersTarihleri('o', 's').map(x => x.tarihler)), t1);
      // 8) Taşıma: yalnızca kalan manuel gider
      bugun = '2026-12-10'; kur({ od: [eski], manuel: 5 }); S.siniflar.push({ id: 'z', ad: 'Cuma', gun: 'Cuma', saat: '20:00', durum: 'aktif', donemBaslangic: '2026-01-09', kayitlar: [] });
      ode('2026-12-10', 12); const once = h().hak; let no = 0;
      db = { collection: c => ({ add: async () => ({ id: 'a' + ++no }), doc: id => ({ get: async () => { const x = (S[c] || []).find(z => z.id === id); return { exists: !!x, data: () => x }; }, update: async () => {} }) }) };
      await ogrenciSinifTasiOrtak('o', 's', 'z', 'k'); let hz = hesaplaKayit('o', 'z'); esit('taşıma: hak aynı', [hz.hak, hz.manuel], [once, 1]);
      // 8b) manueller sürerken (paket başlamadan) taşıma: 23 Aralık, 7 manuelin 5'i geçti/bugün hariç → hak ve manuel aynı kalır
      bugun = '2026-12-10'; kur({ od: [eski], manuel: 7 }); S.siniflar.push({ id: 'z', ad: 'Cuma', gun: 'Cuma', saat: '20:00', durum: 'aktif', donemBaslangic: '2026-01-09', kayitlar: [] }); ode('2026-12-10', 4); bugun = '2026-12-22'; const o8 = h();
      esit('manuel sürüyor 2 + 4', [o8.hak, o8.m], [6, 2]); await ogrenciSinifTasiOrtak('o', 's', 'z', 'k'); hz = hesaplaKayit('o', 'z'); esit('başlamamış paketle taşıma', [hz.hak, hz.manuel], [6, 2]);
      // 9) Rastgele denge: hiçbir durumda geçmiş manuel geri gelmez
      let tohum = 7; const rnd = m => (tohum = (tohum * 48271) % 2147483647) % m;
      for (let i = 0; i < 1500; i++) {
        const m = rnd(8), ders = [1, 2, 3, 4, 8, 12][rnd(6)], gec = rnd(90), tatil = []; for (let q = 0; q < rnd(4); q++) tatil.push(art('2026-10-28', 7 * rnd(14)));
        bugun = art('2026-10-21', gec); kur({ od: [eski], manuel: m, tatil: [...new Set(tatil)] }); const a = h(); if (rnd(3) === 0) { man(1); }
        const a2 = h(); ode(bugun, ders); const c = h(); n++;
        // gecikme 28 günü aştıysa yanan ders affedilir (mevcut kural), aşmadıysa borç kadar yanar
        const bek1 = Math.max(0, a2.hak + ders - a2.borc), bek2 = a2.hak + ders; if (c.hak !== bek1 && !(a2.borc >= 4 && c.hak === bek2)) H.push(`  ✗ denge #${i}: manuel ${m}, gün ${bugun}, ders ${ders}, tatil ${tatil}: önce ${JSON.stringify(a2)} sonra ${JSON.stringify(c)}`);
        if (c.m !== a2.m) H.push(`  ✗ #${i} ödeme manuel sayısını değiştirdi: ${a2.m} → ${c.m}`);
        { const t = hesaplaOdemeDersTarihleri('o', 's').flatMap(x => x.tarihler); if (new Set(t).size !== t.length) H.push('  ✗ aynı gün iki kez sayıldı #' + i); }
        const b0 = bugun, yeni = S.odemeler[S.odemeler.length - 1]; for (const g of [7, 21, 49]) { bugun = art(b0, g); const v = h().m; S.odemeler.pop(); const y = h().m; S.odemeler.push(yeni); if (v !== y) H.push(`  ✗ #${i} +${g} gün: ödeme varken manuel ${v}, silinince ${y}`); }
        if (c.hak > 0) { const z = h(); man(-1); const w = h(); if (z.hak > 0 && S.siniflar[0].kayitlar[0].manuelHak >= 0 && m > 0 && w.hak > z.hak) H.push('  ✗ −1 hakkı artırdı #' + i); if (z.hak > 0 && w.hak !== z.hak - 1) H.push(`  ✗ −1 tam 1 düşürmedi #${i}: ${JSON.stringify(z)} → ${JSON.stringify(w)}`); man(1); if (h().hak !== z.hak) H.push('  ✗ −1 +1 eşit değil #' + i); }
        bugun = b0; S.odemeler.pop(); if (JSON.stringify(h()) !== JSON.stringify(a2)) H.push('  ✗ silince geri dönmedi #' + i);
      }
      // 10) 23 Aralık'ta raporla elle düzeltilen durumlar: eski (alansız) ödemeler + boşluk + elle düşme. Kural şu anki hakkı değiştirmez;
      //     sonraki ödeme tam ödenen kadar ekler, düşülen ya da geçmiş manuel geri gelmez.
      const e2 = (t, d) => ({ tarih: t, dersSayisiOzel: d, zincirDevam: false });
      for (const [ad, od, m, dus, bekHak] of [
        ['Nihal (hepsi düşüldü)', [eski, e2('2026-12-10', 12)], 5, 5, [11, 0]], ['Nihal (1 geri verilirse)', [eski, e2('2026-12-10', 12)], 5, 4, [12, 1]],
        ['Akın', [e2('2026-09-02', 4), e2('2026-12-02', 4)], 2, 2, [1, 0]], ['Volkan (yalnız manuel, 1 düşüldü)', [eski], 6, 1, [0, 0]]]) {
        bugun = '2026-12-23'; kur({ od, manuel: m }); for (let i = 0; i < dus; i++) man(-1); esit(ad + ': şu an', [h().hak, h().m], bekHak);
        for (const g of [0, 7, 21, 35, 70]) { bugun = art('2026-12-23', g); const o = h(); ode(bugun, 4); const c = h(); n++; if (c.hak > o.hak + 4 || (o.borc === 0 && c.hak !== o.hak + 4)) H.push(`  ✗ ${ad} +${g} gün: ${JSON.stringify(o)} → ${JSON.stringify(c)}`); S.odemeler.pop(); }
      }
      for (let i = 0; i < 1500; i++) {
        const m = rnd(9), dus = rnd(m + 1); bugun = '2026-12-23'; kur({ od: [e2('2026-08-05', 4), e2(art('2026-09-02', rnd(60)), 4), e2(art('2026-11-04', rnd(40)), [4, 8, 12][rnd(3)])], manuel: m }); for (let q = 0; q < dus; q++) man(-1);
        bugun = art('2026-12-23', rnd(120)); const o = h(); ode(bugun, 4); const c = h(); n++;
        if (c.hak !== Math.max(0, o.hak + 4 - o.borc) && !(o.borc >= 4 && c.hak === o.hak + 4)) H.push(`  ✗ eski ödemeli denge #${i}: ${JSON.stringify(o)} → ${JSON.stringify(c)}`); S.odemeler.pop(); if (JSON.stringify(h()) !== JSON.stringify(o)) H.push('  ✗ geri dönmedi');
      }
      return { H, n };
    });
    hatalar.push(...r.H.slice(0, 12)); sayi = r.n;
  } finally { await b.close(); }
  return { hatalar, ozet: sayi + ' denetim' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html' }).then(r => { console.log(r.ozet + '\n' + r.hatalar.join('\n')); process.exit(r.hatalar.length ? 1 : 0); });
