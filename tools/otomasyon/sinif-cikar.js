// Sınıftan Çıkar (Fatih 30 Aralık 14:00): ders hakkı 0 ve altındaysa çıkarılır, dersi olan yalnız taşınır. Kapalı sınıfta kalan özel ders öğrencisi 'Kapalı Sınıflar'dan düşer.
// Para: 80 rastgele okulda çıkarılabilen herkes çıkarılır; ay gelir/gider/net, sınıf dönem geliri, eğitmen payları ve diğer kayıtların hakları değişmemeli.
const { tarayici, sayfaAc } = require('./ortak'), { sayfada } = require('./hesap-esit');
function sahteDb() { let no = 0; window.__yaz = []; _poll = () => {};
  db = { atomik: async ops => { if (window.__kop) throw new Error('koptu'); __yaz.push(ops.map(o => o.col + (o.add ? '+' + o.add.olay : ''))); return ops.map(o => (o.add ? 'at' + ++no : o.id)); },
    collection: c => ({ add: async () => ({ id: 'y' + ++no }), get: async () => ({ docs: [] }), doc: id => ({ get: async () => { const x = (S[c] || []).find(z => z.id === id); return { exists: !!x, data: () => x }; }, update: async v => { __yaz.push([c + '!']); }, set: async () => { } }) }) }; }
async function kos({ dosya = 'test.html', resim } = {}) {
  const b = await tarayici(), H = []; let n = 0;
  try {
    for (const [dil, tema] of [['tr', 'white'], ['en', 'varsayilan'], ['ru', 'white']]) {
      const p = await sayfaAc(b, dosya, { genislik: 360 }), et = dosya + ' ' + dil, bek = (a, x, y) => { n++; if (JSON.stringify(x) !== JSON.stringify(y)) H.push(`  ✗ ${et} ${a}: beklenen ${JSON.stringify(y)}, gelen ${JSON.stringify(x)}`); };
      await p.evaluate(sahteDb);
      await p.evaluate(([d, t]) => { LANG = d; applyLang(); temaUygula(t); simdikiZaman = () => new Date(2026, 11, 30, 12); onayGerekliMi = async () => false; ONAY_KAPALI_ONBELLEK.sinif_cikar = true;
        const og = (id, ad) => ({ id, ad, soyad: 'S', durum: 'aktif', cinsiyet: 'e', tel: '555' + id }), k = (o, x) => ({ id: 'k' + o, ogrenciId: o, tip: 'paket', ...x }), od = (o, s, t, x) => ({ id: 'od' + o + t, ogrenciId: o, sinifId: s, tutar: 2000, tarih: t, odTip: 'aylik', aylar: ['d' + o + t], zincirDevam: true, olusturma: 1, yontem: 'nakit', ...x });
        S.ogrenciler = [og('ata', 'Ata'), og('uc', 'Üç'), og('sifir', 'Sıfır'), og('eksi', 'Eksi'), og('tek', 'Tek'), og('yeni', 'Yeni')]; S.egitmenler = [{ id: 'e1', ad: 'Baş', tip: 'bas', basEgitmen: true, ozelPay: 100 }];
        const si = (id, ad, gun, durum, kay) => ({ id, ad, gun, saat: '20:00', durum, egitmenId: 'e1', donemBaslangic: '2026-01-07', acilisTarihi: '2026-01-07', ...(durum === 'pasif' ? { kapanisTarihi: '2026-11-20' } : {}), iptalTarihleri: [], kayitlar: kay });
        S.siniflar = [si('s', 'Can & Ira Çarşamba 20:00', 'Çarşamba', 'aktif', [k('uc'), k('sifir'), k('eksi'), k('tek', { tip: 'tekders' }), k('yeni')]), si('kap', 'Can & Ira Perşembe 20:00', 'Perşembe', 'pasif', [k('ata')])];
        // Çarşamba, bugün 30 Aralık öğlen (ders henüz olmadı). uc: 23 Aralık'ta 4 ders, 1'i yapıldı → 3. sifir: 2–23 Aralık → 0. eksi: 18 Kasım–9 Aralık → 16 ve 23 Aralık geçti → −2
        S.odemeler = [od('uc', 's', '2026-12-23'), od('sifir', 's', '2026-12-02'), od('eksi', 's', '2026-11-18'), od('tek', 's', '2026-12-23', { odTip: 'tekders', aylar: [], dersSayisiOzel: 1 }), od('ata', 'kap', '2026-10-01')];
        S.ozelPaketler = [{ id: 'p', ogrenciId: 'ata', egitmenIds: ['e1'], toplamSaat: 10, yapilanSaat: 3, aktif: true, tutar: 30000, tarih: '2026-12-01', olusturma: 1, odemeler: [{ id: 'x', tutar: 15000, tarih: '2026-12-01' }] }]; S.ozelSeanslar = []; S.tatiller = []; S.yoklamalar = []; S.ogrenciGecmisi = [];
        goTo('ogrenciler'); renderAll(); }, [dil, tema]);
      bek('kalan dersler', await p.evaluate(() => ['uc', 'sifir', 'eksi', 'tek', 'yeni'].map(o => sinifCikarEngel(o, 's')).concat(sinifCikarEngel('ata', 'kap'), hesaplaKayit('eksi', 's').borc)), [3, 0, 0, 0, 0, 0, 2]);
      const kapali = () => p.evaluate(() => (document.querySelector('.og-gruplar-kutu').innerText.match(/Can & Ira/g) || []).length === 2);
      bek('Ata kapalı sınıf altında', await kapali(), true);
      const say = o => p.evaluate(x => S.siniflar.reduce((t, s) => t + s.kayitlar.filter(k => k.ogrenciId === x).length, 0), o);
      const ac = (o, s) => p.evaluate(([o, s]) => { if (s) { CUR_SINIF = s; openKayitIslem(s, 'k' + o); } else { openOgDetay(o); ogDetayTab('siniflar'); } }, [o, s]);
      const dugme = s => p.locator((s ? '#m-kayit-islem' : '#m-og-detay') + ' .sinif-cikar-btn').first();
      const kapat = () => p.evaluate(() => document.querySelectorAll('.overlay.open').forEach(x => closeModal(x.id)));
      const cek = async ad => { await p.waitForTimeout(500); if (resim) await p.screenshot({ path: `${resim}_${dil}_${ad}.png` }); };
      // dersi olan: iki yerde de soluk, basınca uyarı, kayıt durur
      for (const s of [null, 's']) { await ac('uc', s); await dugme(s).scrollIntoViewIfNeeded(); await cek('uc' + (s || '')); const y = await dugme(s).evaluate(e => ({ d: e.getAttribute('aria-disabled'), t: e.textContent, tas: e.scrollWidth - e.clientWidth }));
        bek('dersi olanda düğme', y, { d: 'true', t: { tr: 'Sınıftan Çıkar', en: 'Remove From Class', ru: 'Убрать из группы' }[dil], tas: 0 }); await dugme(s).click({ force: true }); await p.waitForTimeout(150);
        bek('dersi olanda onay açılmaz', await p.evaluate(() => [document.getElementById('m-confirm').classList.contains('open'), /3/.test(document.body.innerText.slice(-400))]), [false, true]); bek('3 dersli kayıt durur', await say('uc'), 1); await kapat(); }
      bek('kayıt anında da engel', await p.evaluate(() => ONAY_ISLEM.sinif_cikar({ siId: 's', kayitId: 'kuc' }).then(() => 'çıktı', e => /3/.test(e.message))), true);
      // −2: uyarıda borç yazar, Kayıt İşlemleri'nden çıkar
      await ac('eksi', 's'); await dugme('s').scrollIntoViewIfNeeded(); await dugme('s').click(); await cek('onay'); const m = await p.evaluate(() => document.getElementById('m-confirm').innerText); bek('onayda −2', /−2/.test(m), true); if (dil !== 'tr' && /çıkar|sınıf|ödeme/i.test(m.replace(/Çarşamba/g, ''))) H.push(`  ✗ ${et} onay Türkçe kaldı: ${m}`);
      const onayla = async () => { await p.evaluate(() => { [...document.querySelectorAll('#m-confirm button')].pop().scrollIntoView(); }); await p.locator('#confirm-ok, #m-confirm .btn').last().click(); await p.waitForTimeout(500); };
      await p.evaluate(() => { window.__kop = true; }); await onayla(); bek('internet koparsa hiçbir şey değişmez', await say('eksi'), 1); await p.evaluate(() => { window.__kop = false; }); await kapat();
      await ac('eksi', 's'); await dugme('s').click(); await p.waitForTimeout(200); await onayla(); bek('−2 çıktı', await say('eksi'), 0); bek('diğerleri durur', await p.evaluate(() => S.siniflar[0].kayitlar.length), 4);
      // Ata: detaydan, kapalı sınıftan
      await kapat(); await ac('ata'); await dugme().scrollIntoViewIfNeeded(); await cek('ata'); bek('dersi olmayanda düğme açık', await dugme().getAttribute('aria-disabled'), 'false'); await dugme().click(); await p.waitForTimeout(200); await onayla(); await kapat();
      bek('tek seferde yazılır', await p.evaluate(() => __yaz.at(-1)), ['siniflar', 'odemeler', 'ogrenciGecmisi+cikis']); bek('Ata çıktı, aktif kaldı, ödemesi durur', [await say('ata'), await p.evaluate(() => [S.ogrenciler[0].durum, S.odemeler.filter(o => o.ogrenciId === 'ata').map(o => o.paketTipi)])], [0, ['aktif', [true]]]);
      await p.evaluate(() => { goTo('ogrenciler'); renderAll(); }); await cek('liste'); bek('kapalı sınıf listeden kalktı', await kapali(), false);
      bek('özel derste görünür', await p.evaluate(() => /Özel Ders|Private Lesson|частных/i.test(document.querySelector('.og-gruplar-kutu').innerText)), true);
      if (p.hatalar.length) H.push(`  ✗ ${et} sayfa hatası: ` + p.hatalar[0]); await p.context().close();
    }
    const p = await sayfaAc(b, dosya); let cikan = 0;
    for (let i = 0; i < 80; i++) {
      await p.evaluate(sayfada, [1, i + 500]); await p.evaluate(sahteDb);
      const r = await p.evaluate(async () => { const temizle = () => { try { _ODX = null; _ODX_ARR = null; _SDB_MAP = null; } catch (e) { } };
        const olc = () => { temizle(); const o = {}; for (const ay of ['2026-10', '2026-11', '2026-12', '2027-01', '2027-02']) { const a = ayHesapla(ay, ayBilgiHazirla()); o[ay] = [a.toplamGelir, a.toplamGider, a.net]; }
          for (const si of S.siniflar) { const g = sinifGuncelDonemIndex(si) || 0; for (let d = Math.max(0, g - 5); d <= g + 1; d++) { const x = sinifDonemPayHesapla(si, d, 5); o[si.id + ' ' + d] = [sinifGelirDonemProrated(si, d), JSON.stringify(x, (k, v) => (['si', 'egitmen', 'egitmen2'].includes(k) ? undefined : v))]; } } return o; };
        const haklar = l => { temizle(); return l.map(([o, s]) => { const h = hesaplaKayit(o, s); return [h && h.hak, h && h.borc, h && h.bitisTarih].join(); }); };
        const kalan = [], git = []; for (const si of S.siniflar) for (const k of si.kayitlar) (sinifCikarEngel(k.ogrenciId, si.id) ? kalan : git).push([k.ogrenciId, si.id, k.id]);
        const a = olc(), ha = haklar(kalan); for (const [, s, k] of git) await ogrenciSinifCikarCekirdek(s, k); await new Promise(r => setTimeout(r, 20)); /* çizim önbelleği (_hodCache) boşalsın */ const y = olc(), hy = haklar(kalan), f = [];
        for (const k in a) if (JSON.stringify(a[k]) !== JSON.stringify(y[k])) f.push(k + ': ' + JSON.stringify(a[k]).slice(0, 160) + ' → ' + JSON.stringify(y[k]).slice(0, 160)); if (ha.join('|') !== hy.join('|')) f.push('kalanların hakkı değişti'); return { f, n: git.length }; });
      cikan += r.n; n++; if (r.f.length) H.push(`  ✗ ${dosya} okul ${i}: ${r.f.length} fark, ${r.f[0]}`);
    }
    if (cikan < 100) H.push('  ✗ yeterli öğrenci çıkarılmadı: ' + cikan); return { hatalar: H, ozet: `${dosya}: ${n} denetim, ${cikan} öğrenci çıkarıldı, para aynı` };
  } finally { await b.close(); }
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv.find(x => x.endsWith('.html')), resim: process.argv.find(x => x.startsWith('--resim='))?.slice(8) }).then(r => { console.log(r.hatalar.slice(0, 25).join('\n') + '\n' + r.ozet); process.exit(r.hatalar.length ? 1 : 0); });
