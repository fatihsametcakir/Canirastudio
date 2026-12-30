// Pırpır (titreme) testi (Fatih 20 Aralık 17:57: 'pırpır edecek hiçbir şey yapma'). Animasyonlar AÇIK, sahte veri ve sahte canlı veri akışıyla:
//  A) Veri yenilemesi (30 sn'lik yoklama) aynı veriyi getirince, bellekteki nesneler yerinde değişmiş olsa bile ekran yeniden ÇİZİLMEZ.
//  B) Durağan ekranda (kullanıcı dokunmadan) hiçbir öğe değişmez: 0 DOM değişimi (rozet/zamanlayıcı/sığdırıcı sürekli yazmaz). TR + RU.
//  C) Sayfa açılırken düğmelerde renk/zemin geçişi (transition) oynamaz (sınıf sonradan atansa da renk kayması görünmez).
// Kullanım: node tools/otomasyon/pirpir.js [test.html]
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const KOK = path.resolve(__dirname, '..', '..');
const kaynak = fs.readFileSync(path.join(__dirname, 'duman.js'), 'utf8');
const vi = kaynak.indexOf('function veriKur()');
const VERI = kaynak.slice(vi, kaynak.indexOf('\n}\n', vi) + 3);

async function ac(b, dosya, dil) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }); // hareket azaltma KAPALI: gerçek animasyonlar çalışır
  const p = await ctx.newPage(); p.hatalar = [];
  p.on('pageerror', e => p.hatalar.push(String(e.message).slice(0, 150)));
  await p.route('**/*', r => (r.request().url().startsWith('file:') ? r.continue() : require('./ortak').yaziYolu(r)));
  await p.goto('file://' + path.join(KOK, dosya));
  await p.waitForFunction(() => typeof hesaplaKayit === 'function' && typeof S === 'object', null, { timeout: 20000 });
  await p.evaluate(() => { ['splash', 'login-screen'].forEach(i => { const e = document.getElementById(i); if (e) e.style.display = 'none'; }); document.getElementById('app').style.display = 'block'; });
  await p.evaluate(l => { LANG = l; applyLang(); }, dil);
  await p.evaluate('(function(){' + VERI + ';veriKur();})()');
  await p.evaluate(() => {
    const KOL = ['ogrenciler', 'siniflar', 'odemeler', 'ozelOgrenciler', 'ozelPaketler', 'yoklamalar', 'egitmenler', 'tatiller', 'videoSiniflar', 'ozelSeanslar', 'ogrenciGecmisi', 'sinifGecmisi'];
    window.__LIS = {}; window.__SEED = {};
    KOL.forEach(c => { window.__SEED[c] = JSON.stringify(S[c] || []); });
    window.__snapOf = c => { const a = JSON.parse(window.__SEED[c] || '[]'); return { docs: a.map(o => ({ id: o.id, data: () => ({ ...o }), exists: true })), empty: !a.length }; };
    const orig = window.db;
    window.db = { ...orig, collection: c => ({ ...(orig && orig.collection ? orig.collection(c) : {}), onSnapshot: cb => { window.__LIS[c] = cb; setTimeout(() => cb(window.__snapOf(c)), 0); return () => {}; } }) };
    window.__RA = 0; const ra = window.renderAll; window.renderAll = function () { window.__RA++; return ra.apply(this, arguments); };
    startListeners();
  });
  await p.waitForTimeout(4500);
  return { ctx, p };
}

async function kos({ dosya = 'test.html', hizli = false } = {}) {
  const b = await chromium.launch(); const hatalar = []; let adim = 0;
  try {
    // A) yoklama tekrarı
    {
      const { ctx, p } = await ac(b, dosya, 'tr'); adim++;
      await p.evaluate(() => { // uygulamanın kendi bellek nesnelerini yerinde değiştirmesi (gerçek kullanımda olur)
        S.siniflar.forEach(s => { s.__onbellek = 1; (s.kayitlar || []).forEach(k => { k.__x = 1; }); }); S.ogrenciler.forEach(o => { o.__y = 1; });
        window.__RA = 0; Object.keys(window.__SEED).forEach(c => window.__LIS[c] && window.__LIS[c](window.__snapOf(c)));
      });
      await p.waitForTimeout(1500);
      const n = await p.evaluate(() => window.__RA);
      if (n) hatalar.push('  ✗ aynı veri geldi ama ekran ' + n + ' kez yeniden çizildi (yoklama imzası bellek nesnelerine bağlı)');
      if (p.hatalar.length) hatalar.push('  ✗ sayfa hatası: ' + p.hatalar[0]);
      await ctx.close();
    }
    // B + C) durağan ekran ve sayfa açılışı
    const durumlar = hizli ? [['tr', ['anasayfa', 'siniflar', 'sinif-detay']], ['ru', ['anasayfa']]]
      : [['tr', ['anasayfa', 'ogrenciler', 'siniflar', 'ozel', 'odemeler', 'gelirgider', 'sinif-detay']], ['ru', ['anasayfa', 'ogrenciler', 'odemeler', 'sinif-detay']]];
    for (const [dil, sayfalar] of durumlar) {
      const { ctx, p } = await ac(b, dosya, dil);
      for (const pg of sayfalar) {
        adim++;
        await p.evaluate(pg => {
          window.__GEC = []; window.__MUT = [];
          if (!window.__EVI) { window.__EVI = 1; document.addEventListener('transitionrun', e => { if (e.target.matches && e.target.matches('.btn,button') && /color|background/.test(e.propertyName)) window.__GEC.push(e.propertyName + ':' + (e.target.className || '').toString().slice(0, 30)); }, true); }
          if (pg === 'sinif-detay') { showPage('sinif-detay'); openSinifDetay('s3'); } else goTo(pg);
        }, pg);
        await p.waitForTimeout(3500); // sayfa açılış animasyonları bitsin
        const gec = await p.evaluate(() => window.__GEC);
        if (gec.length) hatalar.push('  ✗ [' + dil + ' ' + pg + '] sayfa açılırken düğmede renk geçişi oynadı: ' + gec.slice(0, 3).join(', '));
        await p.evaluate(() => {
          window.__MUT = []; if (window.__MO) window.__MO.disconnect();
          window.__MO = new MutationObserver(m => m.forEach(r => { const t = r.target, el = t.nodeType === 1 ? t : t.parentElement; if (!el || (el.closest && el.closest('#toast-container,#splash'))) return; window.__MUT.push(r.type + ':' + (r.attributeName || '') + ':' + (el.id ? '#' + el.id : '') + (el.className && el.className.toString ? '.' + el.className.toString().split(' ')[0] : '')); }));
          window.__MO.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class'], characterData: true });
        });
        await p.waitForTimeout(hizli ? 5200 : 7200); // durağan izleme (en yavaş zamanlayıcı 5 sn)
        const mut = await p.evaluate(() => window.__MUT);
        if (mut.length) { const m = {}; mut.forEach(x => { m[x] = (m[x] || 0) + 1; }); hatalar.push('  ✗ [' + dil + ' ' + pg + '] durağan ekranda ' + mut.length + ' DOM değişimi: ' + Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 3).map(e => e[1] + 'x ' + e[0]).join(' | ')); }
      }
      if (p.hatalar.length) hatalar.push('  ✗ [' + dil + '] sayfa hatası: ' + p.hatalar[0]);
      await ctx.close();
    }
  } finally { await b.close(); }
  return { hatalar, ozet: adim + ' ölçüm, ' + hatalar.length + ' bulgu' };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'test.html', hizli: process.argv.includes('--hizli') }).then(r => { console.log(r.ozet); r.hatalar.forEach(h => console.log(h)); process.exit(r.hatalar.length ? 1 : 0); });
