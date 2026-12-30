// Kapalı hamburger menünün gölgesi ekranın sol kenarına sızmaz; açıkken gölge durur (Fatih 31 Aralık 00:40; teknik adı: off-canvas shadow bleed)
const { tarayici, sayfaAc } = require('./ortak');
async function kos({ dosya = 'test.html' } = {}) {
  const b = await tarayici(), H = []; let n = 0;
  try { for (const tema of ['white', 'varsayilan']) {
    const p = await sayfaAc(b, dosya, { genislik: 384, animasyon: true });
    await p.evaluate(t => temaUygula(t), tema); await p.waitForTimeout(400);
    const golge = () => p.evaluate(() => getComputedStyle(document.getElementById('drawer')).boxShadow);
    // sol kenar: menünün gölgesi elle kapatılınca tek nokta bile değişmemeli (giriş ekranı ve Ana Sayfa)
    for (const yer of ['giriş', 'ana sayfa']) {
      await p.evaluate(g => { document.getElementById('login-screen').style.display = g ? 'flex' : 'none'; document.getElementById('app').style.display = g ? 'none' : 'block'; }, yer === 'giriş'); await p.waitForTimeout(500);
      const kes = () => p.screenshot({ clip: { x: 0, y: 0, width: 8, height: 844 } }), once = await kes();
      const s = await p.addStyleTag({ content: ':root:root:root #drawer#drawer{box-shadow:none!important;transition:none!important}' }), sonra = await kes(); await s.evaluate(e => e.remove());
      n++; if (!once.equals(sonra)) H.push(`  ✗ ${dosya} ${tema}: kapalı menünün gölgesi ${yer} ekranının sol kenarında görünüyor`);
    }
    await p.evaluate(() => drawerAc()); await p.waitForTimeout(60); n++; if ((await golge()) === 'none') H.push(`  ✗ ${dosya} ${tema}: menü açılırken gölgesi yok`);
    await p.waitForTimeout(600); await p.evaluate(() => drawerKapat()); await p.waitForTimeout(60); n++; if ((await golge()) === 'none') H.push(`  ✗ ${dosya} ${tema}: gölge menü kaymadan önce kayboluyor`);
    await p.waitForTimeout(700); n++; if ((await golge()) !== 'none') H.push(`  ✗ ${dosya} ${tema}: menü kapandı, gölge duruyor: ${await golge()}`);
    if (p.hatalar.length) H.push('  ✗ sayfa hatası: ' + p.hatalar[0]); await p.context().close();
  } } finally { await b.close(); }
  return { hatalar: H, ozet: `${dosya}: ${n} ölçü` };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv.find(x => x.endsWith('.html')) }).then(r => { console.log(r.hatalar.join('\n') + '\n' + r.ozet); process.exit(r.hatalar.length ? 1 : 0); });
