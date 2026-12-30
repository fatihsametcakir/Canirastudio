// Ortak yardımcılar: test.html'i (ya da verilen sayfayı) başsız tarayıcıda açar, sahte "bugün" ve veri kurar.
const { chromium } = require('playwright');
const path = require('path');
const KOK = path.resolve(__dirname, '..', '..');

// Sayfa Inter istiyorsa Google'ın yerine yazi-tipi/ klasöründeki aynı dosyalar verilir: bütün testler telefondaki yazı tipiyle ölçer (Fatih 30 Aralık 08:58)
const YAZI = 'https://yerel-yazi.test/', yaziYanit = b => ({ headers: { 'access-control-allow-origin': '*' }, ...b });
function yaziYolu(r) {
  const u = r.request().url();
  // YAZI_GEC=ms: yazı tipi yavaş ağdaki gibi geç iner
  if (u.startsWith(YAZI)) return new Promise(t => setTimeout(t, +process.env.YAZI_GEC || 0)).then(() => r.fulfill(yaziYanit({ contentType: 'font/woff2', path: path.join(__dirname, 'yazi-tipi', path.basename(u)) }))).catch(() => {});
  if (/^https:\/\/fonts\.googleapis\.com\/.*family=Inter/.test(u)) return r.fulfill(yaziYanit({ contentType: 'text/css', body: require('./telefon-yazisi').standart(YAZI) }));
  return r.abort();
}

// Telefon harfleri tam piksele yuvarlamaz; Linux'ta açık olan yuvarlama (font hinting) kapatılır, yoksa GitHub'daki ölçü telefondakinden geniş çıkar
async function tarayici() { return chromium.launch({ args: ['--font-render-hinting=none'] }); }

// Gerçek Firestore bir belgenin alanlarını her okumada başka sırayla verebilir (29 Aralık: kira değişince bütün giderler 'değişti' yazmıştı).
// Sahte veritabanı da öyle davranır: Firestore biçimindeki her yanıtta alan sırası bir düz bir ters gelir (teknik adı: realistic mock / fault injection)
function karisikSira() {
  let tur = 0; const asil = Response.prototype.json;
  const cevir = v => { if (!v || typeof v !== 'object') return v; if (Array.isArray(v)) return v.map(cevir); const o = {};
    for (const k in v) o[k] = k === 'fields' && v[k] && !Array.isArray(v[k]) ? Object.fromEntries(Object.entries(v[k]).reverse().map(([a, b]) => [a, cevir(b)])) : cevir(v[k]); return o; };
  Response.prototype.json = async function () { const v = await asil.call(this); return ++tur % 2 ? cevir(v) : v; };
}

// Sayfayı açar; ağ isteklerini (Firebase, yazı tipi, CDN) keser, açılış/giriş ekranını gizler.
async function sayfaAc(b, dosya = 'test.html', { genislik = 390, yukseklik = 844, animasyon = false, hizliDenetim = false } = {}) {
  const ctx = await b.newContext({ viewport: { width: genislik, height: yukseklik }, reducedMotion: animasyon ? 'no-preference' : 'reduce' });
  await ctx.addInitScript(karisikSira);
  // hizliDenetim: 0,5–2 sn'lik ekran denetimleri 100 ms'de bir çalışır; ekran birebir karşılaştırılırken ölçüm iki denetimin arasına denk gelmesin
  if (hizliDenetim) await ctx.addInitScript(() => { const s = window.setInterval; window.setInterval = (f, t, ...a) => s.call(window, f, t >= 500 && t <= 2000 ? 100 : t, ...a); });
  const p = await ctx.newPage();
  p.hatalar = [];
  p.on('pageerror', e => p.hatalar.push(String(e.message || e).slice(0, 200)));
  p.on('console', m => { if (m.text().startsWith('Başlatılamadı')) p.hatalar.push(m.text().slice(0, 300)); }); // modüler sürümde bir adımın kurulamaması
  p.on('dialog', d => { d.dismiss().catch(() => {}); });
  await p.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : yaziYolu(r)));
  await p.goto('file://' + path.join(KOK, dosya));
  if (!animasyon) await p.addStyleTag({ content: '*{animation:none!important;transition:none!important}' }); // animasyon:true = telefondaki gibi (pencere açılırken ölçüm hatalarını yakalar)
  await p.waitForFunction(() => typeof hesaplaKayit === 'function' && typeof S === 'object', null, { timeout: 15000 });
  await p.evaluate(() => Promise.all([...document.fonts].map(f => f.load().catch(() => {}))).then(() => document.fonts.ready).then(() => {}));
  await p.evaluate(() => {
    ['splash', 'login-screen'].forEach(i => { const e = document.getElementById(i); if (e) e.style.display = 'none'; });
    const a = document.getElementById('app'); if (a) a.style.display = 'block';
  });
  return p;
}

// "Bugün"ü sabitler (yerel saat, öğlen)
const bugunKur = (p, tarih) => p.evaluate(t => {
  const [y, m, d] = t.split('-').map(Number);
  window.simdikiZaman = function () { return new Date(y, m - 1, d, 12, 0, 0); };
}, tarih);

module.exports = { tarayici, sayfaAc, bugunKur, yaziYolu, KOK };
