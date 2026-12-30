// Açılış (Fatih 22 Aralık 09:14): (1) son betikler yavaş inse bile veri isteği hepsi yüklenmeden başlamaz ('kalanDersMetni is not defined');
// (2) hamburgerdeki hata rozeti hiçbir üst kutu tarafından kırpılmaz.
const { tarayici, sayfaAc, KOK } = require('./ortak'); const path = require('path');
async function kos({ dosya = 'test.html' } = {}) {
  const b = await tarayici(); const hatalar = [];
  try {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); const hata = []; p.on('pageerror', e => hata.push(e.message));
    await p.addInitScript(() => {
      window.__ist = []; for (const o of ['', 'test_', 't_']) { localStorage.setItem(o + 'giris_kalici', '1'); localStorage.setItem(o + 'fb_refresh', 'x'); } // veri isteği anı ve o an yüklü olmayan işlev
      const f = u => { if (/documents/.test(String(u && u.url || u))) __ist.push([document.readyState, typeof kalanDersMetni, String(u && u.url || u).split('documents').pop().slice(0,60)]); return Promise.resolve(new Response('{"documents":[],"id_token":"x","refresh_token":"x","expires_in":"3600"}', { status: 200 })); }; window.fetch = f;
    });
    await p.route('**/*', async r => { const u = r.request().url(); if (!u.startsWith('file:')) return require('./ortak').yaziYolu(r); if (/kalan-ders-tek-hap/.test(u)) await new Promise(z => setTimeout(z, 2500)); r.continue(); });
    await p.goto('file://' + path.join(KOK, dosya)); await p.waitForTimeout(2500);
    const s = await p.evaluate(() => ({ ist: __ist, giris: getComputedStyle(document.getElementById('login-screen')).display }));
    if (s.giris !== 'none') hatalar.push('  ✗ test kurulamadı: giriş ekranı açık (oturum anahtarı değişmiş olabilir)');
    if (!s.ist.some(x => /ogrenciler|siniflar|runQuery/.test(x[2]))) hatalar.push('  ✗ hiç veri isteği yapılmadı');
    const erken = s.ist.filter(x => !x[2].startsWith('/ayarlar/')).filter(x => // ayar okumaları ekrana çizmez
      x[1] !== 'function' || x[0] === 'loading'); if (erken.length) hatalar.push(`  ✗ ${erken.length} veri isteği betikler yüklenmeden başladı: ${erken.map(x => x[2]).join(' ')}`);
    hata.filter(x => /not defined/.test(x)).slice(0, 2).forEach(x => hatalar.push('  ✗ ' + x));
    const q = await sayfaAc(b, dosya);
    const r = await q.evaluate(() => { const e = document.getElementById('hata-badge'); e.textContent = '1'; e.style.display = 'flex'; const k = e.getBoundingClientRect(), h = []; for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { const c = getComputedStyle(a), z = a.getBoundingClientRect(); if (c.overflowY !== 'visible' && (k.top < z.top || k.bottom > z.bottom)) h.push('üst/alt: ' + (a.id || a.className)); if (c.overflowX !== 'visible' && (k.left < z.left || k.right > z.right)) h.push('yan: ' + (a.id || a.className)); } return k.width ? h : ['rozet görünmüyor']; });
    r.forEach(x => hatalar.push('  ✗ hamburger rozeti kesiliyor, ' + x));
  } finally { await b.close(); }
  return { hatalar, ozet: 'veri isteği betiklerden sonra, rozet tam' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html' }).then(r => { console.log(r.hatalar.length ? r.hatalar.join('\n') : 'tamam'); process.exit(r.hatalar.length ? 1 : 0); });
