// Öğrenciler: alttaki sınıf grubunu kapatınca ekran yerinde kalır (Fatih 22 Aralık 13:00: 'kapattığım zaman üstteki açık karta gidiyor'). Üstteki açık grup da yeniden canlanmaz.
const { chromium } = require('playwright'); const path = require('path');
async function kos({ dosya = 'index.html', diller = ['tr', 'ru'] } = {}) {
  const b = await chromium.launch(), hatalar = []; let denetlenen = 0;
  try {
   for (const dil of diller) {
    const p = await (await b.newContext({ viewport: { width: 390, height: 560 }, hasTouch: true })).newPage();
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
      ['ileri','baslangic_orta','orta','orta_ileri','baslangic'].forEach((v,i)=>S.siniflar[i].seviye=v);S.siniflar[1].ad='Can Yiğit & Irina Bachata Fusion Salı 20:00';S.ozelPaketler=[];for(let i=0;i<12;i++)for(let j=0;j<1+i%2;j++)S.ozelPaketler.push({id:'z'+i+j,ogrenciId:'o'+i,ogrenciIds:['o'+i],egitmenIds:['e1'],saat:10,toplamSaat:10,yapilanSaat:3,paketAdi:'10 Saat',tutar:30000,toplamTutar:30000,odenen:15000,odemeler:[{tutar:15000,tarih:'2026-12-01'}],tarih:'2026-12-01'});for (let c = 10; c < 24; c++) S.siniflar.push(Object.assign({}, S.siniflar[c % 5], { id: 's' + c, ad: 'Ek Sınıf ' + c, kayitlar: S.siniflar[c % 5].kayitlar.slice(0, 4) })); LANG = d; applyLang(); renderAll();
    }, dil);
    await p.evaluate(() => goTo('ogrenciler')); await p.waitForTimeout(2500);
    const sec = i => `#ogrenci-list [onclick="toggleOgGrupByIdx(${i})"]`;
    const bas = async (i) => { const k = await p.locator(sec(i)).boundingBox();
      await p.evaluate(([s1, s0]) => { window.__L = []; document.addEventListener('click', () => { const T = performance.now(); (function f() { const x = document.querySelector(s1), y = document.querySelector(s0); __L.push([Math.round(x.getBoundingClientRect().top), Math.round(y.parentElement.getBoundingClientRect().height), Math.round(scrollY), Math.round(document.scrollingElement.scrollHeight - innerHeight - scrollY)]); if (performance.now() - T < 1500) requestAnimationFrame(f); })(); }, { once: true, capture: true }); }, [sec(i), sec(1)]);
      await p.mouse.click(k.x + 60, k.y + k.height / 2); await p.waitForTimeout(1800); return p.evaluate(() => __L); };
    await bas(1);
    for (const alt of [3, 4, 6]) {
      await p.evaluate(s => { const h = document.querySelector(s); scrollTo({ top: scrollY + h.getBoundingClientRect().top - 250, behavior: 'instant' }); }, sec(alt)); await p.waitForTimeout(500);
      for (const ne of ['açınca', 'kapatınca']) {
        const L = await bas(alt), tp = L.map(x => x[0]), g = L.map(x => x[1]);
        if (Math.max(...g) - Math.min(...g) > 3) hatalar.push(`  ✗ ${dil} grup ${alt} ${ne}: üstteki açık grup yeniden canlandı (${Math.min(...g)}-${Math.max(...g)})`);
        const son = L[L.length - 1], sonda = son[3] < 3; // sayfa sonu: altta içerik kalmadıysa kayma kaçınılmaz
        if (ne === 'kapatınca' && !sonda) denetlenen++;
        if (ne === 'kapatınca' && !sonda && Math.max(...tp) - Math.min(...tp) > 6) hatalar.push(`  ✗ ${dil} grup ${alt} kapatınca başlık ekranda ${Math.min(...tp)}-${Math.max(...tp)} arasında kaydı (kaydırma ${L[0][2]} → ${L[L.length - 1][2]})`);
      }
    }
    await p.context().close();
   }
   if (!denetlenen) hatalar.push('  ✗ kapatma hiç denetlenemedi (hep sayfa sonu)');
  } finally { await b.close(); }
  return { hatalar, ozet: denetlenen + ' kapatma denetlendi' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'index.html' }).then(r => { console.log(r.ozet + '\n' + r.hatalar.join('\n')); process.exit(r.hatalar.length ? 1 : 0); });
