// Pencere açılışında satırlar yukarıdan aşağı sırayla gelir; hiçbiri baştan görünmez (Fatih 23 Aralık).
const { chromium } = require('playwright'); const path = require('path');
async function kos({ dosya = 'test.html' } = {}) {
  const b = await chromium.launch(), hatalar = []; let n = 0;
  try {
    for (const dil of ['tr', 'ru']) {
      const p = await (await b.newContext({ viewport: { width: 360, height: 780 } })).newPage();
      p.on('pageerror', e => hatalar.push('  ✗ sayfa hatası: ' + e.message.slice(0, 150)));
      await p.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : require('./ortak').yaziYolu(r)));
      await p.goto('file://' + path.resolve(__dirname, '../..', dosya)); await p.waitForFunction(() => typeof hesaplaKayit === 'function');
      await p.evaluate(d => {
        ['splash', 'login-screen'].forEach(i => { const e = document.getElementById(i); if (e) e.style.display = 'none'; }); document.getElementById('app').style.display = 'block';
        S.egitmenler = [{ id: 'e1', ad: 'Fatih', basEgitmen: true }, { id: 'e2', ad: 'Sidar', basEgitmen: false }]; S.ogrenciler = [{ id: 'o1', ad: 'A', soyad: 'B', durum: 'aktif', tel: '5551' }];
        S.siniflar = [{ id: 's1', ad: 'X', gun: 'Cuma', saat: '20:00', durum: 'aktif', egitmenId: 'e1', egitmen2Id: 'e2', asistan2Pct: 20, acilisTarihi: '2026-09-04', donemBaslangic: '2026-09-04', kayitlar: [] }]; LANG = d; applyLang(); renderAll();
      }, dil);
      await p.waitForTimeout(2000);
      for (const [ad, id, ac] of [['Sınıf Düzenle', 'm-sinif', "openSinifModal('s1')"], ['Yeni Sınıf', 'm-sinif', 'openSinifModal()'], ['Öğrenci Düzenle', 'm-ogrenci', "openOgrenciModal('o1')"], ['Ödeme Ekle', 'm-odeme', 'openOdemeModal()']]) {
        const r = await p.evaluate(async ([id, ac]) => {
          (0, eval)(ac); await new Promise(r => setTimeout(r, 0));
          const s = document.querySelector('#' + id + '>.sheet'), k = [...s.children].filter(c => { const r = c.getBoundingClientRect(); return r.height > 2 && r.width > 2; });
          const g = k.map(c => { const a = c.getAnimations().find(a => a.effect.getKeyframes()[0].opacity === '0'); return a ? a.effect.getTiming().delay : null; });
          await new Promise(r => setTimeout(r, 1000)); const kalan = k.filter(c => getComputedStyle(c).opacity !== '1').length; closeModal(id); await new Promise(r => setTimeout(r, 500));
          return { g, kalan };
        }, [id, ac]);
        n++; const bos = r.g.filter(x => x === null).length;
        if (bos) hatalar.push(`  ✗ ${dil} ${ad}: ${r.g.length} satırdan ${bos} tanesi sırayı beklemeden görünüyor`);
        if (r.g.some((x, i) => i && x <= r.g[i - 1])) hatalar.push(`  ✗ ${dil} ${ad}: sıra bozuk ${r.g}`);
        if (Math.max(...r.g) > 560 || r.kalan) hatalar.push(`  ✗ ${dil} ${ad}: açılış 1 sn'de bitmiyor`);
      }
      await p.context().close();
    }
  } finally { await b.close(); }
  return { hatalar, ozet: n + ' pencere açılışı' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html' }).then(r => { console.log(r.ozet + '\n' + r.hatalar.join('\n')); process.exit(r.hatalar.length ? 1 : 0); });
