// Eğitmen paneli ve portalın sunucu hesabı (functions/hesap.js) canlı sayfanın hesabıyla aynı mı? Rastgele okullarda birebir (teknik adı: differential testing)
// hesap.js kaynak.html'den, canlı sayfa src/'den üretilir: biri güncellenip öteki unutulursa burada kırılır.
process.env.TZ = 'Europe/Istanbul';
const { tarayici, sayfaAc, KOK } = require('./ortak'), { sayfada } = require('./hesap-esit'), fs = require('fs'), path = require('path');
const kod = fs.readFileSync(path.join(KOK, 'functions/hesap.js'), 'utf8');
const sunucu = simdi => { const m = { exports: {} }; new Function('module', 'exports', 'require', kod + `\nsimdikiZaman=()=>new Date(${simdi});`)(m, m.exports, require); return m.exports; };
async function kos({ dosya = 'index.html', adet = 120 } = {}) {
  const b = await tarayici(), H = []; let n = 0, dolu = 0; const es = (a, x, y) => { n++; const p = JSON.stringify(x), q = JSON.stringify(y); if (p !== q && H.length < 12) { const z = Math.max(0, [...p].findIndex((c, i) => c !== q[i]) - 80); H.push(`  ✗ ${a}\n      sayfa  ${p.slice(z, z + 220)}\n      sunucu ${q.slice(z, z + 220)}`); } };
  try { const p = await sayfaAc(b, dosya);
    for (let i = 0; i < adet; i++) {
      await p.evaluate(sayfada, [1, i, 0]);
      const v = await p.evaluate(() => {
        S.odemeler.forEach(o => { o.tutar *= 9; if (o.iade) o.iade.tutar *= 9; }); try { _ODX = null; _ODX_ARR = null; _SDB_MAP = null; } catch (e) { } // kira karşılansın, eğitmene pay çıksın
        const veri = JSON.parse(JSON.stringify({ odemeler: S.odemeler, egitmenler: S.egitmenler, ogrenciler: S.ogrenciler, siniflar: S.siniflar, tatiller: S.tatiller, ogrenciGecmisi: S.ogrenciGecmisi, ozelPaketler: S.ozelPaketler, giderAyarlari: GIDER_AYARLARI }));
        const har = {}; S.ogrenciler.forEach(o => { har[o.id] = {}; S.siniflar.forEach(si => { const h = dersHareketleri(o.id, si.id); if (h) { h.satirlar.forEach(x => { delete x.neden; }); har[o.id][si.id] = JSON.parse(JSON.stringify(h)); } }); });
        const ak = S.siniflar.filter(si => (si.durum || 'aktif') !== 'pasif'), pay = {};
        ak.forEach(si => { const g = egGuncelDonemIndex(si); for (let k = Math.max(0, g - 12); k <= g + 3; k++) { const d = sinifDonemPayHesapla(si, k, ak.length), t = {}, e = (id, x) => { if (id) t[id] = (t[id] || 0) + (x || 0); };
          if (d) { (d.karPaylari || []).forEach(x => e(x.egitmenId, x.tutar)); if (d.egitmen && !d.egitmen.basEgitmen) e(d.egitmen.id, d.asistanOdeme); if (d.egitmen2 && !d.ikiBasEgitmen) e(d.egitmen2.id, d.asistan2Odeme); }
          [si.egitmenId, si.egitmen2Id].filter(Boolean).forEach(id => { pay[id + '/' + si.id + '/' + k] = Math.round(t[id] || 0); }); } });
        return { veri, har, pay, simdi: +simdikiZaman() };
      });
      const s = sunucu(v.simdi), g = s.gelirHesapla(JSON.parse(JSON.stringify(v.veri))), pay = {};
      for (const e in g) g[e].forEach(x => x.donemler.forEach(d => { pay[e + '/' + x.id + '/' + d.i] = d.pay; if (d.pay) dolu++; }));
      const sirala = o => Object.fromEntries(Object.entries(o).sort());
      es(`okul ${i} eğitmen payları`, sirala(v.pay), sirala(pay));
      for (const o of v.veri.ogrenciler) es(`okul ${i} ${o.id} ders hareketleri`, v.har[o.id], JSON.parse(JSON.stringify(s.hareketHesapla(o.id, JSON.parse(JSON.stringify(v.veri))))));
      await p.evaluate(() => new Promise(r => setTimeout(r, 0)));
    }
    if (dolu < adet) H.push('  ✗ üretilen veride eğitmen payı yok denecek kadar az: ' + dolu);
  } finally { await b.close(); }
  return { hatalar: H, ozet: `${adet} okul, ${n} karşılaştırma, ${dolu} dolu pay` };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv.find(x => /\.html$/.test(x)), adet: +process.argv.find(x => /^\d+$/.test(x)) || 120 }).then(r => { console.log(r.hatalar.join('\n') + '\n' + r.ozet); process.exit(r.hatalar.length ? 1 : 0); });
