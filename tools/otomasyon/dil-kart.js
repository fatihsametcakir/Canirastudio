// Fatih 28 Aralık 15:54 (RU/EN/TR yan yana ekran görüntüsü): Ödemeler kartı EN/RU'da uzuyor, haplar alta düşüyor, puntolar birbirini tutmuyordu.
// Kural: Türkçe düzen referans; kart boyu, hap satırı, puntolar ve başlık boyu üç dilde aynı, rozet yazısı ortada (teknik adı: localization layout test).
const { tarayici, sayfaAc } = require('./ortak');
function kur() {
  _poll = () => { }; const G = new Date(2026, 11, 28, 15); simdikiZaman = () => new Date(G);
  S.ogrenciler = ['Ahmet', 'Kübra', 'İhsan Kureşi', 'Betül', 'Önder'].map((a, i) => ({ id: 'o' + i, ad: a, soyad: '', durum: 'aktif', cinsiyet: i % 2 ? 'k' : 'e', tel: '5321112233' }));
  S.siniflar = [['Cuma', 'Fatih & Sidar Cuma 20.00'], ['Perşembe', 'Can & Ira Perşembe 21:00'], ['Perşembe', 'Can & Ira Perşembe 20.00']].map(([gun, ad], k) => ({ id: 's' + k, ad, gun, saat: '20:00', durum: 'aktif', donemBaslangic: '2026-11-05', acilisTarihi: '2026-11-05', kayitlar: S.ogrenciler.map((x, i) => ({ id: 'k' + k + i, ogrenciId: x.id, tip: 'paket' })) }));
  const od = (i, s, tarih) => ({ id: 'd' + i + s, ogrenciId: 'o' + i, sinifId: s, tutar: 4900, tarih, odTip: 'aylik', aylar: ['d1'], yontem: 'nakit', olusturma: 1e12 + i });
  S.odemeler = [0, 1, 2, 3, 4].flatMap(i => [od(i, 's0', ['2026-11-20', '2026-11-20', '2026-12-04', '2026-12-18', '2026-12-11'][i]), od(i, 's1', i < 2 ? '2026-11-19' : i < 3 ? '2026-12-10' : '2026-12-17'), od(i, 's2', i < 3 ? '2026-12-10' : '2026-12-17')]); ODEME_ACIK.add('s0');
}
const olc = () => { const f = e => parseFloat(getComputedStyle(e).fontSize), r = e => e.getBoundingClientRect(); return {
  baslik: [...document.querySelectorAll('.odeme-sinif-adi')].map(f), kart: [...document.querySelectorAll('#odeme-body-s0 .odeme-card')].map(c => { const h = [...c.querySelectorAll('.bil-hap')], z = parseFloat((c.querySelector('.oc-alt') || { style: {} }).style.zoom) || 1; return { ad: c.querySelector('.oc-ad').textContent.trim(), boy: Math.round(r(c).height), satir: new Set(h.map(x => Math.round(r(x).top))).size, ust: Math.round(r(h[0]).top - r(c).top), punto: h.map(x => f(x) * z), rozet: f(c.querySelector('.badge')) }; }),
  rozet: [...document.querySelectorAll('#odeme-content .badge')].filter(e => e.offsetParent).map(e => { const g = document.createRange(); g.selectNodeContents(e); const q = g.getBoundingClientRect(), k = r(e); return [e.textContent.trim(), Math.round(q.left - k.left), Math.round(k.right - q.right), f(e)]; }) }; };
async function kos({ dosya = 'test.html' } = {}) {
  const b = await tarayici(), H = []; let n = 0;
  try { for (const [genislik, yazi] of [[360, '"DejaVu Serif Condensed"'], [390, 'serif']]) {
    const p = await sayfaAc(b, dosya, { genislik, yukseklik: 780 }); await p.addStyleTag({ content: `*{font-family:${yazi},serif!important}` }); await p.evaluate(kur); let tr;
    for (const dil of ['tr', 'en', 'ru', 'tr']) { await p.evaluate(d => { LANG = d; applyLang(); goTo('odemeler'); renderOdemeler(); }, dil); await p.waitForTimeout(2200); const x = await p.evaluate(olc), h = m => H.push(`  ✗ ${genislik}px ${dil}: ${m}`);
      if (!tr) tr = x; if (x.kart.length !== 5) h('kart sayısı ' + x.kart.length);
      x.kart.forEach((c, i) => { n += 5; const t = tr.kart[i]; if (Math.abs(c.boy - t.boy) > 1) h(`${c.ad} kart boyu ${c.boy}, Türkçe ${t.boy}`); if (c.satir !== 1) h(c.ad + ' hapları iki satır'); if (Math.abs(c.ust - t.ust) > 2) h(`${c.ad} hapları yerinden kaymış (${c.ust}, Türkçe ${t.ust})`); if (Math.max(...c.punto) - Math.min(...c.punto) > .3) h(c.ad + ' hap puntoları farklı: ' + c.punto); if (Math.min(...c.punto, c.rozet) < 8.5) h(c.ad + ' yazısı çok küçük: ' + c.punto + ' / ' + c.rozet); });
      if (new Set(x.baslik).size !== 1 || x.baslik[0] !== tr.baslik[0]) h('sınıf adı puntoları: ' + x.baslik); x.rozet.forEach(([m, l, r, f]) => { n++; if (Math.abs(l - r) > 3) h(`"${m}" rozette ortada değil (sol ${l}, sağ ${r})`); if (f < 8) h(`"${m}" rozeti çok küçük: ${f}`); }); }
    p.hatalar.forEach(e => H.push('  ✗ sayfa hatası: ' + e)); await p.context().close(); } } finally { await b.close(); }
  return { hatalar: [...new Set(H)], ozet: `${n} denetim, 360/390px, TR/EN/RU` };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html' }).then(r => { console.log(r.hatalar.slice(0, 25).join('\n') + '\n' + r.ozet); process.exit(r.hatalar.length ? 1 : 0); });
