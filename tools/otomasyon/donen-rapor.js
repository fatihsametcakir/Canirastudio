// Veri Kontrolü 'Pasiften dönen: dersi eksik sayılan' raporu: rakamlı örnekler + rastgele öğrencide raporun 'olması gereken'i AYRI hesapla aynı mı.
const { chromium } = require('playwright'); const path = require('path');
async function kos({ dosya = 'index.html' } = {}) {
  const b = await chromium.launch(), hatalar = []; let r;
  try { const p = await (await b.newContext()).newPage(); await p.route('**/*', q => (q.request().url().startsWith('file:') ? q.continue() : require('./ortak').yaziYolu(q))); await p.goto('file://' + path.resolve(__dirname, '../..', dosya)); await p.waitForFunction(() => typeof veriKontrolHesapla === 'function' && document.readyState === 'complete');
    r = await p.evaluate(() => {
      const H = []; let n = 0, bug = '2026-12-24', tohum = 5; const rnd = m => (tohum = (tohum * 48271) % 2147483647) % m;
      const G = t => { const [y, m, d] = t.split('-').map(Number); return new Date(y, m - 1, d, 12); }, art = (t, k) => { const d = G(t); d.setDate(d.getDate() + k); return bugunTarihDe(d); }; simdikiZaman = () => G(bug);
      const kur = od => { S.ogrenciler = [{ id: 'o', ad: 'A', soyad: 'B', durum: 'aktif' }]; S.tatiller = []; S.ozelSeanslar = []; S.ogrenciGecmisi = [['pasif', '2026-10-20'], ['aktif', '2026-12-14']].map((g, i) => ({ ogrenciId: 'o', olay: g[0], tarih: g[1], olusturma: i }));
        S.siniflar = [{ id: 's', ad: 'X', gun: 'Çarşamba', saat: '20:00', durum: 'aktif', donemBaslangic: '2026-01-07', kayitlar: [{ id: 'k', ogrenciId: 'o', tip: 'paket' }] }];
        S.odemeler = [['2026-09-30', 4], ...od].map(([t, a, h], i) => ({ id: 'p' + i, ogrenciId: 'o', sinifId: 's', odTip: a % 4 ? 'tekders' : 'aylik', tarih: t, tutar: h ? 0 : a, hediye: !!h, zincirDevam: true, dersSayisiOzel: a, olusturma: i, manuelKural: 1 + i, manuelHavuz: 0 })); };
      // Eski (24 Aralık ve öncesi) ödeme AYNEN kalır, rapor doğrusunu söyler; yeni girilen ödemede (sinir4) hak doğrudan doğru, rapor boş
      const bak = (ad, od, bek) => { kur(od); n++; const c = donenEksikDersler('o', 's'); if (!c || c.olmasi !== bek) H.push(`  ✗ ${ad} (eski ödeme, rapor): beklenen ${bek}, gelen ${c && c.olmasi}`);
        S.odemeler.forEach((o, i) => { if (i) o.sinir4 = true; }); n++; const x = hesaplaKayit('o', 's').hak, c2 = donenEksikDersler('o', 's'); if (x !== bek || c2) H.push(`  ✗ ${ad} (yeni ödeme): beklenen ${bek}, gelen ${x}, rapor ${JSON.stringify(c2)}`); };
      // 14 Aralık'ta döndü, 4 ders ödedi: 16, 23, 30 Aralık, 6 Ocak. 24 Aralık'ta 2 dersi var; eklenen her ders bunun arkasına gelmeli
      bak('+2 hediye (22 Aralık)', [['2026-12-14', 4], ['2026-12-22', 2, 1]], 4); bak('+4 ders ödeme (24 Aralık)', [['2026-12-14', 4], ['2026-12-24', 4]], 6); bak('+hediye paket +1 hediye', [['2026-12-14', 4], ['2026-12-15', 4, 1], ['2026-12-20', 1, 1]], 7);
      kur([['2026-12-14', 4]]); n++; if (donenEksikDersler('o', 's')) H.push('  ✗ tek ödemede rapora girdi');
      for (let i = 0; i < 1500; i++) { bug = '2026-12-24'; const od = [['2026-12-14', [4, 8][rnd(2)]]]; let t = '2026-12-14'; for (let q = 0; q < 1 + rnd(3); q++) { t = art(t, rnd(8)); if (t > '2026-12-24') break; od.push([t, 1 + rnd(4), rnd(2)]); } bug = art('2026-12-24', rnd(40));
        let gec = 0; for (let d = '2026-12-16'; d < bug; d = art(d, 7)) gec++; const top = od.reduce((a, x) => a + x[1], 0) - gec; if (top <= 0) continue; kur(od); n++;
        const h = hesaplaKayit('o', 's').hak, c = donenEksikDersler('o', 's'), x = c ? c.olmasi : h; if (x !== top) H.push(`  ✗ #${i} ${JSON.stringify(od)} bugün ${bug}: beklenen ${top}, rapor ${x}, şu an ${h}`); }
      return { H, n };
    }); hatalar.push(...r.H.slice(0, 8));
  } finally { await b.close(); }
  return { hatalar, ozet: r.n + ' denetim' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] }).then(r => { console.log(r.ozet + '\n' + r.hatalar.join('\n')); process.exit(r.hatalar.length ? 1 : 0); });
