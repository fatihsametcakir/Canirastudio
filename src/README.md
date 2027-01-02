# Can & Irina Studio: modüler kaynak (canlı ve test)

Kaynak bu klasördür; canlı (`index.html` + `canli-parca/`) ve test (`test.html` + `test-parca/`) buradan üretilir, elle düzenlenmez.

    node tools/derle.js                              # testi derle
    python3 -B tools/canli-uret.py --surum           # canlıyı derle, sürümü artır
    node tools/otomasyon/calistir.js                 # bütün ekran ve hak testleri
    node tools/otomasyon/hesap-esit.js               # hesaplar canlının kaynağıyla (önce: python3 -B tools/test-uret.py) birebir aynı mı
    node tools/otomasyon/ayni-gorunum.js --hizli     # ekranlar canlının kaynağıyla birebir aynı mı
    node tools/tur-denetimi.js [klasör]              # tür denetimi (çalıştırmadan okur)
    node tools/baglilik-denetimi.js [dosya]          # halka var mı; dosya verilirse kim kimi kullanıyor
    node tools/stil-denetimi.js                       # stil zorlaması (!important) arttı mı
    npx prettier --write "src/**/*.{js,css}"         # biçimlendirme (.prettierrc.json)

## Klasörler

| Klasör | İçinde ne var |
| --- | --- |
| `cekirdek/` | Veri (`durum.js` → `S`), veritabanı, oturum, saat, tarih, `sarmala` |
| `hesap/` | Para ve hak kuralları: ders hakkı, dönemler, iade, dondurma, pasif, kira, hak ediş. Ekran çizmez |
| `ogrenci/ sinif/ odeme/ ozel-ders/ yoklama/ takvim/ rapor/ parametre/ yonetim/ onay/ bildirim/ sube/ ana-sayfa/` | Her iş konusunun ekranları ve işlemleri |
| `portal/ egitmen-paneli/ asistan-paneli/ giris/ kayit-formu/` | Öğrenci, eğitmen, asistan ve giriş ekranları |
| `ortak/` | Pencere, bildirim kutusu, gezinme, telefon, WhatsApp gibi ortak parçalar |
| `ekran/` | Yalnız görünüm ve hareket (alt menü, geçişler, yazı sığdırma) |
| `dil/` | Çeviri sözlükleri ve dil değişimi |
| `uygulama/` | Açılış, menü, veri akışı, çift kayıt kilidi |
| `test/` | Yalnız test sayfasına giren araçlar. Canlı derlemeye ALINMAZ |
| `html/ stil/ acilis/ ortam/` | Sayfa parçaları, stiller, ilk boyamadan önce çalışan küçük betikler, canlı/test ayarı |

## Kurallar

1. Bir modül başkasının işlevini `import` ile alır. Başka modülün değişkeni yalnız sahibinin `ata_X()` işleviyle değiştirilir.
2. `onclick="…"` içinden çağrılan ad `export` edilir; derleme onu sayfaya kendisi açar. `export` edilmeyen her şey modüle özeldir.
3. Yeni davranış önce işlevin KENDİ içine yazılır (başka dosyadaki parçayı çağırarak; örnek: `renderSinifDetay` sonunda `detayHaplari(si)`). İş kuralı (engel, sıfırlama) hiçbir zaman ek olarak yazılmaz. İşlevin sahibi o parçayı tanıyamıyorsa (halka olur) ya da iş bütün ekranlara ortaksa (hareket, kayıt tutma), tek yol `sarmala('ad', asil => function () { … })` (decorator). Ad yanlışsa derleme durur. Konsolda `ekler()` hangi işlevin kaç ek aldığını gösterir.
4. Açılışta çalışacak satırlar modülün `baslat()` işlevindedir; sıra `uygulama.js`'tedir. Bir adım hata verirse kalanı çalışmaya devam eder, hata günlüğüne yazılır.
5. Yalnız düğmeden çağrılan modül `uygulama.js`'in alt listesine eklenir; unutulursa derleme durur.
6. Dosyalar halka halinde bağlanmaz: A, B'yi kullanıyorsa B dolaylı da olsa A'yı kullanmaz (circular dependency). Katman sırası: `cekirdek` → `dil/ceviri` → `hesap` → `ortak` → ekranlar; alttaki üsttekini kullanmaz. `hesap/` ekranlardan bir şey almaz, yalnız ayar verisi (`parametre/gider-verisi`, `sube/sube-verisi`, `sube/sube-siniflari`). `tools/baglilik-denetimi.js` denetler; halka çıkarsa en kısa turu yazar.
   - Ortak parça (durum, metin, kayıt yazma) ayrı dosyaya alınır: ekran `x.js`, okunan durum `durum.js` / `x-verisi.js`, metin `x-metni.js`.
   - Kaydeden ya da süzen modül ekranı adıyla çizdirir: `ekraniCiz('siniflar')`, hepsi için `renderAll()` (`cekirdek/cizim.js`). Ekranın sahibi adını `cizimKur` ile bildirir.
   - Sayfa açılınca / pencere kapanınca / dil değişince yapılacak iş, sahibinin `baslat()` işlevinde `sayfaAcilinca('ad', is)` / `PENCERE_KAPANINCA` / `DIL_DEGISINCE`ye yazılır.
7. Ortak veriyi (`S`, `S_RAW`) herkes okur, yalnız `cekirdek/havuz.js` değiştirir (single writer). Önce veritabanına yazılır, sonra ekrandaki kopya güncellenir: `kayitEkle('odemeler', od)`, `kayitCikar('odemeler', o => o.id === id)`, `kayitYenile('siniflar', id, { kayitlar })`, elde tutulan kayıtta `alanYaz(og, { durum: 'pasif' })`. "Şöyle olsaydı" hesabı: `listeDene('odemeler', geciciListe, () => hesaplaKayit(…))`; veri her koşulda geri döner. `hesap/` yalnız deneme yapabilir. `tools/havuz-denetimi.js` denetler.
8. Stilde `!important` ile zorlama eklenmez (CSS override). Aynı öğeyi yazan kural bulunur ve o düzeltilir. Sayı artarsa `node tools/stil-denetimi.js` kırılır; azalınca `TAVAN` düşürülür. Zorlamanın gerçekten gerektiği yerler: öğenin kendi `style=` değerini ezmek, hareketi (animation) durdurmak.
8. Stil sırası önemlidir: `1-temel` → `2-ekran` → `3-standart` (`stil/index.css`).
9. Bir dosya 500 satırı geçmez (çeviri sözlükleri hariç); geçecekse konusuna göre bölünür.
10. Yeni işlevin girişlerinin türü üstüne yazılır (`/** @param {Sinif} si @param {string} ogId */`); yeni veritabanı alanı `tipler.d.ts`e eklenir.
