// iPhone benzetimi (Fatih 27 Aralık 14:22: 'iPhone'da ekrana sığmayan pencereler var'): iOS'a özel CSS açık, 59px çentik + 34px alt pay, 375px.
// iOS kendi görünümünü koruyan tarih/saat kutusunda iç boşluğu genişliğe ekler; burada content-box ile taklit edilir. SINIR: gerçek Safari motoru değildir.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const { veriKur } = require('./duman');
const W = 375, H = 720, UST = 59, ALT = 34;
function tara([W, H, UST]) {
  document.querySelectorAll('input[type=date],input[type=time]').forEach(e => { if (getComputedStyle(e).appearance !== 'none') e.style.boxSizing = 'content-box'; });
  const out = []; const kat = [...document.querySelectorAll('.overlay.open,#og-kart-bilgi,#veri-kontrol')].pop(); if (!kat) return ['pencere açılmadı'];
  const k = kat.firstElementChild, r = k.getBoundingClientRect(); if (!r.width) return [];
  if (r.top < UST - 1) out.push('saat/pil satırının altında: üst ' + Math.round(r.top)); if (r.bottom > H - 10) out.push('alttan taşıyor: ' + Math.round(r.bottom)); if (r.right > W + 1 || r.left < -1) out.push('ekrandan geniş');
  k.querySelectorAll('input,select,textarea,button').forEach(e => { const q = e.getBoundingClientRect(); if (!q.width || e.type === 'checkbox') return; for (let x = e.parentElement; x && x !== kat; x = x.parentElement) { const c = getComputedStyle(x), p = x.getBoundingClientRect(); if (/yatay|chips/.test(x.className)) break; if (q.right > p.right - (parseFloat(c.paddingRight) || 0) + 2 && !(x === k && c.position !== 'static' && getComputedStyle(e).position === 'absolute') && c.overflowX !== 'visible') { out.push('kutusundan taşıyor: ' + (e.id || e.className || e.tagName)); break; } } });
  return out;
}
async function kos({ dosya = 'test.html' } = {}) {
  const b = await chromium.launch(), hatalar = []; let n = 0;
  try {
    const p = await (await b.newContext({ viewport: { width: W, height: H }, hasTouch: true, reducedMotion: 'reduce' })).newPage();
    p.on('pageerror', e => hatalar.push('  ✗ sayfa hatası: ' + e.message.slice(0, 150)));
    await p.route('**/*', r => {
      const u = r.request().url(); if (!u.startsWith('file:')) return require('./ortak').yaziYolu(r); const f = decodeURIComponent(u.slice(7).split(/[?#]/)[0]); if (!/\.(html|css|js)$/.test(f)) return r.continue();
      const t = fs.readFileSync(f, 'utf8').replace(/@supports \(-webkit-touch-callout: ?none\)/g, '@supports (display:block)').replace(/env\(safe-area-inset-top(,\s*[^)]*)?\)/g, UST + 'px').replace(/env\(safe-area-inset-bottom(,\s*[^)]*)?\)/g, ALT + 'px');
      return r.fulfill({ contentType: f.endsWith('html') ? 'text/html' : f.endsWith('css') ? 'text/css' : 'text/javascript', body: t });
    });
    await p.goto('file://' + path.resolve(__dirname, '../..', dosya)); await p.addStyleTag({ content: '*{animation:none!important;transition:none!important}' });
    await p.waitForFunction(() => typeof hesaplaKayit === 'function' && typeof telafiAc === 'function');
    await p.evaluate(() => { ['splash', 'login-screen'].forEach(i => { const e = document.getElementById(i); if (e) e.style.display = 'none'; }); document.getElementById('app').style.display = 'block'; });
    await p.evaluate(veriKur);
    const ac = (await p.evaluate(() => [...document.querySelectorAll('.overlay[id]')].map(x => x.id))).map(id => `openModal('${id}')`)
      .concat(["telafiAc('s1')", "dersIptalAc('s1')", "openSinifModal()", "openOgrenciModal()", "openOdemeModal('o1','s1')", "otHucreTikla(otTarihStr(simdikiZaman()),'10:00')", "(document.querySelector('.overlay.open')||{classList:{remove(){}}}).classList.remove('open');ogKartBilgiAc()"]);
    for (const js of ac) {
      const h = await p.evaluate(js => { document.querySelectorAll('.overlay.open').forEach(x => x.classList.remove('open')); const o = document.getElementById('og-kart-bilgi'); if (o) o.remove(); try { eval(js); return ''; } catch (e) { return 'açılamadı: ' + e.message; } }, js);
      if (h) { hatalar.push(`  ✗ ${js}: ${h}`); continue; }
      await p.waitForTimeout(60); n++; (await p.evaluate(tara, [W, H, UST])).forEach(x => hatalar.push(`  ✗ ${js}: ${x}`));
    }
  } finally { await b.close(); }
  return { hatalar, ozet: n + ' pencere' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] || 'test.html' }).then(r => { console.log(r.ozet + '\n' + r.hatalar.join('\n')); process.exit(r.hatalar.length ? 1 : 0); });
