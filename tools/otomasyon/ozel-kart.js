// Özel Dersler öğrenci kartı ve paket satırı yumuşak açılır/kapanır (Fatih 22 Aralık 12:56: 'kartlar pat diye açılıyor'). Tek karede tam boya sıçrarsa hata. Ölçü: ekranda alttaki kartın yeri (hareket grafik işlemcisinde).
const path = require('path');
async function kos({ dosya = 'test.html' } = {}) {
  const dil = 'tr', b = await require('./ortak').tarayici(), hatalar = [];
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true })).newPage();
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
    await p.evaluate(() => { goTo('ozel'); ozelSekme('ogrenciler'); }); await p.waitForTimeout(2500);
    for (const [sel, i, ad] of [['.ozel-og-header', 4, 'kart açılışı'], ['.ozel-paket', 0, 'paket açılışı'], ['.ozel-paket', 0, 'paket kapanışı'], ['.ozel-og-header', 4, 'kart kapanışı']]) {
      const e = (await p.$$('#ozel-list ' + sel))[i]; await e.scrollIntoViewIfNeeded(); await p.waitForTimeout(200); const k = await e.boundingBox(), kart = sel === '.ozel-og-header';
      await p.evaluate(([sel, i, kart]) => { window.__L = []; document.addEventListener('click', () => { const T = performance.now(); (function f() { let x = document.querySelectorAll('#ozel-list ' + sel)[i]; if (x && kart) x = x.closest('.ozel-og-kart'); const kk = x && x.closest('.ozel-og-kart'), alt = kk && kk.nextElementSibling; if (alt) __L.push(Math.round(alt.getBoundingClientRect().top - kk.getBoundingClientRect().top)); if (performance.now() - T < 900) requestAnimationFrame(() => setTimeout(f)); })(); }, { once: true, capture: true }); }, [sel, i, kart]);
      await p.mouse.click(k.x + 40, k.y + 15); await p.waitForTimeout(1200);
      const L = await p.evaluate(() => __L), a = L[0], z = L[L.length - 1], yon = Math.sign(z - a), ara = new Set(L.filter(h => (h - a) * yon > 4 && (z - h) * yon > 4)).size;
      if (Math.abs(z - a) < 16) hatalar.push(`  ✗ ${ad}: boy değişmedi (${a} → ${z})`); else if (ara < 2) hatalar.push(`  ✗ ${ad}: tek karede sıçradı (${a} → ${z})`);
      if (L.some((h, j) => j && (h - L[j - 1]) * yon < -4)) hatalar.push(`  ✗ ${ad}: ileri geri titredi: ${[...new Set(L)].slice(0, 8)}`);
    }
  } finally { await b.close(); }
  return { hatalar, ozet: 'kart ve paket, açılış/kapanış' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html' }).then(r => { console.log(r.ozet + '\n' + r.hatalar.join('\n')); process.exit(r.hatalar.length ? 1 : 0); });
