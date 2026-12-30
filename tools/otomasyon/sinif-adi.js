// Sınıf detayı açılırken sınıf adı (kartta ve üst çubukta) tek boyda gelir, büyüyüp küçülmez (Fatih 22 Aralık 13:08). Veri yenilenip ekran yeniden çizilince de değişmez.
const { chromium } = require('playwright'); const path = require('path');
async function kos({ dosya = 'index.html' } = {}) {
  const b = await chromium.launch(), hatalar = [];
  try {
    for (const dil of ['tr', 'ru']) for (const en of [390, 360]) {
      const p = await (await b.newContext({ viewport: { width: en, height: 844 }, hasTouch: true })).newPage();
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
      ['ileri','baslangic_orta','orta','orta_ileri','baslangic'].forEach((v,i)=>S.siniflar[i].seviye=v);S.siniflar[1].ad='Can Yiğit & Irina Bachata Fusion Salı 20:00';S.ozelPaketler=[];for(let i=0;i<12;i++)for(let j=0;j<1+i%2;j++)S.ozelPaketler.push({id:'z'+i+j,ogrenciId:'o'+i,ogrenciIds:['o'+i],egitmenIds:['e1'],saat:10,toplamSaat:10,yapilanSaat:3,paketAdi:'10 Saat',tutar:30000,toplamTutar:30000,odenen:15000,odemeler:[{tutar:15000,tarih:'2026-12-01'}],tarih:'2026-12-01'});LANG = d; applyLang(); renderAll();
    }, dil);
      await p.evaluate(() => { S.siniflar[2].ad = 'Can & Ira Çarşamba Bachata 20:00'; goTo('siniflar'); }); await p.waitForTimeout(2200);
      const r = await p.evaluate(async () => {
        const L = new Set(), t0 = performance.now(); let ciz = 0, tas = false; document.querySelectorAll('#pg-siniflar .sinif-karti')[4].click();
        while (performance.now() - t0 < 2600) {
          await new Promise(requestAnimationFrame); const e = document.querySelector('.sinif-detay-adi'); if (!e || !e.offsetParent) continue;
          L.add(getComputedStyle(e).fontSize + ' / ' + getComputedStyle(document.getElementById('topbarPageTitle')).fontSize); tas = e.scrollWidth > e.clientWidth + 1;
          if (!ciz && performance.now() - t0 > 1500) { ciz = 1; renderSinifDetay('s2'); }
        }
        return { L: [...L], tas };
      });
      if (r.L.length !== 1) hatalar.push(`  ✗ ${dil} ${en}px: ad boyu değişti: ${r.L.join(' → ')}`); if (r.tas) hatalar.push(`  ✗ ${dil} ${en}px: ad sığmıyor`);
      await p.context().close();
    }
  } finally { await b.close(); }
  return { hatalar, ozet: 'tek boy' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'index.html' }).then(r => { console.log(r.ozet + '\n' + r.hatalar.join('\n')); process.exit(r.hatalar.length ? 1 : 0); });
