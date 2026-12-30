// Sınıf seviyesi (Fatih 22 Aralık): yeni sınıfta zorunlu, eski sınıfta boş kalabilir, kartta sağda, eğitmen seçicinin yanında süzgeç.
const { chromium } = require('playwright'); const path = require('path');
async function kos({ dosya = 'test.html' } = {}) {
  const b = await chromium.launch(), hatalar = [];
  try {
    for (const dil of ['tr', 'en', 'ru']) {
      const ctx = await b.newContext({ viewport: { width: 360, height: 844 } }), p = await ctx.newPage();
      p.on('pageerror', e => hatalar.push('  ✗ sayfa hatası: ' + e.message.slice(0, 150)));
      await p.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : require('./ortak').yaziYolu(r)));
      await p.goto('file://' + path.resolve(__dirname, '../..', dosya)); await p.waitForFunction(() => typeof hesaplaKayit === 'function');
      await p.evaluate(d => {
      ['splash', 'login-screen'].forEach(i => { const e = document.getElementById(i); if (e) e.remove ? e.style.display = 'none' : 0; }); document.getElementById('app').style.display = 'block';
      simdikiZaman = () => new Date(2026, 11, 22, 12);
      const G = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma'];
      S.egitmenler = [{ id: 'e1', ad: 'Can Yiğit', tip: 'bas' }, { id: 'e2', ad: 'Yasemin', tip: 'asistan' }];
      S.ogrenciler = []; S.odemeler = []; S.siniflar = []; S.yoklamalar = []; S.tatiller = []; S.ogrenciGecmisi = [];
      for (let i = 0; i < 210; i++) S.ogrenciler.push({ id: 'o' + i, ad: ['Ayşe', 'Mehmet', 'Zeynep', 'Murat'][i % 4] + ' ' + i, soyad: ['Karahasanoğlu', 'Demir', 'Yılmaz'][i % 3], cinsiyet: i % 2 ? 'e' : 'k', tel: '555' + (1000000 + i), durum: i % 5 === 4 ? 'pasif' : 'aktif', _ct: 1.79e12 + i });
      for (let c = 0; c < 10; c++) { const k = []; for (let i = c * 21; i < c * 21 + 21; i++) if (i % 5 !== 4) k.push({ id: 'k' + i, ogrenciId: 'o' + i, tip: i % 9 ? 'paket' : 'tek' }); S.siniflar.push({ id: 's' + c, ad: 'Can & Ira ' + G[c % 5] + ' ' + (c < 5 ? '20:00' : '21:00'), gun: G[c % 5], saat: c < 5 ? '20:00' : '21:00', durum: 'aktif', egitmenId: 'e1', egitmenIds: ['e1'], acilisTarihi: '2026-09-07', donemBaslangic: '2026-09-07', aylikUcret: 2000, tekUcret: 600, kayitlar: k }); }
      S.siniflar.forEach(s => s.kayitlar.forEach((k, j) => { for (let m = 0; m < 3; m++) S.odemeler.push({ id: 'p' + k.id + m, ogrenciId: k.ogrenciId, sinifId: s.id, tutar: 2000, tip: k.tip === 'tek' ? 'tek' : 'paket', tarih: ['2026-10-05', '2026-11-02', j % 3 ? '2026-12-07' : '2026-11-30'][m], olusturma: 1.79e12 + m }); }));
      ['ileri','baslangic_orta','orta','orta_ileri','baslangic'].forEach((v,i)=>S.siniflar[i].seviye=v);S.siniflar[1].ad='Can Yiğit & Irina Bachata Fusion Salı 20:00';LANG = d; applyLang(); renderAll();
    }, dil);
      await p.evaluate(() => goTo('siniflar')); await p.waitForTimeout(2200);
      const r = await p.evaluate(async () => {
        const h = [], bek = (ad, a, d) => { if (JSON.stringify(a) !== JSON.stringify(d)) h.push(ad + ': ' + JSON.stringify(a) + ' (beklenen ' + JSON.stringify(d) + ')'); };
        const kart = () => document.querySelectorAll('#sinif-list .sinif-karti').length, sec = () => document.querySelectorAll('.sg-r1 select')[1], ku = async v => { const s = sec(); s.value = v; s.onchange(); await new Promise(r => setTimeout(r, 60)); };
        bek('kart sayısı', kart(), 10); bek('seviye hapı', document.querySelectorAll('.sinif-karti>.sv-hap').length, 5);
        document.querySelectorAll('.sinif-karti').forEach(k => { const a = k.querySelector('.sv-hap'), g = k.querySelector('.badge'); if (!a) return; const x = a.getBoundingClientRect(), y = g.getBoundingClientRect(), z = k.getBoundingClientRect(); if (x.left < y.right + 4 || x.right > z.right || x.bottom > z.bottom) h.push('hap rozete/kenara biniyor: ' + a.textContent); });
        // kaç haftadır ders verildiği: detaydaki sayıyla aynı, kart içinde kalır (Fatih 22 Aralık 16:56)
        if (typeof sinifHaftaMetni === 'function') { S.siniflar[0].acilisTarihi = '2025-12-30'; S.siniflar[0].seviye = 'ileri'; S.siniflar[1].acilisTarihi = '2099-01-01'; renderSiniflar();
          const kb = i => document.querySelector(`.sinif-karti[onclick="openSinifDetay('s${i}')"]`), x = kb(0).querySelector('.sinif-hafta'), n = sinifAcilisBilgisi(S.siniflar[0]).hafta;
          bek('hafta', x && x.textContent, '(' + L3(n + ' Hafta', n + ' Weeks', n + ' нед.') + ')'); bek('açılmamış sınıfta hafta yok', !!kb(1).querySelector('.sinif-hafta'), false);
          if (x && x.getBoundingClientRect().right > kb(0).getBoundingClientRect().right - 6) h.push('hafta karttan taşıyor');
          const sv = kb(0).querySelector('.sv-hap'); if (x && sv && Math.abs(x.getBoundingClientRect().right - sv.getBoundingClientRect().right) > 1) h.push('hafta sağa yaslı değil (seviye hapıyla aynı hizada olmalı)'); }
        bek('seçenekler', [...sec().options].map(o => o.value), ['hepsi', 'baslangic', 'baslangic_orta', 'orta', 'orta_ileri', 'ileri', 'yok']);
        await ku('orta'); bek('Orta', kart(), 1); await ku('yok'); bek('boş', kart(), 5);
        setSinifGunFiltre('Salı'); bek('boş + Salı', kart(), 1); document.querySelector('.sg-r3 button').click(); bek('Temizle', [kart(), SINIF_SEVIYE_FILTRE], [10, 'hepsi']);
        // yeni sınıf: seviye olmadan kaydedilmez
        const yaz = []; const oc = db.collection; db.collection = () => ({ add: async d => { yaz.push(d); return { id: 'x' }; }, doc: () => ({ get: async () => ({ exists: false }) }) });
        const V = (i, v) => { document.getElementById(i).value = v; };
        openSinifModal(); V('si-dans', 'bachata'); V('si-ad', 'Deneme'); V('si-saat', '20:00'); V('si-egitmen', 'e1'); V('si-gun', 'Cuma'); V('si-acilis', '2026-12-25'); V('si-donem-baslangic', '2026-12-25');
        await saveSinif(); bek('seviyesiz kayıt', yaz.length, 0);
        // eski (boş) sınıf düzenlenirken zorunlu değil; seçilince fark listesine girer; dolu olan boşaltılamaz
        let fark = null; const cf = window.confirm_, oi = onayIste; window.confirm_ = confirm_ = (a, b2, f) => f(); onayIste = async (...a) => { fark = a; return false; };
        S.siniflar[7].egitmenId = 'e1'; openSinifModal('s7'); V('si-ad', 'Yeni Ad'); await saveSinif(); await new Promise(r => setTimeout(r, 80)); bek('boş sınıf düzenlenir', !!fark, true);
        fark = null; openSinifModal('s7'); V('si-seviye', 'orta_ileri'); await saveSinif(); await new Promise(r => setTimeout(r, 80)); bek('seviye kaydı', fark && fark[5].data.seviye, 'orta_ileri'); bek('fark satırı', fark && fark[4].some(x => x.yeni === seviyeAd('orta_ileri')), true);
        fark = null; openSinifModal('s2'); bek('kayıtlı seviye gelir', document.getElementById('si-seviye').value, 'orta'); V('si-seviye', ''); await saveSinif(); await new Promise(r => setTimeout(r, 80)); bek('dolu seviye boşaltılamaz', fark, null);
        confirm_ = cf; onayIste = oi; db.collection = oc; closeModal('m-sinif');
        openSinifDetay('s2'); { const ha = () => [...document.querySelectorAll('.sinif-detay-header .sv-hap')], x = ha()[0], g = x.getBoundingClientRect(), u = document.querySelector('.sinif-detay-header .sd-hapler').getBoundingClientRect();
          bek('detayda karttaki seviye etiketi, bir kez', [ha().map(y => y.outerHTML), [...document.querySelectorAll('.sinif-detay-header .sd-hap')].some(y => y.textContent === seviyeAd('orta'))], [[seviyeHap(S.siniflar[2])], false]); bek('sağ altta', [Math.abs(g.right - u.right) < 1, Math.abs(g.bottom - u.bottom) < 1], [true, true]);
          openSinifDetay('s7'); bek('seviyesi boş sınıfta etiket yok', ha().length, 0); }
        // Hafta · Ders: iptal 1 düşer, yapılmış telafi 1 ekler, gelecek ve açılıştan önceki telafi eklenmez (Fatih 28 Aralık 23:12)
        { simdikiZaman = () => new Date(2026, 11, 28, 23); const si = { id: 'x', gun: 'Cuma', saat: '20:00', durum: 'aktif', acilisTarihi: '2026-09-03', kayitlar: [], iptalTarihleri: ['2026-12-18', '2027-01-01'] }, sy = t => { si.telafiler = t; const b = sinifAcilisBilgisi(si); return [b.hafta, b.ders]; };
          bek('telafisiz', sy([]), [17, 16]); bek('yapılmış telafi', sy([{ tarih: '2026-12-25', saat: '21:00', tur: 'blok' }]), [17, 17]); bek('gelecek telafi', sy([{ tarih: '2026-12-30', saat: '19:00' }, { tarih: '2026-08-30', saat: '19:00' }]), [17, 16]);
          bek('bugün, saati gelmemiş / gelmiş', [sy([{ tarih: '2026-12-28', saat: '23:30' }]), sy([{ tarih: '2026-12-28', saat: '22:00' }])], [[17, 16], [17, 17]]); }
        return h;
      });
      r.forEach(x => hatalar.push(`  ✗ ${dil} ${x}`)); await ctx.close();
    }
  } finally { await b.close(); }
  return { hatalar, ozet: 'zorunluluk, kayıt, filtre, kart, detay' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html' }).then(r => { console.log(r.ozet + '\n' + r.hatalar.join('\n')); process.exit(r.hatalar.length ? 1 : 0); });
