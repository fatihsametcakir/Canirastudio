// Yeni ödemede dönemler sırayla seçilir (Fatih 25 Aralık 14:08/14:12): 5 seçilmeden 6 seçilemez, sıradaki hazır seçili, '—' kutusu yok; düzenleme aynen.
const { chromium } = require('playwright'); const path = require('path');
async function kos({ dosya = 'test.html', resim } = {}) {
  const b = await chromium.launch(), H = []; let n = 0;
  try {
    for (const [dil, tema, W] of [['tr', 'varsayilan', 360], ['tr', 'white', 390], ['en', 'white', 360], ['ru', 'varsayilan', 360]]) {
      const p = await (await b.newContext({ viewport: { width: W, height: 780 } })).newPage(), et = `${dil}/${tema}`;
      p.on('pageerror', e => H.push(`  ✗ ${et} sayfa hatası: ` + e.message.slice(0, 150)));
      await p.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : require('./ortak').yaziYolu(r)));
      await p.goto('file://' + path.resolve(__dirname, '../..', dosya)); await p.waitForFunction(() => typeof hesaplaKayit === 'function' && document.readyState === 'complete');
      if (!await p.evaluate(() => typeof OD_SIRA !== 'undefined')) return { hatalar: H, ozet: 'bu dosyada henüz yok (onay bekliyor)' };
      const bek = (a, x, y) => { n++; if (JSON.stringify(x) !== JSON.stringify(y)) H.push(`  ✗ ${et} ${a}: beklenen ${JSON.stringify(y)}, gelen ${JSON.stringify(x)}`); };
      await p.evaluate(([d, t]) => {
        ['splash', 'login-screen'].forEach(i => { const e = document.getElementById(i); if (e) e.style.display = 'none'; }); document.getElementById('app').style.display = 'block'; document.documentElement.classList.remove('sg-ilk');
        LANG = d; applyLang(); temaUygula(t); _poll = () => {}; simdikiZaman = () => new Date(2026, 11, 25, 14); onayGerekliMi = async () => false; fsTumBelgeler = async () => [];
        db = { collection: c => ({ add: async v => ({ id: 'y' + Math.random() }), doc: id => ({ get: async () => ({ exists: false, data: () => ({}) }), update: async () => {} }) }) };
        const od = (id, t, k, x) => ({ id, ogrenciId: 'a', sinifId: 's', tutar: 1500, tarih: t, odTip: 'aylik', aylar: k, zincirDevam: true, sinir4: true, olusturma: +id.slice(1), yontem: 'nakit', ...x });
        window.__kur = (tip = 'paket', don = false) => { S.tatiller = []; S.yoklamalar = []; S.ogrenciGecmisi = []; S.ozelPaketler = []; S.ozelSeanslar = []; S.ogrenciler = [{ id: 'a', ad: 'Ayşe', soyad: 'Işık', cinsiyet: 'k', durum: 'aktif' }];
          S.siniflar = [{ id: 's', ad: 'Can & Ira Çarşamba 20:00', gun: 'Çarşamba', saat: '20:00', durum: 'aktif', paket: 1500, tekDers: 400, donemBaslangic: '2026-02-25', iptalTarihleri: [], kayitlar: [{ id: 'k', ogrenciId: 'a', tip, manuelHak: 0, donduruldu: don }] }];
          S.odemeler = [od('p1', '2026-07-01', ['d4']), od('p2', '2026-07-29', ['d5']), od('p3', '2026-09-02', ['d6']), od('p4', '2026-10-28', ['d8'], { dersSayisiOzel: 1 })]; }; __kur();
        // kart durumu: ✓ ödenmiş, * seçili, ~ soluk
        window.__k = () => [...document.querySelectorAll('#od-ay-grid .ay-btn')].map(e => (/—/.test(e.firstChild.textContent) ? '—' : (e.firstChild.textContent.match(/\d+/) || ['?'])[0]) + (/odendi/.test(e.className) ? '✓' : '') + (/active/.test(e.className) ? '*' : '') + (/sira-degil/.test(e.className) ? '~' : '')).slice(0, 8).join(' ');
        window.__bas = no => { document.getElementById('toast-container').innerHTML = ''; [...document.querySelectorAll('#od-ay-grid .ay-btn')].find(e => (e.firstChild.textContent.match(/\d+/) || [])[0] === String(no)).click(); return [__k(), OD_AYLAR.length, document.getElementById('toast-container').textContent]; };
      }, [dil, tema]);
      const ac = async (...a) => { await p.evaluate(x => { closeModal('m-odeme'); __kur(...x); }, a); await p.waitForTimeout(350); await p.evaluate(() => openOdemeModal('a', 's')); await p.waitForTimeout(450); };
      const bas = no => p.evaluate(x => __bas(x), no), kart = () => p.evaluate(() => __k());
      const tarih = async t => { await p.evaluate(v => { const e = document.getElementById('od-tarih'); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, t); await p.waitForTimeout(250); };
      const M = no => ({ tr: `Önce ${no}. dönemi seçin`, en: `Select period ${no} first`, ru: `Сначала выберите период ${no}` })[dil];
      await ac(); const ilk = '1✓ 2✓ 3✓ 4✓ 5* 6 7~ 8~';
      bek('açılış: 5 hazır seçili', await kart(), ilk);
      bek('çizgili kutu yok', await p.evaluate(() => [...document.querySelectorAll('#od-ay-grid .ay-btn')].some(e => /—/.test(e.firstChild.textContent))), false);
      bek('taşma yok', await p.evaluate(() => [...document.querySelectorAll('#od-ay-grid .ay-btn')].every(e => e.scrollWidth <= e.clientWidth + 1 && e.getBoundingClientRect().right <= innerWidth)), true);
      if (resim) { await p.evaluate(() => document.getElementById('od-ay-grid').scrollIntoView({ block: 'center' })); await p.waitForTimeout(700); await p.screenshot({ path: `${resim}_${dil}_${tema}.png` }); }
      bek('7 kapalı', await bas(7), [ilk, 1, M(6)]);
      bek('6 eklenir', await bas(6), ['1✓ 2✓ 3✓ 4✓ 5* 6* 7 8~', 2, '']);
      bek('7 eklenir', await bas(7), ['1✓ 2✓ 3✓ 4✓ 5* 6* 7* 8', 3, '']);
      await tarih('2026-12-23'); bek('tarih değişince adet korunur', [await kart(), await p.evaluate(() => OD_AYLAR.length)], ['1✓ 2✓ 3✓ 4✓ 5* 6* 7* 8', 3]);
      bek('5 kalkınca hepsi kalkar', await bas(5), ['1✓ 2✓ 3✓ 4✓ 5 6~ 7~ 8~', 0, '']);
      bek('5 yokken 6 seçilemez', await bas(6), ['1✓ 2✓ 3✓ 4✓ 5 6~ 7~ 8~', 0, M(5)]);
      bek('ödenmiş 3 seçilemez', (await bas(3)).slice(0, 2), ['1✓ 2✓ 3✓ 4✓ 5 6~ 7~ 8~', 0]);
      // seçim yokken kaydedilmez; 5 ile kaydedilince 5. dönem
      await p.evaluate(() => { document.getElementById('od-tutar').value = 1500; document.getElementById('btn-save-od').click(); }); await p.waitForTimeout(300); bek('seçimsiz kayıt yok', await p.evaluate(() => S.odemeler.length), 4);
      await bas(5); await p.evaluate(() => document.getElementById('btn-save-od').click()); await p.waitForTimeout(900);
      bek('kaydedilen 5. dönem', await p.evaluate(() => { const o = S.odemeler[4]; return o && [o.aylar, ogDonemNo(o.aylar[0], 'a', 's')]; }), [['d9'], '5. Dönem']);
      // hediye dönem aynı kural
      await ac(); await p.evaluate(() => document.getElementById('od-hediye').click()); await p.waitForTimeout(200); bek('hediye dönem', [await kart(), (await bas(7))[1]], [ilk, 1]);
      await p.evaluate(() => document.querySelector('#od-hediye-tur [data-t=tekders]').click()); await p.waitForTimeout(150); bek('1–3 hediye derste dönem yazılmaz', await p.evaluate(() => [OD_AYLAR.length, odemeFormVeri('s', 'a', 0).aylar]), [0, []]);
      await p.evaluate(() => document.querySelector('#od-hediye-tur [data-t=aylik]').click()); await p.waitForTimeout(150); bek('hediye döneme dönünce yine hazır', [await kart(), await p.evaluate(() => OD_AYLAR.length)], [ilk, 1]);
      await ac('paket', true); bek('donuk öğrenci', await kart(), ilk);
      await ac('tek'); bek('tek ders kaydında dönem yazılmaz', await p.evaluate(() => [OD_TIP, OD_AYLAR.length]), ['tekders', 0]);
      await ac(); bek('tek dersten sonra paket', await kart(), ilk);
      // ilk ödeme + çok ileriye peşin ödeme: seçilebilir kart hep var
      await p.evaluate(() => { closeModal('m-odeme'); __kur(); S.odemeler = []; }); await p.waitForTimeout(350); await p.evaluate(() => openOdemeModal('a', 's')); await p.waitForTimeout(400); bek('ilk ödeme', (await kart()).startsWith('1* 2 3~'), true);
      await tarih('2026-11-04'); bek('ilk ödeme, tarih değişince', [(await kart()).startsWith('1* 2 3~'), await p.evaluate(() => OD_AYLAR.length)], [true, 1]);
      await p.evaluate(() => { closeModal('m-odeme'); __kur(); S.odemeler[3].aylar = Array.from({ length: 26 }, (_, i) => 'd' + (8 + i)); delete S.odemeler[3].dersSayisiOzel; }); await p.waitForTimeout(350); await p.evaluate(() => openOdemeModal('a', 's')); await p.waitForTimeout(400);
      bek('uzun peşin ödemede sıradaki seçili', await p.evaluate(() => [OD_AYLAR, document.querySelector('#od-ay-grid .ay-btn.active').firstChild.textContent.match(/\d+/)[0]]), [['d34'], '30']);
      // düzenleme aynen: soluk kart yok, kayıtlı dönem seçili
      await p.evaluate(() => { closeModal('m-odeme'); __kur(); }); await p.waitForTimeout(350); await p.evaluate(() => openOdemeModal(null, null, 'p2')); await p.waitForTimeout(450);
      bek('düzenleme aynen', await p.evaluate(() => [OD_AYLAR, document.querySelectorAll('#od-ay-grid .sira-degil').length]), [['d5'], 0]);
      await p.close();
    }
  } finally { await b.close(); }
  return { hatalar: H, ozet: `${n} denetim` };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2], resim: process.argv[3] }).then(r => { console.log(r.hatalar.join('\n') || 'tamam', r.ozet); process.exit(r.hatalar.length ? 1 : 0); });
