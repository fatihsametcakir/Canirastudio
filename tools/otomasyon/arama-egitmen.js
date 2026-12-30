// Ana Sayfa araması: sınıf, birinci ve İKİNCİ eğitmenin adıyla bulunur; kartta iki ad da yazar (Fatih 23 Aralık).
const { chromium } = require('playwright'); const path = require('path');
async function kos({ dosya = 'test.html', resim } = {}) {
  const b = await chromium.launch(), hatalar = [];
  try {
    for (const dil of ['tr', 'en', 'ru']) {
      const p = await (await b.newContext({ viewport: { width: 360, height: 844 } })).newPage();
      p.on('pageerror', e => hatalar.push('  ✗ sayfa hatası: ' + e.message.slice(0, 150)));
      await p.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : require('./ortak').yaziYolu(r)));
      await p.goto('file://' + path.resolve(__dirname, '../..', dosya)); await p.waitForFunction(() => typeof hesaplaKayit === 'function' && typeof araYaz === 'function');
      await p.evaluate(d => {
        ['splash', 'login-screen'].forEach(i => { const e = document.getElementById(i); if (e) e.style.display = 'none'; }); document.getElementById('app').style.display = 'block';
        S.egitmenler = [{ id: 'e1', ad: 'Can Yiğit', basEgitmen: true }, { id: 'e2', ad: 'Irina Şahin', basEgitmen: true }];
        S.ogrenciler = []; S.odemeler = []; S.yoklamalar = []; S.tatiller = []; S.ogrenciGecmisi = [];
        const s = (id, ad, e2) => ({ id, ad, gun: 'Çarşamba', saat: '20:00', durum: 'aktif', egitmenId: 'e1', ...(e2 ? { egitmen2Id: e2 } : {}), kayitlar: [] });
        S.siniflar = [s('s1', 'Bachata A', 'e2'), s('s2', 'Bachata B')]; LANG = d; applyLang(); renderAll();
      }, dil);
      const ara = async q => { await p.evaluate(v => { document.getElementById('ara-input').value = v; araYaz(v); }, q); await p.waitForTimeout(300); return p.evaluate(() => [...document.querySelectorAll('#ara-sonuc .ara-sinif')].map(k => ({ m: k.textContent, t: k.scrollWidth > k.clientWidth + 1 }))); };
      let r = await ara('sahin'); if (r.length !== 1 || !/Can Yiğit, Irina Şahin/.test(r[0].m) || r[0].t) hatalar.push(`  ✗ ${dil} ikinci eğitmenle arama: ${JSON.stringify(r)}`);
      if (resim) { await p.waitForTimeout(1500); await p.screenshot({ path: `${resim}_${dil}.png` }); }
      r = await ara('yigit'); if (r.length !== 2) hatalar.push(`  ✗ ${dil} birinci eğitmenle arama: ${r.length} (beklenen 2)`);
      // Aktif Sınıf başlığı 'Bugün' yazısına binmez (360px)
      const ara2 = await p.evaluate(() => { const R = n => { const r = document.createRange(); r.selectNodeContents(n); return r.getBoundingClientRect(); }; return R(document.querySelector('#st-sinif-detay>div')).left - R(document.getElementById('lbl-sinif')).right; });
      if (ara2 < 4) hatalar.push(`  ✗ ${dil} Aktif Sınıf başlığı Bugün yazısına biniyor: ${Math.round(ara2)}px`);
      await p.context().close();
    }
  } finally { await b.close(); }
  return { hatalar, ozet: 'birinci ve ikinci eğitmen, TR/EN/RU' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html', resim: process.argv[3] }).then(r => { console.log(r.ozet + '\n' + r.hatalar.join('\n')); process.exit(r.hatalar.length ? 1 : 0); });
