// Aktif Öğrenci Trendi (Fatih 31 Aralık 00:54): ay sonu sayıları elle türetildi; son nokta karttaki sayıyla aynı; önceki + gelen − ayrılan = sayı
const { tarayici, sayfaAc, bugunKur } = require('./ortak');
// Bugün 15 Aralık 2026. Pasif/aktif kayıtları 10 Ekim 2026'da tutulmaya başladı
function kur() {
  const ms = t => new Date(t + 'T10:00:00').getTime(), od = (id, o, t, ek) => ({ id, ogrenciId: o, sinifId: 's1', tutar: 1000, tarih: t, odTip: 'aylik', aylar: ['d1'], ...ek }), ol = (id, o, olay, t, k) => ({ id, ogrenciId: o, olay, tarih: t, olusturma: ms(k || t) });
  _poll = () => { };
  S.siniflar = [{ id: 's1', ad: 'Sınıf A', gun: 'Salı', saat: '20:00', durum: 'aktif', kayitlar: [] }]; S.egitmenler = []; S.yoklamalar = []; S.ozelSeanslar = [];
  const og = (id, ek) => ({ id, ad: id, soyad: 'X', durum: 'aktif', _ct: ms('2026-10-05'), ...ek });
  S.ogrenciler = [og('a'), og('b'), og('c', { durum: 'pasif', pasifTarih: ms('2026-11-20') }), og('d', { durum: 'pasif' }), og('e'), og('f', { asistan: true }), og('g', { _ct: ms('2026-12-02') }), og('h'), og('i')];
  S.odemeler = [
    od('1', 'a', '2026-06-10'), od('2', 'a', '2026-07-08'), od('3', 'a', '2026-08-05', { aylar: ['d3', 'd4', 'd5'] }), od('4', 'a', '2026-11-03'), // Haziran'dan beri sürekli
    od('5', 'b', '2026-10-13'), // 10 Kasım'da pasif, 8 Aralık'ta aktif
    od('6', 'c', '2026-07-14'), od('6b', 'c', '2026-08-11'), od('6c', 'c', '2026-09-08'), od('6d', 'c', '2026-10-06'), // 20 Kasım'da pasif
    od('7', 'd', '2026-06-20'), // pasif, günü kayıtlı değil: paket 18 Temmuz'da bitti
    od('8', 'e', '2026-06-02'), od('9', 'e', '2026-10-20'), // 30 Haziran - 20 Ekim arası kayıtsız uzun ara
    od('10', 'f', '2026-06-02'), // asistan: hiç sayılmaz
    od('11', 'h', '2026-06-16'), od('12', 'h', '2026-11-24') // uzun boşluk ama dondurulmuş: aktif sayılır
  ];
  S.ozelPaketler = [{ id: 'p1', ogrenciId: 'i', tarih: '2026-09-01', toplamSaat: 5, yapilanSaat: 5 }]; // özel ders öğrencisi, Eylül'den beri
  S.ogrenciGecmisi = [ol('x1', 'z', 'pasif', '2026-10-10'), ol('x2', 'b', 'pasif', '2026-11-10'), ol('x3', 'b', 'aktif', '2026-12-08'), ol('x4', 'c', 'pasif', '2026-11-20'), ol('x5', 'h', 'dondur', '2026-07-10'), ol('x6', 'h', 'coz', '2026-11-20')];
}
// Haziran: a d h (e'nin paketi 30 Haziran'da bitti) · Temmuz: a c h (d gitti) · Ağustos: a c h · Eylül: +i · Ekim: +b +e · Kasım: b c gitti · Aralık: +b +g
const BEKLENEN = [['2026-06', 3, 1], ['2026-07', 3, 1, 1, 1], ['2026-08', 3, 1, 0, 0], ['2026-09', 4, 1, 1, 0], ['2026-10', 6, 1, 2, 0], ['2026-11', 4, 0, 0, 2], ['2026-12', 6, 0, 2, 0]];
async function kos({ dosya = 'test.html', resim } = {}) {
  const b = await tarayici(), H = []; let n = 0;
  try {
    const p = await sayfaAc(b, dosya, { genislik: 360 }); await bugunKur(p, '2026-12-15'); await p.evaluate(kur);
    const L = await p.evaluate(() => aktifTrendHesapla());
    n++; if (L.length !== BEKLENEN.length) H.push(`  ✗ ${L.length} ay çıktı, beklenen ${BEKLENEN.length}: ${L.map(x => x.key)}`);
    BEKLENEN.forEach(([k, s, y, g, a], i) => { const x = L[i] || {}; n++; if (x.key !== k || x.sayi !== s || x.yaklasik !== !!y || (i && (x.gelen !== g || x.ayrilan !== a))) H.push(`  ✗ ${k}: beklenen ${s} (+${g} −${a}, yaklaşık ${!!y}), çıkan ${JSON.stringify(x)}`); });
    L.forEach((x, i) => { n++; if (i && L[i - 1].sayi + x.gelen - x.ayrilan !== x.sayi) H.push(`  ✗ ${x.key}: önceki + gelen − ayrılan tutmuyor`); });
    // Grup / Özel / Karışık (Fatih 31 Aralık 16:23): elle türetilmiş küçük okul
    if (await p.evaluate(() => typeof aktifTrendTur === 'function')) {
      const t = await p.evaluate(() => { const sakla = { ...S }, od = (o, t) => ({ id: o + t, ogrenciId: o, sinifId: 's1', tutar: 1, tarih: t, odTip: 'aylik', aylar: ['d1'] }), og = (id, ek) => ({ id, ad: id, durum: 'aktif', _ct: Date.parse('2026-12-01'), ...ek });
        Object.assign(S, { yoklamalar: [], ogrenciler: [og('a'), og('b'), og('c'), og('d', { durum: 'pasif' })],
          siniflar: [{ id: 's1', ad: 'S', durum: 'aktif', kayitlar: [{ ogrenciId: 'a', tip: 'paket' }, { ogrenciId: 'd', tip: 'paket' }] }], // a: yalnız grup
          odemeler: [od('a', '2026-08-04'), od('c', '2026-08-11'), od('c', '2026-09-08'), od('c', '2026-10-06'), od('d', '2026-09-01'), od('d', '2026-10-01')],
          ozelPaketler: [{ id: 'p1', ogrenciId: 'b', tarih: '2026-09-10', toplamSaat: 2, yapilanSaat: 2 }, { id: 'p2', ogrenciId: 'b', tarih: '2026-12-05', toplamSaat: 5, yapilanSaat: 0 }, { id: 'p3', ogrenciId: 'c', tarih: '2026-10-15', toplamSaat: 5, yapilanSaat: 1 }], // b: ilk paketi 2 Ekim'de bitti, 9 hafta sonra yenisi
          ozelSeanslar: [{ id: 'z1', ogrenciId: 'b', paketId: 'p1', tarih: '2026-10-02', dusuldu: true }, { id: 'z2', ogrenciId: 'c', paketId: 'p3', tarih: '2026-10-20', dusuldu: true }],
          ogrenciGecmisi: [{ id: 'e1', ogrenciId: 'c', sinifId: 's1', olay: 'cikis', tarih: '2026-11-12', olusturma: Date.parse('2026-11-12') }, { id: 'e2', ogrenciId: 'd', olay: 'pasif', tarih: '2026-11-05', olusturma: Date.parse('2026-11-05') }] });
        const c = Object.fromEntries(['grup', 'ozel', 'karisik'].map(k => [k, aktifTrendHesapla(k).map(x => [x.key.slice(5), x.sayi, x.gelen, x.ayrilan].join(' '))])); Object.assign(S, sakla); return c; });
      const E = { grup: ['08 2 2 0', '09 3 1 0', '10 3 0 0', '11 1 0 2', '12 1 0 0'], ozel: ['08 0 0 0', '09 1 1 0', '10 1 1 1', '11 1 0 0', '12 2 1 0'], karisik: ['08 2 2 0', '09 4 2 0', '10 4 0 0', '11 3 0 1', '12 3 0 0'] };
      for (const k in E) { n++; if (JSON.stringify(t[k]) !== JSON.stringify(E[k])) H.push(`  ✗ ${k}: beklenen ${E[k].join(' | ')}, çıkan ${t[k].join(' | ')}`); }
      const kotu = await p.evaluate(() => { const g = () => new Date(2025, Math.floor(Math.random() * 24), 1 + Math.floor(Math.random() * 28)).toLocaleDateString('sv-SE'), R = Math.random, id = () => 'o' + Math.floor(R() * 40), sakla = { ...S }, K = {};
        for (let q = 0; q < 120; q++) { S.ogrenciler = Array.from({ length: 40 }, (_, i) => ({ id: 'o' + i, ad: 'A', durum: R() < .4 ? 'pasif' : 'aktif', asistan: R() < .1, _ct: R() < .8 ? Date.parse(g()) : undefined }));
          S.siniflar = [0, 1, 2].map(i => ({ id: 's' + i, ad: 'S' + i, durum: i ? 'aktif' : 'pasif', kayitlar: Array.from({ length: 12 }, () => ({ ogrenciId: id(), tip: 'paket' })) })); S.odemeler = Array.from({ length: 90 }, (_, i) => ({ id: 'd' + i, ogrenciId: id(), sinifId: 's1', tarih: g(), aylar: ['d1'], odTip: 'aylik' }));
          S.ozelPaketler = Array.from({ length: 30 }, (_, i) => ({ id: 'p' + i, ogrenciId: id(), tarih: g(), toplamSaat: 5, yapilanSaat: R() < .6 ? 5 : 2 })); S.ozelSeanslar = Array.from({ length: 60 }, (_, i) => ({ id: 'z' + i, ogrenciId: id(), paketId: R() < .9 ? 'p' + Math.floor(R() * 30) : undefined, tarih: g() }));
          S.ogrenciGecmisi = Array.from({ length: 80 }, (_, i) => ({ id: 'g' + i, ogrenciId: id(), olay: ['pasif', 'aktif', 'giris', 'cikis', 'dondur'][i % 5], tarih: g(), olusturma: i }));
          const once = JSON.stringify(S), G = aktifTrendHesapla('grup'), O = aktifTrendHesapla('ozel'), T = aktifTrendHesapla(), ak = S.ogrenciler.filter(o => o.durum === 'aktif' && !o.asistan), gr = ak.filter(o => S.siniflar.some(x => x.durum !== 'pasif' && x.kayitlar.some(k => k.ogrenciId === o.id))).length, oz = ak.filter(o => S.ozelPaketler.some(x => x.ogrenciId === o.id && x.yapilanSaat < x.toplamSaat)).length, say = (a, b) => { if (!a) K[b] = (K[b] || 0) + 1; };
          say(once === JSON.stringify(S), 'veri değişti'); say(G.length === T.length && O.length === T.length, 'ay sayısı farklı'); say(G.at(-1).sayi === gr && O.at(-1).sayi === oz && T.at(-1).sayi === ak.length, 'bugünkü sayı yanlış');
          T.forEach((x, i) => { say(G[i].sayi <= x.sayi && O[i].sayi <= x.sayi, 'tür toplamı aşıyor'); if (i) [G, O].forEach(l => say(l[i - 1].sayi + l[i].gelen - l[i].ayrilan === l[i].sayi, 'gelen/ayrılan tutmuyor')); }); }
        Object.assign(S, sakla); return K; });
      n += 120; if (Object.keys(kotu).length) H.push('  ✗ rastgele okullar: ' + JSON.stringify(kotu));
    }
    // Rastgele okullar: son nokta hep karttaki sayı, hesap veriyi değiştirmez
    const r = await p.evaluate(() => { let kotu = 0; const g = () => new Date(2025, Math.floor(Math.random() * 24), 1 + Math.floor(Math.random() * 28)).toLocaleDateString('sv-SE'), id = () => 'o' + Math.floor(Math.random() * 40);
      const sakla = { ...S }; for (let k = 0; k < 150; k++) { S.ogrenciler = Array.from({ length: 40 }, (_, i) => ({ id: 'o' + i, ad: 'A', durum: Math.random() < .5 ? 'pasif' : 'aktif', asistan: Math.random() < .1, pasifTarih: Math.random() < .3 ? Date.parse(g()) : undefined, _ct: Math.random() < .8 ? Date.parse(g()) : undefined }));
        S.odemeler = Array.from({ length: 90 }, (_, i) => ({ id: 'd' + i, ogrenciId: id(), sinifId: 's1', tarih: g(), aylar: ['d1'], odTip: 'aylik' })); S.ogrenciGecmisi = Array.from({ length: 60 }, (_, i) => ({ id: 'g' + i, ogrenciId: id(), olay: ['pasif', 'aktif', 'giris', 'dondur'][i % 4], tarih: g(), olusturma: i }));
        const once = JSON.stringify([S.ogrenciler, S.odemeler, S.ogrenciGecmisi]), t = aktifTrendHesapla(), gercek = S.ogrenciler.filter(o => o.durum === 'aktif' && !o.asistan).length;
        if (t[t.length - 1].sayi !== gercek || t.some((x, i) => i && t[i - 1].sayi + x.gelen - x.ayrilan !== x.sayi) || once !== JSON.stringify([S.ogrenciler, S.odemeler, S.ogrenciGecmisi])) kotu++; } Object.assign(S, sakla); return kotu; });
    n += 150; if (r) H.push(`  ✗ rastgele 150 okulun ${r} tanesinde son nokta karttaki sayıdan farklı`);
    for (const [dil, tema] of [['tr', 'varsayilan'], ['tr', 'white'], ['en', 'white'], ['ru', 'varsayilan']]) {
      await p.evaluate(([d, t]) => { LANG = d; applyLang(); temaUygula(t); renderAll(); goTo('anasayfa'); document.getElementById('st-ogrenci').textContent = '174'; }, [dil, tema]); await p.waitForTimeout(1900); if (resim) await p.screenshot({ path: `${resim}_${dil}_${tema}_1.png` });
      // Kartta 'Detay' ve kare düğme: yazı tam sığar, üç dilde aynı boy ve punto, birbirine ve rakama binmez, dokunuş doğru düğmeye gider
      const d = await p.evaluate(() => { const [a, k] = document.querySelectorAll('#at-dugmeler button'); if (!k) return ['düğmeler yok']; const s = a.firstElementChild, A = a.getBoundingClientRect(), K = k.getBoundingClientRect(), Y = s.getBoundingClientRect(), C = a.closest('.stat-card').getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(document.getElementById('st-ogrenci')); const R = g.getBoundingClientRect(), h = [];
        if (Y.left < A.left + 2 || Y.right > A.right - 2 || s.scrollWidth > s.clientWidth + 1 && s.clientWidth) h.push('yazı sığmıyor'); if (getComputedStyle(s).fontSize !== '11px') h.push('yazı küçülmüş ' + getComputedStyle(s).fontSize); if (Math.abs(A.width - 52) > .6 || Math.abs(K.width - 26) > .6 || Math.abs(K.height - 26) > .6) h.push('kutu ' + [A.width, K.width, K.height]);
        if (A.left < R.right + 2) h.push('rakama biniyor'); if (K.left < A.right + 3 || K.right > C.right - 6) h.push('yer yanlış'); for (const [b, q] of [[a, A], [k, K]]) for (const f of [.15, .5, .85]) { const e = document.elementFromPoint(q.left + q.width * f, q.top + q.height / 2); if (!b.contains(e)) h.push('dokunuş başka öğeye gidiyor'); } return h; });
      n++; if (d.length) { H.push(`  ✗ ${dil} ${tema}: ${d.join(', ')}`); if (d[0] === 'düğmeler yok') continue; }
      await p.click('#at-dugme'); await p.waitForTimeout(900); if (resim) await p.screenshot({ path: `${resim}_${dil}_${tema}_2.png` });
      for (const tur of ['grup', 'ozel', 'karisik']) { const boy = () => p.evaluate(() => { const r = document.querySelector('.ogb').getBoundingClientRect(); return [r.top, r.height].map(Math.round).join('/'); }), b0 = await boy(); if (!(await p.$('#at-tur'))) break; await p.click(`#at-tur [data-tur=${tur}]`); await p.waitForTimeout(900); if (resim) await p.screenshot({ path: `${resim}_${dil}_${tema}_${tur}.png` });
        const z = await p.evaluate(tur => { const h = [], b = document.getElementById('at-baslik'), t = document.getElementById('at-tur'), p = document.querySelector('.ogb').getBoundingClientRect(), B = b.getBoundingClientRect(), T = t.getBoundingClientRect(), r = document.createRange(); r.selectNodeContents(b); if (r.getBoundingClientRect().right > T.left - 3) h.push('başlık düğmeye biniyor'); if (T.right > p.right - 8) h.push('düğme taşıyor'); if (Math.abs(B.top + B.height / 2 - T.top - T.height / 2) > 2) h.push('başlıkla aynı satırda değil');
          const tm = [...document.querySelectorAll('.ogb > button')].pop().getBoundingClientRect(); if (tm.bottom > p.bottom - 8 || tm.bottom > innerHeight) h.push('Tamam kesik'); const a = t.querySelectorAll('.active'); if (a.length !== 1 || a[0].dataset.tur !== tur) h.push('seçili tür yanlış'); if (document.querySelectorAll('.at-satir:last-child b')[0].textContent.replace('≈', '') === '') h.push('sayı yok');
          const son = aktifTrendHesapla(tur).at(-1).sayi; if (document.querySelector('.at-satir b').textContent !== String(son)) h.push('sayı türe ait değil'); return h; }, tur); if (await boy() !== b0) z.push('pencere boyu değişti'); n++; if (z.length) H.push(`  ✗ ${dil} ${tema} ${tur}: ${z.join(', ')}`); }
      const y = await p.evaluate(() => { const p = document.querySelector('.ogb'), g = p.querySelector('.at-graf'), q = p.getBoundingClientRect(), k = [];
        if (p.scrollWidth > p.clientWidth) k.push('pencere yana taşıyor'); if (q.top < 0 || q.bottom > innerHeight) k.push('ekrandan taşıyor'); if (g.scrollLeft < g.scrollWidth - g.clientWidth - 2) k.push('grafik son ayda açılmıyor');
        p.querySelectorAll('div,span,button,b').forEach(e => { if (e !== g && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline' && !e.contains(g)) k.push('sığmıyor: ' + e.textContent.slice(0, 30)); });
        const t = [...p.querySelectorAll('svg text')].map(e => e.getBoundingClientRect()); t.forEach((a, i) => t.slice(i + 1).forEach(b => { if (Math.abs(a.top - b.top) < 3 && a.left < b.right && b.left < a.right) k.push('ay adları çakışıyor'); })); if (p.querySelectorAll('.at-satir').length !== 7) k.push('7 ay satırı yok'); return k; });
      n++; if (y.length) H.push(`  ✗ ${dil} ${tema}: ${[...new Set(y)].join(', ')}`);
await p.evaluate(() => document.getElementById('og-kart-bilgi').remove()); await p.click('#at-dugmeler button'); await p.waitForTimeout(300); n++; if (!(await p.$('#og-kart-bilgi .ogb-sol'))) H.push(`  ✗ ${dil} Detay düğmesi dağılımı açmıyor`); await p.evaluate(() => document.getElementById('og-kart-bilgi').remove());
    }
    if (p.hatalar.length) H.push('  ✗ sayfa hatası: ' + p.hatalar[0]);
  } finally { await b.close(); }
  return { hatalar: H, ozet: `${n} denetim` };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv.find(x => x.endsWith('.html')), resim: process.argv.find(x => x.startsWith('--resim='))?.slice(8) }).then(r => { console.log(r.hatalar.join('\n') + '\n' + r.ozet); process.exit(r.hatalar.length ? 1 : 0); });
