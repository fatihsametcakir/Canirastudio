// Ödeme düzenlerken ders sayısı uyarısı (Fatih 24 Aralık 16:56): formda söylenen sayı = kaydettikten sonra gerçekten çıkan sayı.
const { chromium } = require('playwright'); const path = require('path');
async function kos({ dosya = 'test.html', resim } = {}) {
  const b = await chromium.launch(), H = []; let n = 0;
  try {
    for (const [dil, tema, W] of [['tr', 'varsayilan', 360], ['tr', 'white', 390], ['en', 'white', 360], ['ru', 'varsayilan', 360]]) {
      const p = await (await b.newContext({ viewport: { width: W, height: 780 } })).newPage(), et = `${dil}/${tema}`;
      p.on('pageerror', e => H.push(`  ✗ ${et} sayfa hatası: ` + e.message.slice(0, 150)));
      await p.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
      await p.goto('file://' + path.resolve(__dirname, '../..', dosya)); await p.waitForFunction(() => typeof hesaplaKayit === 'function' && document.readyState === 'complete');
      if (!await p.evaluate(() => typeof odemeEtki === 'function')) return { hatalar: H, ozet: 'bu dosyada henüz yok (onay bekliyor)' };
      const bek = (a, x, y) => { n++; if (JSON.stringify(x) !== JSON.stringify(y)) H.push(`  ✗ ${et} ${a}: beklenen ${JSON.stringify(y)}, gelen ${JSON.stringify(x)}`); };
      await p.evaluate(([d, t]) => {
        ['splash', 'login-screen'].forEach(i => { const e = document.getElementById(i); if (e) e.style.display = 'none'; }); document.getElementById('app').style.display = 'block'; document.documentElement.classList.remove('sg-ilk');
        LANG = d; applyLang(); temaUygula(t); _poll = () => {}; simdikiZaman = () => new Date(2026, 11, 24, 12); onayGerekliMi = async () => !!window.__onay; fsTumBelgeler = async () => []; window.__ekle = [];
        db = { collection: c => ({ add: async v => { __ekle.push([c, v]); return { id: 'y' + __ekle.length }; }, doc: id => ({ get: async () => ({ exists: false, data: () => ({}) }), update: async () => {} }) }) };
        window.__kur = () => { S.tatiller = []; S.yoklamalar = []; S.ogrenciGecmisi = []; S.ozelPaketler = []; S.ozelSeanslar = []; S.ogrenciler = [{ id: 'a', ad: 'Ayşe', soyad: 'Işık', cinsiyet: 'k', durum: 'aktif' }];
          S.siniflar = [{ id: 's', ad: 'Can & Ira Çarşamba 20:00', gun: 'Çarşamba', saat: '20:00', durum: 'aktif', paket: 1500, donemBaslangic: '2026-01-07', iptalTarihleri: [], kayitlar: [{ id: 'k', ogrenciId: 'a', tip: 'paket', manuelHak: 0 }] }];
          S.odemeler = [{ id: 'p', ogrenciId: 'a', sinifId: 's', tutar: 1500, tarih: '2026-12-23', odTip: 'aylik', aylar: ['d49'], zincirDevam: true, sinir4: true, olusturma: 1, yontem: 'nakit' }]; }; __kur();
      }, [dil, tema]);
      const kutu = () => p.evaluate(() => { const e = document.getElementById('od-etki'); return [getComputedStyle(e).display !== 'none', e.innerText.replace(/\s+/g, ' ')]; });
      const tarih = async t => { await p.evaluate(v => { const e = document.getElementById('od-tarih'); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, t); await p.waitForTimeout(150); };
      const cek = async ad => { if (resim) { await p.waitForTimeout(700); await p.screenshot({ path: `${resim}_${dil}_${tema}_${ad}.png` }); } };
      await p.evaluate(() => openOdemeModal(null, null, 'p')); await p.waitForTimeout(500); bek('açılışta kutu yok', (await kutu())[0], false);
      // 5 ders taşıyan 2 dönemlik ödeme TEK kart; seçim iki anahtarı birlikte değiştirir; düzenlemede 'Son ödeme' notu yok (Fatih 24 Aralık 21:06)
      { const r = await p.evaluate(async () => { closeModal('m-odeme'); S.odemeler = [{ id: 'p5', ogrenciId: 'a', sinifId: 's', tutar: 5375, tarih: '2026-10-21', odTip: 'aylik', aylar: ['d41', 'd42'], dersSayisiOzel: 5, paketTipi: true, olusturma: 1, yontem: 'nakit' }, { id: 'p6', ogrenciId: 'a', sinifId: 's', tutar: 4900, tarih: '2026-12-03', odTip: 'aylik', aylar: ['d47'], zincirDevam: true, olusturma: 2, yontem: 'nakit' }];
          const h = hesaplaKayit('a', 's').hak; openOdemeModal(null, null, 'p5'); await new Promise(r => setTimeout(r, 600)); const K = () => [...document.querySelectorAll('#od-ay-grid .ay-btn')].filter(e => /^\D*1\b/.test(e.firstChild.textContent)), o = {};
          o.kart = K().length; o.sec = K()[0].classList.contains('active'); o.adlar = new Set([...document.querySelectorAll('#od-ay-grid .ay-btn')].map(e => e.textContent)).size === document.querySelectorAll('#od-ay-grid .ay-btn').length; o.not = getComputedStyle(document.getElementById('od-son-not')).display; o.aylar = odemeFormVeri('s', 'a', 5375).aylar;
          K()[0].click(); o.kapali = [K().length, OD_AYLAR.length]; K()[0].click(); o.acik = [K().length, [...OD_AYLAR].sort()]; o.hak = hesaplaKayit('a', 's').hak === h; closeModal('m-odeme');
          openOdemeModal('a', 's'); await new Promise(r => setTimeout(r, 600)); o.yeni = K().length; closeModal('m-odeme'); __kur(); return o; });
        bek('5 derslik ödeme tek kart', r, { kart: 1, sec: true, adlar: true, not: 'none', aylar: ['d41', 'd42'], kapali: [1, 0], acik: [1, ['d41', 'd42']], hak: true, yeni: 1 }); await p.waitForTimeout(400); await p.evaluate(() => openOdemeModal(null, null, 'p')); await p.waitForTimeout(500); }
      // 23 Aralık ödemesi: 23 yapıldı → 3. 9 Aralık'a alınırsa 9, 16, 23 yapıldı → 1. 24 Aralık'a alınırsa hiçbiri → 4. 22 Aralık'a: aynı → 3
      const D = { tr: 'ders', en: 'lessons', ru: 'уроков' }[dil];
      await tarih('2026-12-09'); let k = await kutu(); bek('geri: 3 → 1', [k[0], k[1].includes(`3 ${D} → 1`)], [true, true]); if (dil !== 'tr' && /[ğışİ]|Ders|değiş/.test(k[1])) H.push('  ✗ Türkçe kaldı: ' + k[1]);
      await p.evaluate(() => document.getElementById('od-etki').scrollIntoView({ block: 'center' })); await cek('geri');
      bek('taşma', await p.evaluate(() => { const e = document.getElementById('od-etki'), r = e.getBoundingClientRect(); return r.right <= innerWidth && e.scrollWidth <= e.clientWidth + 1; }), true);
      await tarih('2026-12-24'); k = await kutu(); bek('ileri: 3 → 4', k[1].includes(`3 ${D} → 4`), true);
      await tarih('2026-12-22'); k = await kutu(); bek('değişmiyor', [k[0], k[1].includes('→'), await p.evaluate(() => document.getElementById('od-etki').className)], [true, false, 'ayni']); await cek('ayni');
      await tarih('2026-12-23'); bek('eski tarihe dönünce kapanır', (await kutu())[0], false);
      await tarih('2026-11-18'); k = await kutu(); bek('eksiye düşen: 3 → −2', k[1].includes(`3 ${D} → −2`), true); // 18,25 Kasım, 2,9 Aralık; 16 ve 23 ödemesiz
      // kaydet: onay metni, sonuç ve geçmiş aynı sayıyı söyler
      await tarih('2026-12-09'); await p.evaluate(() => document.getElementById('btn-save-od').click()); await p.waitForTimeout(500);
      bek('onayda sayı', await p.evaluate(d => { const x = document.getElementById('confirm-desc').textContent; return document.getElementById('m-confirm').classList.contains('open') && x.includes('3 ' + d + ' → 1'); }, D), true); await cek('onay');
      await p.click('#confirm-ok'); await p.waitForTimeout(900);
      bek('kayıttan sonra gerçek hak', await p.evaluate(() => hesaplaKayit('a', 's').hak), 1);
      bek('geçmişte ders satırı', await p.evaluate(() => { const g = S.ogrenciGecmisi.find(x => x.olay === 'odeme_duzenlendi'), d = g && g.detay.slice(-1)[0]; return d && [parseInt(d.eski, 10), parseInt(d.yeni, 10)]; }), [3, 1]);
      // onay açıkken talepte de yazar; hak onaylanana kadar değişmez
      await p.evaluate(async () => { __kur(); window.__onay = 1; __ekle.length = 0; const o = S.odemeler[0]; await onayTalepGonder('odeme_duzenle', o, { ...o, tarih: '2026-12-09' }); });
      bek('onay talebinde', await p.evaluate(() => { const v = __ekle.find(x => x[0] === 'onay_talepleri')[1].farklar.slice(-1)[0]; return [parseInt(v.eski, 10), parseInt(v.yeni, 10), hesaplaKayit('a', 's').hak]; }), [3, 1, 3]);
      // yeni ödemede kutu çıkmaz
      await p.evaluate(() => openOdemeModal('a', 's')); await tarih('2026-12-02'); bek('yeni ödemede kutu yok', (await kutu())[0], false);
      if (dil === 'tr' && W === 360) { // rastgele: söylenen = kaydedince çıkan; S değişmez
        const r = await p.evaluate(() => { let t = 7, kot = [], say = 0, dg = 0; const rnd = m => (t = (t * 48271) % 2147483647) % m, G = k => { const d = new Date(2026, 11, 24 - k, 12); return bugunTarihDe(d); };
          for (let i = 0; i < 3000; i++) { __kur(); S.odemeler = []; const adet = 1 + rnd(3); let g = 20 + rnd(80); for (let j = 0; j < adet; j++) { const h = rnd(4) === 0, tek = h && rnd(2); S.odemeler.push({ id: 'z' + j, ogrenciId: 'a', sinifId: 's', tutar: h ? 0 : 1500, hediye: h, tarih: G(g), odTip: tek ? 'tekders' : 'aylik', aylar: tek ? [] : ['d' + j], ...(tek ? { dersSayisiOzel: 1 + rnd(3) } : {}), ...(rnd(3) ? { zincirDevam: true } : {}), ...(rnd(2) ? { sinir4: true } : {}), olusturma: j, yontem: 'nakit' }); g = Math.max(0, g - 10 - rnd(30)); }
            const o = S.odemeler[rnd(adet)], d = { ...o, tarih: G(rnd(100)), zincirDevam: true, sinir4: true }, ham = JSON.stringify(S), e = odemeEtki(o, { ...d })[0]; if (JSON.stringify(S) !== ham) { kot.push('S değişti'); break; }
            const v = () => { const h = hesaplaKayit('a', 's'); return h.hak > 0 ? h.hak : -(h.borc || 0); }; const once = v(); cakismaTelafiUygula(o, d); Object.assign(o, d); say++; if (e.degisti) dg++; if (e.once.v !== once || e.sonra.v !== v()) kot.push(JSON.stringify([e, once, v()])); }
          return { kot: kot.slice(0, 3), say, dg }; });
        n += r.say; if (r.kot.length || r.dg < 500) H.push('  ✗ rastgele: ' + JSON.stringify(r));
      }
      await p.context().close();
    }
  } finally { await b.close(); }
  return { hatalar: H, ozet: n + ' denetim, TR/EN/RU' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html', resim: process.argv[3] }).then(r => { console.log(r.ozet + '\n' + r.hatalar.join('\n')); process.exit(r.hatalar.length ? 1 : 0); });
