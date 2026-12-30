// Yönetim → Ders Düşme + pasiften dönende 'ders 0 değil' uyarısı (Fatih 24 Aralık 16:02). Hak kuralının rakamları hak-tam.js'te ('dus' işlemi).
const { chromium } = require('playwright'); const path = require('path');
async function kos({ dosya = 'test.html', resim } = {}) {
  const b = await chromium.launch(), H = []; let n = 0;
  try {
    for (const [dil, tema, W] of [['tr', 'varsayilan', 360], ['tr', 'white', 390], ['en', 'white', 360], ['ru', 'varsayilan', 360], ['ru', 'white', 390]]) {
      const p = await (await b.newContext({ viewport: { width: W, height: 780 } })).newPage(), et = `${dil}/${tema}/${W}`;
      p.on('pageerror', e => H.push(`  ✗ ${et} sayfa hatası: ` + e.message.slice(0, 150)));
      await p.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : require('./ortak').yaziYolu(r)));
      await p.goto('file://' + path.resolve(__dirname, '../..', dosya)); await p.waitForFunction(() => typeof hesaplaKayit === 'function' && document.readyState === 'complete');
      if (!await p.evaluate(() => typeof dersDusPlan === 'function')) return { hatalar: H, ozet: 'bu dosyada henüz yok (onay bekliyor)' };
      const bek = (a, x, y) => { n++; if (JSON.stringify(x) !== JSON.stringify(y)) H.push(`  ✗ ${et} ${a}: beklenen ${JSON.stringify(y)}, gelen ${JSON.stringify(x)}`); };
      const denetle = async ad => { await p.waitForTimeout(900); if (resim) await p.screenshot({ path: `${resim}_${dil}_${tema}_${ad}.png` });
        const t = await p.evaluate(() => { const W = innerWidth, o = [], ust = [...document.querySelectorAll('.overlay.open')].pop() || document.querySelector('.page.active');
          ust.querySelectorAll('*').forEach(e => { if (e.closest('svg,.ba-bas') || e.matches('.dk')) return; const r = e.getBoundingClientRect(); if (!r.width) return; if (r.right > W + 1 || r.left < -1) o.push('ekran dışı ' + (e.id || e.className)); if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth && getComputedStyle(e).display !== 'inline' && !/dd-ad/.test(e.className)) o.push('kesik ' + (e.id || e.className) + ' ' + (e.textContent || '').slice(0, 30)); });
          return { o: [...new Set(o)].slice(0, 4), y: ust.innerText }; });
        bek(ad + ' taşma', t.o, []); if (dil !== 'tr' && /[ğışİ]|Ders|Neden|Sıfır/.test(t.y.replace(/Çarşamba|Pazartesi|Uzun Adlı|Ayşe|Işık/g, ''))) H.push(`  ✗ ${et} ${ad} Türkçe kaldı: ` + t.y.slice(0, 300)); return t.y; };
      await p.evaluate(([d, t]) => {
        ['splash', 'login-screen'].forEach(i => { const e = document.getElementById(i); if (e) e.style.display = 'none'; }); document.getElementById('app').style.display = 'block'; document.documentElement.classList.remove('sg-ilk');
        LANG = d; applyLang(); temaUygula(t); _poll = () => {}; let no = 0; window.__yaz = [];
        simdikiZaman = () => new Date(2026, 11, 24, 12);
        db = { atomik: async ops => ops.map(o => { if (!o.add) { const x = (S[o.col] || []).find(z => z.id === o.id); if (x) Object.assign(x, o.update); return o.id; } return 'at' + ++no; }), collection: c => ({ add: async v => ({ id: 'y' + ++no }), doc: id => ({ get: async () => { const x = (S[c] || []).find(z => z.id === id); return { exists: !!x, data: () => x }; }, update: async v => { if (window.__patla && c === 'siniflar') throw new Error('ağ'); __yaz.push([c, id, v]); } }) }) };
        S.tatiller = []; S.yoklamalar = []; S.ogrenciGecmisi = [{ id: 'g', ogrenciId: 'p', olay: 'pasif', tarih: '2026-12-15', olusturma: 1 }, { id: 'g2', ogrenciId: 'r', olay: 'pasif', tarih: '2026-12-15', olusturma: 1 }];
        S.ogrenciler = [{ id: 'a', ad: 'Ayşe', soyad: 'Işık', cinsiyet: 'k', durum: 'aktif', tel: '5551112233' }, { id: 'p', ad: 'Pasif', soyad: 'Bir', cinsiyet: 'e', durum: 'pasif' }, { id: 'r', ad: 'Pasif', soyad: 'Temiz', cinsiyet: 'e', durum: 'pasif' }, ...Array.from({ length: 20 }, (_, i) => ({ id: 'q' + i, ad: 'Q' + i, soyad: 'T', cinsiyet: 'e', durum: 'aktif' }))];
        S.siniflar = [{ id: 's', ad: 'Can & Ira Çarşamba 20:00', gun: 'Çarşamba', saat: '20:00', durum: 'aktif', donemBaslangic: '2026-01-07', iptalTarihleri: [], kayitlar: S.ogrenciler.map(o => ({ id: 'k' + o.id, ogrenciId: o.id, tip: 'paket', manuelHak: o.id === 'a' ? 1 : 0, manuelGecmis: [] })) }];
        // Ayşe: 23 Aralık'ta 4 ders (3'ü kaldı) + 1 hediye ders + 1 manuel = 5. Pasif Bir: 9 Aralık'ta 4 ders, 9'u yapıldı, 15'inde pasif → 3 ders geri gelir. Temiz: ödemesi bitmiş, dersi 0.
        const od = (o, t, x) => ({ id: 'o' + o + t + (x ? 'h' : ''), ogrenciId: o, sinifId: 's', tutar: 1500, tarih: t, odTip: 'aylik', aylar: ['d' + o + t], zincirDevam: true, olusturma: 1, yontem: 'nakit', ...x });
        S.odemeler = [od('a', '2026-12-23'), od('a', '2026-12-23', { tutar: 0, hediye: true, odTip: 'tekders', aylar: [], dersSayisiOzel: 1, olusturma: 2 }), od('p', '2026-12-09'), od('r', '2026-11-18'), ...Array.from({ length: 20 }, (_, i) => od('q' + i, '2026-12-23'))]; S.ozelPaketler = []; S.ozelSeanslar = [];
      }, [dil, tema]);
      // 1) eski kart kalktı
      bek('Kayıt İşlemleri +1/−1', await p.evaluate(() => { openKayitIslem('s', 'ka'); const x = document.getElementById('m-kayit-islem-content'); const r = [!!x.querySelector('#ki-hak-kart'), /hakDuzelt|hakEkle/.test(x.innerHTML)]; closeModal('m-kayit-islem'); return r; }), [false, false]);
      // 2) menü ve sayfa
      await p.evaluate(() => { drawerAc(); const y = document.getElementById('acc-yonetim'); if (!y.classList.contains('open')) accToggle('acc-yonetim'); }); await p.waitForTimeout(700);
      bek('menü satırı', await p.evaluate(() => { const x = document.querySelector('#acc-yonetim [onclick*="dersDusAc"]'); return !!x && x.classList.contains('mn-satir') && !!x.querySelector('.mn-s').textContent; }), true); await denetle('menu_arka');
      if (resim) await p.screenshot({ path: `${resim}_${dil}_${tema}_menu.png` });
      await p.evaluate(() => document.querySelector('#acc-yonetim [onclick*="dersDusAc"]').click()); await denetle('sayfa');
      // Sınıfa göre gruplu (Fatih 29 Aralık 16:13): açık sınıflar güne göre, kapalı başlar; kapalı sınıf ve dersi olmayan sınıf çıkmaz; içinde en çok dersli üstte
      await p.evaluate(() => { const y = (id, ad, gun, saat, durum) => ({ id, ad, gun, saat, durum, donemBaslangic: '2026-01-05', iptalTarihleri: [], kayitlar: [{ id: 'k' + id, ogrenciId: 'q0', tip: 'paket' }] }); S.siniflar.push(y('w1', 'Uzun Adlı Fatih & Sidar Pazartesi 21.00', 'Pazartesi', '21:00', 'aktif'), y('w2', 'Kapalı 19.00', 'Pazartesi', '19:00', 'pasif'), y('w3', 'Boş 19.00', 'Pazartesi', '19:00', 'aktif'), y('w4', 'Can Pazartesi 20.00', 'Pazartesi', '20:00', 'aktif')); ['w1', 'w2', 'w4'].forEach(s => S.odemeler.push({ ...S.odemeler.find(o => o.ogrenciId === 'q0'), id: 'z' + s, sinifId: s, tarih: '2026-12-21' })); dersDusAc(); }); await p.waitForTimeout(500);
      bek('sınıf grupları', await p.evaluate(() => [[...document.querySelectorAll('.dd-bas')].map(x => x.querySelector('.dd-ad').textContent + '|' + parseInt(x.querySelector('.dd-adet').textContent.replace(/\D+/g, ''))), document.querySelectorAll('.dd-satir').length]), [[({ tr: ['Pazartesi', 'Pazartesi', 'Çarşamba'], en: ['Monday', 'Monday', 'Wednesday'], ru: ['Понедельник', 'Понедельник', 'Среда'] })[dil]].flatMap(g => [`Can ${g[0]} 20.00|1`, `Uzun Adlı Fatih & Sidar ${g[1]} 21.00|1`, `Can & Ira ${g[2]} 20:00|21`]), 0]); await denetle('gruplar');
      await p.locator('.dd-bas').last().click(); await p.waitForTimeout(700);
      bek('açılan sınıf: en çok dersli üstte, 21 öğrenci', await p.evaluate(() => [document.querySelector('.dd-satir .dd-ad').textContent, document.querySelectorAll('.dd-satir').length]), ['Ayşe Işık', 21]); await denetle('acik');
      await p.evaluate(() => scrollTo(0, 1e6)); await p.waitForTimeout(500); if (resim) await p.screenshot({ path: `${resim}_${dil}_${tema}_son.png` });
      bek('pasif listede yok', await p.evaluate(() => [...document.querySelectorAll('.dd-ad')].some(x => /Pasif/.test(x.textContent))), false);
      await p.fill('#dd-ara', 'ayse isik'); bek('arama', await p.evaluate(() => document.querySelectorAll('.dd-satir').length), 1);
      bek('aramada sınıf kendiliğinden açık, yalnız eşleşen sınıf', await p.evaluate(() => { document.querySelector('.dd-bas').click(); document.querySelector('.dd-bas').click(); return [document.querySelectorAll('.dd-grup').length, document.querySelectorAll('.dd-satir').length]; }), [1, 1]); await p.evaluate(() => { S.siniflar = S.siniflar.filter(x => x.id === 's'); S.odemeler = S.odemeler.filter(o => o.sinifId === 's'); });
      // 3) düşme: 5 → 2 (1 manuel + ÜCRETLİ paketten 2; hediye kalır)
      bek('başlangıç hak', await p.evaluate(() => hesaplaKayit('a', 's').hak), 5);
      await p.click('.dd-satir'); await p.click('#dd-cok'); await p.click('#dd-cok'); await denetle('pencere');
      await p.click('#dd-kaydet'); bek('nedensiz kaydetmez', await p.evaluate(() => [document.getElementById('m-confirm').classList.contains('open'), __yaz.length]), [false, 0]);
      await p.fill('#dd-neden', 'fazla'); await p.click('#dd-kaydet'); await denetle('onay');
      const yalniz = f => p.evaluate(f); const g0 = await yalniz(() => { const y = S.odemeler; S.odemeler = y.filter(o => o.ogrenciId === 'a'); const r = [12, 13].map(i => sinifGelirDonemProrated(S.siniflar[0], i)); S.odemeler = y; return r; });
      bek('hak ediş önce (23,30 Aralık | 6,13 Ocak)', g0, [750, 750]);
      await p.evaluate(() => { window.__patla = true; }); await p.click('#confirm-ok'); await p.waitForTimeout(300);
      bek('kayıt yarıda kalırsa geri alınır', await p.evaluate(() => { const o = {}; __yaz.forEach(y => { o[y[1]] = y[2].dersSayisiOzel; }); __yaz.length = 0; window.__patla = false; return [hesaplaKayit('a', 's').hak, o]; }), [5, { 'oa2026-12-23': null }]);
      await p.click('#dd-kaydet'); await p.waitForTimeout(400); await p.click('#confirm-ok'); await p.waitForTimeout(400);
      bek('düşme sonrası', await p.evaluate(() => [hesaplaKayit('a', 's').hak, S.siniflar[0].kayitlar[0].manuelHak, __yaz.map(y => y[2].dersSayisiOzel).filter(x => x != null)]), [2, 0, [2]]);
      bek('düşülen derslerin ücreti bugünün döneminde', await p.evaluate(() => { const y = S.odemeler; S.odemeler = y.filter(o => o.ogrenciId === 'a'); const r = [[12, 13].map(i => sinifGelirDonemProrated(S.siniflar[0], i)), Math.round(sinifGelirAyHaritasi(S.siniflar[0])['2026-12'].toplam), ogrenciIadeHesapla('a').toplam]; S.odemeler = y; return r; }), [[1500, 0], 1500, 375]); // 4 ders: 23 Aralık yapıldı, 2'si bugün düştü (750), 30 Aralık kaldı → hepsi 13. dönemde; iade: kalan 1 paket dersi × 375
      await p.evaluate(() => openOgrenciGecmisi('a')); const g = await denetle('gecmis'); if (dil === 'tr' && !/Ders Düşüldü: −3[\s\S]*5 → 2 · Neden: fazla/.test(g)) H.push('  ✗ geçmiş satırı: ' + g.slice(0, 300)); bek('geçmişte tek satır', await p.evaluate(() => document.querySelectorAll('#ogrenci-gecmisi-content .zc-olay').length), 1);
      await p.evaluate(() => closeModal('m-ogrenci-gecmisi'));
      // 4) pasiften dönüş: 3 ders geri gelen → uyarı → sıfırla; dersi olmayan → uyarı yok
      const aktif = id => p.evaluate(async i => { toggleOgrenciDurum(i); document.getElementById('confirm-ok').click(); await new Promise(r => setTimeout(r, 400)); return [hesaplaKayit(i, 's').hak, hesaplaKayit(i, 's').borc || 0, document.getElementById('m-aktif-hak').classList.contains('open')]; }, id);
      bek('dönen +3 uyarı', await aktif('p'), [3, 0, true]); { const u = await denetle('uyari'); if (dil === 'tr' && !/fazla dersi düşün/.test(u)) H.push('  ✗ uyarı metni: ' + u); }
      bek('geçmişe +3 yazıldı', await p.evaluate(() => S.ogrenciGecmisi.filter(x => x.olay === 'aktif_hak').map(x => [x.ogrenciId, x.aktifHak])), [['p', 3]]);
      await p.click('#m-aktif-hak .btn-amber'); await p.waitForTimeout(500); bek('sıfırlandı', await p.evaluate(() => [hesaplaKayit('p', 's').hak, hesaplaKayit('p', 's').borc || 0, document.getElementById('m-aktif-hak').classList.contains('open')]), [0, 0, false]);
      bek('0 dersli dönende uyarı yok', await aktif('r'), [0, 0, false]);
      // eksi: 18 Kasım ödemesi 9 Aralık'ta bitti, 16 ve 23 Aralık ödemesiz → −2
      bek('eksi uyarı', await p.evaluate(() => { S.ogrenciGecmisi = S.ogrenciGecmisi.filter(x => x.ogrenciId !== 'r'); return [aktifHakListe('r').map(x => x.v), aktifHakUyari('r'), !!document.querySelector('#m-aktif-hak .btn-amber')]; }), [[-2], true, false]); { const u = await denetle('eksi'); if (dil === 'tr' && !/hediye ders ekleyin/.test(u)) H.push('  ✗ uyarı metni: ' + u); }
      await p.evaluate(async () => { closeModal('m-aktif-hak'); aktifHakKaydet('r'); await new Promise(z => setTimeout(z, 50)); openOgrenciGecmisi('r'); }); { const u = await denetle('gecmis2'); if (dil === 'tr' && !/−2 Ders Hakkıyla Aktif Edildi/.test(u)) H.push('  ✗ geçmiş: ' + u.slice(0, 200)); }
      // sınıf değişikliği: 1 yapılan + 2 düşülen (1125) eski sınıfta, kalan 1 ders (375) yeni sınıfta
      bek('taşıma', await p.evaluate(async () => { S.odemeler = S.odemeler.filter(o => o.ogrenciId === 'a' && !o.hediye); S.siniflar.push({ id: 'c', ad: 'Cuma', gun: 'Cuma', saat: '20:00', durum: 'aktif', donemBaslangic: '2026-01-02', iptalTarihleri: [], kayitlar: [] }); await ogrenciSinifDegistirOdemeleriBol('a', 's', 'c', '2026-12-24'); return S.odemeler.map(o => [o.sinifId, o.tutar, o.dersSayisiOzel]); }), [['s', 1125, 1], ['c', 375, 1]]);
      await p.context().close();
    }
  } finally { await b.close(); }
  return { hatalar: H, ozet: n + ' denetim, TR/EN/RU koyu/açık' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html', resim: process.argv[3] }).then(r => { console.log(r.ozet + '\n' + r.hatalar.join('\n')); process.exit(r.hatalar.length ? 1 : 0); });
