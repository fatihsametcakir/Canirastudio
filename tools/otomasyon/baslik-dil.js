// Üst çubuktaki stüdyo adı ve Ana Sayfa'daki 'Dağılımı gör' düğmesi EN/RU'da Türkçedeki boyda (Fatih 30 Aralık 15:54).
// Zil ve kullanıcı adı AÇIKKEN ölçülür: ikisi gizliyken başlık küçülmüyor, hata görünmüyordu
const { tarayici, sayfaAc } = require('./ortak');
async function kos({ dosya = 'test.html', resim } = {}) {
  const b = await tarayici(), H = []; let n = 0;
  try { for (const genislik of [360, 384]) {
    const p = await sayfaAc(b, dosya, { genislik }); let ref;
    for (const dil of ['tr', 'en', 'ru', 'tr']) {
      await p.evaluate(d => { _poll = () => { }; document.getElementById('notif-btn').style.display = 'flex'; const t = document.getElementById('topbarSub'); t.style.display = 'block'; t.textContent = 'Deneme Yönetici'; LANG = d; applyLang(); renderAll(); goTo('anasayfa'); }, dil);
      await p.waitForTimeout(1900); if (resim) await p.screenshot({ path: `${resim}_${genislik}_${dil}.png`, clip: { x: 0, y: 0, width: genislik, height: 260 } });
      const x = await p.evaluate(() => [...document.querySelectorAll('#topbar-brand .topbar-title,#topbar-brand .topbar-title *,.og-bilgi-pil,.og-bilgi-pil span')].map(e => [e.className || e.tagName, getComputedStyle(e).fontSize, e.matches('.og-bilgi-pil span') ? 0 : Math.round(e.getBoundingClientRect().width)]));
      n++; const kay = await p.evaluate(() => { const k = document.querySelector('.og-bilgi-pil'), r = k.getBoundingClientRect(), a = k.firstElementChild.getBoundingClientRect(), z = k.lastElementChild.getBoundingClientRect(); return Math.abs((a.left - r.left) - (r.right - z.right)); }); if (kay > 4) H.push(`  ✗ ${dosya} ${genislik}px ${dil} düğme yazısı ortada değil: ${kay.toFixed(1)}px`);
      if (!ref) { ref = x; if (x.length !== 6 || !x.every(q => parseFloat(q[1]) > 10)) H.push(`  ✗ ${dosya} beklenen öğeler bulunamadı: ${JSON.stringify(x)}`); continue; }
      x.forEach((q, i) => { n++; if (JSON.stringify(q) !== JSON.stringify(ref[i])) H.push(`  ✗ ${dosya} ${genislik}px ${dil} ${q[0]}: ${q[1]} ${q[2]}px, Türkçe ${ref[i][1]} ${ref[i][2]}px`); });
    }
    if (p.hatalar.length) H.push('  ✗ sayfa hatası: ' + p.hatalar[0]); await p.context().close(); }
  } finally { await b.close(); }
  return { hatalar: H, ozet: `${dosya}: ${n} ölçü Türkçeyle karşılaştırıldı` };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv.find(x => x.endsWith('.html')), resim: process.argv.find(x => x.startsWith('--resim='))?.slice(8) }).then(r => { console.log(r.hatalar.join('\n') + '\n' + r.ozet); process.exit(r.hatalar.length ? 1 : 0); });
