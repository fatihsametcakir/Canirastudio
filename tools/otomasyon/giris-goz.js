// Giriş ekranı: şifre kutusunda çarpı (temizle) ile göz (göster) üst üste binmez, yazı altlarına girmez; ana kod yüklenmemişken (emoji simge) de (Fatih 2 Ocak 16:02)
const path = require('path'), ortak = require('./ortak');
async function kos({ dosya = 'test.html', resim = '' } = {}) {
  const b = await ortak.tarayici(), hatalar = []; let n = 0;
  try {
    for (const genis of [360, 393]) for (const kodsuz of [false, true]) {
      const p = await (await b.newContext({ viewport: { width: genis, height: 800 }, hasTouch: true })).newPage();
      await p.route('**/*', r => { const u = r.request().url(); return kodsuz && /-parca\/uygulama\./.test(u) ? null : u.startsWith('file:') ? r.continue() : ortak.yaziYolu(r); });
      await p.goto('file://' + path.resolve(__dirname, '../..', dosya), { waitUntil: kodsuz ? 'commit' : 'load' });
      await p.waitForFunction(() => document.querySelectorAll('.login-x').length === 8);
      if (!kodsuz) await p.waitForFunction(() => document.querySelector('#login-sifre + button svg'));
      for (const [alan, id] of [['admin', 'login-sifre'], ['ogrenci', 'login-og-sifre'], ['egitmen', 'login-eg-sifre'], ['asistan', 'login-as-sifre']]) {
        const r = await p.evaluate(async ([alan, id]) => {
          const s = document.getElementById('splash'); if (s) s.style.display = 'none';
          ['admin', 'ogrenci', 'egitmen', 'asistan'].forEach(a => { document.getElementById('login-' + a + '-fields').style.display = a === alan ? '' : 'none'; });
          const i = document.getElementById(id), k = i.parentElement, goz = k.querySelector('button:not(.login-x)'), x = k.querySelector('.login-x');
          i.value = 'a'.repeat(40); i.dispatchEvent(new Event('input')); await new Promise(r => setTimeout(r, 50));
          const I = i.getBoundingClientRect(), G = goz.getBoundingClientRect(), X = x.getBoundingClientRect(), orta = e => document.elementFromPoint(e.x + e.width / 2, e.y + e.height / 2);
          return { ara: G.left - X.right, yazi: X.left - (I.right - parseFloat(getComputedStyle(i).paddingRight)), sag: I.right - G.right, dik: Math.abs(G.y + G.height / 2 - X.y - X.height / 2), dokun: x.contains(orta(X)) && goz.contains(orta(G)) };
        }, [alan, id]);
        n++; if (r.ara < 4 || r.yazi < 4 || r.sag < 2 || r.dik > 1 || !r.dokun) hatalar.push(`  ✗ ${genis}px ${alan}${kodsuz ? ' (ana kod yokken)' : ''}: ${JSON.stringify(r)}`);
        if (resim && genis === 393 && alan === 'admin') await p.screenshot({ path: `${resim}-${kodsuz ? 'kodsuz' : 'normal'}.png`, clip: { x: 0, y: 150, width: 393, height: 380 } });
      }
      await p.close();
    }
  } finally { await b.close(); }
  return { hatalar, ozet: n + ' denetim' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html', resim: process.argv[3] || '' }).then(r => { console.log(r.ozet + '\n' + r.hatalar.join('\n')); process.exit(r.hatalar.length ? 1 : 0); });
