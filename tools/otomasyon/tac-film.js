// Açılıştaki dönen taçlar (Fatih 31 Aralık 12:24; teknik adı: pre-rendered sprite + compositor animation): internetten kütüphane inmez,
// grafik işlemcisinde kesintisiz döner, işlemci doluyken de durmaz; film inmezse açılış yine tamamlanır, sayfa yenilenmez
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { tarayici, yaziYolu, KOK } = require('./ortak');
const TUR = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', png: 'image/png' };
async function kos({ dosya = 'test.html', resim } = {}) {
  const H = []; let n = 0; const say = (ok, m) => { n++; if (!ok) H.push(`  ✗ ${dosya}: ${m}`); };
  const sn = http.createServer((q, r) => { const f = path.join(KOK, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TUR[f.split('.').pop()] || 'application/octet-stream' }); r.end(e ? '' : d); }); });
  await new Promise(r => sn.listen(0, '127.0.0.1', r)); const kok = `http://127.0.0.1:${sn.address().port}/`;
  const b = await tarayici(), iz = path.join(os.tmpdir(), 'tac-iz-' + process.pid + '.json');
  // Açılış ekranı 2,2 sn'de kapanır: ölçüm sürerken açık kalsın
  const ac = async ({ w = 390, bozuk, acik } = {}) => { const c = await b.newContext({ viewport: { width: w, height: 844 }, deviceScaleFactor: 2, colorScheme: acik ? 'light' : 'dark', serviceWorkers: 'block' }), p = await c.newPage(); p.cdn = []; p.git = 0; p.on('request', r => { if (r.isNavigationRequest() && r.frame() === p.mainFrame()) p.git++; }); // sayfa içi geçmiş kaydı (pushState) yenileme sayılmaz
    await p.route('**/*', r => { const u = r.request().url(); if (/three/.test(u)) p.cdn.push(u); if (bozuk && /\/tac\./.test(u)) return r.abort(); return u.startsWith(kok) ? r.continue() : yaziYolu(r); });
    await p.addInitScript(a => { const s = window.setTimeout; window.setTimeout = (f, t, ...x) => t === 2200 && !window.__kapat ? 0 : s(f, t, ...x); if (a) try { localStorage.setItem('tema', 'white'); } catch (e) { } }, acik); return p; };
  try {
    for (const w of [360, 390]) { const p = await ac({ w }); if (w === 390) await b.startTracing(p, { path: iz, categories: ['blink.animations', 'devtools.timeline', 'disabled-by-default-devtools.timeline', 'devtools.timeline.async'] });
      await p.goto(kok + dosya); await p.waitForSelector('#splash .sp-taclar.uc-boyut', { timeout: 15000, state: 'attached' }).catch(() => { }); await p.waitForTimeout(2300); if (w === 390) await b.stopTracing();
      const r = await p.evaluate(() => { const im = [...document.querySelectorAll('.sp-tac3d img')], a = im.flatMap(i => i.getAnimations()); return { im: im.length, a: a.map(x => [x.playState, x.playbackRate, x.effect.getTiming().duration]), kutu: im.map(i => { const q = i.parentElement.getBoundingClientRect(); return [q.left, q.right, q.top, q.bottom].map(Math.round); }), op: getComputedStyle(document.querySelector('.sp-taclar')).opacity }; });
      say(r.im === 2 && r.a.length === 2 && r.a.every(x => x[0] === 'running' && Math.abs(x[2] / x[1] - 1745) < 2), `${w}px: taçlar dönmüyor ya da hızı yanlış ${JSON.stringify(r)}`); say(r.op === '1', `${w}px: taçlar belirmedi (${r.op})`); say(r.kutu.every(k => k[0] >= 0 && k[1] <= w && k[2] >= 0), `${w}px: ekrandan taşıyor ${r.kutu}`); say(!p.cdn.length, '3 boyut kütüphanesi hâlâ iniyor');
      if (resim) await p.screenshot({ path: `${resim}_${w}.png`, clip: { x: 0, y: 0, width: w, height: 420 } });
      // Döner: çeyrek turda görüntü değişir, tam dilimde (1745 ms) birebir aynı kareye gelir. Arkadaki ışık da nefes aldığı için sabitlenir; yoksa yavaş bilgisayarda fark ondan çıkıyordu
      if (w === 390) { const kes = ms => p.evaluate(ms => { document.getAnimations().forEach(a => { a.pause(); if (!a.effect.target.closest('.sp-tac3d')) a.currentTime = 6000; }); document.querySelectorAll('.sp-tac3d img').forEach(i => i.getAnimations().forEach(a => { a.pause(); a.currentTime = ms * 1.75; })); }, ms).then(() => p.waitForTimeout(120)).then(() => p.screenshot({ clip: { x: 40, y: 40, width: 310, height: 130 } })); const [k0, k1, k2] = [await kes(5), await kes(700), await kes(1750)]; say(!k0.equals(k1), 'kareler değişmiyor'); say(k0.equals(k2), 'dilimin sonu başına eklenmiyor'); }
      await p.context().close(); }
    const M = [], A = {}; JSON.parse(fs.readFileSync(iz, 'utf8')).traceEvents.filter(e => e.name === 'Animation').sort((x, y) => x.ts - y.ts).forEach(e => { const k = (e.id2 && e.id2.local) || e.id, d = (e.args || {}).data || {}; if (e.ph === 'b') M.push(A[k] = { ad: d.nodeName || '' }); if (A[k] && d.compositeFailed) A[k].kotu = d.compositeFailed; if (e.ph === 'e') delete A[k]; });
    const im = M.filter(m => /^IMG/.test(m.ad)); say(im.length >= 2 && !im.some(m => m.kotu), `grafik işlemcisinde oynamıyor: ${JSON.stringify(im)}`);
    { const p = await ac({ bozuk: true }); await p.addInitScript(() => { window.__kapat = 1; }); await p.goto(kok + dosya); await p.waitForTimeout(5000); const s = await p.evaluate(() => [!!document.getElementById('splash'), !!document.getElementById('login-screen')]); say(!s[0] && s[1], 'film inmeyince açılış ekranı kapanmadı'); say(p.git === 1, `film inmeyince sayfa ${p.git - 1} kez yenilendi`); await p.context().close(); }
  } finally { await b.close(); sn.close(); try { fs.unlinkSync(iz); } catch (e) { } }
  return { hatalar: H, ozet: `${dosya}: ${n} denetim` };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv.find(x => x.endsWith('.html')), resim: process.argv.find(x => x.startsWith('--resim='))?.slice(8) }).then(r => { console.log(r.hatalar.join('\n') + '\n' + r.ozet); process.exit(r.hatalar.length ? 1 : 0); });
