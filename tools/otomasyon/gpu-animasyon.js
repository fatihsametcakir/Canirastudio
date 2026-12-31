// Açılır kartlar, seçim kapsülleri, parmakla sayfa kaydırma, solan üst çubuk ve inen alt menü grafik işlemcisinde (Fatih 31 Aralık 12:45;
// teknik adı: compositor animation, FLIP): Chrome'un kendi kaydında ana iş parçacığında oynayan hareket yok; bitince geride iz kalmaz
const { tarayici, sayfaAc } = require('./ortak');
const fs = require('fs'), os = require('os'), path = require('path');
const kaynak = fs.readFileSync(path.join(__dirname, 'ozel-kart.js'), 'utf8'), bas = kaynak.indexOf('await p.evaluate(d => {') + 17; // aynı sahte okul
const kur = eval('(' + kaynak.slice(bas, kaynak.indexOf('}, dil);', bas) + 1) + ')');
async function kos({ dosya = 'test.html' } = {}) {
  const b = await tarayici(), H = [], iz = path.join(os.tmpdir(), 'gpu-iz-' + process.pid + '.json'); let n = 0; const say = (ok, m) => { n++; if (!ok) H.push(`  ✗ ${dosya}: ${m}`); };
  try {
    for (const tema of ['varsayilan', 'white']) {
      const p = await sayfaAc(b, dosya, { genislik: 384, yukseklik: 800, animasyon: true }); await p.evaluate(kur, tema === 'white' ? 'ru' : 'tr'); await p.evaluate(t => temaUygula(t), tema);
      const c = await p.context().newCDPSession(p); await c.send('Emulation.setTouchEmulationEnabled', { enabled: true });
      const kayit = async (ad, is, en, sel) => { await b.startTracing(p, { path: iz, categories: ['blink.animations', 'devtools.timeline', 'disabled-by-default-devtools.timeline', 'devtools.timeline.async'] }); await is(); await b.stopTracing();
        const M = [], A = {}, ev = JSON.parse(fs.readFileSync(iz, 'utf8')).traceEvents; ev.filter(e => e.name === 'Animation').sort((x, y) => x.ts - y.ts).forEach(e => { const k = (e.id2 && e.id2.local) || e.id, d = (e.args || {}).data || {}; if (e.ph === 'b') M.push(A[k] = { ad: d.nodeName || '?', tur: d.name + ' ' + (d.displayName || '') }); if (A[k] && d.compositeFailed) A[k].kotu = d.compositeFailed; if (e.ph === 'e') delete A[k]; });
        const l = sel ? M.filter(m => sel.test(m.ad)) : M, kotu = l.filter(m => m.kotu && m.kotu !== 4096 && !((m.kotu & 131072) && !(m.kotu & 262144)) && !/(chev|arrow|ok)/i.test(m.ad)); say(l.filter(m => m.kotu !== 4096).length >= en, // 4096: bulanıklık (filter); tarayıcı onu grafik işlemcisine vermez, kayma ve solmadan ayrı animasyondadır
           `${ad}: kayıtta animasyon yok (${l.length}: ${M.map(m => m.ad).slice(0, 6)})`); say(!kotu.length, `${ad}: grafik işlemcisinde oynamıyor: ${kotu.slice(0, 5).map(m => m.ad.slice(0, 40) + ' ' + m.kotu + ' ' + m.tur)}`); };
      const temiz = async ad => { const r = await p.evaluate(() => ({ iz: document.querySelectorAll('[data-gk],[data-gk-sus],[data-gk-yok],[data-kg],.sg-kap,.sg-bekle,.sw-komsu,.sw-surukleniyor').length, an: document.getAnimations().filter(a => !(a instanceof CSSTransition) && !(a instanceof CSSAnimation)).length, st: [...document.querySelectorAll('.page.active,.page.active *')].filter(e => /background:\s*transparent !important; border-color|isolation/.test(e.getAttribute('style') || '')).length })); say(!r.iz && !r.an && !r.st, `${ad}: iz kaldı ${JSON.stringify(r)}`); };
      const bas = async (sel, i) => { const e = (await p.$$(sel))[i]; await p.evaluate(e => { const r = e.getBoundingClientRect(); if (e.closest('.page')) scrollTo({ top: scrollY + r.top - 260, behavior: 'instant' }); }, e); await p.waitForTimeout(250); const k = await (await p.$$(sel))[i].boundingBox(); await p.mouse.click(k.x + 40, k.y + 15); await p.waitForTimeout(1300); };
      for (const [ad, git, sel, i] of [['Ödemeler', () => goTo('odemeler'), '.odeme-sinif-grup [onclick*="toggleOdemeSinif"]', 2], ['Öğrenciler', () => goTo('ogrenciler'), '#ogrenci-list [onclick^="toggleOgGrupByIdx"]', 3], ['Özel Dersler', () => { goTo('ozel'); ozelSekme('ogrenciler'); }, '#ozel-list .ozel-og-header', 4], ['Ana Sayfa', () => goTo('anasayfa'), '[onclick*="toggleYenBolum"]', 0]]) {
        await p.evaluate(git); await p.waitForTimeout(3000);
        for (const yon of ['açılış', 'kapanış']) { await kayit(`${ad} kart ${yon}`, () => bas(sel, i), yon === 'açılış' ? 4 : 1); await temiz(`${ad} kart ${yon}`); }
      }
      // Hızlı üst üste basma: son hal doğru, iz yok
      await p.evaluate(() => goTo('odemeler')); await p.waitForTimeout(3000); { const s = '.odeme-sinif-grup [onclick*="toggleOdemeSinif"]', boy = () => p.evaluate(s => document.querySelectorAll(s)[1].closest('.odeme-sinif-grup').offsetHeight, s), h0 = await boy(); for (let q = 0; q < 2; q++) { const k = await (await p.$$(s))[1].boundingBox(); await p.mouse.click(k.x + 40, k.y + 15); await p.waitForTimeout(1500); } /* sayfa kartın başına kaydı: basılan yer artık kımıldamaz */ for (let q = 0; q < 4; q++) { const k = await (await p.$$(s))[1].boundingBox(); await p.mouse.click(k.x + 40, Math.max(90, k.y + 15)); await p.waitForTimeout(110); } await p.waitForTimeout(1500); say(Math.abs(await boy() - h0) < 2, 'hızlı aç-kapa: kart son halinde değil'); await temiz('hızlı aç-kapa'); }
      await p.evaluate(() => { scrollTo(0, 0); goTo('ogrenciler'); }); await p.waitForTimeout(3000);
      await kayit('seçim kapsülü', async () => { const k = await (await p.$$('.og-seg button:not(.sg-kap)'))[2].boundingBox(); await p.mouse.move(k.x + 20, k.y + 15); await p.mouse.down(); await p.waitForTimeout(60); await p.mouse.up(); await p.waitForTimeout(1300); }, 1, /sg-kap/); await temiz('seçim kapsülü');
      say(await p.evaluate(() => { const l = [...document.querySelectorAll('.og-seg button')]; return l[2].matches('.act,.active'); }), 'kapsül: sekme seçilmedi');
      // Parmakla sayfa: kısa çekişte geri döner, uzun çekişte geçer; sayfanın stiline yazılmaz
      const T = (t, x) => c.send('Input.dispatchTouchEvent', { type: t, touchPoints: t === 'touchEnd' ? [] : [{ x, y: 640 }] }), cek = async (yol, ad) => { await p.evaluate(() => { window.__y = 0; const s = document.querySelector('.page.active'); window.__m = new MutationObserver(l => { __y += l.length; }); __m.observe(s, { attributes: true, attributeFilter: ['style'] }); }); await T('touchStart', 330); for (let i = 1; i <= 14; i++) { await T('touchMove', 330 + yol * i / 14); await p.waitForTimeout(16); } const y = await p.evaluate(() => { __m.disconnect(); return __y; }); say(y < 3, `${ad}: sayfanın stiline ${y} kez yazıldı`); await p.waitForTimeout(120); await kayit(ad, async () => { await T('touchEnd'); await p.waitForTimeout(700); }, 2, /pg-/); };
      const sayfa = () => p.evaluate(() => PAGE); await p.evaluate(() => goTo('siniflar', [...document.querySelectorAll('.nav-item')].find(b => /goTo\('siniflar'/.test(b.getAttribute('onclick'))))); await p.waitForTimeout(1800);
      await cek(-60, 'kısa çekiş'); say(await sayfa() === 'siniflar', 'kısa çekişte sayfa değişti'); await temiz('kısa çekiş');
      await cek(-250, 'uzun çekiş'); say(await sayfa() !== 'siniflar', 'uzun çekişte sayfa değişmedi'); await p.waitForTimeout(900); await temiz('uzun çekiş');
      // Üst çubuk ve alt menü: parmak kadar iner, yukarı çekince geri gelir
      await p.evaluate(() => goTo('odemeler')); await p.waitForTimeout(1800); const h = () => p.evaluate(() => { const g = s => [...document.querySelectorAll(s)].find(e => e.getClientRects().length); return [+getComputedStyle(g('.topbar')).opacity, parseFloat((getComputedStyle(g('.bottom-nav')).translate.split(' ')[1])) || 0]; });
      await p.mouse.move(190, 400); for (let i = 0; i < 4; i++) { await p.mouse.wheel(0, 60); await p.waitForTimeout(200); } await p.waitForTimeout(300); const a = await h(); say(a[0] < .05 && a[1] > 30, `aşağı kaydırınca gizlenmedi ${a}`); await p.mouse.wheel(0, -60); await p.waitForTimeout(400); const o = await h(); say(o[0] > .2 && o[0] < .95 && o[1] < a[1] && o[1] > 5, `yukarı kaydırınca parmak kadar gelmedi ${o}`); await p.mouse.wheel(0, -600); await p.waitForTimeout(600); const z = await h(); say(z[0] === 1 && z[1] === 0, `sayfa başında tam görünmedi ${z}`);
      if (p.hatalar.length) H.push('  ✗ sayfa hatası: ' + p.hatalar[0]); await p.context().close();
    }
  } finally { await b.close(); try { fs.unlinkSync(iz); } catch (_) { } }
  return { hatalar: H, ozet: `${dosya}: ${n} denetim` };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv.find(x => x.endsWith('.html')) }).then(r => { console.log(r.hatalar.join('\n') + '\n' + r.ozet); process.exit(r.hatalar.length ? 1 : 0); });
