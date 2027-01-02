// Tek komutla tüm otomatik testler:  node tools/otomasyon/calistir.js [--hizli] [--uretim] [--ceviri]
//   --hizli   duman testi yalnızca TR/koyu (≈10 sn); varsayılan tam (3 dil × koyu/açık, ≈1 dk)
//   --uretim  önce `node tools/derle.js` çalıştırır, test.html/test-parca git'teki halinden farklıysa HATA verir (CI'da kullanılır)
//   --ceviri  EN çeviri taramasını da çalıştırır (≈8 dk; Türkçe kalan metin olursa HATA)
//   --parca=2/6  testleri 6 parçaya böler, yalnız 2.'yi çalıştırır (GitHub 6 bilgisayarda aynı anda). Parçaların toplamı = testlerin tamamı
// Çıkış kodu: 0 = hepsi geçti, 1 = en az bir kontrol başarısız.
const fs = require('fs'); const path = require('path'); const vm = require('vm'); const os = require('os');
const { execFileSync, spawnSync } = require('child_process');
const KOK = path.resolve(__dirname, '..', '..');
const arg = process.argv.slice(2); const has = a => arg.includes(a);
const sonuc = [];

// Testler önce toplanır, sonra koşulur (teknik adı: test sharding + parallel workers):
//   1) --parca=i/n: ölçülmüş sürelere (sureler.json) göre bilgisayarlara DENGELİ dağıtılır; her test tam bir bilgisayarda koşar
//   2) aynı bilgisayarda birbirini beklemeden koşar; TEK listesindekiler (zamanlama, animasyon, dosya üretimi) en son, tek başına
// Yeni test eklemek için hiçbir şey gerekmez: süresi bilinmeyen 10 sn sayılır. Süreleri yenilemek: --sure-yaz
const TEK = /pırpır|hız:|büyüyüp küçülmez|sıçramaz|sırayla gelir|çift giriş|açılış:|animasyon açık|kendini yeniler|geri dönüş provası|çeviri taraması/;
const ONCE = /üretimi güncel mi/; // dosya yazar: hepsinden önce, sırayla
const isler = [], SURE_YER = path.join(__dirname, 'sureler.json'); let SURE = {}; try { SURE = JSON.parse(fs.readFileSync(SURE_YER, 'utf8')); } catch (e) {}
function adim(ad, fn) { if (isler.some(x => x.ad === ad)) throw new Error('aynı adlı iki test: ' + ad); isler.push({ ad, fn }); }
const PARCA = (arg.find(a => a.startsWith('--parca=')) || '--parca=1/1').slice(8).split('/').map(Number);
function dagit(l, n) { // en uzun test önce, o an en az işi olan bilgisayara. Tek başına koşan test, aynı anda koşanlara göre daha pahalıdır
  const yuk = Array(n).fill(0), pay = l.map(() => 0); l.map((x, i) => [(TEK.test(x.ad) ? 2.5 : 1) * (SURE[x.ad] || 10), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).forEach(([t, i]) => { const k = yuk.indexOf(Math.min(...yuk)); yuk[k] += t; pay[i] = k + 1; }); return pay; }
async function kosTek({ ad, fn }) {
  const t0 = Date.now(), ad0 = ad; let hatalar = []; let bilgi = [];
  try { const r = await fn(); hatalar = r.hatalar || []; bilgi = r.bilgi || []; if (r.ozet) ad += ' — ' + r.ozet; }
  catch (e) { hatalar = ['  ✗ test çalışırken istisna: ' + String(e.message || e).split('\n')[0]]; }
  const sn = ((Date.now() - t0) / 1000).toFixed(1);
  sonuc.push({ ad, ad0, ok: !hatalar.length, sn });
  console.log(`${hatalar.length ? '✗' : '✓'} ${ad} (${sn} sn)`);
  hatalar.concat(bilgi).forEach(h => console.log(h));
}
async function hepsiniKos() {
  const [i, n] = PARCA; if (!(n >= 1 && i >= 1 && i <= n)) throw new Error('--parca=i/n');
  const pay = dagit(isler, n), benim = isler.filter((x, k) => pay[k] === i); if (has('--liste')) { benim.forEach(x => console.log('- ' + x.ad)); return; }
  for (const x of benim.filter(x => ONCE.test(x.ad))) await kosTek(x);
  const kuyruk = benim.filter(x => !ONCE.test(x.ad) && !TEK.test(x.ad)).sort((a, b) => (SURE[b.ad] || 10) - (SURE[a.ad] || 10));
  const isci = +(arg.find(a => a.startsWith('--isci=')) || '').slice(7) || Math.max(2, Math.min(4, os.cpus().length));
  await Promise.all(Array.from({ length: isci }, async () => { while (kuyruk.length) await kosTek(kuyruk.shift()); }));
  for (const x of benim.filter(x => TEK.test(x.ad))) await kosTek(x);
  if (has('--sure-yaz')) fs.writeFileSync(SURE_YER, JSON.stringify(Object.fromEntries(isler.map(x => { const y = sonuc.find(z => z.ad0 === x.ad); return [x.ad, y ? Math.ceil(+y.sn) : SURE[x.ad] || 10]; })), null, 1) + '\n');
}
const komut = (c, a, o = {}) => { const r = spawnSync(c, a, { cwd: KOK, encoding: 'utf8', ...o }); return { kod: r.status, cikti: ((r.stdout || '') + (r.stderr || '')).trim() }; };

(async () => {
  if (has('--uretim')) {
    await adim('canlı index.html üretimi güncel mi (canli-uret.py → git farkı yok)', () => {
      const u = komut('python3', ['-B', 'tools/canli-uret.py']);
      if (u.kod !== 0) return { hatalar: ['  ✗ üretim başarısız:\n' + u.cikti.split('\n').slice(-6).join('\n')] };
      const g = komut('git', ['status', '--porcelain', '--', 'index.html', 'canli-parca']);
      return { hatalar: g.cikti ? ['  ✗ index.html/canli-parca üretimden farklı (elle düzenlenmez; src/ düzenlenip üretilir):\n' + g.cikti.split('\n').slice(0, 6).join('\n')] : [] };
    });
    await adim('test.html üretimi güncel mi (derle.js → git farkı yok)', () => {
      const u = komut('node', ['tools/derle.js']);
      if (u.kod !== 0) return { hatalar: ['  ✗ üretim başarısız:\n' + u.cikti.split('\n').slice(-6).join('\n')] };
      const g = komut('git', ['status', '--porcelain', '--', 'test.html', 'test-parca']);
      return { hatalar: g.cikti ? ['  ✗ test.html/test-parca üretimden farklı (üretip commit etmek gerekir):\n' + g.cikti.split('\n').slice(0, 6).join('\n')] : [] };
    });
  }
  await adim('JS sözdizimi (kaynak.html + index.html + parçalar)', () => {
    const hatalar = []; let n = 0;
    for (const sf of ['kaynak.html', 'index.html']) for (const m of fs.readFileSync(path.join(KOK, sf), 'utf8').matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/g)) {
      const at = m[1] || ''; if (/\ssrc=|type=["']?(module|application\/json|importmap)/.test(at) || !m[2].trim()) continue;
      n++; try { new vm.Script(m[2]); } catch (e) { hatalar.push('  ✗ ' + sf + ' script #' + n + ': ' + e.message); }
    }
    for (const kl of ['test-parca', 'canli-parca']) { const pd = path.join(KOK, kl);
    if (fs.existsSync(pd)) for (const f of fs.readdirSync(pd).filter(x => x.endsWith('.js'))) {
      n++; try { new vm.Script(fs.readFileSync(path.join(pd, f), 'utf8'), { filename: f }); } catch (e) { hatalar.push('  ✗ ' + kl + '/' + f + ': ' + e.message); }
    } }
    for (const f of ['sw.js', 'functions/index.js', 'functions/hesap.js', 'functions/eg-odeme.js']) {
      if (!fs.existsSync(path.join(KOK, f))) continue; n++;
      try { new vm.Script(fs.readFileSync(path.join(KOK, f), 'utf8').replace(/^#!.*/, ''), { filename: f }); } catch (e) { if (!/import|export|await/.test(e.message)) hatalar.push('  ✗ ' + f + ': ' + e.message); }
    }
    return { hatalar, ozet: n + ' dosya/blok' };
  });
  // Dosyalar birbirine halka halinde bağlanmasın, hesap ekranlara bağlanmasın (teknik adı: architecture test)
  adim('bağlılık denetimi: halka yok, alt katman üst katmanı kullanmaz', () => { const b = require('../baglilik-denetimi'); try { return { hatalar: [], ozet: b.kos() }; } catch (e) { return { hatalar: ['  ✗ ' + e.message] }; } });
  adim('stil denetimi: zorlama (!important) artmaz', () => require('../stil-denetimi').kos());
  adim('ortak veri denetimi: yalnız kendi kapısından değişir', () => require('../havuz-denetimi').kos());
  // Uygulamayı açmaz, kaynağı okur (teknik adı: static type checking)
  adim('tür denetimi: kaynağın bütün klasörlerinde uyarı yok', () => require('../tur-denetimi').kos());
  // sarmala(...) sayısı yalnız azalır: yeni davranış işlevin kendi içine yazılır (src/README.md kural 3)
  adim('ekler (sarmala) artmaz', () => { const TAVAN = 71, KL = path.join(KOK, 'src'); let n = 0;
    (function gez(d) { for (const x of fs.readdirSync(d, { withFileTypes: true })) { const y = path.join(d, x.name); if (x.isDirectory()) { if (y !== path.join(KL, 'test')) gez(y); } else if (x.name.endsWith('.js') && x.name !== 'ekler.js') n += (fs.readFileSync(y, 'utf8').match(/\bsarmala\(/g) || []).length; } })(KL);
    return { hatalar: n > TAVAN ? [`  ✗ ek sayısı ${TAVAN} → ${n}: davranışı işlevin kendi içine yaz`] : [], ozet: `${n} ek (tavan ${TAVAN})` }; });
  // onclick="…" yazılarının içi: işlev var mı, doğru giriş veriliyor mu (teknik adı: static analysis of inline handlers)
  adim('düğme denetimi: her düğmenin çağırdığı işlev var ve girişleri doğru', () => require('../dugme-denetimi').kos());
  adim('düğme denetimi bozuk düğmeyi yakalıyor mu', () => require('../dugme-denetimi').kendiniDene());
  adim('tür denetimi bozuk kaynağı yakalıyor mu', () => require('../tur-denetimi').kendiniDene());
  for (const t of ['eg-odeme-test.js', 'sube-gelir-test.js', 'asistan-test.js', 'ogrenci-yoklama-test.js']) {
    await adim('sunucu/hesap birim testi: ' + t, () => { const r = komut('node', ['tools/' + t]); return { hatalar: r.kod === 0 ? [] : ['  ✗ ' + r.cikti.split('\n').slice(-5).join('\n    ')] }; });
  }
  adim('sunucu hesabı (hesap.js) canlı sayfayla birebir aynı', () => require('./sunucu-hesap-esit').kos());
  const senaryo = require('./senaryo');
  for (const d of ['test.html', 'index.html']) {
    await adim(`ödeme/hak senaryoları [${d}]`, async () => { const r = await senaryo.kos(d); return { hatalar: r.hatalar, ozet: `${r.gecen}/${r.toplam}` }; });
  }
  await adim('mevcut hakların değişmediği (altın örnek + canlı=test)', async () => { const r = await require('./altin').kos(); return { hatalar: r.hatalar, bilgi: r.bilgi, ozet: r.toplam + ' kombinasyon' }; });
  for (const d of ['test.html', 'index.html']) adim(`KIRMIZI ÇİZGİ: 60 örnek okulda bütün hak ve tutarlar kayıtlı değerle aynı [${d}]`, () => require('./okul-altin').kos({ dosya: d }));
  for (const d of ['test.html', 'index.html']) adim(`belge ve alan sırası değişince hiçbir hak ve tutar değişmez [${d}]`, () => require('./hesap-esit').kos({ eski: d, yeni: d, adet: 150, karisik: true }));
  for (const d of ['test.html', 'index.html']) adim(`İşlem Kayıtları: her alan tek tek, yalnız değişen yazar; dokunmadan kaydedince kayıt yok [${d}]`, () => require('./tek-degisiklik').kos({ dosya: d }));
  await adim('duman: tüm sayfa/pencere, TR/EN/RU, koyu/açık, 390px taşma', async () => { const r = await require('./duman').kos({ hizli: has('--hizli') }); return { hatalar: r.hatalar, bilgi: r.bilgi, ozet: r.adim + ' ekran' }; });
  await adim('standart denetimi: ok 28px, alt menü binmesi, ay kısaltma, rozet baş harfi, üst üste binme', async () => { const r = await require('./standart').kos({ hizli: has('--hizli') }); return { hatalar: r.hatalar, bilgi: r.bilgi, ozet: r.adim + ' ekran, ' + r.toplam + ' bulgu' }; });
  await adim('pırpır testi: aynı veri ekranı çizmez, durağan ekranda 0 değişim, açılışta düğme renk geçişi yok', async () => { const r = await require('./pirpir').kos({ hizli: has('--hizli') }); return { hatalar: r.hatalar, ozet: r.ozet }; });
  await adim('Onay Ayarları: satır değişince dokunuşlar kendi düğmesine gider', async () => { const r = await require('./onay-ayar').kos(); return { hatalar: r.hatalar, ozet: r.ozet }; });
  for (const d of ['test.html', 'index.html']) await adim(`dondurulmuş öğrencide Pasife Al düğmesi soluk [${d}]`, async () => { const r = await require('./donuk-pasif').kos({ dosya: d }); return { hatalar: r.hatalar, ozet: r.ozet }; });
  for (const d of ['test.html', 'index.html']) await adim(`dondurma işareti sınıf bazında + bilgi penceresi [${d}]`, async () => { const r = await require('./donuk-sinif').kos({ dosya: d }); return { hatalar: r.hatalar, ozet: r.ozet }; });
  for (const d of ['test.html', 'index.html']) await adim(`kayıt türü kilidi: paketinde dersi olanda anahtar kapalı [${d}]`, async () => { const r = await require('./tur-kilit').kos({ dosya: d }); return { hatalar: r.hatalar, ozet: r.ozet }; });
  for (const d of ['test.html', 'index.html']) await adim(`portal ana sayfası: öğrenci QR kodu + kamera düğmesi, yönetici okutması yalnız bugünkü sınıf [${d}]`, async () => { const r = await require('./portal-qr').kos({ dosya: d }); return { hatalar: r.hatalar, ozet: r.ozet }; });
  for (const d of ['test.html', 'index.html']) await adim(`hız: RU/EN'de kart açınca ekran donmaz [${d}]`, async () => { const r = await require('./hiz').kos({ dosya: d }); return { hatalar: r.hatalar, ozet: r.ozet }; });
  for (const d of ['test.html', 'index.html']) await adim(`EN/RU ekranlar açılışta sıçramaz [${d}]`, async () => require('./dil-acilis').kos(d));
  for (const d of ['test.html', 'index.html']) await adim(`sınıf adı açılışta büyüyüp küçülmez [${d}]`, async () => { const r = await require('./sinif-adi').kos({ dosya: d }); return { hatalar: r.hatalar, ozet: r.ozet }; });
  for (const d of ['test.html', 'index.html']) await adim(`grup kapatınca ekran yerinde kalır, üstteki açık gruba sıçramaz [${d}]`, async () => { const r = await require('./grup-kapat').kos({ dosya: d }); return { hatalar: r.hatalar, ozet: r.ozet }; });
  for (const d of ['test.html', 'index.html']) await adim(`özel ders kartı/paketi yumuşak açılır, sıçramaz [${d}]`, async () => { const r = await require('./ozel-kart').kos({ dosya: d }); return { hatalar: r.hatalar, ozet: r.ozet }; });
  for (const d of ['test.html', 'index.html']) await adim(`özel ders takvimi 09:00'dan başlar [${d}]`, async () => { const r = await require('./ozel-takvim').kos({ dosya: d }); return { hatalar: r.hatalar, ozet: r.ozet }; });
  for (const d of ['test.html', 'index.html']) await adim(`EN/RU: 360px'te düğme, hap ve sekmede yazı kesilmez [${d}]`, async () => { const r = await require('./dil-kesik').kos({ dosya: d }); return { hatalar: r.hatalar, ozet: r.ozet }; });
  for (const d of ['test.html', 'index.html']) await adim(`EN/RU telefon yazı tipiyle: düğme, hap, menü, ay adları, hediye seçimi [${d}]`, async () => require('./telefon-dil').kos({ dosya: d }));
  for (const d of ['test.html', 'index.html']) await adim(`Ödemeler kartı EN/RU'da Türkçedekiyle aynı düzende [${d}]`, async () => { const r = await require('./dil-kart').kos({ dosya: d }); return { hatalar: r.hatalar, ozet: r.ozet }; });
  for (const d of ['test.html', 'index.html']) await adim(`İşlem Kayıtları: her yazma eski → yeni kaydıyla aynı istekte gider [${d}]`, async () => { const r = await require('./islem-kayitlari').kos({ dosya: d }); return { hatalar: r.hatalar, ozet: r.ozet }; });
  for (const d of ['test.html', 'index.html']) await adim(`Ay okları: işaretli ok da bir ay gider [${d}]`, async () => { const r = await require('./ay-oku').kos({ dosya: d }); return { hatalar: r.hatalar, ozet: r.ozet }; });
  for (const d of ['test.html', 'index.html']) await adim(`tek satırlık yazılar kutusuna sığıyor (gizli ekran, geç yazı tipi) [${d}]`, async () => require('./gizli-sigdir').kos(d));
  for (const d of ['test.html', 'index.html']) await adim(`Sınıftan Çıkar: dersi olan çıkamaz, para değişmez [${d}]`, async () => require('./sinif-cikar').kos({ dosya: d }));
  for (const d of ['test.html', 'index.html']) await adim(`Özel Dersler sekmesinde aktif öğrenci sayısı [${d}]`, async () => require('./ozel-sayi').kos({ dosya: d }));
  for (const d of ['test.html', 'index.html']) adim(`Aktif Öğrenci Trendi: ay ay sayılar kuraldan türetilenle aynı, TR/EN/RU sığar [${d}]`, () => require('./aktif-trend').kos({ dosya: d }));
  for (const d of ['test.html', 'index.html', 'kaynak.html']) adim(`Açılıştaki taçlar kesintisiz döner, animasyon açık, kütüphane inmez [${d}]`, () => require('./tac-film').kos({ dosya: d }));
  for (const d of ['test.html', 'index.html']) adim(`Açılır kart, kapsül, sayfa kaydırma grafik işlemcisinde, animasyon açık [${d}]`, () => require('./gpu-animasyon').kos({ dosya: d }));
  for (const d of ['test.html', 'index.html']) adim(`Alt menü geçişi grafik işlemcisinde, animasyon açık: hızlı dokunma ve sürükleme bozmaz [${d}]`, () => require('./alt-menu-gpu').kos({ dosya: d }));
  for (const d of ['test.html', 'index.html']) adim(`Ana Sayfa 'Bugün N Sınıf' tatil olan sınıfı saymaz [${d}]`, () => require('./bugun-sinif').kos({ dosya: d }));
  for (const d of ['test.html', 'index.html']) await adim(`Kapalı menünün gölgesi ekrana sızmaz [${d}]`, async () => require('./menu-golge').kos({ dosya: d }));
  for (const d of ['test.html', 'index.html']) await adim(`Başlık ve dağılım düğmesi EN/RU'da Türkçedeki boyda [${d}]`, async () => require('./baslik-dil').kos({ dosya: d }));
  for (const d of ['test.html', 'index.html']) await adim(`Ödemeler'de özel ders sırası: eksik, devam eden, biten [${d}]`, async () => require('./ozel-odeme-sira').kos({ dosya: d }));
  for (const d of ['test.html', 'index.html']) await adim(`çoklu sınıf seçimi: Vazgeç / Tamam [${d}]`, async () => require('./coklu-secim').kos({ dosya: d }));
  for (const d of ['test.html', 'index.html']) await adim(`Eski Öğrenciler: son ödeme en yeni ödemenin tarihi [${d}]`, async () => { const r = await require('./eski-ogrenci-tarih').kos({ dosya: d }); return { hatalar: r.hatalar, ozet: r.ozet }; });
  for (const d of ['test.html', 'index.html']) await adim(`Ödeme listesi: giriş zamanı olmayan eski kayıt sırayı bozmaz [${d}]`, async () => require('./odeme-sirasi').kos({ dosya: d }));
  for (const d of ['test.html', 'index.html']) await adim(`Aylık Gelir: sınıflar gün ve saate göre [${d}]`, async () => { const r = await require('./gelir-sira').kos({ dosya: d }); return { hatalar: r.hatalar, ozet: r.ozet }; });
  for (const d of ['test.html', 'index.html']) await adim(`Gider Raporu: eğitmenler için ayrılacak para kartı [${d}]`, async () => { const r = await require('./ayrilacak-para').kos({ dosya: d }); return { hatalar: r.hatalar, ozet: r.ozet }; });
  for (const d of ['test.html', 'index.html']) await adim(`Geçmiş ders iptali ve telafi kaldırılamaz [${d}]`, async () => { const r = await require('./gecmis-iptal').kos({ dosya: d }); return { hatalar: r.hatalar, ozet: r.ozet }; });
  for (const d of ['test.html', 'index.html']) await adim(`Bildirimler: herkesin işlemi listede, zil yalnız başkasınınkini sayar [${d}]`, async () => { const r = await require('./bildirim').kos({ dosya: d }); return { hatalar: r.hatalar, ozet: r.ozet }; });
  for (const d of ['test.html', 'index.html']) await adim(`Formlar EN/RU: boş tarih kalıbı, dönem kutuları, üye türü (animasyon açık) [${d}]`, async () => { const r = await require('./dil-form').kos({ dosya: d }); return { hatalar: r.hatalar, ozet: r.ozet }; });
  for (const d of ['test.html', 'index.html']) await adim(`iPhone: pencereler ekrana sığar, saat/pil satırının altına girmez [${d}]`, async () => { const r = await require('./iphone').kos({ dosya: d }); return { hatalar: r.hatalar, ozet: r.ozet }; });
  for (const d of ['test.html', 'index.html']) await adim(`özel ders saat hareketleri: son bakiye = kalan saat [${d}]`, async () => { const r = await require('./ozel-hareket').kos({ dosya: d }); return { hatalar: r.hatalar, ozet: r.ozet }; });
  for (const d of ['test.html', 'index.html']) await adim(`özel ders paketi düzenlenince başka pencere açılmaz [${d}]`, () => require('./paket-duzenle').kos({ dosya: d }));
  for (const d of ['test.html', 'index.html']) await adim(`sınıf detayı + Ödemeler: öğrenciler kalan derse göre azdan çoğa [${d}]`, () => require('./kalan-sira').kos({ dosya: d }));
  for (const d of ['test.html', 'index.html']) await adim(`Özel Ders Öğrencileri kartı, detay kapsamı, otomatik işaret [${d}]`, () => require('./ozel-ogrenci-karti').kos({ dosya: d }));
  for (const d of ['test.html', 'index.html']) await adim(`süren özel ders paketi olan öğrenci aktif olur [${d}]`, () => require('./ozel-paket-aktif').kos({ dosya: d }));
  for (const d of ['test.html', 'index.html']) await adim(`biten pakette saat ve düzenleme kapalı [${d}]`, () => require('./paket-bitti').kos({ dosya: d }));
  for (const d of ['test.html', 'index.html']) await adim(`yönetici işlemlerinde açık ad [${d}]`, () => require('./kisi-adi').kos({ dosya: d }));
  for (const d of ['test.html', 'index.html']) await adim(`sınıf seviyesi: yeni sınıfta zorunlu, kartta, filtrede [${d}]`, async () => { const r = await require('./sinif-seviye').kos({ dosya: d }); return { hatalar: r.hatalar, ozet: r.ozet }; });
  for (const d of ['test.html', 'index.html']) await adim(`pencere satırları sırayla gelir, hiçbiri baştan görünmez [${d}]`, async () => { const r = await require('./pencere-sira').kos({ dosya: d }); return { hatalar: r.hatalar, ozet: r.ozet }; });
  for (const d of ['test.html', 'index.html']) await adim(`arama: sınıf ikinci eğitmenin adıyla da bulunur [${d}]`, async () => { const r = await require('./arama-egitmen').kos({ dosya: d }); return { hatalar: r.hatalar, ozet: r.ozet }; });
  for (const d of ['test.html', 'index.html']) await adim(`rapor: yeni ödemeyle geri gelen manuel dersler [${d}]`, async () => { const r = await require('./manuel-geri').kos({ dosya: d }); return { hatalar: r.hatalar, ozet: r.ozet }; });
  for (const d of ['test.html', 'index.html']) await adim(`öğrenci geçmişinde manuel dersler (ekleme, taşıma, eski girişler) [${d}]`, async () => { const r = await require('./manuel-gecmis').kos({ dosya: d }); return { hatalar: r.hatalar, ozet: r.ozet }; });
  for (const d of ['test.html', 'index.html']) await adim(`kural: günü geçen manuel ders yeni ödemeyle geri gelmez [${d}]`, async () => { const r = await require('./manuel-kural').kos({ dosya: d }); return { hatalar: r.hatalar, ozet: r.ozet }; });
  for (const d of ['test.html', 'index.html']) await adim(`kural: ders günü değişen sınıfta eğitmen dönemi yeni güne kayar, öğrenci hakkı değişmez [${d}]`, async () => { const r = await require('./donem-kayma').kos({ dosya: d }); return { hatalar: r.hatalar, ozet: r.ozet }; });
  for (const d of ['test.html', 'index.html']) for (let i = 0; i < 4; i++) adim(`ders hakkı TAM TEST ${i + 1}/4: paket + hediye + manuel + dondurma + pasif + iade + tatil, ayrı defterle [${d}]`, () => require('./hak-tam').kos({ dosya: d, parca: [i, 4] }));
  for (const d of ['test.html', 'index.html']) await adim(`rapor: pasiften dönende eksik sayılan dersler [${d}]`, async () => { const r = await require('./donen-rapor').kos({ dosya: d }); return { hatalar: r.hatalar, ozet: r.ozet }; });
  for (const d of ['test.html', 'index.html']) await adim(`çift giriş: açılan ekranda görünen içerik kaybolup yeniden gelmez [${d}]`, async () => { const r = await require('./cift-giris').kos({ dosya: d }); return { hatalar: r.hatalar, ozet: r.ozet }; });
  for (const d of ['test.html', 'index.html']) await adim(`açılış: veri betiklerden önce çizilmez, hamburger rozeti kesilmez [${d}]`, async () => { const r = await require('./acilis').kos({ dosya: d }); return { hatalar: r.hatalar, ozet: r.ozet }; });
  for (const d of ['test.html', 'index.html']) await adim(`pasife/aktife alma tek seferde kaydedilir + portal takvimi tatil/telafi [${d}]`, () => require('./durum-atomik').kos({ dosya: d }));
  for (const d of ['test.html', 'index.html']) await adim(`ödeme ekranı: dönem kartı tarihleri = gerçek ders günleri (Bitiş ile aynı) [${d}]`, () => require('./donem-kart').kos({ dosya: d }));
  for (const d of ['test.html', 'index.html']) await adim(`Pasife almada 'dersler sıfırlanacaktır' notu + geçmiş [${d}]`, async () => { const r = await require('./pasif-not').kos({ dosya: d }); return { hatalar: r.hatalar, ozet: r.ozet }; });
  for (const d of ['test.html', 'index.html']) await adim(`Ders Düşme ekranı + pasiften dönende ders 0 uyarısı [${d}]`, async () => { const r = await require('./ders-dus').kos({ dosya: d }); return { hatalar: r.hatalar, ozet: r.ozet }; });
  for (const d of ['test.html', 'index.html']) await adim(`ödeme düzenlerken ders sayısı uyarısı = kayıttan sonraki gerçek sayı [${d}]`, async () => { const r = await require('./odeme-etki').kos({ dosya: d }); return { hatalar: r.hatalar, ozet: r.ozet }; });
  for (const d of ['test.html', 'index.html']) await adim(`süreli dondurma: 4/8 ders hakkı, kendiliğinden çözülme, taşıma [${d}]`, () => require('./dondurma-sure').kos({ dosya: d }));
  for (const d of ['test.html', 'index.html']) await adim(`ders saatinde düşer: akşam dondurma/iade/taşıma, Türkiye saati [${d}]`, () => require('./ders-saati').kos({ dosya: d }));
  for (const d of ['test.html', 'index.html']) await adim(`yeni ödemede dönemler sırayla seçilir, '—' kutusu yok [${d}]`, () => require('./donem-sira').kos({ dosya: d }));
  for (const d of ['test.html', 'index.html']) await adim(`özel ders saati iki telefonda da bir kez düşer [${d}]`, () => require('./ozel-iki-telefon').kos({ dosya: d }));
  for (const d of ['test.html', 'index.html']) await adim(`iptal edilen özel dersin saati geri alınmaz (iki telefon) [${d}]`, () => require('./ozel-iade-yaris').kos({ dosya: d }));
  for (const d of ['test.html', 'index.html']) await adim(`hediyede açıklama zorunlu + özel ders Türkiye saatine göre düşer [${d}]`, () => require('./hediye-not-saat').kos({ dosya: d }));
  for (const d of ['test.html', 'index.html']) await adim(`Sınıf Detayları: ödenmemiş eğitmen tutarı tek satır [${d}]`, () => require('./egitmen-uyari').kos({ dosya: d }));
  for (const d of ['test.html', 'index.html']) await adim(`Sınıf Detayları: 'Ödeme bekliyor' kartları sırayla gelir [${d}]`, () => require('./bekleyen-sira').kos({ dosya: d }));
  for (const d of ['test.html', 'index.html']) await adim(`Asistan paneli: telafi kartı + şifre değiştirme [${d}]`, () => require('./asistan-ekran').kos({ dosya: d }));
  await adim('Modüler canlı: test aracı yok, güncelleme ve geri dönüş provası', () => require('./canli-bolme').kos());
  await adim('Test sayfası: inmeyen parçada kendini yeniler', () => require('./parca-yukle').kos());
  for (const d of ['test.html', 'index.html']) await adim(`Yönetim: Yoklama/Takvim'de telafi [${d}]`, () => require('./telafi-yonetim').kos({ dosya: d }));
  for (const d of ['test.html', 'index.html']) await adim(`Ders Hareketleri: satırlar kuraldan, son bakiye = ekrandaki hak [${d}]`, () => require('./ders-hareket').kos({ dosya: d }));
  for (const d of ['test.html', 'index.html']) await adim(`Pasif/donuk öğrenci yoklama listesinde çıkmaz [${d}]`, () => require('./yoklama-pasif').kos({ dosya: d }));
  for (const d of ['test.html', 'index.html']) await adim(`Silme kilidi: iptal, pasif eğitmen, yıldızlama [${d}]`, () => require('./silme-kilidi').kos({ dosya: d }));
  for (const d of ['test.html', 'index.html']) await adim(`Pratik kirası Cumartesi Cumartesi bölünür [${d}]`, () => require('./pratik-cumartesi').kos({ dosya: d }));
  for (const d of ['test.html', 'index.html']) await adim(`giriş ekranı: şifrede çarpı ile göz üst üste binmez [${d}]`, () => require('./giris-goz').kos({ dosya: d }));
  for (const d of ['test.html', 'index.html']) await adim(`saati yetmeyen özel ders planlanamaz [${d}]`, () => require('./saat-yetmez').kos({ dosya: d }));
  await adim('Şifremi Unuttum → talep → geçici şifre → değiştirme [test.html]', () => require('./sifre-talep').kos({ dosya: 'test.html' }));
  for (const d of ['test.html', 'index.html']) await adim(`tutar kutuları: 17.500 ve 17,500 = 17500 [${d}]`, () => require('./tutar-kutusu').kos({ dosya: d }));
  for (const d of ['test.html', 'index.html']) await adim(`hastalık (raporlu) hediye ders: pakette bir kez, hesap hediyeyle aynı [${d}]`, () => require('./hastalik-ders').kos({ dosya: d }));
  if (has('--ceviri')) {
    await adim('çeviri taraması EN (Türkçe kalan metin)', () => {
      const r = komut('node', ['tools/ceviri-tara.js', 'en'], { timeout: 1500000 });
      let kalan = []; try { kalan = JSON.parse(fs.readFileSync('/tmp/cr-en.json', 'utf8')).map(x => x[0]).filter(x => x !== 'Net'); } catch (e) { return { hatalar: ['  ✗ tarama çıktısı okunamadı: ' + r.cikti.slice(-200)] }; }
      return { hatalar: kalan.length ? ['  ✗ EN\'de Türkçe kalan ' + kalan.length + ' metin: ' + kalan.slice(0, 8).join(' | ')] : [] };
    });
  }
  const t0 = Date.now(); await hepsiniKos(); if (has('--liste')) return;
  const kotu = sonuc.filter(s => !s.ok);
  console.log('\n' + (kotu.length ? `✗ ${kotu.length}/${sonuc.length} kontrol BAŞARISIZ` : `✓ ${sonuc.length}/${sonuc.length} kontrol geçti`) + ` (${((Date.now() - t0) / 1000).toFixed(0)} sn; tek tek koşsaydı ${sonuc.reduce((a, s) => a + +s.sn, 0).toFixed(0)} sn)`);
  process.exit(kotu.length ? 1 : 0);
})();
