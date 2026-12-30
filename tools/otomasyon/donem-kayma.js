// KURAL (Fatih 24 Aralık): ders günü değişen sınıfta eğitmen ödeme dönemi yeni güne kayar; öğrenci hakları değişmez; alan yoksa hesap aynı.
const { chromium } = require('playwright'); const path = require('path');
async function kos({ dosya = 'test.html' } = {}) {
  const b = await chromium.launch(), hatalar = []; let sayi = 0;
  try {
    for (const dil of ['tr', 'en', 'ru']) {
      const p = await (await b.newContext({ viewport: { width: 360, height: 844 } })).newPage(); p.on('pageerror', e => hatalar.push('  ✗ sayfa hatası: ' + e.message.slice(0, 150)));
      await p.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : require('./ortak').yaziYolu(r)));
      await p.goto('file://' + path.resolve(__dirname, '../..', dosya)); await p.waitForFunction(() => typeof hesaplaKayit === 'function' && document.readyState === 'complete');
      if (!await p.evaluate(() => typeof egDonemAraligi === 'function')) return { hatalar, ozet: 'kural bu dosyada henüz yok (onay bekliyor)' };
      const r = await p.evaluate(async dil => {
        const H = []; let n = 0; const esit = (ad, x, y) => { n++; if (JSON.stringify(x) !== JSON.stringify(y)) H.push(`  ✗ [${dil}] ${ad}: beklenen ${JSON.stringify(y)}, gelen ${JSON.stringify(x)}`); };
        ['splash', 'login-screen'].forEach(i => { const e = document.getElementById(i); if (e) e.style.display = 'none'; }); document.getElementById('app').style.display = 'block';
        LANG = dil; applyLang(); _poll = () => {};
        let bugun = '2026-12-24'; simdikiZaman = () => { const [y, m, d] = bugun.split('-').map(Number); return new Date(y, m - 1, d, 12); };
        const ds = _gunStr, ar = (si, i) => { const a = egDonemAraligi(si, i); return [ds(a.bas), ds(a.bitis)]; };
        // 3 Eylül Perşembe açıldı, sonra Cuma'ya geçti. Kira 13.000 → dönem kirası 12.000
        const si = { id: 's', ad: 'Fatih & Sidar Cuma 20.00', gun: 'Cuma', saat: '20:00', durum: 'aktif', donemBaslangic: '2026-09-03', acilisTarihi: '2026-09-03', egitmenId: 'a', egitmen2Id: 'b', asistanPct: 10, asistan2Pct: 10, kayitlar: [] };
        S.egitmenler = [{ id: 'a', ad: 'Fatih' }, { id: 'b', ad: 'Sidoş' }]; S.siniflar = [si]; S.tatiller = []; S.yoklamalar = []; S.ogrenciGecmisi = []; S.sinifGecmisi = []; S.ozelPaketler = []; S.ogrenciler = []; S.odemeler = [];
        for (let i = 0; i < 8; i++) { S.ogrenciler.push({ id: 'o' + i, ad: 'A' + i, soyad: 'B', durum: 'aktif' }); si.kayitlar.push({ id: 'k' + i, ogrenciId: 'o' + i, tip: 'paket' });
          ['2026-09-04', '2026-10-02', '2026-10-30', '2026-11-27'].forEach((t, j) => S.odemeler.push({ id: 'p' + i + j, ogrenciId: 'o' + i, sinifId: 's', tarih: t, tutar: 4000, odTip: 'aylik', tip: 'grup', zincirDevam: true, olusturma: j, aylar: ['d' + j] })); }
        Object.assign(GIDER_AYARLARI, { kira: 0, grupKiraGecmisi: [{ tarih: '2026-01-01', tutar: 13000 }], pratikKiraGecmisi: [], pratikIptalTarihleri: [], ozelKiraGecmisi: [], egOdemeler: {} }); GIDER_AYARLARI_YUKLENDI = true;
        const oz = () => [0, 1, 2, 3, 4].map(i => { const d = sinifDonemPayHesapla(si, i, 1); return d ? [d.asistanOdeme, d.asistan2Odeme] : null; }), hak = () => S.ogrenciler.map(o => hesaplaKayit(o.id, 's'));
        const bek = () => egOdemeBekleyenler().map(x => x.idx);
        const pay0 = oz(), hak0 = JSON.stringify(hak()), od0 = JSON.stringify(S.odemeler.map(o => [...odemeGercekAylar(o)]));
        esit('alan yok: eski dönem', ar(si, 3), ['2026-11-26', '2026-12-23']); esit('alan yok: 24 Aralık bekliyor', bek().includes(3), true);
        esit('4. dönem payı (8×4000×%10)', pay0[3], [3200, 3200]);
        // yeni gündeki ilk ders 9 Ekim: 1 Ekim'de başlayan 2. dönem aynen, 29 Ekim'dekinden itibaren Cuma
        si.donemGunKayma = ['2026-10-09'];
        esit('1. dönem aynen', ar(si, 0), ['2026-09-03', '2026-09-30']); esit('2. dönem 1 Ekim–29 Ekim', ar(si, 1), ['2026-10-01', '2026-10-29']);
        esit('3. dönem', ar(si, 2), ['2026-10-30', '2026-11-26']); esit('4. dönem 27 Kasım–24 Aralık', ar(si, 3), ['2026-11-27', '2026-12-24']);
        esit('paylar aynı', oz(), pay0); esit('öğrenci hakları aynı', JSON.stringify(hak()), hak0); esit('ödeme ayları aynı', JSON.stringify(S.odemeler.map(o => [...odemeGercekAylar(o)])), od0);
        esit('24 Aralık: 4. dönem uyarısı yok', bek().includes(3), false); bugun = '2026-12-25'; esit('25 Aralık: uyarı var', bek().includes(3), true); bugun = '2026-12-24';
        // her tarih tek bir döneme düşer
        const tara = (x, w) => { for (let t = new Date(2026, 8, 3), k = 0; k < 400; k++, t.setDate(t.getDate() + 1)) { const s = ds(t), i = egDonemIndex(x, s), a = ar(x, i); if (s < a[0] || s > a[1]) { H.push(`  ✗ ${w}: ${s} ${i} ${a}`); break; } } n++; };
        tara(si, 'kapsama');
        // geriye kayma (Cuma → Perşembe) ve iki değişiklik: gün değişikliğinden sonraki her dönemde 4 ders
        const G = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
        for (const [bas, L] of [['2026-09-04', ['2026-10-15']], ['2026-09-07', ['2026-10-18']], ['2026-09-03', ['2026-10-09', '2026-12-01']], ['2026-09-06', ['2026-10-12']]]) {
          const x = { id: 'x', gun: 'Cuma', donemBaslangic: bas, donemGunKayma: L }; tara(x, 'kapsama ' + bas);
          const son = L[L.length - 1], w = new Date(son + 'T00:00:00').getDay();
          for (let i = 0; i < 10; i++) { const a = egDonemAraligi(x, i); if (ds(a.bas) < son) continue; esit(`${bas} ${L} dönem ${i} başlangıç günü`, a.bas.getDay(), w); esit('28 gün', Math.round((a.bitis - a.bas) / 864e5), 27); }
        }
        // form: alan yalnız düzenlemede; yanlış gün reddedilir; gün değişince tarih kendiliğinden gelir; yazı sığar
        openSinifModal(); esit('yeni sınıfta alan gizli', document.getElementById('si-kayma-alan').offsetHeight, 0); closeModal('m-sinif'); await new Promise(r => setTimeout(r, 400));
        si.donemGunKayma = undefined; openSinifModal('s'); await new Promise(r => setTimeout(r, 900));
        const el = document.getElementById('si-kayma'), al = document.getElementById('si-kayma-alan'), g = document.getElementById('si-gun');
        esit('alan görünür', al.offsetHeight > 40, true); esit('taşma yok', al.scrollWidth <= al.clientWidth && document.querySelector('#m-sinif .sheet').scrollWidth <= document.querySelector('#m-sinif .sheet').clientWidth, true);
        esit('boş = kayıt yok', kaymaFormOku(si, 'Cuma'), { liste: [] }); el.value = '2026-10-08'; esit('Perşembe reddedilir', !!kaymaFormOku(si, 'Cuma').hata, true); el.value = '2026-08-28'; esit('dönemden önce reddedilir', !!kaymaFormOku(si, 'Cuma').hata, true);
        el.value = '2026-10-09'; esit('kabul', kaymaFormOku(si, 'Cuma'), { liste: ['2026-10-09'] });
        // kaydet: onay farkı ve yazılan veri; ders günü geçmişine yazılmaz
        let gelen = null; onayIste = async (...a) => { gelen = a; return true; }; confirm_ = (a, b, f) => f(); ['si-saat', 'si-seviye', 'si-dans'].forEach(i => { const e = document.getElementById(i); if (!e.value) e.selectedIndex = 1; });
        await saveSinif(); esit('yazılan', gelen && [gelen[5].data.donemGunKayma, 'gunGecmisi' in gelen[5].data], [['2026-10-09'], false]); esit('onay farkı', gelen && gelen[4].filter(x => x.ad === 'Yeni gündeki ilk ders').length, 1);
        si.donemGunKayma = ['2026-10-09']; await new Promise(r => setTimeout(r, 500)); openSinifModal('s'); g.value = 'Salı'; g.onchange(); esit('gün değişince otomatik (aynı hafta ikinci ders yok)', el.value, '2026-12-29'); esit('listeye eklenir', kaymaFormOku(si, 'Salı'), { liste: ['2026-10-09', '2026-12-29'] });
        g.value = 'Cuma'; g.onchange(); esit('geri alınınca eski', el.value, '2026-10-09'); el.value = ''; esit('silinir', kaymaFormOku(si, 'Cuma'), { liste: [] });
        // sınıf geçmişi: tarihle birlikte eski → yeni ders günü de yazılır (Fatih 24 Aralık 20:00)
        if (typeof kaymaGunleri === 'function') {
          const E = { gun: 'Cuma', donemBaslangic: '2026-09-03' };
          esit('eski gün açılıştan', kaymaGunleri(E, { gun: 'Cuma', donemGunKayma: ['2026-10-09'] }), { eski: 'Perşembe', yeni: 'Cuma' });
          esit('gün aynı kayıtta değişti', kaymaGunleri({ ...E, donemGunKayma: ['2026-10-09'] }, { gun: 'Salı', donemGunKayma: ['2026-10-09', '2026-12-29'] }), { eski: 'Cuma', yeni: 'Salı' });
          esit('ikinci tarih', kaymaGunleri({ gun: 'Salı', donemBaslangic: '2026-09-03', donemGunKayma: ['2026-10-09'] }, { donemGunKayma: ['2026-10-09', '2026-12-29'] }), { eski: 'Cuma', yeni: 'Salı' });
          esit('tarih silindi', kaymaGunleri(E, { donemGunKayma: [] }), null); esit('eski gün bilinmiyor', kaymaGunleri({ gun: 'Cuma' }, { donemGunKayma: ['2026-10-09'] }), null);
          const eskiDb = db; let yaz = null; db = { collection: () => ({ add: async v => { yaz = v; return { id: 'g1' }; } }) }; S.sinifGecmisi = [];
          await sinifDegisiklikleriGunlukle('s', { ...si, donemGunKayma: undefined, gunGecmisi: undefined }, { ad: si.ad, gun: si.gun, saat: si.saat, seviye: si.seviye, egitmenId: si.egitmenId, paket: si.paket, tekders: si.tekders, donemGunKayma: ['2026-10-09'] }, null); db = eskiDb;
          esit('geçmişe yazılan', yaz && yaz.gunler, { eski: 'Perşembe', yeni: 'Cuma' });
          openSinifGecmisi('s'); await new Promise(r => setTimeout(r, 900));
          const gm = document.getElementById('sinif-gecmisi-content'), gt = gm.innerText.replace(/\s+/g, ' ');
          esit('geçmişte görünür: ' + gt, gt.includes({ tr: 'Ders günü: Perşembe → Cuma', en: 'Class day: Thursday → Friday', ru: 'День занятия: Четверг → Пятница' }[dil]), true); esit('geçmiş taşmaz', gm.scrollWidth <= gm.clientWidth, true); closeModal('m-sinif-gecmisi');
        }
        const tx = al.textContent; if (dil !== 'tr') esit('çeviri', /[ğışİ]/.test(tx), false);
        return { H, n };
      }, dil);
      hatalar.push(...r.H); sayi += r.n;
      if (process.env.EKRAN) { for (const a of ['0', '1']) { await p.evaluate(a => { if (a === '1') temaUygula('white'); document.getElementById('si-kayma').value = '2026-10-09'; document.getElementById('si-kayma-alan').scrollIntoView({ block: 'center' }); }, a); await p.waitForTimeout(700); await p.screenshot({ path: `/tmp/ky-${dil}-${a}.png` }); } }
      await p.close();
    }
  } finally { await b.close(); }
  return { hatalar, ozet: sayi + ' denetim' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html' }).then(r => { console.log(r.ozet); r.hatalar.forEach(h => console.log(h)); process.exit(r.hatalar.length ? 1 : 0); });
