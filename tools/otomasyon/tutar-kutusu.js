// Tutar kutuları (Fatih 29 Aralık 01:17): 17.500 ve 17,500 yazılınca 17500 kaydedilir, 17,5 yine 17,5. Gerçek tuşlamayla, 11 kutuda
const { chromium } = require('playwright'), path = require('path');
const KUTU = ['od-tutar', 'op-tutar', 'op-odenen', 'oo-tutar', 'si-paket', 'si-tekders', 'ekg-tutar', 'ekgl-tutar', 'gk-tutar', 'pk-saatlik-ucret', 'ok-tutar'];
const DENE = [['17500', '17500'], ['17.500', '17500'], ['17,500', '17500'], ['1.250.000', '1250000'], ['17.500,50', '17500.50'], ['17,500.50', '17500.50'], ['17,5', '17.5'], ['17.5', '17.5'], ['17,50', '17.50'], ['1500', '1500'], ['1.500', '1500'], ['0', '0'], ['0,500', '0.500'], ['17.', '17'], ['abc', ''], ['17a500', '17500'], ['1.25.000', ''], ['', '']];
async function kos({ dosya = 'test.html' } = {}) {
  dosya = dosya === 'test.html' && process.env.TEST_SAYFA || dosya;
  const b = await chromium.launch(), H = []; let n = 0;
  const esit = (a, x, y) => { n++; if (JSON.stringify(x) !== JSON.stringify(y)) H.push(`  ✗ ${a}: beklenen ${JSON.stringify(y)}, gelen ${JSON.stringify(x)}`); };
  try {
    for (const locale of ['tr-TR', 'en-US']) {
      const p = await (await b.newContext({ viewport: { width: 360, height: 780 }, locale })).newPage();
      p.on('pageerror', e => H.push('  ✗ sayfa hatası: ' + e.message.slice(0, 150)));
      await p.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : require('./ortak').yaziYolu(r)));
      await p.goto('file://' + path.resolve(__dirname, '../..', dosya)); await p.waitForFunction(() => typeof hesaplaKayit === 'function' && document.readyState === 'complete');
      esit('para kutusu sayı tipinde kalmasın', await p.evaluate(() => [...document.querySelectorAll('input[type=number]')].map(e => e.id).filter(i => /tutar|ucret|odenen|paket|tekders/.test(i))), []);
      await p.evaluate(() => { ['splash', 'login-screen'].forEach(i => { const e = document.getElementById(i); if (e) e.style.display = 'none'; }); document.getElementById('app').style.display = 'block'; });
      for (const id of KUTU) {
        await p.evaluate(i => { document.querySelectorAll('.overlay.open').forEach(x => x.classList.remove('open')); const e = document.getElementById(i); e.closest('.overlay').classList.add('open'); for (let x = e; x && !x.classList.contains('overlay'); x = x.parentElement) if (getComputedStyle(x).display === 'none') x.style.display = 'block'; e.oninput = null; e.removeAttribute('oninput'); e.disabled = false; }, id);
        for (const [yaz, bek] of id === 'od-tutar' ? DENE : DENE.slice(0, 7)) {
          await p.evaluate(i => { const e = document.getElementById(i); e.value = ''; e.focus(); }, id); await p.keyboard.type(yaz);
          const r = await p.evaluate(i => { const e = document.getElementById(i), o = e.value; e.blur(); return [o, e.value]; }, id); esit(`${locale} ${id} '${yaz}'`, r, [bek, bek]);
        }
      }
      // Kayıtlı tutar yorumlanmaz: 1333.333 (bölünmüş iade gibi) ve 17.5 aynen kalır; yazılmadıkça değişmez
      esit('kayıtlı tutar', await p.evaluate(() => { const e = document.getElementById('od-tutar'), o = []; for (const v of [1333.333, 17.5, 17500, '', 0, null]) { e.value = v; o.push(e.value); } return o; }), ['1333.333', '17.5', '17500', '', '0', '']);
      await p.context().close();
    }
    // Uçtan uca: sınıf ücreti ve ödeme formu
    const p = await (await b.newContext({ viewport: { width: 360, height: 780 }, locale: 'tr-TR' })).newPage(); await p.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : require('./ortak').yaziYolu(r)));
    await p.goto('file://' + path.resolve(__dirname, '../..', dosya)); await p.waitForFunction(() => typeof hesaplaKayit === 'function' && document.readyState === 'complete');
    await p.evaluate(() => { ['splash', 'login-screen'].forEach(i => { const e = document.getElementById(i); if (e) e.style.display = 'none'; }); document.getElementById('app').style.display = 'block'; _poll = () => {}; window.__y = []; onayGerekliMi = async () => false; fsTumBelgeler = async () => []; fsSorgu = async () => []; db = { collection: c => ({ add: async v => { __y.push([c, v]); return { id: 'y' + __y.length }; }, doc: () => ({ get: async () => ({ exists: false, data: () => ({}) }), update: async v => { __y.push([c, v]); }, set: async v => { __y.push([c, v]); } }) }) };
      S.egitmenler = [{ id: 'e', ad: 'Can', basEgitmen: true }]; S.ogrenciler = [{ id: 'a', ad: 'Ada', soyad: 'Kaya', durum: 'aktif', tel: '5551112233' }]; S.siniflar = [{ id: 's', ad: 'Salı', gun: 'Salı', saat: '20:00', durum: 'aktif', paket: 1500, donemBaslangic: '2026-12-01', kayitlar: [{ id: 'k', ogrenciId: 'a', tip: 'paket' }] }]; S.odemeler = []; S.ozelPaketler = []; openOdemeModal('a', 's'); });
    await p.waitForTimeout(500); await p.fill('#od-tutar', ''); await p.click('#od-tutar'); await p.keyboard.type('2.500');
    await p.evaluate(() => { const k = [...document.querySelectorAll('#od-ay-grid .ay-btn')].filter(e => !/odendi/.test(e.className))[0]; if (k && !/active/.test(k.className)) k.click(); document.getElementById('btn-save-od').click(); }); await p.waitForTimeout(900);
    esit('ödeme kaydı 2.500', await p.evaluate(() => { const c = document.getElementById('m-confirm'); if (c.classList.contains('open')) document.getElementById('confirm-ok').click(); return new Promise(r => setTimeout(() => r((__y.find(x => x[0] === 'odemeler') || [0, {}])[1].tutar), 600)); }), 2500);
  } finally { await b.close(); }
  return { hatalar: H, ozet: `${n} denetim` };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html' }).then(r => { console.log(r.hatalar.slice(0, 25).join('\n') + '\n' + r.ozet); process.exit(r.hatalar.length ? 1 : 0); });
