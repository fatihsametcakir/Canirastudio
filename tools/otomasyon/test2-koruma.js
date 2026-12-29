// Test 2'de stil ya da betik dosyası inmezse çıplak sayfa kalmaz: bir kez inmezse kendini yeniler, hiç inmezse uyarı + Yeniden Dene (Fatih 29 Aralık 16:11)
const { tarayici } = require('./ortak'), http = require('http'), fs = require('fs'), path = require('path');
async function kos({ dosya = 'test2.html' } = {}) {
  const KOK = path.join(__dirname, '../..'), H = []; let n = 0; const ok = (k, m) => { n++; if (!k) H.push('  ✗ ' + m); };
  const TUR = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json' };
  const sun = http.createServer((q, r) => { const f = path.join(KOK, path.normalize(decodeURIComponent(q.url.split('?')[0]))); fs.readFile(f, (e, v) => { r.writeHead(e ? 404 : 200, { 'Content-Type': TUR[path.extname(f)] || 'application/octet-stream' }); r.end(v || ''); }); });
  await new Promise(r => sun.listen(0, '127.0.0.1', r)); const K = `http://127.0.0.1:${sun.address().port}/`, b = await tarayici();
  try {
    for (const uz of ['css', 'js']) for (const kere of [0, 1, 99]) {
      const c = await b.newContext({ serviceWorkers: 'block', viewport: { width: 360, height: 780 } }); let k = 0;
      await c.route(u => !u.href.startsWith(K), r => r.abort()); await c.route(new RegExp('test2-parca/.*\\.' + uz), r => k++ < kere ? r.abort() : r.continue());
      const p = await c.newPage(); await p.goto(K + dosya).catch(() => {}); await p.waitForTimeout(kere ? 6000 : 3000);
      const d = await p.evaluate(() => ({ uyari: /tam inmedi/.test(document.body.innerText) && !!document.querySelector('button') && document.querySelectorAll('button').length === 1, stil: [...document.styleSheets].some(s => /test2-parca/.test(s.href || '')), betik: typeof openOdemeModal === 'function' }));
      ok(kere === 99 ? d.uyari : d.stil && d.betik && !d.uyari, `${uz} ${kere} kez inmedi: ` + JSON.stringify(d)); await c.close();
    }
  } finally { await b.close(); sun.close(); }
  return { hatalar: H, ozet: n + ' denetim' };
}
module.exports = { kos };
if (require.main === module) kos().then(r => { console.log(r.ozet + '\n' + r.hatalar.join('\n')); process.exit(r.hatalar.length ? 1 : 0); });
