// Ödeme / ders hakkı kural senaryoları. Beklenen değerler CLAUDE.md kurallarından ELLE türetilmiştir
// (kodun çıktısı kopyalanmadı). Kullanım: node tools/otomasyon/senaryo.js [test.html|index.html]
// Hem test.html hem canlı index.html'de AYNI sonucu vermeli (kırmızı çizgi: mevcut haklar değişmez).
const { tarayici, sayfaAc, KOK } = require('./ortak');

// bugun = sahte "bugün"; gun = sınıf günü; od = ödemeler; beklenen: hak/bitis/borc (borc = ekranda −N)
const SENARYO = [
  // --- Zamanında ödeme ---
  { ad: 'Zamanında ödeme: 4 ders, 3 geçti → 1 kaldı', gun: 'Çarşamba', bugun: '2026-12-17', od: [['2026-12-02']], bek: { hak: 1, bitis: '2026-12-23', borc: 0 } },
  { ad: 'Paket bitti: 4 ders geçti → 0, gecikme yok', gun: 'Çarşamba', bugun: '2026-12-24', od: [['2026-12-02']], bek: { hak: 0, bitis: '2026-12-23', borc: 0 } },
  { ad: 'Ödeme gelmeden 5. ders geçti → −1', gun: 'Çarşamba', bugun: '2026-12-31', od: [['2026-12-02']], bek: { hak: 0, bitis: '2026-12-23', borc: 1 } },
  // --- Geç ödeme (1–2 hafta): paket kaymaz, önceki bitişten devam ---
  { ad: 'Geç ödeme (2 hafta): paket kaymıyor, kalan = 4 − geçen', gun: 'Çarşamba', bugun: '2026-12-17', od: [['2026-11-04'], ['2026-12-09']], bek: { hak: 1, bitis: '2026-12-23', borc: 0 } },
  { ad: 'Ödeme bekleyen öğrenci −1/−2/−3 görünür (3 ders geçti → −3)', gun: 'Çarşamba', bugun: '2026-12-17', od: [['2026-11-04']], bek: { hak: 0, bitis: '2026-11-25', borc: 3 } },
  // --- Yoklamaya göre değil takvime göre düşer ---
  { ad: 'Yoklama kaydı olmasa da (gelmedi) ders yanar: sonuç aynı', gun: 'Çarşamba', bugun: '2026-12-17', od: [['2026-12-02']], yoklama: false, bek: { hak: 1, bitis: '2026-12-23', borc: 0 } },
  { ad: 'Yoklama (geldi) işaretli olsa da hak aynı', gun: 'Çarşamba', bugun: '2026-12-17', od: [['2026-12-02']], yoklama: true, bek: { hak: 1, bitis: '2026-12-23', borc: 0 } },
  // --- Tatil / iptal paket süresini uzatır ---
  { ad: 'Sınıfa özel tatil (9 Aralık): bitiş 1 hafta uzar, hak 2', gun: 'Çarşamba', bugun: '2026-12-17', od: [['2026-12-02']], iptal: ['2026-12-09'], bek: { hak: 2, bitis: '2026-12-30', borc: 0 } },
  { ad: 'Genel tatil (9 Aralık) ile aynı sonuç', gun: 'Çarşamba', bugun: '2026-12-17', od: [['2026-12-02']], tatil: ['2026-12-09'], bek: { hak: 2, bitis: '2026-12-30', borc: 0 } },
  // --- Telafi dersi ---
  { ad: 'Telafi (geçmiş, ayrı gün): hak 1, bitiş tatilin uzatmasını geri alır', gun: 'Çarşamba', bugun: '2026-12-17', od: [['2026-12-02']], iptal: ['2026-12-09'], telafi: [{ id: 't1', tarih: '2026-12-11', saat: '18:00', tur: 'ayri' }], bek: { hak: 1, bitis: '2026-12-23', borc: 0 } },
  { ad: 'Telafi (henüz gelmemiş, 19 Aralık): hak 2 kalır, bitiş 23 Aralık (telafi paketin derslerinden biri)', gun: 'Çarşamba', bugun: '2026-12-17', od: [['2026-12-02']], iptal: ['2026-12-09'], telafi: [{ id: 't1', tarih: '2026-12-19', saat: '12:00', tur: 'ayri' }], bek: { hak: 2, bitis: '2026-12-23', borc: 0 } },
  { ad: 'Telafi, öğrenci donukken (11 Aralık): hakkından düşmez; donuk 9 Aralık da yanmaz → hak 2, bitiş 30 Aralık', gun: 'Çarşamba', bugun: '2026-12-17', od: [['2026-12-02']], gecmis: [['dondur', '2026-12-08'], ['coz', '2026-12-14']], telafi: [{ id: 't1', tarih: '2026-12-11', saat: '18:00', tur: 'ayri' }], bek: { hak: 2, bitis: '2026-12-30', borc: 0 } },
  { ad: 'Telafi, paketin ilk dersinden önce (1 Aralık): hakkından düşmez', gun: 'Çarşamba', bugun: '2026-12-17', od: [['2026-12-02']], telafi: [{ id: 't1', tarih: '2026-12-01', saat: '18:00', tur: 'ayri' }], bek: { hak: 1, bitis: '2026-12-23', borc: 0 } },
  { ad: 'Telafi, paket bittikten sonra (26 Aralık): hakkından düşmez', gun: 'Çarşamba', bugun: '2026-12-17', od: [['2026-12-02']], telafi: [{ id: 't1', tarih: '2026-12-26', saat: '18:00', tur: 'ayri' }], bek: { hak: 1, bitis: '2026-12-23', borc: 0 } },
  // --- Tek dersten pakete geçiş (99y) ---
  { ad: 'Tek ders 4 Aralık + paket 16 Aralık → 4 ders, bitiş 8 Ocak', gun: 'Cuma', bugun: '2026-12-16', od: [['2026-12-04', { odTip: 'tekders' }], ['2026-12-16']], bek: { hak: 4, bitis: '2027-01-08', borc: 0 } },
  { ad: 'Tek ders 14 Kasım + paket 16 Aralık → 4 ders', gun: 'Cuma', bugun: '2026-12-16', od: [['2026-11-14', { odTip: 'tekders' }], ['2026-12-16']], bek: { hak: 4, bitis: '2027-01-08', borc: 0 } },
  { ad: '15 Aralık ödemesi (kural öncesi) eski kuralla: 3 ders', gun: 'Cuma', bugun: '2026-12-16', od: [['2026-12-04', { odTip: 'tekders' }], ['2026-12-15']], bek: { hak: 3, bitis: '2027-01-01', borc: 0 } },
  // --- Pakete çevrilip ödemesi girilmeyen (99z) ---
  ...[['2026-12-16', 0], ['2026-12-19', 1], ['2026-12-26', 2], ['2027-01-09', 4]].map(([b, n]) => ({
    ad: `Pakete çevrildi, ödeme yok (${b}) → −${n}`, gun: 'Cuma', bugun: b, od: [['2026-12-04', { odTip: 'tekders' }]], kayit: { paketeGecis: '2026-12-16' }, bek: { hak: 0, borc: n } })),
  // --- Pasif: donma ve 4 haftadan uzun pasifte gecikme sıfırlanır ---
  { ad: 'Kısa pasif (10 gün): önceki −2 donar, kaldığı yerden devam', gun: 'Çarşamba', bugun: '2026-12-20', od: [['2026-11-04']], gecmis: [['pasif', '2026-12-10'], ['aktif', '2026-12-20']], bek: { hak: 0, borc: 2 } },
  { ad: 'Uzun pasif (35 gün): aktife alınınca gecikme 0', gun: 'Çarşamba', bugun: '2027-01-14', od: [['2026-11-04']], gecmis: [['pasif', '2026-12-10'], ['aktif', '2027-01-14']], bek: { hak: 0, borc: 0 } },
  { ad: 'Uzun pasif sonrası 2 hafta: gecikme aktife alındığı günden sayılır (−2)', gun: 'Çarşamba', bugun: '2027-01-28', od: [['2026-11-04']], gecmis: [['pasif', '2026-12-10'], ['aktif', '2027-01-14']], bek: { hak: 0, borc: 2 } },
  { ad: 'Pasifsiz karşılaştırma: aynı ödeme 7 ders geçti → −7', gun: 'Çarşamba', bugun: '2027-01-14', od: [['2026-11-04']], bek: { hak: 0, borc: 7 } },
  // --- Hediye dönem ---
  { ad: 'Ücretli paket bitti, hediye dönem devam eder (hak 1, hediye 1)', gun: 'Çarşamba', bugun: '2026-12-17', od: [['2026-11-04'], ['2026-12-02', { tutar: 0, hediye: true }]], bek: { hak: 1, bitis: '2026-12-23', borc: 0 }, hediye: 1 },
  // --- İade: ödeme ÷ dönem ders sayısı × kalan ders ---
  { ad: 'İade: hiç ders yapılmadı → ödemenin tamamı (4000)', gun: 'Çarşamba', bugun: '2026-12-01', od: [['2026-12-02', { tutar: 4000 }]], iade: { toplam: 4000, kalan: 4 } },
  { ad: 'İade: 2 ders kaldı → 2000', gun: 'Çarşamba', bugun: '2026-12-10', od: [['2026-12-02', { tutar: 4000 }]], iade: { toplam: 2000, kalan: 2 } },
  { ad: 'İade: 1 ders kaldı → 1000', gun: 'Çarşamba', bugun: '2026-12-17', od: [['2026-12-02', { tutar: 4000 }]], iade: { toplam: 1000, kalan: 1 } },
  // --- Dondurma hak şartı (Fatih 20 Aralık): kalan ders >= 1 ise dondurulabilir; 0 / −N ise dondurulamaz ---
  { ad: 'Dondurma: 3 ders kaldı → serbest', gun: 'Çarşamba', bugun: '2026-12-03', od: [['2026-12-02']], bek: { hak: 3 }, dondur: true },
  { ad: 'Dondurma: 1 ders kaldı → serbest', gun: 'Çarşamba', bugun: '2026-12-17', od: [['2026-12-02']], bek: { hak: 1 }, dondur: true },
  { ad: 'Dondurma: 0 ders (paket bitti) → kapalı', gun: 'Çarşamba', bugun: '2026-12-24', od: [['2026-12-02']], bek: { hak: 0 }, dondur: false },
  { ad: 'Dondurma: −1 (ödeme bekliyor) → kapalı', gun: 'Çarşamba', bugun: '2026-12-31', od: [['2026-12-02']], bek: { hak: 0, borc: 1 }, dondur: false },
  { ad: 'Dondurma: −3 (ödeme bekliyor) → kapalı', gun: 'Çarşamba', bugun: '2026-12-17', od: [['2026-11-04']], bek: { hak: 0, borc: 3 }, dondur: false },
  { ad: 'Dondurma: hiç ödemesi yok → kapalı', gun: 'Çarşamba', bugun: '2026-12-17', od: [], bek: {}, dondur: false },
  { ad: 'Dondurma: zaten dondurulmuş kayıt (−1 olsa da) → Çöz serbest', gun: 'Çarşamba', bugun: '2026-12-31', od: [['2026-12-02']], kayit: { donduruldu: true }, bek: {}, dondur: true },
  { ad: 'Dondurma: tek ders kaydı kuraldan etkilenmez → serbest', gun: 'Çarşamba', bugun: '2026-12-24', od: [['2026-12-02']], kayit: { tip: 'tekders' }, bek: {}, dondur: true },
  // --- Kayıt türü kilidi (Fatih 22 Aralık): paketinde 1+ ders varsa tür değişmez; 0 / −N ve tek ders kaydı serbest ---
  { ad: 'Tür kilidi: 3 ders kaldı → kilitli', gun: 'Çarşamba', bugun: '2026-12-03', od: [['2026-12-02']], bek: { hak: 3 }, tur: true },
  { ad: 'Tür kilidi: 1 ders kaldı → kilitli', gun: 'Çarşamba', bugun: '2026-12-17', od: [['2026-12-02']], bek: { hak: 1 }, tur: true },
  { ad: 'Tür kilidi: 0 ders → serbest', gun: 'Çarşamba', bugun: '2026-12-24', od: [['2026-12-02']], bek: { hak: 0 }, tur: false },
  { ad: 'Tür kilidi: −1 → serbest', gun: 'Çarşamba', bugun: '2026-12-31', od: [['2026-12-02']], bek: { hak: 0, borc: 1 }, tur: false },
  { ad: 'Tür kilidi: hiç ödemesi yok → serbest', gun: 'Çarşamba', bugun: '2026-12-17', od: [], bek: {}, tur: false },
  { ad: 'Tür kilidi: tek ders kaydı (eski hak alanı 4 olsa da) → serbest', gun: 'Çarşamba', bugun: '2026-12-03', od: [['2026-12-02', { odTip: 'tekders' }]], kayit: { tip: 'tekders', hak: 4 }, bek: {}, tur: false },
];

// Sayfa içinde çalışır: senaryoyu kurar, hesaplar
function sayfadaCalistir(s) {
  const ds = t => { const [y, m, d] = t.split('-').map(Number); return new Date(y, m - 1, d, 12, 0, 0); };
  window.simdikiZaman = () => ds(s.bugun);
  const tutar = s.iade ? 4000 : 3500;
  S.ogrenciler = [{ id: 'o1', ad: 'A', soyad: 'T', durum: 'aktif' }];
  S.ogrenciGecmisi = (s.gecmis || []).map((g, i) => ({ id: 'g' + i, ogrenciId: 'o1', ...(/dondur|coz/.test(g[0]) ? { sinifId: 's1' } : {}), olay: g[0], tarih: g[1], olusturma: i }));
  S.tatiller = (s.tatil || []).map(t => ({ id: 't' + t, tarih: t, ad: 'Tatil' }));
  S.yoklamalar = s.yoklama ? [{ id: 'y1', sinifId: 's1', ogrenciId: 'o1', tarih: '2026-12-09', durum: 'geldi' }] : [];
  S.siniflar = [{ id: 's1', ad: 'Sınıf', gun: s.gun, saat: '20:00', durum: 'aktif', iptalTarihleri: s.iptal || [],
    ...(s.telafi ? { telafiler: s.telafi } : {}), kayitlar: [{ id: 'k1', ogrenciId: 'o1', tip: 'paket', ...(s.kayit || {}) }] }];
  S.odemeler = s.od.map(([tarih, ek], i) => ({ id: 'p' + i, ogrenciId: 'o1', sinifId: 's1', tarih, tutar, yontem: 'nakit', odTip: 'aylik', tip: 'grup',
    zincirDevam: true, olusturma: ds(tarih).getTime() + i, aylar: [tarih.slice(0, 7)], ...(ek || {}) }));
  if (s.iade) { const pl = ogrenciIadeHesapla('o1'); return { toplam: pl.toplam, kalan: pl.siniflar[0] && pl.siniflar[0].kalanDers }; }
  const h = hesaplaKayit('o1', 's1');
  const dondur = typeof dondurulabilirMi === 'function' ? dondurulabilirMi('o1', 's1') : undefined; // canlıda henüz yok (undefined → denetlenmez)
  const tur = typeof kayitTurKilitli === 'function' ? kayitTurKilitli('o1', 's1') : undefined; // canlıda henüz yok (denetlenmez)
  return h ? { hak: h.hak, bitis: h.bitisTarih, borc: h.borc || 0, hediye: h.hediye, dondur, tur } : (dondur !== undefined ? { dondur, tur } : null);
}

async function kos(dosya) {
  const b = await tarayici(); const p = await sayfaAc(b, dosya);
  let gecen = 0; const hatalar = [];
  for (const s of SENARYO) {
    let sonuc; try { sonuc = await p.evaluate(sayfadaCalistir, s); } catch (e) { sonuc = { hataMesaji: String(e.message).slice(0, 120) }; }
    const bek = s.iade || s.bek;
    const farklar = !sonuc ? ['sonuç yok'] : Object.keys(bek).filter(k => sonuc[k] !== bek[k]).map(k => `${k}: beklenen ${bek[k]}, gelen ${sonuc[k]}`);
    if (s.dondur != null && sonuc && sonuc.dondur !== undefined && sonuc.dondur !== s.dondur) farklar.push(`dondurulabilir: beklenen ${s.dondur}, gelen ${sonuc.dondur}`);
    if (s.tur != null && sonuc && sonuc.tur !== undefined && sonuc.tur !== s.tur) farklar.push(`tür kilidi: beklenen ${s.tur}, gelen ${sonuc.tur}`);
    if (s.hediye != null && sonuc && sonuc.hediye !== s.hediye) farklar.push(`hediye: beklenen ${s.hediye}, gelen ${sonuc.hediye}`);
    if (farklar.length) hatalar.push(`  ✗ ${s.ad}\n      ${farklar.join('; ')}`); else gecen++;
  }
  if (p.hatalar.length) hatalar.push('  ✗ sayfa hatası: ' + p.hatalar[0]);
  await b.close();
  return { gecen, toplam: SENARYO.length, hatalar };
}

module.exports = { kos, SENARYO };
if (require.main === module) {
  const dosya = process.argv[2] || 'test.html';
  kos(dosya).then(r => {
    console.log(`senaryo [${dosya}]: ${r.gecen}/${r.toplam} geçti`);
    r.hatalar.forEach(h => console.log(h));
    process.exit(r.hatalar.length ? 1 : 0);
  });
}
