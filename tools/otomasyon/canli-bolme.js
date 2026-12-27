// Canlı sayfanın bölünmesi + geri dönüş provası (Fatih 28 Aralık 01:20: 'canlıya geçir ama bir şey olursa sorunsuz geri alabilelim')
// (1) bölünmüş index.html = kaynak.html (kod ve stiller sırasıyla birebir, tanımlar aynı); (2) inmeyen dosyada kendini yeniler, olmazsa tek dosyalık sayfaya geçer;
// (3) telefondaki gibi: eski tek dosya → bölünmüş → çevrimdışı → GERİ DÖNÜŞ (tek dosya) → çevrimdışı → yeniden bölünmüş; ikinci açılışta dosyalar internetten inmez.
const { tarayici, KOK } = require('./ortak'), path = require('path'), http = require('http'), fs = require('fs');
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json' };
const oku = f => fs.readFileSync(path.join(KOK, f), 'utf8');
async function kos() {
  const H = []; let n = 0; const ok = (k, m) => { n++; if (!k) H.push('  ✗ ' + m); };
  const kaynak = oku('kaynak.html'), mod = oku('tools/canli-mod.txt').trim(), sayfa = oku('index.html');
  if (mod === 'tek') { ok(sayfa === kaynak, 'geri dönülmüş düzende index.html kaynak.html ile aynı değil'); return { hatalar: H, ozet: 'canlı tek dosya (geri dönülmüş)' }; }
  // (1) içerik birebir
  const blok = (h, e) => [...h.matchAll(new RegExp(`<${e}([^>]*)>([\\s\\S]*?)</${e}>`, 'g'))];
  const js = h => blok(h, 'script').filter(m => !/id="parca-koruma"/.test(m[1])).map(m => { const s = /src="(canli-parca[^"]+)"/.exec(m[1]); return s ? oku(s[1]) : /src=/.test(m[1]) ? '' : m[2]; }).join('').replace(/\s+$/, '');
  ok(js(sayfa) === js(kaynak), 'betikler kaynakla birebir değil');
  const css = h => h.replace(/<script[\s\S]*?<\/script>/g, '').match(/<style[^>]*>[\s\S]*?<\/style>|<link rel="stylesheet" href="canli-parca[^>]+>/g).map(x => { const l = /href="(canli-parca[^"]+)"/.exec(x); return l ? oku(l[1]) : x.replace(/^<style[^>]*>|<\/style>$/g, ''); }).join('');
  ok(css(sayfa) === css(kaynak), 'stiller kaynakla birebir değil');
  const cik = h => h.replace(/<script id="parca-koruma">[\s\S]*?<\/script>/, '').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<link rel="stylesheet" href="canli-parca[^>]+>/g, '').replace(/\s+/g, ' ');
  ok(cik(sayfa) === cik(kaynak), 'sayfa iskeleti kaynakla birebir değil');
  ok(/canli-parca/.test(oku('sw.js')) || /canli\|test/.test(oku('sw.js')), 'sw.js bölünmüş dosyaları bilmiyor');

  let duzen = {}, istek = [], kapali = () => false;
  const sun = http.createServer((q, y) => {
    const u = decodeURIComponent(q.url.split('?')[0]).slice(1) || 'index.html'; istek.push(u);
    if (kapali(u)) { y.writeHead(404, { 'Content-Type': 'text/html' }); return y.end('yok'); }
    const g = duzen[u]; fs.readFile(path.join(KOK, u), (e, v) => { if (g != null) { v = g; e = null; } y.writeHead(e ? 404 : 200, { 'Content-Type': TUR[path.extname(u)] || 'application/octet-stream', 'Cache-Control': 'max-age=600' }); y.end(v || ''); });
  });
  await new Promise(r => sun.listen(0, '127.0.0.1', r)); const KOKU = `http://127.0.0.1:${sun.address().port}/`;
  const b = await tarayici(), yeni = async sw => { const c = await b.newContext({ serviceWorkers: sw, viewport: { width: 390, height: 844 } }); await c.route(u => !u.href.startsWith(KOKU), r => r.abort()); const p = await c.newPage(), E = []; p.on('pageerror', e => E.push(e.message)); return { c, p, E }; };
  const hazir = p => p.waitForFunction(() => document.readyState === 'complete' && typeof hesaplaKayit === 'function' && typeof ozelHareketleri === 'function' && !!document.getElementById('login-screen'), null, { timeout: 30000 }).then(() => 1, () => 0);
  try {
    // tanımlar aynı mı: üst düzey her ad iki sayfada aynı türde
    { const adlar = [...new Set([...kaynak.matchAll(/^(?:async )?(?:function\*? ?|let |const |var |class )([A-Za-z_$][\w$]*)/gm)].map(m => m[1]))], t = [];
      for (const s of ['kaynak.html', 'index.html']) { const { c, p, E } = await yeni('block'); await p.goto(KOKU + s); ok(await hazir(p), s + ': açılmadı'); t.push(await p.evaluate(a => a.map(x => { try { return x + ':' + (0, eval)('typeof ' + x); } catch (e) { return x + ':hata'; } }), adlar)); t.push(E.filter(x => !/fetch|network/i.test(x)).join('|')); await c.close(); }
      const f = t[0].filter((x, i) => x !== t[2][i]); ok(!f.length, `tanımı farklı ${f.length} ad: ${f.slice(0, 5)}`); ok(t[1] === t[3], `sayfa hataları farklı: ${t[1]} / ${t[3]}`); ok(adlar.length > 1000, 'ad listesi kısa: ' + adlar.length); }
    // (2) hiç inmeyen dosya → tek dosyalık sayfa
    { kapali = u => /canli-parca\/ana-03\./.test(u); const { c, p, E } = await yeni('block'); await p.goto(KOKU + 'index.html?yoklama=x').catch(() => {}); const v = await p.waitForURL(/kaynak\.html\?yoklama=x/, { timeout: 30000 }).then(() => 1, () => 0);
      ok(v && await hazir(p), 'dosya hiç inmeyince tek dosyalık sayfa açılmadı: ' + p.url()); ok(!E.some(x => /not defined/.test(x)), 'dosya inmeyince hata yağdı: ' + E.slice(0, 2)); await c.close(); }
    { let k = 0; kapali = u => /canli-parca\/ana-02\./.test(u) && k++ < 1; const { c, p } = await yeni('block'); await p.goto(KOKU + 'index.html').catch(() => {}); await p.waitForTimeout(1500); ok(await hazir(p) && /index\.html/.test(p.url()), 'bir kez inmeyen dosyada toparlanmadı'); await c.close(); }
    kapali = () => false;
    // (3) sürüm geçişleri, servis çalışanı açık
    const sw = oku('sw.js'), swN = s => sw.replace(/dans-studio-v\d+/, 'dans-studio-v' + s), eskiSw = sw.replace(/const PARCA_RE = .*/, 'const PARCA_RE = /$^/;').replace('l = parcalar(', 'l = [] && ((x) => [])(').replace(/for \(const q of await p\.keys\(\)\).*/, '').replace('k !== PARCA', 'true');
    const { c, p, E } = await yeni('allow');
    const kurulu = async s => { for (let i = 0; i < 80; i++) { if (await p.evaluate(async s => { const r = await navigator.serviceWorker.getRegistration(); if (!r) return false; if (!r.installing && !r.waiting) await r.update().catch(() => {}); const k = (await caches.keys()).filter(x => /studio/.test(x)); return !r.installing && !r.waiting && r.active.state === 'activated' && k.length === 1 && k[0] === 'dans-studio-v' + s; }, s).catch(() => false)) return 1; await p.waitForTimeout(400); } return 0; };
    const ac = async (ad, d, s, bolunmus) => {
      duzen = d; istek = []; await p.goto(KOKU + 'index.html').catch(() => {}); ok(await hazir(p), ad + ': açılmadı'); ok(await kurulu(s), ad + ': yeni sürüm yerleşmedi');
      ok((await p.evaluate(() => !!document.querySelector('script[src^="canli-parca"]'))) === bolunmus, ad + ': beklenen düzen gelmedi');
      istek = []; await p.goto(KOKU + 'index.html'); ok(await hazir(p), ad + ': ikinci açılış'); if (bolunmus) ok(istek.filter(x => /canli-parca/.test(x)).length === 0, `${ad}: ikinci açılışta ${istek.filter(x => /canli-parca/.test(x)).length} dosya yeniden indi`);
      kapali = () => true; await c.setOffline(true); await p.goto(KOKU + 'index.html').catch(() => {}); ok(await hazir(p), ad + ': internet yokken açılmadı'); await c.setOffline(false); kapali = () => false;
    };
    const tek = { 'index.html': kaynak };
    await ac('eski tek dosya', { ...tek, 'sw.js': eskiSw.replace(/dans-studio-v\d+/, 'dans-studio-v1') }, 1, false);
    await ac('bölünmüş', { 'sw.js': swN(2) }, 2, true);
    await ac('GERİ DÖNÜŞ', { ...tek, 'sw.js': swN(3) }, 3, false);
    await ac('yeniden bölünmüş', { 'sw.js': swN(4) }, 4, true);
    // geri dönüş anında telefonda önbellekte kalan bölünmüş sayfa dosyalarını sunucuda bulur
    const x = E.filter(e => /not defined|already been declared/.test(e)); ok(!x.length, 'geçişlerde hata: ' + x.slice(0, 2)); await c.close();
  } finally { await b.close(); sun.close(); }
  return { hatalar: H, ozet: `${n} denetim` };
}
module.exports = { kos };
if (require.main === module) kos().then(r => { console.log(r.hatalar.join('\n') || 'tamam', r.ozet); process.exit(r.hatalar.length ? 1 : 0); }).catch(e => { console.error(e); process.exit(1); });
