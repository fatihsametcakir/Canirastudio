// Fatih 25 Aralık 15:23: (1) hediye ders/dönemde açıklama zorunlu, (2) özel ders de Türkiye (sunucu) saatine göre düşer, telefon saatine göre değil
const { chromium } = require('playwright'); const path = require('path');
async function kos({ dosya = 'test.html', resim } = {}) {
  const b = await chromium.launch(), H = []; let n = 0;
  try {
    for (const [dil, tema, W, tz] of [['tr', 'varsayilan', 360, 'Europe/Istanbul'], ['tr', 'white', 390, 'Europe/Berlin'], ['en', 'white', 360, 'America/New_York'], ['ru', 'varsayilan', 360, 'UTC']]) {
      const p = await (await b.newContext({ viewport: { width: W, height: 780 }, timezoneId: tz })).newPage(), et = `${dil}/${tema}/${tz}`;
      p.on('pageerror', e => H.push(`  ✗ ${et} sayfa hatası: ` + e.message.slice(0, 150)));
      await p.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : require('./ortak').yaziYolu(r)));
      await p.goto('file://' + path.resolve(__dirname, '../..', dosya)); await p.waitForFunction(() => typeof hesaplaKayit === 'function' && document.readyState === 'complete');
      const bek = (a, x, y) => { n++; if (JSON.stringify(x) !== JSON.stringify(y)) H.push(`  ✗ ${et} ${a}: beklenen ${JSON.stringify(y)}, gelen ${JSON.stringify(x)}`); };
      await p.evaluate(([d, t]) => {
        ['splash', 'login-screen'].forEach(i => { const e = document.getElementById(i); if (e) e.style.display = 'none'; }); document.getElementById('app').style.display = 'block'; document.documentElement.classList.remove('sg-ilk');
        LANG = d; applyLang(); temaUygula(t); _poll = () => {}; onayGerekliMi = async () => false; fsTumBelgeler = async () => []; window.__yaz = [];
        db = { collection: c => ({ add: async v => ({ id: 'y' + Math.random() }), doc: id => ({ get: async () => ({ exists: false, data: () => ({}) }), update: async v => { __yaz.push([c, id, v]); } }) }) };
        window.__kur = () => { S.tatiller = []; S.yoklamalar = []; S.ogrenciGecmisi = []; S.ozelPaketler = []; S.ozelSeanslar = []; S.ogrenciler = [{ id: 'a', ad: 'Ayşe', soyad: 'Işık', cinsiyet: 'k', durum: 'aktif' }, { id: 'as', ad: 'Efe', soyad: 'Can', asistan: true, durum: 'aktif' }];
          S.siniflar = [{ id: 's', ad: 'Can & Ira Çarşamba 20:00', gun: 'Çarşamba', saat: '20:00', durum: 'aktif', paket: 1500, tekders: 400, donemBaslangic: '2026-02-25', iptalTarihleri: [], kayitlar: [{ id: 'k', ogrenciId: 'a', tip: 'paket', manuelHak: 0 }] }];
          S.odemeler = [{ id: 'p1', ogrenciId: 'a', sinifId: 's', tutar: 1500, tarih: '2026-12-16', odTip: 'aylik', aylar: ['d10'], zincirDevam: true, sinir4: true, olusturma: 1, yontem: 'nakit' }]; }; __kur();
      }, [dil, tema]);
      // ── hediye açıklaması ──
      const ac = async id => { await p.evaluate(() => { closeModal('m-odeme'); __kur(); }); await p.waitForTimeout(350); await p.evaluate(x => { if (x) { S.odemeler.push(x); openOdemeModal(null, null, x.id); } else openOdemeModal('a', 's'); }, id || null); await p.waitForTimeout(400); };
      const et1 = () => p.evaluate(() => [document.getElementById('od-not-lbl').textContent, document.getElementById('od-not').placeholder]);
      const ek = () => p.evaluate(() => { const m = document.querySelector('#m-odeme .eksik-mesaj'); return [document.getElementById('od-not').classList.contains('eksik-alan'), !!m && getComputedStyle(m).display !== 'none' ? m.textContent : '', S.odemeler.length]; });
      const kaydet = async (not) => { await p.evaluate(v => { document.getElementById('od-not').value = v; document.getElementById('btn-save-od').click(); }, not); await p.waitForTimeout(900); };
      const N = { tr: 'Not', en: 'Note', ru: 'Заметка' }[dil], A = { tr: 'Açıklama *', en: 'Reason *', ru: 'Причина *' }[dil], M = { tr: 'Hediye için açıklama yazın', en: 'Write a reason for the gift', ru: 'Напишите причину подарка' }[dil];
      await ac(); bek('normal ödemede etiket', (await et1())[0], N);
      await p.evaluate(() => document.getElementById('od-hediye').click()); await p.waitForTimeout(200); bek('hediyede etiket', (await et1())[0], A); if (dil !== 'tr' && /[ğışİ]|Hediye|Ek not/.test((await et1())[1])) H.push(`  ✗ ${et} yer tutucu Türkçe: ` + (await et1())[1]);
      await kaydet('   '); bek('hediye dönem açıklamasız kaydedilmez', await ek(), [true, M, 1]);
      if (resim) { await p.waitForTimeout(500); await p.screenshot({ path: `${resim}_${dil}_${tema}.png` }); }
      bek('taşma yok', await p.evaluate(() => { const m = document.querySelector('#m-odeme .eksik-mesaj'), s = document.querySelector('#m-odeme .sheet'); return m.scrollWidth <= m.clientWidth + 1 && s.scrollWidth <= s.clientWidth + 1; }), true);
      await kaydet('Arkadaşını getirdi'); bek('açıklamayla kaydedilir', await p.evaluate(() => { const o = S.odemeler[1]; return o && [o.hediye, o.tutar, o.not]; }), [true, 0, 'Arkadaşını getirdi']);
      await ac(); await p.evaluate(() => { document.getElementById('od-hediye').click(); document.querySelector('#od-hediye-tur [data-t=tekders]').click(); }); await p.waitForTimeout(200); bek('1–3 derste etiket', (await et1())[0], A); await kaydet(''); bek('1–3 hediye ders açıklamasız kaydedilmez', await ek(), [true, M, 1]);
      await p.evaluate(() => document.getElementById('od-hediye').click()); await p.waitForTimeout(200); bek('hediye kalkınca etiket', (await et1())[0], N); await p.evaluate(() => { document.getElementById('od-tutar').value = 1500; }); await kaydet(''); bek('normal ödeme notsuz kaydedilir', await p.evaluate(() => S.odemeler.length), 2);
      await ac(); bek('yeniden açınca etiket', (await et1())[0], N);
      const h = x => ({ id: 'h', ogrenciId: 'a', sinifId: 's', tutar: 0, hediye: true, tarih: '2026-12-20', odTip: 'tekders', dersSayisiOzel: 1, aylar: [], zincirDevam: true, sinir4: true, olusturma: 2, yontem: 'nakit', ...x });
      await ac(h({})); bek('eski açıklamasız hediye düzenlenebilir', [(await et1())[0], await p.evaluate(() => odHediyeNotEksik())], [A, false]);
      await ac(h({ not: 'Referans' })); bek('açıklama silinemez', await p.evaluate(() => { document.getElementById('od-not').value = ''; return odHediyeNotEksik(); }), true);
      await p.evaluate(() => { closeModal('m-odeme'); });
      // ── özel ders: sunucuda Türkiye 18:00 (15:00 UTC) sınırı; telefon saati/dilimi ne olursa olsun ──
      const oz = (utc, telefonFark, esit, saat = '18:00') => p.evaluate(async ([u, f, e, sa]) => { const G = Date.now; __kur(); __yaz.length = 0; OT_ISLENEN.clear(); yazabilir = () => true; ozelPaketAktifOnar = () => {}; ozelPaketTutarlilikOnar = async () => {}; try { localStorage.removeItem('testSimTarih'); localStorage.removeItem('testSimSaat'); } catch (x) {}
        S.ozelSeanslar = [{ id: 'z', ogrenciId: 'as', tarih: '2026-12-25', saat: sa, sure: 1 }]; try { Date.now = () => u + f; SAAT_FARK = -f; SAAT_ESIT = e; const g = otSeansGecmisMi(S.ozelSeanslar[0]); otOtoDusKontrol(); await new Promise(r => setTimeout(r, 30)); return [__yaz.filter(x => x[1] === 'z' && x[2].dusuldu).length, g]; } finally { Date.now = G; SAAT_FARK = 0; } }, [utc, telefonFark, esit, saat]);
      const T = Date.UTC(2026, 11, 25, 15, 0), dk = 60000, sa = 3600000;
      bek('17:59 düşmez', await oz(T - dk, 0, true), [0, false]); bek('18:00 düşer', await oz(T, 0, true), [1, true]);
      bek('telefon 5 saat ileri: erken düşmez', await oz(T - dk, 5 * sa, true), [0, false]); bek('telefon 5 saat geri: yine düşer', await oz(T + dk, -5 * sa, true), [1, true]);
      bek('sunucu saati sorulmadan düşmez', (await oz(T + dk, 0, false))[0], 0); bek("'9:00' yazımı", await oz(Date.UTC(2026, 11, 25, 6, 1), 0, true, '9:00'), [1, true]);
      await p.close();
    }
  } finally { await b.close(); }
  return { hatalar: H, ozet: `${n} denetim` };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2], resim: process.argv[3] }).then(r => { console.log(r.hatalar.join('\n') || 'tamam', r.ozet); process.exit(r.hatalar.length ? 1 : 0); });
