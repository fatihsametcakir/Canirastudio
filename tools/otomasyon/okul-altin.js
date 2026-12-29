// KIRMIZI ÇİZGİ KORUMASI (teknik adı: golden master): 60 sabit örnek okulun bütün hak, dönem, iade, ders günü, eğitmen payı ve ay sonuçları kayıtlı.
// Hesap kodunda bir karakter bile sonucu değiştirirse kırılır. 29 Aralık'ta hesap kodu bilerek bozularak (mutation testing) bulunan kör noktaları kapatır.
// Kural BİLEREK değişince: önce hesap-esit.js ile neyin değiştiğine bakılır, Fatih onaylarsa  node tools/otomasyon/okul-altin.js --guncelle
const fs = require('fs'), path = require('path'), crypto = require('crypto'); const { tarayici, sayfaAc } = require('./ortak'), { sayfada } = require('./hesap-esit');
const YER = path.join(__dirname, 'okul-altin.json'), ADET = 60, tur = ad => (/ hak$/.test(ad) ? 'ders hakkı' : / dönem /.test(ad) ? 'eğitmen dönemi' : / iade$/.test(ad) ? 'iade' : / özel$/.test(ad) ? 'özel ders payı' : /^\d{4}-/.test(ad) ? 'ay hesabı' : ad);
async function kos({ dosya = 'test.html', guncelle = false } = {}) {
  const b = await tarayici(), H = [], yeni = []; let n = 0;
  try { const p = await sayfaAc(b, dosya); await p.clock.setFixedTime(new Date('2026-12-28T09:00:00Z')).catch(() => {});
    await p.evaluate(() => { Date.prototype.toJSON = function () { return isNaN(this) ? null : 'T' + [this.getFullYear(), this.getMonth() + 1, this.getDate(), this.getHours(), this.getMinutes()].join('-'); }; }); // yerel gün: bilgisayarın saat dilimi sonucu değiştirmez
    for (let i = 0; i < ADET; i++) { const x = await p.evaluate(sayfada, [1, i, 1]), g = {}; x.out[0].forEach(([ad, v]) => { if (ad === 'veri kontrolü') return; n++; (g[tur(ad)] = g[tur(ad)] || []).push(ad + '=' + v); });
      yeni.push(Object.fromEntries(Object.entries(g).map(([k, l]) => [k, crypto.createHash('sha1').update(l.join('\n')).digest('hex').slice(0, 10)]))); if (x.say.hata) H.push(`  ✗ okul ${i}: hesap hata verdi`); await p.evaluate(() => new Promise(r => setTimeout(r, 0))); }
  } finally { await b.close(); }
  if (guncelle) fs.writeFileSync(YER, '[\n' + yeni.map(x => JSON.stringify(x)).join(',\n') + '\n]\n');
  const eski = JSON.parse(fs.readFileSync(YER, 'utf8')), fark = {}; yeni.forEach((x, i) => { for (const k of new Set([...Object.keys(x), ...Object.keys(eski[i] || {})])) if (x[k] !== (eski[i] || {})[k]) (fark[k] = fark[k] || []).push(i); });
  for (const k in fark) H.push(`  ✗ ${k}: ${fark[k].length} okulda sonuç DEĞİŞTİ (okul ${fark[k].slice(0, 5).join(', ')})`);
  return { hatalar: H, ozet: `${ADET} okul, ${n} sonuç kayıtlı değerle aynı` };
}
module.exports = { kos };
if (require.main === module) kos({ dosya: process.argv.find(x => x.endsWith('.html')) || 'index.html', guncelle: process.argv.includes('--guncelle') }).then(r => { console.log(r.hatalar.join('\n') + '\n' + r.ozet); process.exit(r.hatalar.length ? 1 : 0); });
