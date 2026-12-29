// EN/RU'da ekran AÇILIR AÇILMAZ son halinde mi? Yazı sığdırma geç kalırsa sekme önce iki satır görünüp sonra küçülür (Rusça Yoklama, 29 Aralık).
// Her sayfa ve Yoklama'nın alt sekmeleri: açıldıktan iki kare sonraki boy ve punto, 1,8 sn sonrakiyle aynı olmalı (teknik adı: layout shift testi).
const { tarayici, sayfaAc } = require('./ortak'), { veriKur } = require('./duman');
async function kos(dosya = 'test.html') {
  const b = await tarayici(), hatalar = []; let n = 0;
  try {
    for (const dil of ['ru', 'en']) {
      const p = await sayfaAc(b, dosya, { genislik: 360 });
      await p.evaluate(() => { _poll = () => {}; }); await p.evaluate(veriKur);
      await p.evaluate(d => { LANG = d; applyLang(); renderAll(); }, dil); await p.waitForTimeout(1800);
      const sayfalar = await p.evaluate(() => [...document.querySelectorAll('.page')].map(x => x.id.replace('pg-', '')));
      for (const ad of [...sayfalar, 'yoklama>devamsiz']) {
        const [s, alt] = ad.split('>');
        const once = await p.evaluate(async ([s, alt]) => {
          window.__olc = () => [...document.querySelectorAll('.page.active button,.page.active .tab-row')].filter(e => e.offsetWidth).map(e => (e.id || e.textContent.trim().slice(0, 20)) + ' ' + e.offsetHeight + 'px/' + getComputedStyle(e).fontSize);
          showPage(s); if (alt) document.getElementById('yk-tab-' + alt).click();
          await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); return __olc();
        }, [s, alt]);
        await p.waitForTimeout(1800); const sonra = await p.evaluate(() => __olc()); n++;
        if (once.length !== sonra.length) continue; // içerik sonradan geldi: karşılaştırılacak aynı öğeler yok
        const f = once.map((x, i) => (x !== sonra[i] ? x + ' → ' + sonra[i] : '')).filter(Boolean);
        if (f.length) hatalar.push(`${dosya} ${dil} ${ad}: açıldıktan sonra boyu değişen ${f.length} öğe: ${f.slice(0, 3).join(' | ')}`);
      }
      await p.context().close();
    }
  } finally { await b.close(); }
  return { hatalar, ozet: `${dosya}: ${n} ekran, açılışta son halinde` };
}
module.exports = { kos };
if (require.main === module) kos(process.argv[2]).then(r => { console.log(r.hatalar.length ? r.hatalar.join('\n') : r.ozet); process.exit(r.hatalar.length ? 1 : 0); });
