// Ders Planla: kalan paket saati bu derse (ve diğer planlı derslere) yetmiyorsa ders kaydedilmez (Fatih 2 Ocak 14:29, 14:31); planlı ders ertelenirken yalnız uyarır
const path = require('path');
async function kos({ dosya = 'test.html', resim = '' } = {}) {
  const b = await require('./ortak').tarayici(), hatalar = []; let n = 0;
  const esit = (ad, v, bek) => { n++; if (v !== bek) hatalar.push(`  ✗ ${ad}: ${JSON.stringify(v)} (beklenen ${JSON.stringify(bek)})`); };
  try {
    const p = await (await b.newContext({ viewport: { width: 360, height: 780 }, hasTouch: true })).newPage();
    p.on('pageerror', e => hatalar.push('  ✗ sayfa hatası: ' + e.message.slice(0, 150)));
    await p.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : require('./ortak').yaziYolu(r)));
    await p.goto('file://' + path.resolve(__dirname, '../..', dosya)); await p.waitForFunction(() => typeof hesaplaKayit === 'function' && typeof otHucreTikla === 'function');
    await p.evaluate(() => {
      ['splash', 'login-screen'].forEach(i => { const e = document.getElementById(i); if (e) e.style.display = 'none'; }); document.getElementById('app').style.display = 'block';
      simdikiZaman = () => new Date(2026, 11, 22, 8);
      S.egitmenler = [{ id: 'e1', ad: 'Can', tip: 'bas' }];
      S.ogrenciler = [{ id: 'o1', ad: 'Ayşe', soyad: 'Demir', durum: 'aktif' }, { id: 'o2', ad: 'Ece', soyad: 'Ak', durum: 'aktif', asistan: true }];
      S.odemeler = []; S.siniflar = []; S.yoklamalar = []; S.tatiller = []; S.ogrenciGecmisi = []; S.ozelSeanslar = [];
    });
    const dene = (paket, ders, sure, { dil = 'tr', og = 'o1', duzenle = '' } = {}) => p.evaluate(async ([paket, ders, sure, dil, og, duzenle]) => {
      document.querySelectorAll('.overlay.open').forEach(x => x.classList.remove('open'));
      LANG = dil; applyLang();
      S.ozelPaketler = paket.map((k, i) => ({ id: 'z' + i, ogrenciId: 'o1', egitmenIds: ['e1'], toplamSaat: 10, yapilanSaat: 10 - k, aktif: k > 0, tutar: 1, odemeler: [], tarih: '2026-12-0' + (i + 1) }));
      S.ozelSeanslar = ders.map((d, i) => ({ id: 's' + i, ogrenciId: 'o1', egitmenId: 'e1', paketId: 'z0', tarih: '2026-12-26', saat: '12:00', sure: d[0], dusuldu: !!d[1], studyo: 1 }));
      const sec = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); };
      if (duzenle) otSeansDuzenle(duzenle); else { otHucreTikla('2026-12-24', '10:00'); sec('dp-ogrenci', og); }
      sec('dp-sure', String(sure));
      await new Promise(r => setTimeout(r, 30));
      const e = document.getElementById('dp-saat-uyari');
      const db0 = db.collection; let yazildi = 0; db.collection = c => ({ ...db0.call(db, c), add: async () => { yazildi++; return { id: 'x' }; }, doc: i => ({ ...db0.call(db, c).doc(i), update: async () => { yazildi++; } }) });
      document.getElementById('dp-studyo').selectedIndex = 1; document.getElementById('btn-save-dp').click(); await new Promise(r => setTimeout(r, 250)); db.collection = db0;
      return { yazildi, m: e && getComputedStyle(e).display !== 'none' ? e.textContent : '', tasma: e ? e.scrollWidth - e.clientWidth : 0 };
    }, [paket, ders, sure, dil, og, duzenle]);
    const son = e => ` Ders saatinden önce yeni paket girin, yoksa ${e} saat paketten düşmez.`;
    const once = ' Önce yeni paket girin.';
    let r = await dene([1], [], 2); esit('1 saat kaldı, ders 2 saat', r.m, 'Pakette 1 saat kaldı, bu ders 2 saat.' + once); esit('kaydedilmez', r.yazildi, 0);
    if (resim) for (const t of ['varsayilan', 'white']) { await p.evaluate(x => temaUygula(x), t); await p.waitForTimeout(900); await p.screenshot({ path: resim + '-' + t + '.png' }); }
    r = await dene([1], [], 1); esit('tam yeter', r.m, ''); esit('tam yetince kaydedilir', r.yazildi, 1); esit('2 saat kaldı, ders 2', (await dene([2], [], 2)).m, '');
    r = await dene([1, 10], [], 2); esit('yeni paket girilince kalkar', r.m, ''); esit('yeni paketle kaydedilir', r.yazildi, 1);
    esit('buçuklu', (await dene([0.5], [], 2)).m, 'Pakette 0.5 saat kaldı, bu ders 2 saat.' + once);
    esit('başka planlı ders', (await dene([3], [[2]], 2)).m, 'Pakette 3 saat kaldı, bu dersle birlikte planlı dersler 4 saat.' + once);
    esit('düşmüş ders sayılmaz', (await dene([2], [[2, 1]], 2)).m, '');
    esit('düzenlenen ders iki kez sayılmaz', (await dene([2], [[1]], 2, { duzenle: 's0' })).m, '');
    r = await dene([1], [[1]], 2, { duzenle: 's0' }); esit('düzenlerken uzatılamaz', r.m, 'Pakette 1 saat kaldı, bu ders 2 saat.' + once); esit('uzatma kaydedilmez', r.yazildi, 0);
    r = await dene([1], [[2]], 2, { duzenle: 's0' }); esit('ertelerken yalnız uyarır', r.m, 'Pakette 1 saat kaldı, bu ders 2 saat.' + son(1)); esit('erteleme kaydedilir', r.yazildi, 1);
    esit('asistanda yok', (await dene([1], [], 2, { og: 'o2' })).m, ''); esit('paketi bitende kendi uyarısı', (await dene([0], [], 2)).m, '');
    for (const dil of ['en', 'ru']) { r = await dene([3], [[2]], 2, { dil }); n++; if (!r.m || /[ğşıİ]|Pakette|saat/.test(r.m) || r.tasma > 0) hatalar.push(`  ✗ ${dil}: ${r.m} taşma ${r.tasma}`); }
  } finally { await b.close(); }
  return { hatalar, ozet: n + ' denetim' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html', resim: process.argv[3] || '' }).then(r => { console.log(r.ozet + '\n' + r.hatalar.join('\n')); process.exit(r.hatalar.length ? 1 : 0); });
