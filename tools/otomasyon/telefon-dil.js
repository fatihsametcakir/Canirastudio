// Fatih'in telefonunda gördükleri (30 Aralık 01:49): telefonun gerçek yazı tipiyle, ANİMASYONLAR AÇIK, 384 ve 360px'te EN/RU ekranları.
// Denetlenen: düğme/hap yazısı tek satır ve kutusunda; hediye düğmeleri basınca büyüyüp küçülmez; menü kartları Türkçedeki boyda; ay adları birbirine değmez; Türkçe kalan metin yok;
// yazılı öğede punto geçiş animasyonuyla değişmez (transition: all YASAK: sığdırıcı ara değeri ölçüp yanlış karar veriyordu).
const { tarayici, sayfaAc } = require('./ortak'), { veriKur } = require('./duman'), yaziTipi = require('./telefon-yazisi');
function veri() {
  const T = n => { const d = new Date(2026, 11, 30); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  simdikiZaman = () => new Date(2026, 11, 30, 12);
  S.siniflar[0] = { ...S.siniflar[0], ad: 'Alfa & Beta Cuma 20.00', gun: 'Cuma', donemBaslangic: '2026-09-04', acilisTarihi: '2026-09-04', egitmenId: 'e2', egitmen2Id: '', paket: 2000 };
  S.siniflar[1] = { ...S.siniflar[1], ad: 'Gama & Delta Perşembe 20.00', donemBaslangic: '2026-06-04', acilisTarihi: '2026-06-04', paket: 2000 };
  let n = 0; S.odemeler = []; const ek = (s, o, t, tu) => S.odemeler.push({ id: 'v' + n++, ogrenciId: o, sinifId: s, tutar: tu, tarih: t, aylar: ['d' + n], olusturma: n, yontem: 'nakit', odTip: 'aylik', zincirDevam: true });
  for (let a = 0; a < 12; a++) for (let i = 0; i < 6; i++) { const t = T(-a * 29 - i); if (a < 4) ek('s1', 'o' + (1 + i % 5), t, 9205 + a); ek('s2', 'o' + (6 + i % 3), t, 8570 - a * 7); }
  ek('s2', 'o6', '2027-01-05', 5000);
  S.ozelPaketler[0].odemeler = [{ id: 'x', tutar: 105102, tarih: '2026-12-10', yontem: 'nakit' }]; S.ozelPaketler[0].tutar = 105102; S.ozelPaketler[0].tarih = '2026-12-10'; renderAll();
}
// Kutusuna sığmayan ya da ikinci satıra düşen yazılar
function tasan(sec) {
  return [...document.querySelectorAll(sec)].filter(e => e.offsetWidth && e.textContent.trim()).map(e => {
    const r = document.createRange(); r.selectNodeContents(e); const l = [...r.getClientRects()].filter(q => q.width > 1).sort((a, b) => a.top - b.top); let n = 0, orta = -1e9;
    l.forEach(q => { if (q.top < orta) return; n++; orta = q.top + q.height / 2; });
    const c = getComputedStyle(e), k = e.getBoundingClientRect(), sag = Math.max(...l.map(q => q.right)), sol = Math.min(...l.map(q => q.left));
    return n > 1 || sag > k.right - Math.min(4, parseFloat(c.paddingRight)) + 0.5 || sol < k.left ? `'${e.textContent.trim()}' ${n} satır, ${c.fontSize}` : '';
  }).filter(Boolean);
}
async function kos({ dosya = 'test.html' } = {}) {
  const b = await tarayici(), hatalar = []; let n = 0;
  try {
    for (const genislik of [384, 360]) {
      const p = await sayfaAc(b, dosya, { genislik, yukseklik: 780, animasyon: true }); await yaziTipi(p);
      await p.evaluate(() => { _poll = () => {}; }); await p.evaluate(veriKur); await p.evaluate(veri);
      const ref = {};
      for (const dil of ['tr', 'en', 'ru']) {
        const H = m => hatalar.push(`${dosya} ${dil} ${genislik}px ${m}`), bekle = ms => p.waitForTimeout(ms), tas = async (ad, sec) => { n++; const t = await p.evaluate(tasan, sec); if (t.length) H(`${ad}: sığmayan yazı ${t.slice(0, 3).join(' | ')}`); };
        await p.evaluate(d => { LANG = d; applyLang(); renderAll(); }, dil); await bekle(1200);
        const boy = await p.evaluate(async () => { drawerAc(); await new Promise(r => setTimeout(r, 1800)); const c = document.getElementById('mn-veri-roz'); if (c) { c.textContent = '35'; c.style.display = 'inline-flex'; } await new Promise(r => setTimeout(r, 600)); return [...document.querySelectorAll('#drawer .acc-head')].filter(e => e.offsetHeight).map(e => [e.querySelector('.mn-alt') ? e.querySelector('.mn-alt').dataset.mk : '', e.offsetHeight]); });
        if (dil === 'tr') ref.menu = new Map(boy); else for (const [k, h] of boy) if (Math.abs(h - ref.menu.get(k)) > 1) H(`menü kartı ${k}: ${h}px, Türkçe ${ref.menu.get(k)}px`);
        if (boy.length < 6) H('menüde kart bulunamadı'); await tas('menü', '#drawer .mn-bt-r>span:first-child,#drawer .mn-alt');
        const punto = await p.evaluate(() => [...document.querySelectorAll('body *')].filter(e => { const c = getComputedStyle(e); return /(^|, )(all|font-size)(,|$)/.test(c.transitionProperty) && /[1-9]/.test(c.transitionDuration) && e.closest('button,.seg,.tab-row,[class*=btn]') && ![...e.classList].some(x => /^nav-|tema-kart|nav-icon/.test(x)) && e.textContent.trim(); }).map(e => e.className).slice(0, 3)); if (punto.length) H('punto geçiş animasyonuyla değişiyor: ' + punto.join(', '));
        await p.evaluate(() => { drawerKapat(true); goTo('ozel'); }); await bekle(1500); await tas('Özel Dersler sekmeleri', '#pg-ozel .tab-row>*,#pg-ozel .ust-ekle-btn');
        // Sekmeler arasında hızlı gidip gelince de aynı (30 Aralık 08:56: ikinci bir sığdırıcı puntoyu geri büyütüyordu)
        for (const s of ['odemeler', 'ozel', 'ogrenciler', 'ozel', 'siniflar', 'ozel']) { await p.evaluate(s => goTo(s), s); await bekle(250); } await bekle(1700); await tas('Özel Dersler, gidip gelince', '#pg-ozel .tab-row>*,#pg-ozel .ust-ekle-btn,#btn-tumunu');
        for (const s of ['liste', 'takvim']) { await p.evaluate(s => ozelSekme(s), s); await bekle(700); } await tas('Özel Dersler, liste/takvim', '#pg-ozel .tab-row>*,#btn-tumunu');
        await p.evaluate(() => { openAylikGelir(); }); await bekle(900); await p.evaluate(() => { if (!document.querySelector('#pg-aylik-gelir .gelir-detay.open')) toggleGelirAy('2026-12'); }); await bekle(1800);
        const hap = await p.evaluate(() => document.querySelectorAll('#pg-aylik-gelir .gelir-detay.open .tek-satir-sigdir').length); if (hap < 4) H('açık ayda tutar hapı yok'); await tas('Aylık Gelir hapları', '#pg-aylik-gelir .gelir-detay.open .tek-satir-sigdir');
        const metin = () => p.evaluate(() => document.querySelector('.page.active').innerText); let m = await metin();
        if (dil !== 'tr' && /gelecek|önceden|Ödeme|iade /.test(m)) H('Aylık Gelir\'de Türkçe metin kaldı');
        await p.evaluate(() => openSinifDetaylari()); await bekle(1500); m = await metin(); if (dil !== 'tr' && /bekliyor|eğitmen|Ödeme/.test(m)) H('Sınıf Detayları\'nda Türkçe metin kaldı');
        await p.evaluate(() => openAylikGelirTrend()); await bekle(900);
        const ay = await p.evaluate(() => { const t = [...document.querySelectorAll('.gelir-chart-svg text')].filter(x => x.querySelector('tspan') || /\p{L}{3}/u.test(x.textContent)).map(x => [x.textContent, x.getBoundingClientRect()]); return { n: t.length, c: t.slice(1).map((x, i) => (x[1].left - t[i][1].right < 2 ? t[i][0] + ' / ' + x[0] : '')).filter(Boolean) }; });
        n++; if (ay.n !== 12) H('ay adı sayısı ' + ay.n); if (ay.c.length) H('ay adları birbirine değiyor: ' + ay.c.slice(0, 3).join(', '));
        await p.evaluate(() => { goTo('odemeler'); openOdemeModal('o1', 's1'); document.getElementById('od-hediye').click(); document.getElementById('od-hediye-tur').scrollIntoView({ block: 'center' }); }); await bekle(1300);
        const pu = () => p.evaluate(() => [...document.querySelectorAll('#od-hediye-tur .seg-btn')].map(x => getComputedStyle(x).fontSize + '/' + x.offsetHeight).join(' ')); const once = await pu(); await tas('hediye seçimi', '#od-hediye-tur .seg-btn');
        await p.evaluate(() => document.querySelector('#od-hediye-tur [data-t=tekders]').click()); await bekle(1300); const sonra = await pu(); await tas('hediye seçimi (basınca)', '#od-hediye-tur .seg-btn'); n++;
        if (once !== sonra) H(`hediye düğmeleri basınca boy değiştiriyor: ${once} → ${sonra}`); if (once.split(' ')[0] !== once.split(' ')[1]) H('hediye düğmeleri farklı boyda: ' + once);
        await p.evaluate(() => closeModal('m-odeme')); await bekle(400);
        const yet = await p.evaluate(async () => { const d = document.createElement('div'); d.id = 'yetki-panel-zz'; document.body.appendChild(d); const e = typeof _kullaniciListesi === 'undefined' ? null : _kullaniciListesi; _kullaniciListesi = [{ id: 'zz', gizli: [], yazma: [] }]; yetkiPanelAc('zz'); await new Promise(r => setTimeout(r, 500)); const m = d.innerText; d.remove(); _kullaniciListesi = e; return m; });
        if (!yet) H('yetki paneli açılmadı'); if (dil !== 'tr' && /Salt|yap\b|Yetkileri/.test(yet)) H('Yetkiler\'de Türkçe metin kaldı');
      }
      if (p.hatalar.length) hatalar.push(dosya + ' sayfa hatası: ' + p.hatalar.slice(0, 2).join(' | ')); await p.context().close();
    }
  } finally { await b.close(); }
  return { hatalar, ozet: `${dosya}: ${n} denetim, telefon yazı tipi, TR/EN/RU, 360 ve 384px` };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] }).then(r => { console.log(r.hatalar.length ? r.hatalar.join('\n') : r.ozet); process.exit(r.hatalar.length ? 1 : 0); });
