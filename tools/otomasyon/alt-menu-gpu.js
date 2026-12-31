// Alt menü geçişi grafik işlemcisinde oynar (Fatih 31 Aralık 11:57; teknik adı: compositor animation): ana iş parçacığı doluyken de sürer,
// bitince eski haliyle aynı kalır; hızlı dokunma ve geçiş ortasında sürükleme bozmaz
const { tarayici, sayfaAc } = require('./ortak');
const fs = require('fs'), os = require('os'), path = require('path');
async function kos({ dosya = 'test.html' } = {}) {
  const b = await tarayici(), H = []; let n = 0; const iz = path.join(os.tmpdir(), 'alt-menu-iz-' + process.pid + '.json');
  const say = (ok, m) => { n++; if (!ok) H.push(`  ✗ ${dosya}: ${m}`); };
  try {
    const p = await sayfaAc(b, dosya, { genislik: 384, animasyon: true }); await p.waitForTimeout(2500);
    const orta = i => p.evaluate(i => { const r = [...document.querySelector('.c-home').closest('nav').querySelectorAll('.nav-item')].filter(e => e.offsetParent)[i].getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, i);
    const bas = async i => { const [x, y] = await orta(i); await p.mouse.move(x, y); await p.mouse.down(); await p.waitForTimeout(60); await p.mouse.up(); };
    // Durunca: kapsül doğru sekmede, simge görünür, film kapalı, süren animasyon yok
    const son = async (i, ad) => { await p.waitForTimeout(1500); const r = await p.evaluate(i => { const nv = document.querySelector('.c-home').closest('nav'), L = [...nav(nv)], k = nv.querySelector('.nv-kaps').getBoundingClientRect(), w = L[i].querySelector('.nav-icon-wrap').getBoundingClientRect(), h = [];
      function nav(x) { return [...x.querySelectorAll('.nav-item')].filter(e => e.offsetParent); }
      if (Math.abs(k.x + k.width / 2 - w.x - w.width / 2) > 1) h.push('kapsül yanlış yerde ' + (k.x - w.x)); if (!L[i].classList.contains('active')) h.push('sekme seçilmedi'); if (getComputedStyle(nv.querySelector('.nv-kaps')).backgroundColor === 'rgba(0, 0, 0, 0)') h.push('kapsül renksiz');
      L.forEach((e, k) => { const s = e.querySelector('.nav-icon-wrap svg'); if (getComputedStyle(s).opacity !== '1' || s.style.maskImage) h.push(k + '. simge görünmüyor'); e.querySelectorAll('.nv-film,.nv-pt').forEach(f => { if (getComputedStyle(f).display !== 'none') h.push(k + '. film açık kaldı'); }); });
      if (nv.getAnimations({ subtree: true }).some(a => !(a instanceof CSSTransition))) h.push('animasyon sürüyor'); return h; }, i); say(!r.length, `${ad}: ${r.join(', ')}`); };
    // 1) Grafik işlemcisine geçti mi: Chrome'un kendi kaydı (compositeFailed = 0)
    await b.startTracing(p, { path: iz, categories: ['blink.animations', 'devtools.timeline', 'disabled-by-default-devtools.timeline', 'devtools.timeline.async'] });
    await bas(1); await p.waitForTimeout(700); await bas(4); await p.waitForTimeout(900); await b.stopTracing();
    const M = [], A = {}; JSON.parse(fs.readFileSync(iz, 'utf8')).traceEvents.filter(e => e.name === 'Animation').sort((x, y) => x.ts - y.ts).forEach(e => { const k = (e.id2 && e.id2.local) || e.id, d = (e.args || {}).data || {}; if (e.ph === 'b') M.push(A[k] = { ad: d.nodeName || '' }); if (A[k] && d.compositeFailed) A[k].kotu = d.compositeFailed; if (e.ph === 'e') delete A[k]; }); // numaralar yeniden kullanılır: başlangıç-bitiş çifti
    const ol = M.filter(m => /nv-(kaps|serit|film)|^SPAN$/.test(m.ad || '')), kotu = ol.filter(m => m.kotu);
    say(ol.filter(m => /kaps/.test(m.ad)).length >= 2 && ol.filter(m => /serit/.test(m.ad)).length >= 4, `kayıtta menü animasyonları yok (${ol.length})`); say(!kotu.length, `grafik işlemcisinde oynamayan: ${kotu.map(m => m.ad + ' ' + m.kotu)}`);
    await son(4, 'uzak sekme');
    // 2) Geçiş sürerken menüye her karede yazılmaz (sınıf değişimi en çok birkaç kez)
    await p.evaluate(() => { window.__y = 0; window.__mo = new MutationObserver(l => l.forEach(m => { if (m.attributeName === 'style') __y++; })); __mo.observe(document.querySelector('.nv-kaps'), { attributes: true }); });
    await bas(5); await son(5, 'komşu sekme'); const y = await p.evaluate(() => { __mo.disconnect(); return __y; }); say(y < 40, `kapsülün stiline ${y} kez yazıldı`);
    // 3) Üst üste hızlı dokunma, geçiş ortasında başka sekme
    for (const i of [0, 3, 1, 5, 2]) { const [x, yy] = await orta(i); await p.mouse.move(x, yy); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(90); } await son(2, 'hızlı dokunma');
    // 4) Geçiş ortasında sürükleme: kapsül zıplamadan parmağı izler, bırakınca en yakına oturur
    { const [x, yy] = await orta(4), [x2] = await orta(1); await p.mouse.move(x, yy); await p.mouse.down(); await p.waitForTimeout(70); const k = () => p.evaluate(() => document.querySelector('.nv-kaps').getBoundingClientRect().x), o = await k(); await p.mouse.move(x - 8, yy); const s = await k(); say(Math.abs(s - o) < 90, `sürükleme başlayınca kapsül ${Math.round(s - o)}px zıpladı`);
      for (let q = 1; q <= 12; q++) { await p.mouse.move(x + (x2 - x) * q / 12, yy); await p.waitForTimeout(25); } await p.waitForTimeout(150); await p.mouse.up(); await p.waitForTimeout(1500); const a = await p.evaluate(() => [...document.querySelectorAll('.nav-item')].filter(e => e.offsetParent).findIndex(e => e.classList.contains('active'))); await son(a, 'sürükleyip bırakma'); }
    // 5) Tema ve dil değişince film yenilenir
    await p.evaluate(() => { temaUygula('white'); LANG = 'ru'; applyLang(); }); await p.waitForTimeout(500); await bas(0); await son(0, 'açık tema, Rusça');
    if (p.hatalar.length) H.push('  ✗ sayfa hatası: ' + p.hatalar[0]);
  } finally { await b.close(); try { fs.unlinkSync(iz); } catch (_) { } }
  return { hatalar: H, ozet: `${dosya}: ${n} denetim` };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv.find(x => x.endsWith('.html')) }).then(r => { console.log(r.hatalar.join('\n') + '\n' + r.ozet); process.exit(r.hatalar.length ? 1 : 0); });
