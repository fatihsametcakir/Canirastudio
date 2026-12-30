// Çift giriş testi (Fatih 22 Aralık 12:43: 'sınıfı açınca listeyi görüyorum, sonra bir daha yükleniyor sanki').
// Ekran açılırken bir kez görünen içerik bir daha kaybolmamalı (görünür → gizli → yeniden görünür = hata). Kart→detay dönüşümü ile sıralı giriş üst üste binince oluyordu.
const { chromium } = require('playwright'); const path = require('path');
const KOK = path.resolve(__dirname, '..', '..');
async function kos({ dosya = 'index.html', diller = ['tr', 'ru'] } = {}) {
  const b = await chromium.launch(), hatalar = []; let sayi = 0;
  try {
    for (const dil of diller) {
      const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true }), p = await ctx.newPage();
      p.on('pageerror', e => hatalar.push('  ✗ sayfa hatası: ' + e.message.slice(0, 150)));
      await p.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : require('./ortak').yaziYolu(r)));
      await p.goto('file://' + path.join(KOK, dosya)); await p.waitForFunction(() => typeof hesaplaKayit === 'function');
      await p.evaluate(d => {
      ['splash', 'login-screen'].forEach(i => { const e = document.getElementById(i); if (e) e.remove ? e.style.display = 'none' : 0; }); document.getElementById('app').style.display = 'block';
      simdikiZaman = () => new Date(2026, 11, 22, 12);
      const G = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma'];
      S.egitmenler = [{ id: 'e1', ad: 'Can Yiğit', tip: 'bas' }, { id: 'e2', ad: 'Yasemin', tip: 'asistan' }];
      S.ogrenciler = []; S.odemeler = []; S.siniflar = []; S.yoklamalar = []; S.tatiller = []; S.ogrenciGecmisi = [];
      for (let i = 0; i < 210; i++) S.ogrenciler.push({ id: 'o' + i, ad: ['Ayşe', 'Mehmet', 'Zeynep', 'Murat'][i % 4] + ' ' + i, soyad: ['Karahasanoğlu', 'Demir', 'Yılmaz'][i % 3], cinsiyet: i % 2 ? 'e' : 'k', tel: '555' + (1000000 + i), durum: i % 5 === 4 ? 'pasif' : 'aktif', _ct: 1.79e12 + i });
      for (let c = 0; c < 10; c++) { const k = []; for (let i = c * 21; i < c * 21 + 21; i++) if (i % 5 !== 4) k.push({ id: 'k' + i, ogrenciId: 'o' + i, tip: i % 9 ? 'paket' : 'tek' }); S.siniflar.push({ id: 's' + c, ad: 'Can & Ira ' + G[c % 5] + ' ' + (c < 5 ? '20:00' : '21:00'), gun: G[c % 5], saat: c < 5 ? '20:00' : '21:00', durum: 'aktif', egitmenId: 'e1', egitmenIds: ['e1'], acilisTarihi: '2026-09-07', donemBaslangic: '2026-09-07', aylikUcret: 2000, tekUcret: 600, kayitlar: k }); }
      S.siniflar.forEach(s => s.kayitlar.forEach((k, j) => { for (let m = 0; m < 3; m++) S.odemeler.push({ id: 'p' + k.id + m, ogrenciId: k.ogrenciId, sinifId: s.id, tutar: 2000, tip: k.tip === 'tek' ? 'tek' : 'paket', tarih: ['2026-10-05', '2026-11-02', j % 3 ? '2026-12-07' : '2026-11-30'][m], olusturma: 1.79e12 + m }); }));
      LANG = d; applyLang(); renderAll();
    }, dil);
      await p.waitForTimeout(2500);
      const izle = (js, hedef) => p.evaluate(async ([js, hedef]) => {
        const op = e => { let o = 1; for (let a = e; a && a !== document.body; a = a.parentElement) { const c = getComputedStyle(a); if (c.display === 'none') return -1; o *= +c.opacity; } return o; };
        const M = new Map(), t0 = performance.now(), kotu = new Set(); let kart = 0;
        (0, eval)(js);
        while (performance.now() - t0 < 2400) {
          await new Promise(requestAnimationFrame);
          const pg = document.getElementById('pg-' + PAGE); if (!pg || (hedef && PAGE !== hedef)) continue;
          const L = [...pg.querySelectorAll('.card,.sinif-karti,.sinif-detay-header,.btn,.gg-card,.stat-card,.odeme-sinif-grup,.yen-bolum')].slice(0, 30); kart = Math.max(kart, L.length);
          for (const e of L) { if (!e.offsetHeight) continue; const o = op(e), m = M.get(e) || 0; if (m > .6 && o >= 0 && o < m - .4) kotu.add((e.className || e.id).toString().slice(0, 40) + ' (' + Math.round(performance.now() - t0) + '. ms)'); if (o > m) M.set(e, o); }
        }
        return { kotu: [...kotu], kart, PAGE };
      }, [js, hedef]);
      const adimlar = [["Sınıflar", "goTo('siniflar')", 'siniflar'], ['sınıf kartına basınca detay', "document.querySelector('#pg-siniflar .sinif-karti').click()", 'sinif-detay'], ['detaydan geri', 'goBack()', 'siniflar'],
        ['Öğrenciler', "goTo('ogrenciler')", 'ogrenciler'], ['Ödemeler', "goTo('odemeler')", 'odemeler'], ['Özel Dersler', "goTo('ozel')", 'ozel'], ['Raporlar', "goTo('gelirgider')", 'gelirgider'], ['Gider Raporu', 'openGiderRaporu()', 'gider-rapor'], ['Ana Sayfa', "goTo('anasayfa')", 'anasayfa']];
      for (const [ad, js, hedef] of adimlar) {
        const r = await izle(js, hedef); sayi++;
        if (r.PAGE !== hedef) hatalar.push(`  ✗ ${dil} ${ad}: ekran açılmadı (${r.PAGE})`);
        if (r.kotu.length) hatalar.push(`  ✗ ${dil} ${ad}: görünen içerik kaybolup yeniden geldi: ${r.kotu.slice(0, 3).join(', ')}`);
      }
      await ctx.close();
    }
  } finally { await b.close(); }
  return { hatalar, ozet: sayi + ' ekran açılışı' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'index.html' }).then(r => { console.log(r.ozet + '\n' + r.hatalar.join('\n')); process.exit(r.hatalar.length ? 1 : 0); });
