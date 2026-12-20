// "Mevcut öğrencilerin hakları değişmedi" kontrolü (altın örnek / golden master).
// Sentetik ödeme desenleri × sınıf günleri × tatil × "bugün" tarihleri için hesaplaKayit sonuçları alınır.
//  1) canlı index.html sonuçları altin/hesap.json ile birebir aynı olmalı (canlıda beklenmeyen kayma yok)
//  2) test.html, canlıdan EN AZ "eski" grupta (zincirDevam bayrağı yok, ödeme ≤ 2 Aralık) birebir aynı olmalı = KIRMIZI ÇİZGİ
//     "yeni" grupta (zincirDevam:true) fark yalnızca BİLGİ olarak yazılır (yeni kural test'te geliştiriliyor olabilir)
// Kullanım: node tools/otomasyon/altin.js [--guncelle]   (--guncelle: altın dosyayı canlıdan yeniden yazar)
const fs = require('fs'); const path = require('path');
const { tarayici, sayfaAc } = require('./ortak');
const ALTIN = path.join(__dirname, 'altin', 'hesap.json');

const DESENLER = {
  tek: [['2026-10-07']],
  zamaninda2: [['2026-10-07'], ['2026-11-04']],
  gec1hafta: [['2026-10-07'], ['2026-11-11']],
  gec2hafta: [['2026-10-07'], ['2026-11-18']],
  uzunBosluk: [['2026-10-07'], ['2026-12-02']],
  uc: [['2026-10-07'], ['2026-11-04'], ['2026-12-02']],
  mukerrer: [['2026-11-04'], ['2026-11-04']],
  haftalik: [['2026-10-07'], ['2026-10-14'], ['2026-10-21']],
  tekDersSonra: [['2026-10-07', { odTip: 'tekders' }], ['2026-11-04']],
  hediyeDonem: [['2026-10-07'], ['2026-11-04', { tutar: 0, hediye: true }]],
  iadeli: [['2026-10-07', { iade: { tutar: 1000, ders: 1 } }]],
  manuelHak: [['2026-10-07']],
};
const GUNLER = ['Çarşamba', 'Cuma', 'Cumartesi'];
const TATIL = { yok: [], bir: ['2026-11-11'] };
const BUGUNLER = ['2026-10-21', '2026-11-12', '2026-12-03', '2026-12-20', '2027-01-10'];

function hesaplaHepsi(arg) {
  const { DESENLER, GUNLER, TATIL, BUGUNLER } = arg;
  const ds = t => { const [y, m, d] = t.split('-').map(Number); return new Date(y, m - 1, d, 12, 0, 0); };
  const out = {};
  for (const grup of ['eski', 'yeni']) for (const dn in DESENLER) for (const gun of GUNLER) for (const tn in TATIL) for (const bg of BUGUNLER) {
    if (DESENLER[dn].some(([t]) => t > bg)) continue; // ödeme "bugün"den sonraysa anlamsız kombinasyon
    window.simdikiZaman = () => ds(bg);
    S.ogrenciler = [{ id: 'o1', ad: 'A', soyad: 'T', durum: 'aktif' }]; S.ogrenciGecmisi = []; S.yoklamalar = []; S.tatiller = [];
    S.siniflar = [{ id: 's1', ad: 'Sınıf', gun, saat: '20:00', durum: 'aktif', iptalTarihleri: TATIL[tn],
      kayitlar: [{ id: 'k1', ogrenciId: 'o1', tip: 'paket', ...(dn === 'manuelHak' ? { manuelHak: 2 } : {}) }] }];
    S.odemeler = DESENLER[dn].map(([tarih, ek], i) => ({ id: 'p' + i, ogrenciId: 'o1', sinifId: 's1', tarih, tutar: 3500, yontem: 'nakit', odTip: 'aylik', tip: 'grup',
      ...(grup === 'yeni' ? { zincirDevam: true } : {}), olusturma: ds(tarih).getTime() + i, aylar: [tarih.slice(0, 7)], ...(ek || {}) }));
    let v; try { const h = hesaplaKayit('o1', 's1'); v = h ? [h.hak, h.bitisTarih || '', h.borc || 0, h.manuel || 0] : null; } catch (e) { v = 'HATA ' + e.message; }
    out[`${grup}|${dn}|${gun}|${tn}|${bg}`] = v;
  }
  return out;
}

async function hesapAl(dosya) {
  const b = await tarayici(); const p = await sayfaAc(b, dosya);
  const r = await p.evaluate(hesaplaHepsi, { DESENLER, GUNLER, TATIL, BUGUNLER });
  const hata = p.hatalar.slice(); await b.close(); return { r, hata };
}
const yaz = o => '{\n' + Object.keys(o).sort().map(k => `"${k}":${JSON.stringify(o[k])}`).join(',\n') + '\n}\n';

async function kos({ guncelle = false } = {}) {
  const hatalar = []; const bilgi = [];
  const canli = await hesapAl('index.html'); const test = await hesapAl('test.html');
  if (canli.hata.length) hatalar.push('  ✗ canlı sayfa hatası: ' + canli.hata[0]);
  if (test.hata.length) hatalar.push('  ✗ test sayfa hatası: ' + test.hata[0]);
  const anahtarlar = Object.keys(canli.r);
  const hataliDeger = anahtarlar.filter(k => typeof canli.r[k] === 'string' || typeof test.r[k] === 'string');
  if (hataliDeger.length) hatalar.push(`  ✗ hesap istisna fırlattı: ${hataliDeger.length} kombinasyon (örn. ${hataliDeger[0]})`);
  if (guncelle) { fs.writeFileSync(ALTIN, yaz(canli.r)); return { toplam: anahtarlar.length, hatalar, bilgi, guncellendi: true }; }
  if (!fs.existsSync(ALTIN)) hatalar.push('  ✗ altın dosya yok: node tools/otomasyon/altin.js --guncelle');
  else {
    const altin = JSON.parse(fs.readFileSync(ALTIN, 'utf8'));
    const kayan = anahtarlar.filter(k => JSON.stringify(altin[k]) !== JSON.stringify(canli.r[k]));
    if (kayan.length) hatalar.push(`  ✗ CANLI hesap altın örnekten ayrıştı: ${kayan.length} kombinasyon. Örn: ${kayan[0]} altın=${JSON.stringify(altin[kayan[0]])} şimdi=${JSON.stringify(canli.r[kayan[0]])}\n      (bilerek değiştirdiysen: node tools/otomasyon/altin.js --guncelle)`);
  }
  const eskiFark = anahtarlar.filter(k => k.startsWith('eski|') && JSON.stringify(canli.r[k]) !== JSON.stringify(test.r[k]));
  if (eskiFark.length) hatalar.push(`  ✗ KIRMIZI ÇİZGİ: test.html mevcut (eski) ödemelerin hakkını canlıdan farklı hesaplıyor: ${eskiFark.length} kombinasyon. Örn: ${eskiFark[0]} canlı=${JSON.stringify(canli.r[eskiFark[0]])} test=${JSON.stringify(test.r[eskiFark[0]])}`);
  const yeniFark = anahtarlar.filter(k => k.startsWith('yeni|') && JSON.stringify(canli.r[k]) !== JSON.stringify(test.r[k]));
  if (yeniFark.length) bilgi.push(`  ℹ test, canlıdan yeni-kural ödemelerinde ${yeniFark.length} kombinasyonda farklı (yeni kural test'te geliştiriliyorsa beklenir)`);
  return { toplam: anahtarlar.length, hatalar, bilgi };
}
module.exports = { kos };
if (require.main === module) kos({ guncelle: process.argv.includes('--guncelle') }).then(r => {
  console.log(`altın örnek: ${r.toplam} kombinasyon${r.guncellendi ? ' (altın dosya YENİLENDİ)' : ''}, ${r.hatalar.length ? r.hatalar.length + ' sorun' : 'sorun yok'}`);
  r.hatalar.concat(r.bilgi).forEach(h => console.log(h)); process.exit(r.hatalar.length ? 1 : 0);
});
