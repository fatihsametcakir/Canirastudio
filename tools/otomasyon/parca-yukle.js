// Bölünmüş test.html'de bir parça inmezse sayfa yarım çalışmaz: kendini yeniler, yine inmezse uyarı (Fatih 25 Aralık 16:59)
const { tarayici, KOK } = require('./ortak'), path = require('path'), http = require('http'), fs = require('fs');
async function kos() {
  // Telefondaki gibi gerçek adresten
  const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }, sun = http.createServer((q, y) => { const d = path.join(KOK, decodeURIComponent(q.url.split('?')[0])); fs.readFile(d, (e, v) => { y.writeHead(e ? 404 : 200, { 'Content-Type': TUR[path.extname(d)] || 'application/octet-stream' }); y.end(e ? '' : v); }); });
  await new Promise(r => sun.listen(0, '127.0.0.1', r)); const KOKU = `http://127.0.0.1:${sun.address().port}/`;
  const b = await tarayici(), H = []; let n = 0; const ok = (k, m) => { n++; if (!k) H.push('  ✗ ' + m); };
  try {
    for (const [ad, desen, kac] of [['ana parça bir kez', /ana-02\.js/, 1], ['üç ana parça iki kez', /ana-0[123]\.js/, 6], ['stil bir kez', /162-.*\.css/, 1], ['hiç inmiyor', /ana-01\.js/, 1e9]]) {
      const c = await b.newContext({ serviceWorkers: 'block', viewport: { width: 360, height: 780 } }), p = await c.newPage(), E = []; let k = 0, acilis = 0;
      p.on('pageerror', e => E.push(e.message)); p.on('dialog', d => d.dismiss().catch(() => {}));
      await p.route('**/*', r => { const u = r.request().url(); if (!u.startsWith(KOKU)) return r.abort(); if (/test\.html/.test(u)) acilis++; if (desen.test(u) && k < kac) { k++; return r.abort(); } return r.continue(); });
      await p.goto(KOKU + 'test.html').catch(() => {});
      if (kac < 1e9) { const t = await p.waitForFunction(() => document.readyState === 'complete' && typeof hesaplaKayit === 'function' && typeof L3 === 'function' && !window.name, null, { timeout: 25000 }).then(() => 1, () => 0); ok(t && acilis > 1, `${ad}: toparlanmadı (${acilis} açılış)`); }
      else { ok(await p.waitForSelector('text=Yeniden Dene', { timeout: 25000 }).then(() => 1, () => 0) && acilis === 3, `${ad}: uyarı yok (${acilis} açılış)`); await p.waitForTimeout(1500); ok(acilis === 3, `${ad}: yenilemeye devam ediyor`); }
      const x = E.filter(e => /is not defined/.test(e)); ok(!x.length, `${ad}: hata yağdı ${x.length}: ${x.slice(0, 3).join(' | ')}`);
      await c.close();
    }
  } finally { await b.close(); sun.close(); }
  return { hatalar: H, ozet: `${n} denetim` };
}
module.exports = { kos };
if (require.main === module) kos().then(r => { console.log(r.hatalar.join('\n') || 'tamam', r.ozet); process.exit(r.hatalar.length ? 1 : 0); }).catch(e => { console.error(e.message); process.exit(1); });
