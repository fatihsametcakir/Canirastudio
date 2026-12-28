// Fatih 28 Aralık 15:56–15:59 (RU/EN ekran görüntüleri): boş tarih kutusunda 'gg.aa.yyyy', düğmede minik yazı, dönem kutuları eşit değil.
// Animasyonlar AÇIK koşar: yazı, pencere açılırken küçültülmüş kutudan ölçülünce en küçük puntoya iniyordu (teknik adı: measurement during CSS transform).
const { tarayici, sayfaAc } = require('./ortak'); const { veriKur } = require('./duman');
const KALIP = { tr: 'gg.aa.yyyy', en: 'dd.mm.yyyy', ru: 'дд.мм.гггг' }, AD = { tr: /^\d+\. Dönem( ✓)?$/, en: /^Period \d+( ✓)?$/, ru: /^Период \d+( ✓)?$/ };
async function kos({ dosya = 'test.html' } = {}) {
  const b = await tarayici(), H = []; let n = 0;
  try { for (const dil of ['tr', 'en', 'ru']) {
    const p = await sayfaAc(b, dosya, { genislik: 360, yukseklik: 780, animasyon: true }), bek = (ad, ok, v) => { n++; if (!ok) H.push(`  ✗ ${dil} ${ad}: ${JSON.stringify(v)}`); };
    await p.addStyleTag({ content: 'body *{font-family:"DejaVu Serif Condensed",serif!important}' }); await p.evaluate(() => { _poll = () => { }; }); await p.evaluate(veriKur);
    await p.evaluate(d => { temaUygula('white'); LANG = d; applyLang(); renderAll(); showPage('ogrenciler'); }, dil); await p.waitForTimeout(1200);
    await p.evaluate(() => openOgrenciModal(S.ogrenciler[0].id)); await p.waitForTimeout(1500); await p.evaluate(() => document.querySelector('#m-ogrenci .dy-bas').click()); await p.waitForTimeout(500);
    const o = await p.evaluate(() => { const r = e => e.getBoundingClientRect(), d = document.querySelector('#m-ogrenci .dy-bas'); return { uye: ['og-uye-std', 'og-uye-ogr'].map(i => { const e = document.getElementById(i); return [parseFloat(getComputedStyle(e).fontSize), e.offsetWidth]; }), bosluk: r(d.querySelector('.dy-ok')).left - r(d.querySelector('.dy-oz')).right, tasan: r(d.querySelector('.dy-ok')).right > r(d).right }; });
    bek('üye türü yazısı', o.uye.every(x => x[0] >= 12) && Math.abs(o.uye[0][1] - o.uye[1][1]) <= 1, o.uye); bek('özet okun altına girmez', o.bosluk >= 0 && !o.tasan, o);
    await p.evaluate(() => { closeModal('m-ogrenci'); openSinifModal(S.siniflar[0].id); }); await p.waitForTimeout(1200);
    const t = await p.evaluate(() => { const l = [...document.querySelectorAll('#m-sinif input[type=date]')], oku = i => [!i.value, i.classList.contains('tarih-bos'), getComputedStyle(i, '::before').content.replace(/"/g, '')]; const a = l.map(oku); l[0].value = '2026-12-23'; const dolu = oku(l[0]); l[0].value = ''; return { a, dolu, bos: oku(l[0]), sema: getComputedStyle(l[0]).colorScheme }; });
    bek('boş tarih kalıbı', t.a.length >= 3 && t.a.every(x => x[0] === x[1] && (!x[0] || x[2] === KALIP[dil])), t.a); bek('dolunca kalkar, boşalınca gelir', !t.dolu[1] && t.bos[1] && t.bos[2] === KALIP[dil], [t.dolu, t.bos]); bek('açık temada simge koyu', t.sema === 'light', t.sema);
    await p.evaluate(() => { closeModal('m-sinif'); const s = S.siniflar.find(x => x.kayitlar && x.kayitlar.length && x.durum !== 'pasif'); openOdemeModal(s.kayitlar[0].ogrenciId, s.id); }); await p.waitForTimeout(1500);
    const k = await p.evaluate(() => [...document.querySelectorAll('#od-ay-grid .ay-btn')].map(e => { const d = e.querySelector('div'), r = document.createRange(); r.selectNodeContents(d); return { ad: e.innerText.split('\n')[0].trim(), en: e.offsetWidth, boy: e.offsetHeight, f: parseFloat(getComputedStyle(d).fontSize), satir: r.getClientRects().length, tas: r.getBoundingClientRect().width > e.clientWidth }; }));
    const ayni = (a, x) => Math.max(...k.map(q => q[a])) - Math.min(...k.map(q => q[a])) <= x; bek('dönem kutuları', k.length > 5 && ayni('en', 1) && ayni('boy', 2) && ayni('f', .05) && k.every(q => q.satir === 1 && !q.tas && q.f >= 7), k.slice(0, 4)); bek('dönem adı', k.every(q => AD[dil].test(q.ad)), k.map(q => q.ad));
    p.hatalar.forEach(e => H.push('  ✗ sayfa hatası: ' + e)); await p.context().close(); } } finally { await b.close(); }
  return { hatalar: [...new Set(H)], ozet: `${n} denetim, TR/EN/RU, animasyon açık` };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html' }).then(r => { console.log(r.hatalar.join('\n').slice(0, 3000) + '\n' + r.ozet); process.exit(r.hatalar.length ? 1 : 0); });
