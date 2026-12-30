// Pasife alırken 'Ders hakları sıfırlanacaktır' notu + geçmişte ders sayısı ve iade bilgisi (Fatih 24 Aralık 17:42).
const { chromium } = require('playwright'); const path = require('path');
async function kos({ dosya = 'test.html', resim } = {}) {
  const b = await chromium.launch(), H = []; let n = 0;
  try {
    for (const [dil, tema, W] of [['tr', 'varsayilan', 360], ['tr', 'white', 390], ['en', 'white', 360], ['ru', 'varsayilan', 360]]) {
      const p = await (await b.newContext({ viewport: { width: W, height: 780 } })).newPage(), et = `${dil}/${tema}/${W}`;
      p.on('pageerror', e => H.push(`  ✗ ${et} sayfa hatası: ` + e.message.slice(0, 150)));
      await p.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : require('./ortak').yaziYolu(r)));
      await p.goto('file://' + path.resolve(__dirname, '../..', dosya)); await p.waitForFunction(() => typeof hesaplaKayit === 'function' && document.readyState === 'complete');
      if (!await p.evaluate(() => typeof pasifHakListe === 'function')) return { hatalar: H, ozet: 'bu dosyada henüz yok (onay bekliyor)' };
      const bek = (a, x, y) => { n++; if (JSON.stringify(x) !== JSON.stringify(y)) H.push(`  ✗ ${et} ${a}: beklenen ${JSON.stringify(y)}, gelen ${JSON.stringify(x)}`); };
      const icer = (a, m, r) => { n++; if (dil === 'tr' && !r.test(m)) H.push(`  ✗ ${et} ${a} metni: ` + m.slice(0, 400)); if (dil !== 'tr' && /sıfırlan|Dersi|İade|pasife alınıyor|Saklamak/.test(m)) H.push(`  ✗ ${et} ${a} Türkçe kaldı: ` + m.slice(0, 400)); };
      const oku = async ad => { await p.waitForTimeout(900); if (resim) await p.screenshot({ path: `${resim}_${dil}_${tema}_${ad}.png` });
        const t = await p.evaluate(() => { const o = [], u = [...document.querySelectorAll('.overlay.open')].pop(); if (!u) return { o: ['pencere yok'], y: '' }; u.querySelectorAll('*').forEach(e => { if (e.closest('svg') || e.matches('.dk')) return; const r = e.getBoundingClientRect(); if (r.width && (r.right > innerWidth + 1 || r.left < -1)) o.push('ekran dışı ' + (e.id || e.className)); if (r.width && e.scrollWidth > e.clientWidth + 1 && e.clientWidth && getComputedStyle(e).display !== 'inline') o.push('kesik ' + (e.id || e.className) + ' ' + (e.textContent || '').slice(0, 30)); }); return { o: [...new Set(o)].slice(0, 4), y: u.innerText }; });
        bek(ad + ' taşma', t.o, []); return t.y; };
      // Bugün 6 Ocak Çarşamba. arti: 30 Aralık'ta 4 ders → 3 kaldı (1125 TL). hed: yalnız 1 hediye ders kaldı. eksi: 2 Aralık paketi 23'ünde bitti, 30 Aralık ödemesiz → −1. sifir: 16 Aralık paketi bugün bitiyor değil, dün bitmiş gibi 0.
      await p.evaluate(([d, t]) => { ['splash', 'login-screen'].forEach(i => { const e = document.getElementById(i); if (e) e.style.display = 'none'; }); document.getElementById('app').style.display = 'block'; document.documentElement.classList.remove('sg-ilk');
        LANG = d; applyLang(); temaUygula(t); _poll = () => {}; let no = 0; window.__gun = 6; simdikiZaman = () => new Date(2027, 0, __gun, 12); onayIste = async (tur, id, ad, ozet, det, veri) => { window.__talep = ozet; await ONAY_ISLEM[tur](veri, null); return true; };
        db = { atomik: async ops => ops.map(o => { if (!o.add) { const x = (S[o.col] || []).find(z => z.id === o.id); if (x) Object.assign(x, o.update); return o.id; } return 'at' + ++no; }), collection: c => ({ add: async () => ({ id: 'y' + ++no }), doc: id => ({ get: async () => { const x = (S[c] || []).find(z => z.id === id); return { exists: !!x, data: () => x }; }, update: async v => { const x = (S[c] || []).find(z => z.id === id); if (x) Object.assign(x, v); } }) }) };
        S.tatiller = []; S.ogrenciGecmisi = []; S.ozelPaketler = []; S.ozelSeanslar = []; S.yoklamalar = [];
        S.ogrenciler = ['arti', 'arti2', 'hed', 'eksi'].map(i => ({ id: i, ad: 'Ayşe', soyad: 'Test', cinsiyet: 'k', durum: 'aktif' }));
        S.siniflar = [{ id: 's', ad: 'Can & Ira Çarşamba 20:00', gun: 'Çarşamba', saat: '20:00', durum: 'aktif', donemBaslangic: '2026-01-07', iptalTarihleri: [], kayitlar: S.ogrenciler.map(o => ({ id: 'k' + o.id, ogrenciId: o.id, tip: 'paket', manuelHak: 0 })) }];
        const od = (o, t, x) => ({ id: 'o' + o + t + (x ? 'h' : ''), ogrenciId: o, sinifId: 's', tutar: 1500, tarih: t, odTip: 'aylik', aylar: ['d' + o + t], zincirDevam: true, sinir4: true, olusturma: 1, ...x });
        S.odemeler = [od('arti', '2026-12-30'), od('arti2', '2026-12-30'), od('hed', '2026-12-09'), od('hed', '2026-12-30', { tutar: 0, hediye: true, odTip: 'tekders', aylar: [], dersSayisiOzel: 1 }), od('eksi', '2026-12-02')]; }, [dil, tema]);
      const hak = i => p.evaluate(x => { const h = hesaplaKayit(x, 's'); return [h.hak, h.borc || 0]; }, i);
      const olay = i => p.evaluate(x => S.ogrenciGecmisi.filter(g => g.ogrenciId === x && g.olay === 'pasif').map(g => [g.pasifHak.liste.map(z => z.v), g.pasifHak.iade]), i);
      const gecmis = async (i, r) => { await p.evaluate(x => openOgrenciGecmisi(x), i); icer('geçmiş ' + i, await oku('gecmis_' + i), r); await p.evaluate(() => closeModal('m-ogrenci-gecmisi')); };
      const don = async (i, y) => { await p.evaluate(async x => { __gun = 7; S.ogrenciler.find(o => o.id === x).durum = 'aktif'; await ogrenciOlayEkle(x, null, null, 'aktif'); }, i); bek('ertesi gün aktife alınca ' + i, await hak(i), y); await p.evaluate(() => { __gun = 6; }); };
      // 1) artı + iadeli
      bek('arti başlangıç', await hak('arti'), [3, 0]); await p.evaluate(() => ogrenciPasifeAlAkis('arti')); icer('iade penceresi', await oku('iadeli'), /Ders hakları sıfırlanacaktır: Can & Ira Çarşamba 20:00 \+3 Ders/i);
      await p.evaluate(async () => { ogrenciPasifeAlTamam(true); await new Promise(r => setTimeout(r, 400)); }); bek('arti kayıt', await olay('arti'), [[[3], 1125]]);
      if (dil === 'tr') icer('talep', await p.evaluate(() => __talep.join(' | ')), /1\.125 ₺ \| Ders hakları sıfırlanacaktır/); await gecmis('arti', /\+3 Dersi Varken Pasife Alındı[\s\S]*İade yapıldı: 1\.125 ₺ · Dersler sıfırlandı/); await don('arti', [0, 0]);
      // 2) artı + iadesiz
      await p.evaluate(() => { ogrenciPasifeAlAkis('arti2'); ogrenciPasifeAlTamam(false); }); icer('iadesiz penceresi', await oku('iadesiz'), /İade yapılmayacak ve ders hakları sıfırlanacaktır[\s\S]*\+3[\s\S]*Kalan 1\.125 ₺ bugünün dönemine/);
      await p.evaluate(async () => { pasifUyariIadesizPasif(); await new Promise(r => setTimeout(r, 400)); }); bek('arti2 kayıt', await olay('arti2'), [[[3], 0]]); await gecmis('arti2', /\+3 Dersi Varken Pasife Alındı[\s\S]*İade yapılmadı · 1\.125 ₺ hak edişe yazıldı · Dersler sıfırlandı/); await don('arti2', [0, 0]);
      // 3) yalnız hediye: iade penceresi hiç açılmaz
      bek('hed başlangıç', await hak('hed'), [1, 0]); await p.evaluate(() => ogrenciPasifeAlAkis('hed')); bek('hediyede iade penceresi yok', await p.evaluate(() => document.getElementById('m-pasif-iade').classList.contains('open')), false);
      icer('hediye onayı', await oku('hediye'), /sıfırlanacaktır[\s\S]*\+1 Ders[\s\S]*iade yok/i); await p.click('#confirm-ok'); await p.waitForTimeout(400); bek('hed kayıt', await olay('hed'), [[[1], 0]]); await don('hed', [0, 0]);
      // 4) eksi: iade seçeneği yok, borç silinir
      bek('eksi başlangıç', await hak('eksi'), [0, 1]); await p.evaluate(() => ogrenciPasifeAlAkis('eksi')); bek('ekside iade penceresi yok', await p.evaluate(() => document.getElementById('m-pasif-iade').classList.contains('open')), false);
      icer('eksi onayı', await oku('eksi'), /sıfırlanacaktır[\s\S]*−1 Ders[\s\S]*Dersi eksi olduğu için iade yok/i); await p.click('#confirm-ok'); await p.waitForTimeout(400); bek('eksi kayıt', await olay('eksi'), [[[-1], 0]]); await gecmis('eksi', /−1 Dersi Varken Pasife Alındı/); await don('eksi', [0, 0]);
      // 5) HAK EDİŞ (375 ₺/ders, Çarşamba, dönemler 9 Aralık'tan 4'er hafta: 9 Aralık–5 Ocak | 6 Ocak–2 Şubat | 3 Şubat–2 Mart)
      const he = (odT, ders, pas, x) => p.evaluate(async ([odT, ders, pas, x]) => { const y = [S.odemeler, S.siniflar, S.ogrenciGecmisi, S.ogrenciler]; let g = pas; const eski = simdikiZaman; simdikiZaman = () => new Date(g + 'T12:00:00');
        S.ogrenciler = [{ id: 'z', ad: 'Z', durum: 'aktif' }]; S.ogrenciGecmisi = []; S.siniflar = [{ id: 'q', ad: 'Q', gun: 'Çarşamba', saat: '20:00', durum: 'aktif', donemBaslangic: '2026-12-09', iptalTarihleri: [], kayitlar: [{ id: 'kz', ogrenciId: 'z', tip: 'paket', manuelHak: 0 }] }];
        S.odemeler = [{ id: 'oz', ogrenciId: 'z', sinifId: 'q', tutar: ders * 375, tarih: odT, odTip: 'aylik', aylar: ders === 8 ? ['d1', 'd2'] : ['d1'], zincirDevam: true, sinir4: true, olusturma: 1 }];
        const gel = () => [0, 1, 2].map(i => sinifGelirDonemProrated(S.siniflar[0], i)), once = gel(); await ogrenciPasifeAlYap('z', x === 'iade' ? ogrenciIadeHesapla('z') : null); const r = [once, gel()];
        if (x === 'don' || x === 'cik') { g = x === 'don' ? '2027-02-10' : pas; S.ogrenciler[0].durum = 'aktif'; if (x === 'don') { await ogrenciOlayEkle('z', null, null, 'aktif'); S.odemeler.push({ id: 'o2', ogrenciId: 'z', sinifId: 'q', tutar: 0, hediye: true, tarih: g, odTip: 'aylik', aylar: ['d3'], zincirDevam: true, sinir4: true, olusturma: 2 }); r.push(hesaplaKayit('z', 'q').hak); await paketOdemeleriniYenidenEtiketle('z', 'q'); } else { S.ogrenciler[0].durum = 'pasif'; await ogrenciSinifCikarCekirdek('q', 'kz'); } r.push(gel()); }
        [S.odemeler, S.siniflar, S.ogrenciGecmisi, S.ogrenciler] = y; simdikiZaman = eski; return r; }, [odT, ders, pas, x]);
      // 30 Aralık'ta 8 ders (30 | 6,13,20,27 | 3,10,17), 21 Ocak'ta 4 ders kala pasif: kalan 1.500 ₺ bugünün dönemine
      if (await p.evaluate(() => /pasifKes/.test(_hodAsil.toString()))) {
        bek('hak ediş, dönem ortası', await he('2026-12-30', 8, '2027-01-21'), [[375, 1500, 1125], [375, 2625, 0]]);
        bek('hak ediş, sonraki dönemde pasif', await he('2026-12-30', 8, '2027-02-04'), [[375, 1500, 1125], [375, 1500, 1125]]);
        bek('hak ediş, hiç ders yapılmadan', await he('2027-01-19', 4, '2027-01-19'), [[0, 750, 750], [0, 1500, 0]]);
        bek('hak ediş, iadeli: kalan yazılmaz', await he('2026-12-30', 8, '2027-01-21', 'iade'), [[375, 1500, 1125], [375, 1125, 0]]);
        bek('hak ediş, dönüp hediye alınca + etiketleme', await he('2026-12-30', 8, '2027-01-21', 'don'), [[375, 1500, 1125], [375, 2625, 0], 4, [375, 2625, 0]]);
        bek('hak ediş, sınıftan çıkarılınca', await he('2026-12-30', 8, '2027-01-21', 'cik'), [[375, 1500, 1125], [375, 2625, 0], [375, 2625, 0]]);
        bek('25 Aralık öncesi pasif: kural çalışmaz', await p.evaluate(() => PASIF_SIFIR_TARIHI), '2026-12-25');
      }
      await p.context().close();
    }
  } finally { await b.close(); }
  return { hatalar: H, ozet: n + ' denetim, TR/EN/RU koyu/açık' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html', resim: process.argv[3] }).then(r => { console.log(r.ozet + '\n' + r.hatalar.join('\n')); process.exit(r.hatalar.length ? 1 : 0); });
