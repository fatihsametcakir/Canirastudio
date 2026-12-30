// Öğrenci geçmişinde manuel dersler: ekleme/düşme, taşıma, sınıftan çıkış kaydı kalır; eski girişler de görünür (Fatih 23 Aralık).
const { chromium } = require('playwright'); const path = require('path');
async function kos({ dosya = 'test.html', resim } = {}) {
  const b = await chromium.launch(), hatalar = [];
  try {
    for (const dil of ['tr', 'en', 'ru']) {
      const p = await (await b.newContext({ viewport: { width: 360, height: 780 } })).newPage();
      p.on('pageerror', e => hatalar.push('  ✗ sayfa hatası: ' + e.message.slice(0, 150)));
      await p.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : require('./ortak').yaziYolu(r)));
      await p.goto('file://' + path.resolve(__dirname, '../..', dosya)); await p.waitForFunction(() => typeof manuelGecmisTopla === 'function' && document.readyState === 'complete');
      const o = await p.evaluate(async d => {
        ['splash', 'login-screen'].forEach(i => { const e = document.getElementById(i); if (e) e.style.display = 'none'; }); document.getElementById('app').style.display = 'block';
        LANG = d; applyLang(); _poll = () => {}; ogrenciSinifDegistirOdemeleriBol = async () => ({ tasinanTam: 0, bolunen: 0 }); paketOdemeleriniIsaretle = async () => {};
        let no = 0; const yaz = {}; db = { collection: c => ({ add: async v => { no++; return { id: 'y' + no }; }, doc: id => ({ get: async () => { const x = (S[c] || []).find(z => z.id === id); return { exists: !!x, data: () => x }; }, update: async v => { yaz[id] = v; } }) }) };
        S.odemeler = []; S.tatiller = []; S.ogrenciler = [{ id: 'n', ad: 'Nil', soyad: 'Test', durum: 'aktif' }];
        const eski = new Date('2026-11-05T19:00:00').getTime();
        S.siniflar = [{ id: 'a', ad: 'Can & Ira Çarşamba 20:00', gun: 'Çarşamba', saat: '20:00', durum: 'aktif', kayitlar: [{ id: 'k', ogrenciId: 'n', tip: 'paket', manuelHak: 3, manuelGecmis: [{ tur: 'ekle', adet: 1, tarih: '2026-11-05', zaman: eski, ekleyen: 'can@ornek.com' }] }] }, { id: 'b', ad: 'Fatih & Sidar Cuma 20.00', gun: 'Cuma', saat: '20:00', durum: 'aktif', kayitlar: [] }];
        kisiAdYaz('sidar@ornek.com', 'Sidar Demir'); S.ogrenciGecmisi = [{ id: 'e', ogrenciId: 'n', sinifId: 'a', sinifAdi: 'Can & Ira Çarşamba 20:00', olay: 'hak_degisti', ozet: '+1 ders hakkı (manuel)', tarih: '2026-11-06', olusturma: eski + 864e5, kullanici: 'sidar@ornek.com' }];
        CUR_SINIF = 'a'; CUR_KAYIT = 'k'; openKayitIslem = () => {}; { const k = S.siniflar[0].kayitlar[0]; k.manuelHak = 4; k.manuelGecmis.push({ tur: 'ekle', adet: 1, tarih: bugunTarih(), zaman: Date.now(), sinifId: 'a' }); await ogrenciOlayEkle('n', 'a', S.siniflar[0].ad, 'hak_degisti', null, null, { ozet: '+1 ders hakkı (manuel)', manuel: { tur: 'ekle', adet: 1, once: 3, sonra: 4 } }); } // eski +1 düğmesinin yazdığı kayıt
        await ogrenciSinifTasiOrtak('n', 'a', 'b', 'k'); openOgrenciGecmisi('n');
        await new Promise(r => setTimeout(r, 900));
        const el = document.getElementById('ogrenci-gecmisi-content');
        const s1 = { kart: el.querySelector('.og-manuel-ozet').innerText, olay: [...el.querySelectorAll('.zc-olay')].map(x => x.innerText.replace(/\s+/g, ' ')), tasma: [...el.querySelectorAll('*')].filter(x => x.clientWidth && x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).display !== 'inline').length, manuel: S.siniflar[1].kayitlar[0].manuelHak };
        return s1;
      }, dil);
      if (resim) await p.screenshot({ path: `${resim}_${dil}.png` });
      if (o.tasma) hatalar.push(`  ✗ ${dil} taşma ${o.tasma}`); if (o.manuel !== 4) hatalar.push(`  ✗ ${dil} taşınan manuel hak ${o.manuel} (beklenen 4)`);
      if (dil === 'tr') {
        const m = o.olay.join(' | ');
        for (const x of ['Manuel Ders Eklendi: +1 · Can & Ira Çarşamba 20:00 Toplam manuel: 3 → 4', 'Manuel Ders Taşındı: 4', 'Can & Ira Çarşamba 20:00 → Fatih & Sidar Cuma 20.00', '5 Kasım 2026', '19:00 · can', '19:00 · Sidar Demir']) if (!m.includes(x)) hatalar.push('  ✗ geçmişte yok: ' + x + ' || ' + m.slice(0, 900));
        // 3 kayıtlı giriş + 1 giriş kaydı olmayan = 4
        if (!/Çarşamba 20:00\s+3/.test(o.kart) || !/kayıtlı değil\s+1/.test(o.kart)) hatalar.push('  ✗ özet: ' + JSON.stringify(o.kart));
      } else if (/[ğışİ]|Manuel Ders/.test((o.kart + o.olay.join(' ')).replace(/Çarşamba|Fatih/g, ''))) hatalar.push(`  ✗ ${dil} Türkçe kaldı: ` + (o.kart + o.olay.join(' ')).slice(0, 500));
      await p.context().close();
    }
  } finally { await b.close(); }
  return { hatalar, ozet: 'ekleme, taşıma, eski giriş, kaydı olmayan; TR/EN/RU' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html', resim: process.argv[3] }).then(r => { console.log(r.ozet + '\n' + r.hatalar.join('\n')); process.exit(r.hatalar.length ? 1 : 0); });
