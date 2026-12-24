// Ödeme ekranındaki dönem kartlarının tarihleri gerçek ders günleriyle aynı mı (Fatih 24 Aralık 21:11, Ateş Yaylıoğlu: 'Bitiş 17 Aralık diyor, 3. dönem 31 Aralık'tan başlıyor').
const { tarayici, sayfaAc, bugunKur } = require('./ortak');
async function kos({ dosya = 'test.html' } = {}) {
  const b = await tarayici(); const hatalar = []; let n = 0;
  try {
    const p = await sayfaAc(b, dosya); await bugunKur(p, '2026-12-24'); await p.setViewportSize({ width: 360, height: 800 });
    const r = await p.evaluate(async () => {
      const H = []; let n = 0; const esit = (a, x, y) => { n++; if (JSON.stringify(x) !== JSON.stringify(y)) H.push(`  ✗ ${a}: beklenen ${JSON.stringify(y)}, gelen ${JSON.stringify(x)}`); };
      LANG = 'tr'; applyLang(); _poll = () => {}; const bekle = ms => new Promise(r => setTimeout(r, ms));
      const kur = (od, ek = {}) => { S.tatiller = []; S.yoklamalar = []; S.ogrenciGecmisi = []; S.ogrenciler = [{ id: 'a', ad: 'Ateş', soyad: 'Y', durum: 'aktif' }];
        S.siniflar = [{ id: 's', ad: 'Can & Ira Perşembe 21:00', gun: 'Perşembe', saat: '21:00', durum: 'aktif', paket: 5500, donemBaslangic: '2026-01-08', kayitlar: [{ id: 'k', ogrenciId: 'a', tip: 'paket' }], ...ek }];
        S.odemeler = od.map((o, i) => ({ id: 'p' + i, ogrenciId: 'a', sinifId: 's', tutar: 4900, odTip: 'aylik', olusturma: i, yontem: 'nakit', zincirDevam: true, ...o })); };
      const kart = () => Object.fromEntries([...document.querySelectorAll('#od-ay-grid .ay-btn')].map(e => [parseInt(e.textContent, 10), e.querySelector('div').textContent]));
      const ac = async id => { id ? openOdemeModal(null, null, id) : openOdemeModal('a', 's'); if (!id) { document.getElementById('od-tarih').value = '2026-12-24'; buildAyGrid('a', 's', null); } await bekle(250); const k = kart(); closeModal('m-odeme'); return k; };
      const ATES = [{ tarih: '2026-10-21', tutar: 5375, aylar: ['d41', 'd42'], dersSayisiOzel: 5, paketTipi: true }, { tarih: '2026-12-03', aylar: ['d46'] }];
      // Ateş: 5 taşınan ders 22 Ekim–19 Kasım; 3 Aralık'ta ödenen paket oradan devam eder 26 Kasım–17 Aralık; sıradaki 24 Aralık'ta başlar
      kur(ATES); let k = await ac(); esit('Ateş yeni ödeme', [k[1], k[2], k[3], k[4]], ['22 Ekim–19 Kasım', '26 Kasım–17 Aralık', '24 Aralık–14 Ocak', '21 Ocak–11 Şubat']); esit('Bitiş aynı', hesaplaKayit('a', 's').bitisTarih, '2026-12-17');
      for (const id of ['p0', 'p1']) { k = await ac(id); esit('Ateş düzenleme ' + id, [k[1], k[2], k[3]], ['22 Ekim–19 Kasım', '26 Kasım–17 Aralık', '24 Aralık–14 Ocak']); }
      kur(ATES, { iptalTarihleri: ['2026-12-10'] }); k = await ac(); esit('tatil 1 hafta uzatır', [k[2], k[3]], ['26 Kasım–24 Aralık', '31 Aralık–21 Ocak']);
      kur([], {}); k = await ac(); esit('ilk ödeme', [k[1], k[2]].map(String), ['24 Aralık–14 Ocak', '21 Ocak–11 Şubat']);
      kur([{ tarih: '2026-12-10', aylar: ['d47', 'd48'] }]); k = await ac(); esit('2 dönemlik ödeme', [k[1], k[2], k[3]], ['10 Aralık–31 Aralık', '7 Ocak–28 Ocak', '4 Şubat–25 Şubat']);
      kur(ATES, { telafiler: [{ id: 't', tarih: '2026-12-12', saat: '20:00', tur: 'ayri' }] }); k = await ac(); esit('telafi son dersi geri çeker', [k[2], k[3]], ['26 Kasım–10 Aralık', '17 Aralık–7 Ocak']); esit('telafi bitiş', hesaplaKayit('a', 's').bitisTarih, '2026-12-10');
      // rastgele: son ödenen kartın sonu = Bitiş; sıradaki kart = ödeme girilince gerçekten çıkan bitiş; hesap ve veri değişmez
      let seed = 7; const R = m => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % m; }; const ds = d => _gunStr(d);
      for (let i = 0; i < 1500; i++) {
        const od = []; let t = new Date(2026, 5, 1 + R(120)), d = 20; for (let j = 0, m = 1 + R(4); j < m; j++) { const a = 1 + R(2); od.push({ tarih: ds(t), aylar: Array.from({ length: a }, () => 'd' + d++), ...(R(3) ? { sinir4: true } : {}), ...(R(5) ? {} : { dersSayisiOzel: 1 + R(a * 4) }) }); t.setDate(t.getDate() + a * 28 + R(24) - 6); }
        kur(od, { iptalTarihleri: R(3) ? [] : ['2026-08-06', '2026-10-15'] }); const h = hesaplaKayit('a', 's'), once = JSON.stringify(S.odemeler), z = ogDonemZinciri('a', 's'), g = ogDonemGercek('a', 's', z, null, '2026-12-24');
        const enSon = Object.values(g.harita).filter(x => x.bas).map(x => ds(x.bitis)).sort().pop(); if (enSon !== h.bitisTarih) esit('rastgele son kart = Bitiş ' + once, enSon, h.bitisTarih); n++;
        if (JSON.stringify(S.odemeler) !== once) esit('veri değişti', 1, 0);
        const sonT = od[od.length - 1].tarih; if (sonT <= '2026-12-24') { S.odemeler.push({ id: 'yeni', ogrenciId: 'a', sinifId: 's', tarih: '2026-12-24', tutar: 5500, odTip: 'aylik', aylar: ['d80'], zincirDevam: true, sinir4: true, manuelKural: 1, manuelHavuz: 0, olusturma: 99 }); const y = hesaplaKayit('a', 's').bitisTarih; if (ds(g.sonraki[0].bitis) !== y) esit('rastgele sıradaki dönem ' + once, ds(g.sonraki[0].bitis), y); n++; }
        if (H.length > 5) break;
      }
      return { H, n };
    });
    hatalar.push(...r.H.map(x => x.slice(0, 500))); n = r.n;
  } finally { await b.close(); }
  return { hatalar, ozet: n + ' denetim' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html' }).then(r => { console.log(r.ozet); r.hatalar.forEach(h => console.log(h)); process.exit(r.hatalar.length ? 1 : 0); });
