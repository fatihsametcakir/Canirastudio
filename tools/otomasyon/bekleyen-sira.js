// Sınıf Detayları: üstteki 'Ödeme bekliyor' kartları alttakilerden SONRA gelmemeli (Fatih 25 Aralık 16:02). Animasyonlar açık, 360px
const { chromium } = require('playwright'); const path = require('path');
const KOK = path.resolve(__dirname, '..', '..');
async function kos({ dosya = 'index.html' } = {}) {
  const b = await chromium.launch(), H = []; let n = 0;
  try {
    for (const dil of ['tr', 'ru']) for (const eg of ['hepsi', 'e2']) {
      const p = await b.newPage({ viewport: { width: 360, height: 780 } }); p.on('pageerror', e => H.push('  ✗ ' + e.message.slice(0, 150)));
      await p.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : require('./ortak').yaziYolu(r))); await p.goto('file://' + path.join(KOK, dosya)); await p.waitForFunction(() => typeof hesaplaKayit === 'function'); await p.waitForTimeout(1500);
      const L = await p.evaluate(async ([d, eg]) => {
        ['splash', 'login-screen'].forEach(i => { const e = document.getElementById(i); if (e) e.style.display = 'none'; }); document.getElementById('app').style.display = 'block'; _poll = () => {}; simdikiZaman = () => new Date(2026, 11, 25, 12); LANG = d; applyLang();
        S.egitmenler = [{ id: 'e', ad: 'Fatih', basEgitmen: true }, { id: 'e2', ad: 'Sidar' }]; S.ogrenciler = [{ id: 'a', ad: 'A', soyad: 'B', durum: 'aktif' }]; S.tatiller = []; S.siniflar = []; S.odemeler = [];
        for (let i = 0; i < 7; i++) { S.siniflar.push({ id: 's' + i, ad: 'Sınıf ' + i, gun: 'Cuma', saat: '20:00', durum: 'aktif', paket: 1500, egitmenId: 'e', ...(i > 3 ? { egitmen2Id: 'e2', asistanPct: 30 } : {}), donemBaslangic: '2026-06-05', acilisTarihi: '2026-06-05', kayitlar: [{ ogrenciId: 'a', tip: 'paket' }] }); for (let m = 0; m < 8; m++) S.odemeler.push({ id: 'p' + i + m, ogrenciId: 'a', sinifId: 's' + i, tutar: 60000, tarih: new Date(Date.UTC(2026, 5, 5 + 28 * m)).toISOString().slice(0, 10), odTip: 'aylik', aylar: ['d' + m], olusturma: m }); }
        egOdemeBekleyenler = () => [5, 6].map(i => ({ siId: 's' + i, siAd: 'Sınıf ' + i, idx: 7, bas: new Date(2026, 10, 27), bitis: new Date(2026, 11, 24), kisiler: [{ egId: 'e2', ad: 'Sidar', tutar: 5308 }] })); egOdenmemisToplam = id => (/[56]/.test(id) ? 5308 : 0); GIDER_AYARLARI_YUKLENDI = true; giderAyarlariTazele = async () => false; EG_BEKLEYEN = egOdemeBekleyenler();
        const op = e => { let o = 1; for (let a = e; a && a !== document.body; a = a.parentElement) o *= +getComputedStyle(a).opacity; return o; }, M = new Map();
        openSinifDetaylari(); if (eg !== 'hepsi') { await new Promise(r => setTimeout(r, 1500)); sdEgitmenSec(eg); } const t0 = performance.now();
        while (performance.now() - t0 < 1800) { await new Promise(requestAnimationFrame); document.querySelectorAll('#pg-sinif-detaylari .eg-bek-baslik,#pg-sinif-detaylari .egitmen-pay-kart').forEach(e => { if (e.offsetHeight && op(e) > .5 && !M.has(e)) M.set(e, performance.now() - t0); }); }
        return [...document.querySelectorAll('#pg-sinif-detaylari .eg-bek-baslik,#pg-sinif-detaylari .egitmen-pay-kart')].filter(e => e.offsetHeight).map(e => ({ y: e.getBoundingClientRect().top, t: M.get(e), bek: !!e.closest('.eg-bek-grup'), ad: e.textContent.trim().slice(0, 10) })).filter(x => x.y < 760 /* son şerit alt menünün arkasında, uygulama da canlandırmaz */).sort((a, b) => a.y - b.y);
      }, [dil, eg]);
      const et = dil + '/' + eg; n += L.length; if (process.env.AYRINTI) console.log(et, L.map(x => x.ad + ' ' + Math.round(x.t)).join(' | '));
      if (L.filter(x => x.bek).length !== 3) H.push(`  ✗ ${et} 'Ödeme bekliyor' grubu yok: ${JSON.stringify(L)}`);
      for (let i = 1; i < L.length; i++) if (!(L[i].t >= L[i - 1].t - 40)) H.push(`  ✗ ${et} '${L[i - 1].ad}' (${Math.round(L[i - 1].t)} ms) altındaki '${L[i].ad}'dan (${Math.round(L[i].t)} ms) sonra geldi`);
      await p.close();
    }
  } finally { await b.close(); }
  return { hatalar: H, ozet: `${n} öğe` };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] }).then(r => { console.log(r.hatalar.join('\n') || 'tamam', r.ozet); process.exit(r.hatalar.length ? 1 : 0); });
