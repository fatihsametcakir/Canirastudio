// Modüler canlı sayfanın yayını + geri dönüş provası (Fatih 28 Aralık 01:20: 'canlıya geçir ama bir şey olursa sorunsuz geri alabilelim')
// (1) canlıda test aracı yok, kaynak.html'deki bütün düğme işlevleri var; (2) inmeyen dosyada kendini yeniler, olmazsa tek dosyalık sayfaya geçer;
// (3) telefondaki gibi: mekanik bölünmüş → modüler → çevrimdışı → GERİ DÖNÜŞ (tek dosya) → çevrimdışı → yeniden modüler; ikinci açılışta dosyalar internetten inmez.
const { tarayici, KOK } = require('./ortak'), path = require('path'), http = require('http'), fs = require('fs');
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json' };
const oku = f => fs.readFileSync(path.join(KOK, f), 'utf8');
async function kos() {
  const H = []; let n = 0; const ok = (k, m) => { n++; if (!k) H.push('  ✗ ' + m); };
  const kaynak = oku('kaynak.html'), mod = oku('tools/canli-mod.txt').trim(), sayfa = oku('index.html');
  if (mod === 'tek') { ok(sayfa === kaynak, 'geri dönülmüş düzende index.html kaynak.html ile aynı değil'); return { hatalar: H, ozet: 'canlı tek dosya (geri dönülmüş)' }; }
  ok(mod === 'moduler', 'beklenmeyen düzen: ' + mod);
  // (1) canlıda test aracı yok, dosyalar yerinde
  const parca = [...sayfa.matchAll(/(?:src|href)="(canli-parca\/[^"]+)"/g)].map(m => m[1]), hepsi = sayfa + parca.map(oku).join('');
  ok(parca.length === 3 && parca.some(x => /tac\./.test(x)) && parca.some(x => /uygulama\./.test(x)) && parca.some(x => /stil\./.test(x)), 'beklenen üç dosya (betik, stil, taç filmi) yok: ' + parca);
  ok(!/🧪|TEST ORTAMI|\[TEST\]|test-ortami-sunucu|AIzaSyBRiPIk|test-parca\//.test(hepsi), 'canlı sayfada test parçası var'); ok(/proje:"canirinastudio"/.test(hepsi), 'canlı veritabanı adı yok');
  ok(/canli\|test/.test(oku('sw.js')), 'sw.js bölünmüş dosyaları bilmiyor');
  // bir önceki düzen (kaynağın mekanik bölünmüş hali): telefonlardaki sayfa budur
  const gec = fs.mkdtempSync(path.join(require('os').tmpdir(), 'bolme-')); fs.writeFileSync(path.join(gec, 'index.html'), kaynak); require('child_process').execFileSync('node', [path.join(KOK, 'tools/bol.js'), path.join(gec, 'index.html'), 'canli-parca'], { stdio: 'ignore' });
  const eskiBolunmus = Object.fromEntries(['index.html', ...fs.readdirSync(path.join(gec, 'canli-parca')).map(x => 'canli-parca/' + x)].map(x => [x, fs.readFileSync(path.join(gec, x))])); fs.rmSync(gec, { recursive: true });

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
    // düğmeler: kaynakta on…="ad(" ile çağrılan her işlev canlıda da var
    { const adlar = [...new Set([...kaynak.matchAll(/\bon[a-z]+=\\?["'](?:event\.\w+\(\);)?([A-Za-z_$][\w$]*)\(/g)].map(m => m[1]))], t = [];
      for (const s of ['kaynak.html', 'index.html']) { const { c, p, E } = await yeni('block'); await p.goto(KOKU + s); ok(await hazir(p), s + ': açılmadı'); t.push(await p.evaluate(a => a.map(x => { try { return x + ':' + (0, eval)('typeof ' + x); } catch (e) { return x + ':hata'; } }), adlar)); t.push(E.filter(x => !/fetch|network/i.test(x)).join('|')); await c.close(); }
      const f = t[0].filter((x, i) => x !== t[2][i]); ok(!f.length, `tanımı farklı ${f.length} ad: ${f.slice(0, 5)}`); ok(t[1] === t[3], `sayfa hataları farklı: ${t[1]} / ${t[3]}`); ok(adlar.length > 250, 'ad listesi kısa: ' + adlar.length); }
    // (2) hiç inmeyen dosya → tek dosyalık sayfa
    { kapali = u => /canli-parca\/uygulama\./.test(u); const { c, p, E } = await yeni('block'); await p.goto(KOKU + 'index.html?yoklama=x').catch(() => {}); const v = await p.waitForURL(/kaynak\.html\?yoklama=x/, { timeout: 30000 }).then(() => 1, () => 0);
      ok(v && await hazir(p), 'dosya hiç inmeyince tek dosyalık sayfa açılmadı: ' + p.url()); ok(!E.some(x => /not defined/.test(x)), 'dosya inmeyince hata yağdı: ' + E.slice(0, 2)); await c.close(); }
    { let k = 0; kapali = u => /canli-parca\/uygulama\./.test(u) && k++ < 1; const { c, p } = await yeni('block'); await p.goto(KOKU + 'index.html').catch(() => {}); await p.waitForTimeout(1500); ok(await hazir(p) && /index\.html/.test(p.url()), 'bir kez inmeyen dosyada toparlanmadı'); await c.close(); }
    kapali = () => false;
    // (3) sürüm geçişleri, servis çalışanı açık
    const sw = oku('sw.js'), swN = s => sw.replace(/dans-studio-v\d+/, 'dans-studio-v' + s);
    const { c, p, E } = await yeni('allow');
    const kurulu = async s => { for (let i = 0; i < 80; i++) { if (await p.evaluate(async s => { const r = await navigator.serviceWorker.getRegistration(); if (!r) return false; if (!r.installing && !r.waiting) await r.update().catch(() => {}); const k = (await caches.keys()).filter(x => /studio/.test(x)); return !r.installing && !r.waiting && r.active.state === 'activated' && k.length === 1 && k[0] === 'dans-studio-v' + s; }, s).catch(() => false)) return 1; await p.waitForTimeout(400); } return 0; };
    const ac = async (ad, d, s, bolunmus) => {
      duzen = d; istek = []; await p.goto(KOKU + 'index.html').catch(() => {}); ok(await hazir(p), ad + ': açılmadı'); ok(await kurulu(s), ad + ': yeni sürüm yerleşmedi');
      ok((await p.evaluate(() => !!document.querySelector('script[src^="canli-parca"]'))) === bolunmus, ad + ': beklenen düzen gelmedi');
      istek = []; await p.goto(KOKU + 'index.html'); ok(await hazir(p), ad + ': ikinci açılış'); if (bolunmus) ok(istek.filter(x => /canli-parca/.test(x)).length === 0, `${ad}: ikinci açılışta ${istek.filter(x => /canli-parca/.test(x)).length} dosya yeniden indi`);
      kapali = () => true; await c.setOffline(true); await p.goto(KOKU + 'index.html').catch(() => {}); ok(await hazir(p), ad + ': internet yokken açılmadı'); await c.setOffline(false); kapali = () => false;
    };
    const tek = { 'index.html': kaynak };
    await ac('önceki yayın (mekanik bölünmüş)', { ...eskiBolunmus, 'sw.js': swN(1) }, 1, true);
    await ac('modüler', { 'sw.js': swN(2) }, 2, true); ok(await p.evaluate(() => !!document.querySelector('script[src*="/uygulama."]')), 'modüler sayfa gelmedi');
    await ac('GERİ DÖNÜŞ', { ...tek, 'sw.js': swN(3) }, 3, false);
    await ac('yeniden modüler', { 'sw.js': swN(4) }, 4, true);
    // geri dönüş anında telefonda önbellekte kalan bölünmüş sayfa dosyalarını sunucuda bulur
    const x = E.filter(e => /not defined|already been declared/.test(e)); ok(!x.length, 'geçişlerde hata: ' + x.slice(0, 2)); await c.close();
  } finally { await b.close(); sun.close(); }
  return { hatalar: H, ozet: `${n} denetim` };
}
module.exports = { kos };
if (require.main === module) kos().then(r => { console.log(r.hatalar.join('\n') || 'tamam', r.ozet); process.exit(r.hatalar.length ? 1 : 0); }).catch(e => { console.error(e); process.exit(1); });
