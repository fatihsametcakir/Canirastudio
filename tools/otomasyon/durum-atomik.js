// Pasife/aktife alma tek seferde yazılır: durum + geçmiş + iade aynı istekte; yazılamazsa hiçbir şey değişmez (Fatih 24 Aralık 20:28).
// + öğrenci portalı takvimi: tatil / ders iptali / telafi görünür.
const { tarayici, sayfaAc, bugunKur } = require('./ortak');
async function kos({ dosya = 'test.html' } = {}) {
  const b = await tarayici(); const hatalar = []; let n = 0;
  try {
    for (const dil of ['tr', 'en', 'ru']) {
      const p = await sayfaAc(b, dosya); await p.setViewportSize({ width: 360, height: 800 }); await bugunKur(p, '2026-12-28');
      if (!await p.evaluate(() => typeof durumTekKayit === 'function')) return { hatalar, ozet: 'bu dosyada henüz yok (onay bekliyor)' };
      const r = await p.evaluate(async dil => {
        const H = []; let n = 0; const esit = (ad, x, y) => { n++; if (JSON.stringify(x) !== JSON.stringify(y)) H.push(`  ✗ [${dil}] ${ad}: beklenen ${JSON.stringify(y)}, gelen ${JSON.stringify(x)}`); };
        LANG = dil; applyLang(); _poll = () => {}; const uyari = []; window.alert = m => uyari.push(m); const st = window.setTimeout; window.setTimeout = (f, t, ...a) => st(f, t >= 900 ? 5 : t, ...a);
        const kur = () => {
          S.ogrenciler = [{ id: 'o', ad: 'A', soyad: 'B', durum: 'aktif', tel: '5551112233' }]; S.tatiller = [{ id: 't', tarih: '2027-01-13', ad: 'Tatil' }]; S.ogrenciGecmisi = []; S.yoklamalar = []; S.egitmenler = []; S.ozelPaketler = [];
          S.siniflar = [{ id: 's', ad: 'Can & Ira Çarşamba 20:00', gun: 'Çarşamba', saat: '20:00', durum: 'aktif', donemBaslangic: '2026-09-02', kayitlar: [{ id: 'k', ogrenciId: 'o', tip: 'paket' }] }];
          S.odemeler = [{ id: 'p', ogrenciId: 'o', sinifId: 's', tarih: '2026-12-16', tutar: 2000, odTip: 'aylik', tip: 'grup', zincirDevam: true, sinir4: true, olusturma: 1, aylar: ['d1'] }]; uyari.length = 0; istek.length = 0;
        };
        const istek = []; let bozuk = 0, uzakDurum = 'aktif';
        fsFetch = async (u, o) => { const y = o && o.method; if (y) istek.push([y, u, o.body && JSON.parse(o.body)]);
          if (y && bozuk-- > 0) throw new Error('ağ'); return { ok: true, status: 200, json: async () => (y ? {} : { name: 'x/ogrenciler/o', fields: { durum: { stringValue: uzakDurum } } }) }; };
        const koleksiyon = w => w.update.name.split('/').slice(-2)[0];
        // iadeli: 16 + 23 Aralık yapıldı, 2 ders kaldı → 1.000 ₺ iade
        kur(); const plan = ogrenciIadeHesapla('o'); esit('iade', Math.round(plan.toplam), 1000);
        await ogrenciPasifeAlYap('o', plan); esit('tek istek', istek.length, 1); esit('commit', /documents:commit/.test(istek[0][1]), true);
        const W = istek[0][2].writes; esit('içerik', W.map(koleksiyon), ['ogrenciler', 'odemeler', 'ogrenciGecmisi', 'ogrenciGecmisi']);
        esit('yalnız değişen alan', [W[0].updateMask.fieldPaths, W[1].updateMask.fieldPaths, W[0].currentDocument], [['durum', 'pasifTarih'], ['iade'], { exists: true }]);
        esit('olaylar', S.ogrenciGecmisi.map(g => g.olay), ['odeme_iade', 'pasif']); esit('durum', [S.ogrenciler[0].durum, S.odemeler[0].iade.tutar], ['pasif', 1000]); esit('uyarı yok', uyari, []);
        // bir kopma: aynı numaralarla yeniden denenir
        kur(); bozuk = 1; await ogrenciPasifeAlYap('o', null); esit('yeniden deneme', [istek.length, JSON.stringify(istek[0][2]) === JSON.stringify(istek[1][2])], [2, true]); esit('tek olay', S.ogrenciGecmisi.length, 1); esit('ders 0', pasifHakListe('o').length, 0);
        // internet yok: hiçbir şey değişmez
        kur(); bozuk = 99; await ogrenciPasifeAlYap('o', ogrenciIadeHesapla('o')); esit('kopuk: değişmedi', [S.ogrenciler[0].durum, S.ogrenciGecmisi.length, S.odemeler[0].iade === undefined, uyari.length], ['aktif', 0, true, 1]);
        if (dil !== 'tr') esit('uyarı çevirisi', /Kaydedilemedi|zaten/.test(uyari[0]), false);
        // başka cihazda zaten pasif: iade ikinci kez yazılmaz
        kur(); bozuk = 0; uzakDurum = 'pasif'; await ogrenciPasifeAlYap('o', ogrenciIadeHesapla('o')); esit('zaten pasif', [istek.length, S.odemeler[0].iade === undefined, uyari.length], [0, true, 1]); uzakDurum = 'aktif';
        // aktife alma
        const aktif = async () => { toggleOgrenciDurum('o'); document.getElementById('confirm-ok').click(); await new Promise(r => st(r, 500)); };
        kur(); S.ogrenciler[0].durum = 'pasif'; S.ogrenciGecmisi = [{ id: 'g', ogrenciId: 'o', olay: 'pasif', tarih: '2026-12-26', olusturma: 1 }]; bozuk = 99; await aktif(); esit('aktif kopuk', [S.ogrenciler[0].durum, S.ogrenciGecmisi.length, uyari.length], ['pasif', 1, 1]);
        istek.length = 0; bozuk = 0; await aktif(); esit('aktif', [S.ogrenciler[0].durum, S.ogrenciGecmisi[1].olay, istek[0][2].writes.map(koleksiyon), hesaplaKayit('o', 's').hak], ['aktif', 'aktif', ['ogrenciler', 'ogrenciGecmisi'], 0]);
        document.querySelectorAll('.overlay.open').forEach(e => closeModal(e.id));
        // geçmişte aktife alma kaydı eksik eski pasif varken yeniden pasife alınan: sıfırlama yeni pasif gününe bakar (99zi)
        {const gec = l => S.ogrenciGecmisi = l.map(([olay, tarih], i) => ({ id: 'e' + i, ogrenciId: 'o', olay, tarih, olusturma: i })), v = () => { const h = hesaplaKayit('o', 's'); return h.hak || -(h.borc || 0); };
          kur(); esit('hiç pasif yok', v(), 2); gec([['pasif', '2026-12-18']]); esit('açık kalmış eski kayıt hakkı değiştirmez', v(), 2);
          gec([['pasif', '2026-12-18'], ['pasif', '2026-12-26'], ['aktif', '2026-12-28']]); esit('artı sıfırlanır', v(), 0);
          gec([['pasif', '2026-12-24'], ['pasif', '2026-12-25'], ['aktif', '2026-12-26'], ['aktif', '2026-12-28']]); esit('tarih ileri geri', v(), 0);
          gec([['pasif', '2026-12-18'], ['pasif', '2026-12-26'], ['aktif', '2026-12-26']]); esit('aynı gün dönüş silmez', v(), 2);
          S.odemeler[0].tarih = '2026-11-18'; gec([['pasif', '2026-12-18'], ['pasif', '2026-12-26'], ['aktif', '2026-12-28']]); esit('eksi sıfırlanır', v(), 0);
          kur(); gec([['pasif', '2026-12-20'], ['aktif', '2026-12-24']]); esit('25 Aralık öncesi eski kural', v() > 0, true); }
        // portal takvimi
        kur(); Object.assign(S.siniflar[0], { iptalTarihleri: ['2027-01-06'], telafiler: [{ id: 't', tarih: '2027-01-08', saat: '19:00', tur: 'ayri' }] });
        document.body.classList.add('portal-modu'); document.getElementById('app').style.display = 'none'; document.getElementById('portal-screen').style.display = 'flex'; PORTAL_OG_ID = 'o'; portalTab('takvim'); await new Promise(r => st(r, 900));
        const el = document.getElementById('portal-icerik'), T = { tr: ['Gelecek', 'Ders İptali', 'Telafi Dersi', 'Tatil'], en: [null, 'Cancelled', 'Make-up', 'Holiday'], ru: [null, 'Отмена', 'Отработка', 'Выходной'] }[dil];
        const roz = [...el.querySelectorAll('.portal-ders-item .badge')].map(x => x.textContent.trim()); esit('takvim', roz.slice(0, 4).map((x, i) => T[i] === null ? null : x), T); esit('telafi saati', el.querySelectorAll('.portal-ders-item')[2].textContent.includes('19:00'), true);
        esit('taşma', [...el.querySelectorAll('.portal-ders-item,.portal-ders-item *')].filter(e => e.getBoundingClientRect().right > 360 || e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').length, 0);
        return { H, n };
      }, dil);
      hatalar.push(...r.H); n += r.n;
      if (process.env.EKRAN) await p.screenshot({ path: `/tmp/pt-${dil}.png` });
      await p.close();
    }
  } finally { await b.close(); }
  return { hatalar, ozet: n + ' denetim' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html' }).then(r => { console.log(r.ozet); r.hatalar.forEach(h => console.log(h)); process.exit(r.hatalar.length ? 1 : 0); });
