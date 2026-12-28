// Ortak yardımcılar: test.html'i (ya da verilen sayfayı) başsız tarayıcıda açar, sahte "bugün" ve veri kurar.
const { chromium } = require('playwright');
const path = require('path');
const KOK = path.resolve(__dirname, '..', '..');

async function tarayici() { return chromium.launch(); }

// Sayfayı açar; ağ isteklerini (Firebase, yazı tipi, CDN) keser, açılış/giriş ekranını gizler.
async function sayfaAc(b, dosya = 'test.html', { genislik = 390, yukseklik = 844, animasyon = false } = {}) {
  if (process.env.TEST_SAYFA && dosya === 'test.html') dosya = process.env.TEST_SAYFA; // aynı testleri başka bir sayfaya karşı çalıştırmak için (ör. test2.html)
  const ctx = await b.newContext({ viewport: { width: genislik, height: yukseklik }, reducedMotion: animasyon ? 'no-preference' : 'reduce' });
  const p = await ctx.newPage();
  p.hatalar = [];
  p.on('pageerror', e => p.hatalar.push(String(e.message || e).slice(0, 200)));
  p.on('console', m => { if (m.text().startsWith('Başlatılamadı')) p.hatalar.push(m.text().slice(0, 300)); }); // modüler sürümde bir adımın kurulamaması
  p.on('dialog', d => { d.dismiss().catch(() => {}); });
  await p.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await p.goto('file://' + path.join(KOK, dosya));
  if (!animasyon) await p.addStyleTag({ content: '*{animation:none!important;transition:none!important}' }); // animasyon:true = telefondaki gibi (pencere açılırken ölçüm hatalarını yakalar)
  await p.waitForFunction(() => typeof hesaplaKayit === 'function' && typeof S === 'object', null, { timeout: 15000 });
  await p.evaluate(() => {
    ['splash', 'login-screen'].forEach(i => { const e = document.getElementById(i); if (e) e.style.display = 'none'; });
    const a = document.getElementById('app'); if (a) a.style.display = 'block';
  });
  return p;
}

// "Bugün"ü sabitler (yerel saat, öğlen)
const bugunKur = (p, tarih) => p.evaluate(t => {
  const [y, m, d] = t.split('-').map(Number);
  window.simdikiZaman = function () { return new Date(y, m - 1, d, 12, 0, 0); };
}, tarih);

module.exports = { tarayici, sayfaAc, bugunKur, KOK };
