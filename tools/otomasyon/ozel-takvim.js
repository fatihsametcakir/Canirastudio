// Özel ders haftalık takvimi 09:00'dan başlar (Fatih 26 Aralık 23:48); dersler kendi saatinin satırında durur, 9:00 dersi görünür. Yönetici + eğitmen paneli.
const { chromium } = require('playwright'); const path = require('path');
async function kos({ dosya = 'test.html', resim = '' } = {}) {
  const b = await chromium.launch(), hatalar = []; let n = 0;
  const esit = (ad, v, bek) => { n++; if (JSON.stringify(v) !== JSON.stringify(bek)) hatalar.push(`  ✗ ${ad}: ${JSON.stringify(v)} (beklenen ${JSON.stringify(bek)})`); };
  try {
    const p = await (await b.newContext({ viewport: { width: 360, height: 780 }, hasTouch: true })).newPage();
    p.on('pageerror', e => hatalar.push('  ✗ sayfa hatası: ' + e.message.slice(0, 150)));
    await p.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : require('./ortak').yaziYolu(r)));
    await p.goto('file://' + path.resolve(__dirname, '../..', dosya)); await p.waitForFunction(() => typeof hesaplaKayit === 'function' && typeof egOtTakvimHtml === 'function');
    await p.evaluate(() => {
      ['splash', 'login-screen'].forEach(i => { const e = document.getElementById(i); if (e) e.style.display = 'none'; }); document.getElementById('app').style.display = 'block';
      simdikiZaman = () => new Date(2026, 11, 22, 8); egBugun = () => '2026-12-22'; // eğitmen paneli gerçek güne bakar: hafta değişince test kırılıyordu
     
      S.egitmenler = [{ id: 'e1', ad: 'Can Yiğit', tip: 'bas' }]; S.ogrenciler = [{ id: 'o1', ad: 'Ayşe', soyad: 'Demir', cinsiyet: 'k', durum: 'aktif' }];
      S.odemeler = []; S.siniflar = []; S.yoklamalar = []; S.tatiller = []; S.ogrenciGecmisi = [];
      S.ozelPaketler = [{ id: 'z1', ogrenciId: 'o1', ogrenciIds: ['o1'], egitmenIds: ['e1'], saat: 10, toplamSaat: 10, yapilanSaat: 0, tutar: 1, toplamTutar: 1, odenen: 1, odemeler: [], tarih: '2026-12-01' }];
      S.ozelSeanslar = [['a', '09:00', 1], ['b', '10:00', 1], ['c', '14:30', 1.5], ['d', '21:00', 1]].map(x => ({ id: x[0], ogrenciId: 'o1', egitmenId: 'e1', paketId: 'z1', tarih: '2026-12-24', saat: x[1], sure: x[2], studyo: 1 }));
      LANG = 'tr'; applyLang(); renderAll(); goTo('ozel'); ozelSekme('takvim', true);
    });
    await p.waitForTimeout(2000);
    for (const acik of [false, true]) {
      if (resim) { await p.evaluate(a => temaUygula(a ? 'white' : 'varsayilan'), acik).catch(() => 0); await p.waitForTimeout(600); await p.screenshot({ path: resim + (acik ? '-acik' : '-koyu') + '.png' }); }
    }
    const y = await p.evaluate(() => {
      const et = [...document.querySelectorAll('#ot-grid .ot-saat-label')], ust = e => e.getBoundingClientRect().top;
      const satir = {}; et.forEach(e => satir[e.textContent.trim()] = ust(e)); const adim = ust(et[1]) - ust(et[0]);
      const saat = [...document.querySelectorAll('#ot-grid .ot-block')].map(e => Math.round((9 + (ust(e) - ust(et[0])) / adim) * 2) / 2);
      const h = [...document.querySelectorAll('#ot-grid .ot-hucre')];
      return { ilk: et[0].textContent.trim(), son: et[et.length - 1].textContent.trim(), saat, hucre: h[0].getAttribute('onclick').match(/'(\d\d:\d\d)'/)[1], sonHucre: h[h.length - 1].getAttribute('onclick').match(/'(\d\d:\d\d)'/)[1], tasma: document.documentElement.scrollWidth - innerWidth };
    });
    esit('yönetici ilk satır', y.ilk, '09:00'); esit('yönetici son satır', y.son, '21:00'); esit('dersler kendi saatinde', y.saat, [9, 10, 14.5, 21]);
    esit('ilk hücre 09:00 açar', y.hucre, '09:00'); esit('son hücre', y.sonHucre, '21:30'); esit('yatay taşma', y.tasma, 0);
    await p.evaluate(() => otHucreTikla('2026-12-24', '09:00')); await p.waitForTimeout(300);
    esit('boş hücre formu 09:00 ile açılır', await p.evaluate(() => document.getElementById('dp-saat').value), '09:00');
    const e = await p.evaluate(() => {
      EG = Object.assign({}, typeof EG === 'object' ? EG : {}, { ozelOgrenciler: [{ id: 'o1', ad: 'Ayşe' }], studyolar: [], doluSeanslar: [{ tarih: '2026-12-25', saat: '09:30', sure: 1, studyo: 1 }], seanslar: [{ id: 'a', ogrenciId: 'o1', tarih: '2026-12-24', saat: '09:00', sure: 1, studyo: 1 }] });
      const d = document.createElement('div'); d.innerHTML = egOtTakvimHtml();
      return { ilk: d.querySelector('.egot-sl').textContent, satir: [...d.querySelectorAll('.egot-b')].map(x => parseInt(x.style.gridRowStart)) };
    });
    esit('eğitmen ilk satır', e.ilk, '09'); esit('eğitmen dersleri', e.satir, [2, 3]);
  } finally { await b.close(); }
  return { hatalar, ozet: n + ' denetim' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html', resim: process.argv[3] || '' }).then(r => { console.log(r.ozet + '\n' + r.hatalar.join('\n')); process.exit(r.hatalar.length ? 1 : 0); });
