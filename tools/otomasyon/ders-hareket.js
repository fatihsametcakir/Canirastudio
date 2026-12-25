// Ders Hareketleri (Fatih 25 Aralık 23:06): bakiye banka hesap hareketi gibi. Beklenen satırlar KURALDAN elle yazıldı. 360px, TR/EN/RU
const { tarayici, sayfaAc, bugunKur } = require('./ortak');
async function kos({ dosya = 'test.html', resim } = {}) {
  const b = await tarayici(), H = []; let n = 0; const ok = (k, m) => { n++; if (!k) H.push('  ✗ ' + m); }, e = JSON.stringify;
  try {
    for (const [dil, tema] of [['tr', 'varsayilan'], ['tr', 'white'], ['en', 'white'], ['ru', 'varsayilan']]) {
      const p = await sayfaAc(b, dosya, { genislik: 360, yukseklik: 780 }); await bugunKur(p, '2027-01-06');
      if (!await p.evaluate(() => typeof dersHareketleri === 'function')) return { hatalar: ['  ✗ dersHareketleri yok'], ozet: '' };
      await p.evaluate(([d, t]) => {
        _poll = () => {}; LANG = d; applyLang(); temaUygula(t);
        const og = (id, ad) => ({ id, ad, soyad: 'Yılmaz', durum: 'aktif', tel: '5551112233' }), kay = (id, x) => ({ id: 'k' + id, ogrenciId: id, tip: 'paket', ...x });
        S.ogrenciler = [og('a', 'Ayşegül Nur'), og('b', 'Burak'), og('c', 'Ceren'), og('x', 'Xavi'), og('t', 'Tuna'), og('y', 'Yeni')]; S.egitmenler = [{ id: 'e', ad: 'Fatih' }]; S.ogrenciGecmisi = [];
        S.tatiller = [{ id: 't1', tarih: '2026-12-11', ad: 'Stüdyo Bakımı' }];
        S.siniflar = [{ id: 'cu', ad: 'Fatih & Sidar Cuma 20.00', gun: 'Cuma', saat: '20:00', durum: 'aktif', egitmenId: 'e', donemBaslangic: '2026-11-27', acilisTarihi: '2026-11-27', kayitlar: [kay('a'), kay('b'), kay('c'), kay('x'), kay('t', { tip: 'tekders' }), kay('y')] },
          { id: 'sa', ad: 'Can & Ira Salı 21.00', gun: 'Salı', saat: '21:00', durum: 'aktif', egitmenId: 'e', donemBaslangic: '2026-12-01', acilisTarihi: '2026-12-01', telafiler: [{ id: 'z', tarih: '2026-12-15', saat: '22:00', tur: 'blok' }], kayitlar: [kay('c')] }];
        const od = (id, o, s, tarih, x) => ({ id, ogrenciId: o, sinifId: s, tarih, tutar: 2000, yontem: 'nakit', odTip: 'aylik', aylar: [id], zincirDevam: true, sinir4: true, olusturma: Date.now(), not: '', ...x });
        S.odemeler = [od('a1', 'a', 'cu', '2026-11-27'), od('a2', 'a', 'cu', '2027-01-05'),
          od('b1', 'b', 'cu', '2026-11-27', { tutar: 0, hediye: true }), od('b2', 'b', 'cu', '2026-12-25', { tutar: 0, hediye: true, odTip: 'tekders', aylar: [], dersSayisiOzel: 2 }), od('b3', 'b', 'cu', '2027-01-02', { tutar: 0, hediye: true, hastalik: true, odTip: 'tekders', aylar: [], dersSayisiOzel: 1 }),
          od('c0', 'c', 'cu', '2026-12-18', { iade: { tarih: '2026-12-26', tutar: 1000, ders: 2 } }), od('c1', 'c', 'sa', '2026-12-08', { dersSayisiOzel: 7, aylar: ['p', 'q'], dersDusum: [{ adet: 1, tarih: '2026-12-20', neden: 'Yanlış giriş' }] }),
          od('t1', 't', 'cu', '2026-12-04', { tutar: 600, odTip: 'tekders', aylar: [] })];
        const y = (o, s, t, k) => ({ id: o + s + t, ogrenciId: o, sinifId: s, tarih: t, kaydeden: k });
        S.yoklamalar = [y('a', 'cu', '2026-11-27', 'yonetici'), y('x', 'cu', '2026-12-04', 'asistan'), y('x', 'cu', '2026-12-18', 'ogrenci'), y('x', 'cu', '2027-01-01'), { ...y('c', 'sa~22:00', '2026-12-15', 'egitmen'), anaSinifId: 'sa', telafi: true }];
      }, [dil, tema]);
      const dok = (o, s) => p.evaluate(([o, s]) => { const z = dersHareketleri(o, s), h = hesaplaKayit(o, s); return { L: z.satirlar.map(r => [r.t.slice(5), r.tur, r.n, r.b, ...(r.y ? [r.y] : [])]), b: z.bakiye, fark: z.fark, hak: h && (h.hak > 0 ? h.hak : -(h.borc || 0)), tek: !!z.tek }; }, [o, s]);
      const bak = (r, L, ad) => { ok(e(r.L) === e(L), `${dil} ${ad}\n      beklenen ${e(L)}\n      gelen    ${e(r.L)}`); ok(r.fark === 0 && (r.tek || r.b === r.hak), `${dil} ${ad} bakiye ${r.b} ekran ${r.hak} fark ${r.fark}`); };
      // Fatih'e gösterilen örnek: geç ödeme, tatil, belirsiz/gelmedi
      bak(await dok('a', 'cu'), [['11-27', 'odeme', 4, 4], ['11-27', 'ders', -1, 3, 'geldi'], ['12-04', 'ders', -1, 2, 'gelmedi'], ['12-11', 'tatil', 0, 2], ['12-18', 'ders', -1, 1, 'yok'], ['12-25', 'ders', -1, 0, 'yok'], ['01-01', 'ders', -1, -1, 'yok'], ['01-05', 'odeme', 4, 3]], 'geç ödeme');
      bak(await dok('b', 'cu'), [['11-27', 'odeme', 4, 4], ['11-27', 'ders', -1, 3, 'gelmedi'], ['12-04', 'ders', -1, 2, 'gelmedi'], ['12-11', 'tatil', 0, 2], ['12-18', 'ders', -1, 1, 'yok'], ['12-25', 'odeme', 2, 3], ['12-25', 'ders', -1, 2, 'yok'], ['01-01', 'ders', -1, 1, 'yok'], ['01-02', 'odeme', 1, 2]], 'hediyeler');
      bak(await dok('c', 'cu'), [['12-18', 'odeme', 4, 4], ['12-18', 'ders', -1, 3, 'yok'], ['12-25', 'ders', -1, 2, 'yok'], ['12-26', 'iade', -2, 0], ['01-01', 'ders', -1, -1, 'yok']], 'iade');
      bak(await dok('c', 'sa'), [['12-08', 'odeme', 8, 8], ['12-08', 'ders', -1, 7, 'yok'], ['12-15', 'ders', -1, 6, 'yok'], ['12-15', 'telafi', -1, 5, 'geldi'], ['12-20', 'dusum', -1, 4], ['12-22', 'ders', -1, 3, 'yok'], ['12-29', 'ders', -1, 2, 'yok'], ['01-05', 'ders', -1, 1, 'yok']], 'telafi + ders düşme');
      bak(await dok('t', 'cu'), [['12-04', 'odeme', null, null]].map(x => x.slice(0, 3).concat([null])), 'tek ders'); bak(await dok('y', 'cu'), [], 'ödemesiz yeni öğrenci: 0, eksi yok');
      // Ekran: yönetim + portal
      const tara = sec => p.evaluate(s => { const k = document.querySelector(s), en = innerWidth, kes = [...k.querySelectorAll('.dhk-n,.dhk-b,.dhk-hap,.dhk-son,.dhk-bitis,.detay-tab,.dhk-ad')].filter(x => { const r = x.getBoundingClientRect(); return r.width && (r.right > en || r.left < 0 || (() => { const g = document.createRange(); g.selectNodeContents(x); const q = g.getBoundingClientRect(); return q.right > r.right + 1 || q.left < r.left - 1; })() || parseFloat(getComputedStyle(x).fontSize) < 8.5); }).map(x => x.textContent); return { kes, L: [...k.querySelectorAll('.dhk-satir')].map(x => x.innerText.replace(/\s+/g, ' ').trim()), son: (k.querySelector('.dhk-son') || {}).textContent, sec: k.querySelectorAll('.dhk-sec option').length, m: k.innerText }; }, sec);
      await p.evaluate(() => { document.querySelectorAll('.overlay.open').forEach(o => o.classList.remove('open')); openOgDetay('a', 'hareket'); }); await p.waitForTimeout(900); let r = await tara('#m-og-detay-content');
      ok(r.L.length === 8 && !r.kes.length, `${dil} yönetim ${r.L.length} kesik ${e(r.kes)}`); ok(r.son === { tr: '3 Ders', en: '3 Lessons', ru: '3 урока' }[dil], dil + ' bakiye ' + r.son);
      if (dil === 'tr') { ok(/^5 Ödeme · 2\.000 ₺ \+4 Bakiye 3$/.test(r.L[0]), r.L[0]); ok(/Belirsiz.*Ödeme Yok −1 Bakiye −1$/.test(r.L[1]), r.L[1]); ok(/Gelmedi/.test(r.L[5]) && /Geldi/.test(r.L[6]) && /Tatil · Stüdyo Bakımı/.test(r.L[4]), e(r.L)); }
      else ok(!/Ödeme|Ders\b|Bakiye|Belirsiz|Hareket/.test(r.m), dil + ' Türkçe kalan ' + r.m.slice(0, 400));
      if (resim) await p.screenshot({ path: `${resim}_${dil}_${tema}_yonetim.png` });
      await p.evaluate(() => openOgDetay('b', 'hareket')); await p.waitForTimeout(500); r = await tara('#m-og-detay-content'); if (dil === 'tr') ok(/Hediye Ders · Hastalık/.test(r.L[0]) && r.L.some(x => /Hediye Ders \+2/.test(x)) && r.L.some(x => /Hediye Paket \+4/.test(x)), e(r.L)); ok(!r.kes.length, dil + ' hediye kesik ' + e(r.kes));
      await p.evaluate(() => { openOgDetay('c', 'hareket'); dersHareketSinif('sa'); }); await p.waitForTimeout(500); r = await tara('#m-og-detay-content'); ok(r.sec === 2 && r.L.length === 8 && !r.kes.length, dil + ' iki sınıf ' + r.sec + ' ' + r.L.length + e(r.kes)); if (dil === 'tr') ok(r.L.some(x => /Yanlış giriş/.test(x)), 'neden yönetimde');
      // Sınıf detayı → öğrenci: aynı satırlar, yalnız o sınıf (Fatih 26 Aralık 00:07)
      if (await p.evaluate(() => typeof kiHareketAc === 'function')) {
        const bekle = await p.evaluate(() => [...document.querySelectorAll('#m-og-detay-content .dhk-satir')].map(x => x.textContent));
        await p.evaluate(() => { closeModal('m-og-detay'); openKayitIslem('sa', 'kc'); }); await p.waitForTimeout(700); ok(await p.evaluate(() => !document.querySelector('#ki-hareket .dhk-satir')), dil + ' kart kapalı başlamalı');
        await p.click('#ki-har-kart .ki-kart-bas'); await p.waitForTimeout(700); r = await tara('#m-kayit-islem-content');
        ok(e(await p.evaluate(() => [...document.querySelectorAll('#ki-hareket .dhk-satir')].map(x => x.textContent))) === e(bekle) && bekle.length === 8 && r.sec === 0 && !r.kes.length, dil + ' sınıf detayı ' + r.L.length + ' seçici ' + r.sec + e(r.kes));
        if (resim) await p.screenshot({ path: `${resim}_${dil}_${tema}_sinif.png` });
        await p.evaluate(() => { DHK.lim = 3; dersHareketDaha(); }); ok(await p.evaluate(() => document.querySelectorAll('#ki-hareket .dhk-satir').length === 8), dil + ' daha fazla');
        await p.click('#ki-har-kart .ki-kart-bas'); await p.waitForTimeout(400); ok(await p.evaluate(() => document.getElementById('ki-hareket').offsetHeight === 0), dil + ' kapanmalı');
        await p.evaluate(() => closeModal('m-kayit-islem'));
      }
      await p.evaluate(() => { closeModal('m-og-detay'); PORTAL_OG_ID = 'c'; portalAc(); portalTab('odemeler'); portalOdeSec('hareket'); dersHareketSinif('sa'); }); await p.waitForTimeout(1200); r = await tara('#portal-icerik');
      ok(r.L.length === 8 && !r.kes.length, dil + ' portal ' + r.L.length + e(r.kes)); ok(!/Yanlış giriş/.test(r.m), dil + ' iç not portalda görünmemeli');
      if (resim) await p.screenshot({ path: `${resim}_${dil}_${tema}_portal.png` });
      // Gerçek öğrenci girişi: satırlar sunucudan hazır gelir (aynı kod, functions/hesap.js); sunucu göndermezse bölüm çıkmaz
      const ham = await p.evaluate(() => JSON.parse(JSON.stringify({ ogrenciler: S.ogrenciler, siniflar: S.siniflar.filter(s => s.kayitlar.some(k => k.ogrenciId === 'c')), odemeler: S.odemeler.filter(o => o.ogrenciId === 'c'), tatiller: S.tatiller, ogrenciGecmisi: [], yoklamalar: S.yoklamalar }))), G = Date;
      global.Date = class extends G { constructor(...a) { if (a.length) super(...a); else super(G.UTC(2027, 0, 6, 9)); } static now() { return G.UTC(2027, 0, 6, 9); } }; let har; try { har = require('../../functions/hesap').hareketHesapla('c', ham); } finally { global.Date = G; }
      const yerel = await p.evaluate(() => { const r = {}; ['cu', 'sa'].forEach(s => { const h = dersHareketleri('c', s); h.satirlar.forEach(x => delete x.neden); r[s] = h; }); return r; });
      ok(e(har.cu) === e(yerel.cu) && e(har.sa) === e(yerel.sa), dil + ' sunucu ≠ uygulama ' + e(har.sa).slice(0, 300) + ' | ' + e(yerel.sa).slice(0, 300));
      const sec = await p.evaluate(h => { PORTAL_TOKEN = 'x'; S._portalHareket = h; S.odemeler = []; renderPortalIcerik(); return new Promise(r => setTimeout(() => { const a = document.querySelectorAll('#portal-icerik .dhk-satir').length; S._portalHareket = null; renderPortalIcerik(); setTimeout(() => r([a, document.querySelectorAll('#portal-icerik .dhk-satir,#portal-icerik .detay-tab').length]), 200); }, 200)); }, har);
      ok(e(sec) === '[8,0]', dil + ' sunucu verisiyle portal ' + e(sec)); await p.evaluate(() => { PORTAL_TOKEN = null; });
      const vk = await p.evaluate(() => { PORTAL_OG_ID = null; return veriKontrolHesapla().hareketFark.length; }); ok(vk === 0, dil + ' veri kontrolü ' + vk);
      H.push(...p.hatalar.map(x => `  ✗ ${dil} ${x}`)); await p.context().close();
    }
  } finally { await b.close(); }
  return { hatalar: H, ozet: n + ' denetim' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html', resim: process.argv[3] }).then(r => { console.log(r.ozet + '\n' + r.hatalar.join('\n')); process.exit(r.hatalar.length ? 1 : 0); });
