# Can & Irina Studio – Proje Kuralları

Bu depo, Can & Irina Studio (bachata dans okulu) yönetim uygulamasıdır. Proje sahibi Fatih ile Türkçe konuş.

## Mimari
- Tek dosyalık HTML/JS/CSS uygulama, GitHub Pages: fatihsametcakir.github.io/Canirastudio/
- `index.html` = CANLI uygulama (Firebase projesi `canirinastudio`)
- `test.html` = TEST uygulaması (Firebase projesi `caniratest`)
- `kayit.html` = öğrenci kayıt/onay formu, `yarisma.html` = Jack & Jill yarışma
- Firestore REST API kullanılır, Firebase SDK yok (iOS Safari'de SDK sorun çıkardığı için)
- Admin girişi Firebase Auth (e-posta/şifre). Öğrenci portalı ve eğitmen paneli, Cloud Function `portal` (europe-west1, `functions/`) üzerinden telefon + şifre ile girer
- Sahip hesabı: fatihsametcakir@gmail.com (kullanıcıları ve yetkileri yönetir)

## Yayına alma
- Değişiklikleri doğrudan commit/push et; Fatih'ten dosya yüklemesini isteme
- `functions/**` veya `firestore.rules` değişince `.github/workflows/firebase-deploy.yml` otomatik deploy eder. Fatih'ten asla deploy etmesini isteme
- `backup.yml`: günlük Firestore yedeği, AES-256 şifreli (secret `BACKUP_PASSPHRASE`). Eski şifresiz yedekler (`backups/`, 3–21 Kasım) bilerek tutuluyor, silme
- Yeni Firestore koleksiyonu eklenirse yedeklemeye dahil et
- `index.html`'de kira/gelir/dönem/eğitmen payı hesabına dokunan her değişiklikten sonra `functions/hesap.js` yeniden üretilir (`cd tools && npm i --no-save acorn acorn-walk && node hesap-uret.js`). Eğitmen paneli bu dosyayla hesaplar; üretilmezse panel yöneticiden farklı pay gösterir. Hesap yeni bir `S.*` koleksiyonu okuyorsa `hesap-uret.js` ve `functions/index.js` (`gelirBul`) de o veriyi geçirmeli

## Sıralama: önce test, sonra canlı
- Ödeme/hak ediş kuralı değişiklikleri önce SADECE `test.html`'e yapılır. Fatih test edip onaylamadan `index.html`'e taşınmaz
- Görsel/tasarım değişikliklerinde: doğrudan test.html'e yap, Fatih'e ekran görüntüsü GÖNDERME (Fatih testte kendisi bakar; boşuna zaman/token harcanmaz). Ekran görüntüsü kontrolünü kendin yap, sorunları kendin düzelt → Fatih test'te kontrol eder → onaylayınca canlı

## Arayüz standartları
- Her yeni ekran ve pop-up gerçek UI/UX özeniyle tasarlanır: net hiyerarşi, cilalı görünüm
- Renkler mat ve sakin olur. Pastel, neon, "cıvıl cıvıl" renk kullanılmaz
- Kart, buton ve pop-up'lar tüm sekmelerde tek ve tutarlı bir standarttadır
- Tüm bildirimler (toast) tek standarttadır: ekranın alt ortasında, alt menünün üstünde, mümkünse tek satır. Yeni bildirim `showToast`/`geriAlBildirimi` ile çıkar; kendi konumlu bildirim kutusu yazılmaz
- Kusursuza yakın, kullanıcı dostu arayüz: hiçbir öğe başka bir öğenin üstüne binmez, hiçbir şey kutusundan/ekrandan taşmaz, hiçbir yazı ekranın dışında ya da alt menünün arkasında kalmaz. Her ekran bitirilmeden önce 390px genişlikte, koyu ve açık temada, sayfanın EN ALTINA kaydırılmış halde ekran görüntüsüyle kontrol edilir (alt menü ve + / ekle düğmesiyle çakışma dahil). Yeni ekranlarda bu kontrol Fatih'e bırakılmaz
- Genişletme okları (›, ⌄) her yerde aynıdır: 28px yuvarlak çerçeve, rengi kartın sol rengine uyar (`--ok-boy`). Çerçevesiz ya da farklı boyutta ok yapılmaz
- Dikey boşluk (kartlar arası, buton/satır arası) her yerde 4px: `var(--bosluk)`. Hamburger menü bölümleri ve alt ekranlar dahil. Yatay boşluklar olduğu gibi kalır
- Onay pencereleri ("Emin misiniz?") ekranın ORTASINDA açılır. Diğer tüm pop-up/sheet ekranları ÜSTTE açılır
- Her renk değişikliği hem koyu hem açık temada yapılır ve kontrol edilir. `:root[data-acik="1"]` override'ları renkli sol kenarlıkları altın rengine çevirebilir
- Kart arka planı ve kenarlığı, kartın solundaki renge uyar
- Ay adları asla kısaltılmaz (Aralık, Ocak; Ara, Oca değil)
- "Kart yüksekliği" = yukarıdan aşağı yükseklik
- Açılış (splash) ekranının süresi ve animasyonu kısaltılmaz. Yalnızca takılma/akıcılık iyileştirilebilir. Görsel yenilemede mevcut tüm öğeler korunur
- Fatih Samsung Galaxy S26 Ultra'da test eder; önce mobil düşün
- Menü: yönetim öğeleri hamburger → "Yönetim" altında. Veri kontrolü/rapor istekleri hamburger → "Veri Yönetimi" → Veri Kontrolü ekranına yeni bölüm olarak eklenir. Şube seçici hamburger menüde stüdyo adının altında, tam genişlikte
- Öğrenci portalı ve eğitmen paneli TR/EN/RU destekler; yeni metinlerin üç dili de eklenir
- Dil değişince (EN/RU) tasarım bozulmaz: Türkçe tasarımdaki kutu/buton/hap/sekme boyutları referanstır, Türkçe'de her şey sığar. Çevrilmiş metin sığmıyorsa, kutudan taşıyorsa ya da ikinci satıra düşüyorsa kutuyu büyütme ya da tasarımı değiştirme; yazının puntosunu küçült. Hiçbir şey çerçeveyi aşmaz, etiketler tek satırda kalır. Genel kural otomatik uygulanır (`index.html` sonundaki "Dil değişince kutuya sığdırma" betiği, yalnızca TR dışında çalışır); yeni bir öğe kısa etiket/buton/hap değilse (çok satırlı kart gibi) elle kontrol edilir. Alt menü gibi dar yerlerde EN/RU için kısa ayrı etiket kullanılır (`nav_ozel_k`, `nav_gelirgider_k`). Çeviri eklerken sabit Türkçe metinler `TX_EKSTRA`'ya [TR, EN, RU] olarak girer

## Ödeme ve hak ediş kuralları
### Kırmızı çizgi
Hesaplama kuralı değişiklikleri mevcut öğrencilerin şu anki ders haklarını ASLA değiştirmez. Yeni kurallar yalnızca yeni girilen ödemelere uygulanır.

### Grup dersleri
- Paket = 4 ders = 1 dönem (4 hafta). Dönemler öğrenci bazlıdır ve ödeme sırasına göre zincirlenir; boşluk numaralamayı kaydırmaz
- Ders hakkı sınıf takvim günlerine göre düşer, yoklamaya göre değil. Haber vermeden/dondurmadan kaçırılan ders yanar
- Geç ödeme (1–2 hafta) paketi kaydırmaz: önceki paketin bitişinden devam eder, kalan = 4 − geçen ders. Ödeme bekleyen öğrenci −1/−2/−3 olarak gösterilir
- Yaklaşık bir ay gelmeyen öğrenci pasif yapılır; dönüşte yeni ödeme zinciri yeniden başlatır
- Tatil sistemi paket sürelerini uzatır
- Hafta iptalinde eklenen "+1 hak" gerçek (ücretli) haktır
- Asistan bayraklı kişiler ücret ödemez, hiçbir sınıfta olmaz, aktif sayılara girmez, yalnızca özel ders alır

### Hediye dersler
- Referans: yeni öğrenci getiren 4 ücretsiz ders (bir dönem) alır; 2 referans = 8
- Tam dönem hediye: ödeme ekranında "Hediye dönem" (tutar 0). 1–3 ders hediyeler manuel hak
- Tüketim sırası: ücretli paket → hediye dönem → 1–3 hediye ders → yeniden ödeme. Dönem kartı tarihleri bu kaymayı yansıtır

### Sınıf değişikliği ve iade
- Sınıf değişikliğinde ödeme derse göre bölünür (4 derslik paket, 2 kaldı → 2 ders eski eğitmene, 2 yeni sınıfa)
- İade = ödeme ÷ o dönemdeki ders sayısı × kalan ders. İade eğitmen hak edişinden de düşülür
- Sonradan değişen eğitmen tutarları (iade, geç ödeme, sınıf değişikliği) bir sonraki dönem ödemesinde eklenir/düşülür

### Özel dersler
- Taksitli ödenebilir; paket ilk taksitle başlar, kalan görünür kalır
- Başlamış veya bitmiş paket silinemez; yalnızca hiç başlamamış paket silinir
- Vaktinden önce iptal edilmeyen ders paketten hemen düşer
- Öğrenci kartında sıra: başlamış-bitmemiş → hiç başlamamış → bitmiş
- Dışarıda kiralanan stüdyolarda verilir (şubeden bağımsız "Stüdyolar" listesi). Bu kirayı baş eğitmen öder, eğitmenler arasında bölünmez
- Her eğitmenin özel ders pay yüzdesi var; baş eğitmenler her zaman %100

### Eğitmen hak edişi, kira ve gider
- Baş eğitmen/sahip: aylık gelir = o ay fiilen alınan nakit. Ders bazlı hak ediş yalnızca ikincil bilgi
- Asistan eğitmen: sınıf açılış tarihinden itibaren 4 haftalık dönem bazında, 5. haftadan itibaren ödenir. Pay % brüt dönem gelirinden alınır, stüdyo ve pratik kirası düşüldükten sonra kalanla sınırlıdır
- Dönem kirası = aylık kira × 12 ÷ 13
- Pratik: haftalık, cumartesi; kira aylık ödenir ama seans başına sayılır (dönem başına 4)
- Ödenmemiş asistan ödemeleri için TÜM geçmiş dönemlerde uyarı; gecikme gün olarak gösterilir
- Kiralar takvim ayı bazında; gelir-gider raporları takvim ayına göre. Gelecek aylarda kiralar negatif gösterilir
- "Ek Giderler" (Parametreler) baş eğitmenin netinden düşer, sınıflara bölünmez
- Yeni sınıfta açılış tarihi ve dönem başlangıcı zorunlu

### Her ödeme değişikliğinde rakamlarla doğrula
Zamanında ödeme, geç ödeme, yanan ders, hediye dönem + 1–3 hediye ders, dönem ortası sınıf değişikliği, dönem ortası iade, özel ders taksiti, asistan payı (kira tavanı ve 12/13), mevcut öğrencilerin haklarının değişmediği.

## Kritik işlemler: onay, geçmiş, bildirim
- Onay gerekenler: ödeme düzenleme/silme; sınıf düzenleme/birleştirme/kapatma; öğrenci taşıma/pasifleştirme/sınıftan çıkarma; eğitmen komisyon %, adı, telefonu; kira/gider ayarları; özel ders paket/ödeme düzenlemeleri; şube/stüdyo ekleme-düzenleme
- Onayı başka bir yönetici verir; kimse kendi isteğini onaylayamaz. Onaylar zilin içindeki sekmede
- "Onay Ayarları" (Yönetim, yalnızca sahip) her işlem türü için onayı açar/kapatır. Kapalıysa onayla ilgili hiçbir şey gösterilmez
- Eğitmen/öğrenci/sınıf silme yalnızca sahibe açık, onaysız. Özel ders takviminden ders silme onaysız, sadece geçmişe yazılır
- Her şey geçmişe yazılır. Ödeme ekle/düzenle/sil/iade öğrenci geçmişinde görünür
- Zil bildirimleri (yeni ödeme, yeni öğrenci, pasifleştirme, dondurma) işlemi yapan dışındaki tüm yöneticilere gider; okundu durumu kullanıcı bazlı
- Güvenlik notu: Firestore kuralları şu an her admin'e tam erişim veriyor; menü gizleme yalnızca arayüz düzeyinde. Bir özelliği "güvenli" diye sunma

## Yeni özellik kontrol listesi
1. Şube kapsamı: video, kira, gelir-gider ayarları şube bazlı. Eğitmenler ortak. Öğrenciler ortak veritabanında ama başka şubede görünmez. WhatsApp şablonları ortak. Jack & Jill birden fazla şubeyi kapsayabilir
2. Eğitmen paneli: yalnızca kendi sınıf/öğrencileri ve kendi payı; ödemeler/gelir-gider yok; özel derste sadece mevcut pakete ders planlar
3. Öğrenci portalı etkileniyor mu?
4. Kullanıcı yetkileri, onay, geçmiş, bildirim
5. TR/EN/RU metinleri
6. Yeni öğrencide telefon zorunlu; bir numara yalnızca bir öğrenciye ait

## Hata ayıklama: önce bunları kontrol et
- Firestore REST sorguları 100 belgede kesilir (pageToken sayfalaması)
- UTC yüzünden tarih kayması; yerel tarih kullan
- `GUN_MAP` büyük/küçük harf duyarlılığı (cuma–pazar sınıfları sessizce çalışmamıştı)
- Ödeme modalındaki `onchange` daha önce geriledi
- `hesaplaKayit`: aynı aya düşen mükerrer ödemeler

## Çeviri
- **Kalıcı kural (Fatih, 8 Aralık): yeni eklenen HER ŞEYİN çevirisi, işin ilk adımı olarak yapılır.** Yeni alan, düğme, buton, sayfa, başlık, pencere, uyarı/toast, rozet, etiket, menü öğesi: EN ve RU çevirisi aynı işte, aynı commit'te eklenir (`t()`/`L3`/`TX_EKSTRA`), sonradan düzeltmeye bırakılmaz. Çeviri, "Arayüz standartları"ndaki dil kurallarına uyar (Türkçe ölçü referans, taşarsa yazı küçülür, tek satır)
- Fatih'in elle girdiği veri de aynı kuraldadır (örn. yeni ek gider adı, sınıf/video/şablon adı gibi kullanıcı metinleri): uygulamada görünen yerleri için sözlüğe (`TX_GIDER_SOZ` vb.) eklenir. Sözlükte olmayan ad olduğu gibi görünür; bu yüzden Fatih yeni bir ad girdiğini söylediğinde ya da ekran görüntüsünde fark edildiğinde sözlüğe hemen eklenir. Kelime sözlüğü genişletilirken yaygın kelimeler (Kira, Maaş, Fatura, Elektrik, Su, İnternet, Vergi, Sigorta, Bakım, Malzeme vb.) önceden de eklenir
- Her UI değişikliğinden sonra `tools/ceviri-tara.js` ile EN/RU taraması yapılır; Türkçe kalan metin 0 olmadan iş bitmiş sayılmaz
- Türkçe esastır. EN/RU çeviriler içe aktarılabilir JSON olarak verilir. Ücretli çeviri API'si yok
- kayit.html'deki kurallar ve foto/video onay metni avukattan geldi; anlamı değiştirilmez

## Devam eden işler
Bu bölüm, Claude sohbeti ile Claude Code arasındaki ortak not defteridir. Bir iş başlayınca, test aşamasına geçince, canlıya alınınca ya da ertelenince bu bölümü güncelle ve aynı commit'e dahil et. Commit mesajlarını Türkçe ve ne yapıldığını anlatacak şekilde yaz.

### Test'te, canlıya geçmedi (Fatih'in onayı bekleniyor)
- Ana Sayfa "Pasife Alma Önerisi" kartı (`tools/test-yamalari/22-pasif-onerisi-karti.py`, yalnızca test, yalnızca gösterim): Ana Sayfa'nın en altında, varsayılan kapalı akordeon (standart yuvarlak ok, `togglePasifOneri`); açık sınıfta paket kaydı olan, dondurulmamış AKTİF öğrencilerden gecikmesi 2 ya da daha fazla ders (hak ≤0 ve borç ≥2, `hesaplaKayit`) olanları sınıf adı, −N rozeti, WhatsApp ve "Pasife Al" (mevcut `toggleOgrenciDurum` akışı: iade/onay/geçmiş aynen) ile listeler; en çok gecikmeli üstte. Hiçbir kaydı otomatik değiştirmez. TR/EN/RU `L3`; koyu/açık tema 390px kontrol edildi
- Test tarihi aracı (`tools/test-yamalari/18-test-tarih-ileri.py`): hamburger menüde "🧪 Test tarihi": tarih seç ya da +1/+7 gün, "Gerçek tarih" sıfırlar; `simdikiZaman()` seçili günü döndürür, TEST ORTAMI rozetinde tarih görünür. Canlıya ASLA alınmaz
- Test önizleme düğmeleri (`tools/test-yamalari/09-test-onizleme.py`): hamburger menüde "🧪 Öğrenci portalı" / "🧪 Eğitmen paneli"; test'te sunucu olmadığından portal ve eğitmen paneli test verisiyle açılır (eğitmen: ilk aktif eğitmen; Gelir sekmesi boş). Canlıya ASLA alınmaz

### Canlıya alındı (son)
- Öğrenciler listesi satırında Aktif/Pasif düğmesinin soluna Dondur / Çöz simge düğmesi (canlıya doğrudan alındı, yalnızca arayüz): mavi 🥶 (tüm açık kayıtlar donukken yeşil ▶); yalnızca aktif öğrencide ve açık sınıf kaydı varsa görünür; Öğrenci Detayı'ndaki `ogDetayDondur(ogId)` akışını kullanır (tek sınıfta doğrudan onay, birden çok sınıfta "Hangi sınıf?" seçici, kalan ders gösterimi). Uzun isim "…" ile kısalır, taşma yok; koyu/açık tema 390px kontrol edildi. TR/EN/RU `L3` (tooltip)
- Veri Kontrolü yeni bölüm "Pasif öğrenci: kalan hak ya da gecikmeli" (canlıya doğrudan alındı, yalnızca gösterim): pasif öğrencilerin açık sınıflardaki paket kayıtlarında pasife alındığı andaki ders hakkı (+N) ya da gecikme (−N) ve pasife alındığı tarih listelenir; aktife alınınca bu değerden devam eder. yalnızca 3 aydan fazla süre önce pasife alınanlar listelenir (pasife alınma tarihi bilinmiyorsa da listelenir). Hesap geçici olarak "yarın aktife alınmış" varsayımıyla yapılır (geçici olay ve durum hesaptan sonra geri alınır, hiçbir kayda dokunulmaz; `veriKontrolHesapla` → `pasifHak`, `bugunTarihDe`). TR/EN/RU (`TX_EKSTRA`, `L3`)
- Fatih'in onayıyla canlıya alındı (yama dosyaları silindi; `functions/hesap.js` yeniden üretildi, eğitmen paneli testleri geçti):
- Pasife alınan öğrencinin hakkı pasif süresince DONAR (ÖDEME/HAK KURALI): pasife alma ile aktife alma günü arasındaki ders günleri ne hak düşer ne gecikme (−N) sayılır; −1 ile pasife alınan öğrenci aktife alınınca −1'den devam eder, sonra ödeme alınınca paket önceki paketin bitişinden sürer (4 ders, 1 geçen → 3 kalır); pasifken geçen günler 28 gün boşluk kuralına sayılmaz. Paket ortasında pasife alınanın kalan dersleri de donar. Aralık = öğrenci geçmişindeki 'pasif'→'aktif' olayları (`ogrenciPasifAraliklari`); `hesaplaKayit`, ders tarihleri (hakediş) ve `zincirDonemBasi` kullanır. KIRMIZI ÇİZGİ: yalnızca `PASIF_KURAL_TARIHI` (2026-12-10) ve sonrasında aktife alınan ya da hâlâ pasif olanlara; daha önce aktife alınmış öğrencilerin şu anki hakları değişmez. Not: şu an pasif olan eski öğrenciler de yeni donma kuralına girer. Henüz yapılmadı: `guncelDonemOdemesiBul` pasif aralığını bilmez
- Ödeme Ekle dönem kartları güncel tarihle: yeni ödemede tarih alanı boşsa bugün esas alınır; önceki dönem bittikten sonra girilen ödemede kartlar güncel tarihle başlar. Yalnızca gösterim
- Öğrenci Detayı işlem düğmeleri: üst kartın altında "Pasife Al" / "Aktife Al" (mevcut iade/uyarı/onay akışı aynen) ve tek mavi "🥶 Dondur" (tüm açık kayıtlar donukken yeşil "▶ Çöz"). Tek sınıfta doğrudan onay penceresi; birden çok sınıfta üstte "Hangi sınıf?" sheet'i (`#m-dondur-sec`), satırda sınıf adı + kalan ders (`ogDetayHak`: "4 ders kaldı" / "Ödeme bekliyor (−N)"); onay metni sınıf adı + kalan ders + işlem. `toggleDondur` ve geçmişe yazma aynen; işlem bitince detay yenilenir. TR/EN/RU `L3`
- Yeni sınıfta hiç ödemesi olmayan öğrenci Ana Sayfa'da Paket Yenileme'de değil Bekleyen Ödeme'de "İlk ödeme bekleniyor" olarak görünür (`getYaklasanlar` o sınıfta hiç ödemesi olmayan kaydı almaz; Paket Yenileme sayaçları ve Ödemeler sınıf rozetleri buna göre). "Tek Ders" kayıtları eskisi gibi hiçbir bekleyen listede çıkmaz. Hesap değişmedi
- Öğrenci Detayı (öğrenciler listesinden açılan): üst kartta telefonun altında "Kayıt tarihi: 3 Aralık 2026" (Firestore oluşturma zamanı `_ct`; `_ct` yoksa satır çıkmaz; ay adı tam, TR/EN/RU `L3` + `TX_EKSTRA`; tek satıra sığar). Yalnızca gösterim. Fatih doğrudan canlıya alınmasını istedi. Altına durum satırı: pasifteyse "Pasife alındı: tarih" (`pasifTarih`, yoksa geçmişteki son 'pasif' olayı), dondurulmuşsa (`ogDonukMu`) "Donduruldu: tarih" (dondurulmuş sınıflardaki son 'dondur' olayı); tarih bulunamazsa satır çıkmaz; TR/EN/RU `L3`
- Düzeltme: Öğrenciler → "Son Eklenen" / "İlk Eklenen" sıralaması gerçek ekleme sırasına bakmıyordu: liste Firestore'dan belge numarasına (rastgele) göre geliyordu ve öğrenci kaydında oluşturma tarihi alanı yok. Artık `docToObj` öğrenci belgesinin Firestore `createTime` değerini `_ct` olarak taşır (yalnızca `ogrenciler`, `objToFields` `_ct`'yi veritabanına yazmaz); yeni eklenen öğrenci yerelde `_ct:Date.now()` alır; Son Eklenen = `_ct` azalan, İlk Eklenen = artan (düz liste). Gruplu görünümde bu sıralama yok (grup içi sıra aynı). Hesap değişmedi
- Fatih'in onayıyla canlıya alındı (yama dosyaları silindi, hepsi yalnızca gösterim/metin, hesap değişmedi):
- Onay penceresi tarih alanı: Sınıfı Kapat → kapanış tarihi alanı beyaz/stilsizdi; `.field` standardına alındı (koyu/açık tema), etiket tek satıra sığar. Yalnızca görünüm
- Yeni sınıf formu eksik alan mesajı: açılış/dönem özel metni kaldırıldı, genel "Zorunlu alanları doldurun" (TR/EN/RU zaten var). Yalnızca gösterim
- Eğitmen uyarı çerçevesi: Gelir/Gider → Sınıf Detayları kartındaki "Ödenmemiş eğitmen ücreti var / En eski ödeme N gün gecikmiş" uyarısı mat kırmızı ince çerçeveli kutuda, metin tek satır. Yalnızca gösterim
- Paket Yenileme günlere göre: Ana Sayfa → Paket Yenileme → Süreye Göre grupları (Paketi Bitti / Son Ders Kaldı) içinde öğrenciler sınıf gününe göre Pazartesi→Pazar, aynı günde saate sonra ada göre sıralanır; yalnızca listede bulunan günler için küçük gün başlığı (tüm günler konmaz), günü olmayan sınıf en sonda "Gün belirtilmemiş". Sınıfa Göre görünümünde de sınıf kartları güne göre (Pazartesi→Pazar, sonra saat, sonra ad; günü olmayan en sonda) sıralanır. Yalnızca gösterim
- Özel Ders · Eksik Ödemeler kartı aç/kapa: varsayılan kapalı, minimal özet: büyük toplam eksik + sağda "%N tahsil edildi", altında tek ince tahsilat çizgisi, sonra eksiği olan TÜM öğrencilerin adı ve tutarı sade satırlarda (öğrenci bazlı toplam, büyükten küçüğe); başlıktaki standart yuvarlak ok ya da özete dokunmak açar (`toggleOzelEksik`, durum `OZEL_EKSIK_ACIK`), açılınca eski kartlar (Ödeme/WhatsApp). TR/EN/RU `L3`; koyu/açık tema ve RU'da 390px kontrol edildi. Yalnızca gösterim
- Ödemeler sınıf başlığı: yeşil "N öğrenci" boncuğu kaldırıldı; durum boncukları (paketi bitti / son ders kaldı / kapalı / hepsi ödedi) kalır
- Grup dersi ödeme formu tutarı (canlıya alındı, sonra Fatih'in isteğiyle daraltıldı): sınıf/öğrenci seçili açılışta (Ödemeler sınıf kartı, Ana Sayfa, kayıt işlemleri) sınıfın aylık paket ücreti eskisi gibi otomatik gelir; SIFIRDAN açılan ödeme ekranında (`openOdemeModal()` argümansız, `OD_BOS`) tutar boş, solukta "Tutar giriniz" (TR/EN/RU `TX_EKSTRA`) ve sınıf seçince de otomatik dolmaz; düzenlemede mevcut tutar kalır (`openOdemeModal`/`odSinifChange`/`odHediyeDegisti` sarmalayıcıları, index.html sonunda). Özel ders ödeme formu değişmedi. Yalnızca ön doldurma, hesap değişmedi
- Ek Gelirler (canlıya alındı, yama dosyası silindi): Hamburger → Yönetim → Parametreler'de Ek Giderler'in altında kart; tek seferlik gelir, ad + tarih + tutar (>0) ZORUNLU, açıklama isteğe bağlı. Girildiği tarihin ayının gelirine eklenir: `ayHesapla` → `toplamGelir`/`net` (`ekGelirAyToplami`, `ekGelir`/`ekGelirToplam`), Ana Sayfa, Gider Raporu (Gelir kartında kalem satırları), Aylık Gelir (ay listesi, ödeme adedi, ayrıntı). Veri `ayarlar/giderAyarlari(_şube).ekGelirler=[{id,ad,tutar,tarih,aciklama}]`, kira/gider ayarlarıyla aynı onay akışı (`giderAyarlariniKaydet` 9. parametre, `GA_ETIKET`), çift basma kilidi + `ayarKontrol`. TR/EN/RU (`TX_EKSTRA`, `L3`, `TX_GIDER_SOZ`). `functions/hesap.js` yeniden üretildi, değişmedi (eğitmen paneli ek gelirden etkilenmez, baş eğitmen kârına yazılmaz). Gelir Trendi çubukları (grup+özel) ek geliri göstermez, yalnızca net çizgisine yansır
- Gider Raporu satır aralıkları (canlıya alındı, yama dosyası silindi): satır dikey dolgusu 9px → 5px, ayırıcı çizgi yazı renginden türetilir (`color-mix(var(--text) 26%)`, iki temada uyumlu), toplam satırı üst çizgisi 1.5px; yalnızca `#pg-gider-rapor`
- Gider Raporu → Net Kâr kartı: açıklama "(Toplam Gelir − Toplam Gider)" parantez içinde ve tek satır (`tek-satir-sigdir`, sığmazsa puntosu küçülür); TR/EN/RU `L3`
- Özet kartı rakamları (Gelir/Gider → Bu Ay Gelir / Net, Ana Sayfa sayaçları): büyük eksi rakamda ₺ simgesi alt satıra düşüyordu. `.stat-val` artık tek satır, kartın iç genişliğine sığana kadar puntosu küçülür (index.html sonundaki betik); `.stats-row` sütunları `minmax(0,1fr)` olup kart rakam yüzünden genişlemez. Kısa rakamda punto Türkçe/varsayılan ölçüye döner
- İadesiz pasife alma uyarısı (canlıya alındı, yama dosyası silindi): Pasife Al → iade penceresinde "İade yapmadan pasife al"a basılınca ortada "Öğrencinin ders hakları var. Dondurma ile devam etmek isterseniz ilgili seçeneği seçiniz." penceresi (`#m-pasif-uyari`) açılır; Vazgeç (iade penceresine döner) / Dondur (öğrencinin ders hakkı olan paket kayıtlarını dondurur, pasife almaz, geçmişe 'dondur' yazılır; `pasifUyariDondur`) / İadesiz pasife al. TR/EN/RU `L3`. Doğrudan basit onayla pasife alma (iade yok) yolunda henüz uyarı yok
- Kayıt işlemleri penceresinde (Dondur / Hak düzeltme / Öğrenciyi Pasife Al-Aktife Al) öğrencinin durumu değişince alttaki buton eski haliyle kalıyordu. Artık Aktife Al ve Pasife Al işlemi bitince açık pencere güncel haliyle yeniden çizilir (`kayitIslemAcikysaYenile`)
- Paket yenileme artık iki durum (yalnızca gösterim, hesap değişmedi): "N paketi bitti" (kırmızı, ders hakkı ≤0) ve "N son ders kaldı" (sarımsı, ders hakkı =1). Süre bazlı "bu hafta/yaklaşıyor/süresi doldu" ve 2+ dersi kalanlar listeden çıkarıldı. Ana Sayfa (sınıf rozetleri, Süreye Göre grupları, öğrenci kartları), Ana Sayfa Paket Yenileme sayacı ve Ödemeler sınıf başlığı/öğrenci satırı aynı kaynağı kullanır (`getYaklasanlar` hak≤1 filtresi, `yenSay`, `yenHak`). TR/EN/RU: `paket_bitti*`, `son_ders_*`
- Öğrenci portalında da isim solundaki yuvarlak baş harf rozetleri kaldırıldı (Bilgilerim üst kartı ve demo öğrenci listesi). Yönetici paneli, eğitmen paneli ve öğrenci portalı artık rozetsiz
- Eğitmen panelinde öğrenci isimlerinin solundaki yuvarlak baş harf rozetleri kaldırıldı (`egAvatar` boş döner; sınıf/öğrenci listeleri ve yoklama satırları). Yönetici paneliyle aynı
- Öğrenci işlem penceresindeki hak satırı ("3 ders kaldı (0 paket + 3 manuel = toplam 3)") RU'da kutudan taşıyordu: `.hak-sigdir` sınıfı, içindeki yazılar sığana kadar birlikte küçülür (tek satır, en çok %55'e kadar). Benzer iki farklı punto içeren tek satırlık başlıklar bu sınıfı kullanabilir
- Öğrenci Detayı ve Son Ödemeler pencerelerinde kaydırma çubuğu kartların/sekmelerin sağ çerçevesini örtüyordu: içerik kutularına 8px sağ iç boşluk (`#m-og-detay-content`, `#son-odemeler-liste`). Yeni kaydırılan pencere içeriği de aynı boşluğu almalı
- Hamburger menüde dil değişince İngilizce kalan başlıklar (Student Messages, Approval Settings, Delete Student/Class): menü kurulurken metin zaten çevrilmiş halde okunup yeniden yazıldığı için aslı kayboluyordu. `txMetin` artık aslı bilinmeyen İngilizce/Rusça metni ters sözlükle (`TX.rev`) Türkçe aslına bağlar. Hızlı düğmeler (Kayıt Formu vb.) sığmazsa puntosu küçülür (`__drawerSigdir`); RU 'Kayıt Formu' = Регистрация. Aylık Gelir alt hapları: `odemeSatirSigdir` satır yüksekliği oransız (1.3) değerini px sanıp ezmesi düzeltildi (hap yüksekliği 20px sabit). Kontrol: EN/RU'da Türkçe kadar İngilizce metnin Rusça'da kalması da eksik sayılır
- Parametreler çeviri eksikleri: Cumartesi pratik kirası kayıtlarındaki "3 saat × …" ve "bölünür" etiketi (3 kayıt yeri `L3`), ek gider/kira ayarı başlık, uyarı, toast ve onay metinleri, Kira/Gider ayarları etiketleri `TX_EKSTRA`'ya EN/RU eklendi. Ders: ekran taraması yalnızca tohumlanan veriyle çalışır; kira/pratik gibi kayıtlı satırlar kodda taranmalı (kaynak kodda `[ğüşıöçİ]` içeren sabit metinler `TX_EKSTRA`'da var mı kontrolü)
- Yönetici panelinde hamburger bölümleri, Ders Videoları, Parametreler → Ek Giderler, Öğrenci Mesajları, Veri Kontrolü, Onay Ayarları, Yedek, Tema → Yazı boyutu çevirileri tamamlandı (`TX_EKSTRA`; yedek durumu cümleleri `L3`). Ek gider adları (kullanıcı verisi) için kelime sözlüğü `TX_GIDER_SOZ`/`txGiderAd` (Ev Kirası, Reklam Gideri, Kredi Ödemesi, Sidar'ın Ödemesi, Maaş, Fatura…; sözlükte olmayan ad olduğu gibi kalır, gerekirse `TX_GIDER_SOZ`'a eklenir). Tarayıcı (`tools/ceviri-tara.js`) artık hamburger bölümlerini açıp içindeki her düğmeye basar, Ek Giderler/Videolar/Öğrenci Mesajları'nı dolu veriyle gezer ve görünen TÜM metni kaydeder; Türkçe harf içermeyen eksikler için İngilizce sözlükle (hunspell en_US) kelime kontrolü yapılır. EN/RU'da Türkçe kalan metin 0
- Düzen: Onay Ayarları satırları sıkışıp düğmeleri iç içe geçiriyordu; liste artık kaydırılır, düğme sabit 80px. Aylık Gelir/Gider hap kutularında (Brüt/Net) rakam çerçeveden taşıyordu: iki parçalı hap artık `tek-satir-sigdir` ile sığar (`odemeSatirSigdir` gözlemcileri `pg-aylik-gelir`, `pg-gider-rapor`, `pg-sinif-detaylari`'ni de izler); genel sığdırıcı iki parçalı (iç içe span) hapları da tanır (`oz`, `icTasar` doğal genişlik toplamı). Türkçe ölçü kilidi: içerik yeniden çizilince (eski kutular DOM'dan düşünce) yeniden uygulanır (`kopuk`); aynı EN metin iki Türkçe metne denk geliyorsa (Hepsi/Tümü) kısa olanın genişliği esas alınır. Öğrenci portalı ve eğitmen paneli: bütün sekmeler TR→RU→EN→TR döngüsünde ölçüldü (taşma yok, boyutlar Türkçe ile aynı), çeviri taramasında Türkçe kalan 0 (eğitmen panelinde özel ders paket/seans verisi dolu önizlendi)
- Fatih'in isteğiyle test'te kalan her şey canlıya alındı (yalnızca 09 test önizleme yaması test'te kalır, ASLA canlıya gitmez): Türkçe ölçü kilidi (`trKilit`, yama dosyası index.html'e uygulanıp silindi; EN/RU'da buton/hap/sekme/satır Türkçe ölçüsüne kilitlenir, yazı küçülür), Ana Sayfa özel ders eksik ödeme satırı Türkçe'de de tek satır (`tek-satir-sigdir`), Öğrenciler durum sekmeleri RU'da taşmaz (`og_seg_pasif`: Неакт., `overflow:hidden`), dönem listesi EN/RU'da "Period 3" (`ogDonemNoG`), çeviri katmanında `{}` kalıbı listeyi yutmaz. DİKKAT: test.html `tools/test-uret.py` ile index.html'den üretilir; test.html'i elle düzenleme, değişiklik index.html'e (ya da yamaya) yazılmalı, yoksa bir sonraki üretimde silinir
- Çeviri sertleştirme: Gider Raporu'ndaki ek gider adları (Ev kirası, Reklam, Sidar maaş, Kredi taksit), sınıf kartı "ders kalan" satırı (`L3`), öğrenci taşıma uyarısı, Son Ödemeler detay notları ve kısa ay adları (`TX_KISA_AY`) EN/RU'ya eklendi. Sığdırıcıya `uzunMu`/`disTasar` eklendi (uzun çok satırlı etiket zorla tek satıra alınmaz, kart kenarına değmez); Özel Dersler eksik ödeme bandı her dilde tek satır. Test yaması 10'a `kutu` kuralı (yalnızca düğme/hap/sekme gibi kutular kilitlenir). `tools/ceviri-tara.js` artık veri dolu pencereleri (Son Ödemeler, ödeme/öğrenci/kayıt-işlem detayı) doğrudan açar ve kartları genişletir; EN/RU'da Türkçe kalan metin 0. Telefonda doğrulanacak
- Çeviri tarayıcısı (`tools/ceviri-tara.js`): Fatih çeviri eksiklerini tek tek söylemek istemiyor. Her UI değişikliğinden sonra EN/RU'da bütün sayfalar, pencereler, düğmeler (2. seviye dahil), öğrenci portalı ve eğitmen paneli gezilir; Türkçe kalan metin 0 olana kadar `TX_EKSTRA`/`t()`/`L3` ile tamamlanır. Çeviri katmanı (`txCevir`) artık çok cümleli ve karışık TR/EN metinleri cümle cümle çevirir. Öğrenciler durum sekmelerinde sayılar etiketle aynı oranda küçülür; kutu yüksekliği Türkçe'deki gibi kalır (`min-height`)
- Koda gömülü `LANG==='en'?…:LANG==='ru'?…:'…'` metinleri `L3(tr,en,ru)` yardımcısına alındı (32 yer; Türkçe ölçü kilidi bunların Türkçesini `TRK_EK` ile bilir). Yazı küçülünce satır yüksekliği Türkçe ölçüsünde sabit kalır (kart boyu değişmez); Paket Yenileme kartlarında alt satırlar tek satıra sığdırılır. Ölçüm: kart 112px, düğmeler 43/64/67/69px TR/EN/RU'da aynı. Kilit (`10-tr-olcu-kilidi.py`) artık 600 karakterlik çok satırlı metinleri de kapsar; hâlâ yalnızca test'te
- Eksik çeviriler kapatıldı (`t()` anahtarları): Sınıf Detayları/Aylık Gelir/Gider Raporu açıklama notları, "Alınan ödeme", zarar uyarısı, "ay devam ediyor", "Kalan N ₺", Tutma Oranı ("N. hafta", "bırakan yok", "N kişi bıraktı"; isim listesi kutuya sarılır). Üst çubuk sayfa başlığı artık "…" ile kesilmez, kullanılabilir genişliğe sığana kadar küçülür (`topbarBaslikSigdir`, metin genişliği Range ile ölçülür). Sahip hesabında kayıtlı ad yoksa üst çubukta e-posta öneki yerine "Fatih Samet Çakır" görünür
- Ana Sayfa Paket Yenileme: sekme satırı (Sınıfa Göre / Süreye Göre) her dilde başlığın altında ayrı satırda (`flex:1 1 100%`); önceden başlık EN/RU'da kısalınca sekmeler yanına çıkıp kartlar yukarı kayıyordu. Sığdırıcı artık yazının kutunun İÇERİĞİNE (iç boşluk hariç) sığmasını da ister (`icTasar`), rozet yazısı kenara değmez
- Sığdırıcı sağlamlaştırma: yazı tipi sonradan yüklenince ölçüler yenilenir (`FG` nesli; telefonda web yazı tipi geç gelir, yedek yazı tipiyle alınan ölçü yanlış kalıyordu). Test'teki Türkçe ölçü kilidi, metni geçici Türkçe'ye çevirip ölçerken hata çıksa bile metni her koşulda geri yazar (`try/finally`); aksi halde alt menüde Türkçe metin kalıp çeviri katmanı onu uzun Rusça haline çeviriyordu ("Частные уроки"). Telefonda doğrulanacak
- Düzeltme: dil değişince Türkçe tasarım bozuluyordu. Sebep: sığdırıcı sıfırlarken `font-size`/`min-width`/`white-space` gibi stilleri silerken uygulamanın kendi satır içi değerlerini de siliyordu (örn. Gelir/Gider uyarı satırı 11.5px → büyük yazı → kart uzadı → sayfa kaydı); ayrıca stil metnini yeniden yazınca `[style*="font-size:11px"]` gibi CSS kuralları eşleşmez olup Türkçe yazı küçülüyordu. Artık ilk satır içi stil metni saklanır ve birebir geri yazılır (`sp`/`geri`). Doğrulama: her sayfa ve pencere için TR → RU → EN → TR döngüsünden sonra Türkçe ölçüler aynı kalmalı. "eksik/left/осталось" rozeti `t('odeme_eksik_kisa')`
- Dil değişince kart/hap boyutu sabit kalsın: punto sığdırıcı yeniden yazıldı (en çok 100 karakterlik metinler, tek satıra sığana kadar %62'ye kadar küçülür; yan yana sekme/hap gruplarında hepsi aynı puntoda; Öğrenciler durum sekmelerine iç boşluk). Sınıf Detayları uyarısındaki "En eski ödeme N gün gecikmiş" / "Ödeme günü bugün" artık `t('eg_en_eski')`/`t('eg_odeme_bugun')` ile çevrilir, RU `eg_ucret_var` kısaltıldı. Kural: sayı içeren dinamik cümleler `t()` anahtarı kullanmalı, sabit Türkçe string yazılmaz
- Çeviri taraması: 736 çeviri anahtarı üç dilde tam; sabit Türkçe kalan 25 metin (Ders Videoları bağlı sınıf, ödeme formundaki hediye/uyarı metinleri, Ek Gider penceresi, şifre onayı, Ödenmemiş eğitmen ücretleri başlığı vb.) `TX_EKSTRA`'ya EN/RU olarak eklendi. Alt menüde EN/RU etiketleri kısaltıldı (Private/Finance, Частные/Финансы). EN/RU'da metin kutuya sığmazsa puntosu otomatik küçülür (yukarıdaki kural)
- Ödemeler → Özel Dersler kartı: ödemesi eksik öğrenciler listenin en üstünde (kalan sıra aynı) ve adın altında küçük "Ödeme eksik" (TR/EN/RU) yazısı. Yalnızca gösterim, hesap değişmedi
- Düzeltme: Ödemeler → Özel Dersler kartında "Ödeme Al / Paketler / WhatsApp" düğmelerine basılmıyordu. Sebep: düğmeleri saran `onclick="event.stopPropagation()"` satırı da dokunma alanı iyileştirmesinde görünmez 44px alan alıp (`.dk::after`) düğmelerin üstüne biniyordu. Artık içinde başka dokunulabilir öğe barındıran sarmalayıcıya alan eklenmez (dokunma alanı betiği, `tara`)
- Tekrarlı veri girişini önleme (index.html sonundaki betik; `fsSorgu`, `sar()`, `ISLEM_SAR`): kayıt yapan bütün işlevlerde çift basma kilidi (işlem bitene kadar ikinci basış yok sayılır, düğme soluklaşır) + kaydetmeden hemen önce veritabanından taze kontrol (`fsSorgu` runQuery): ödeme (aynı dönem başka ödemede ya da aynı öğrenci+sınıf+tarih+tutar → engel), öğrenci yeni+düzenleme, tüm şubeler (aynı tel/ad soyad → engel), sınıf yeni+düzenleme+onay anı+yeniden açma (aynı şubede aynı adda aktif → engel), özel ders taksiti (aynı gün aynı tutar → engel; paket oluşturmada yalnız çift basma kilidi), özel ders planı (aynı gün aynı stüdyoda saat çakışması → engel), eğitmen tel, tatil tarihi, kira/gider ayarları (başka cihazda değiştiyse üzerine yazmaz, ekranı yeniler). Taze okuma başarısız olursa kayıt engellenmez. Ayrıca işlem numarası (idempotensi): ödeme, öğrenci, sınıf, özel paket, özel ders planı, tatil, eğitmen ve başvurudan öğrenci eklemede yeni belge, form açılırken üretilen 20 karakterlik numarayla (`?documentId=`) yazılır; aynı işlem tekrar gönderilirse Firestore ALREADY_EXISTS ile reddeder (başvuru→öğrenci numarası sabit: `basvuru-<başvuruId>`). Mevcut kayıtlar, düzenleme, silme ve hesaplar değişmez
- Öğrenciler sekmesi sınıf filtresi: "Açık sınıflar" / "Kapalı sınıflar" gruplarına ayrıldı (ad, açık sınıflardan birinde geçiyorsa açık sayılır; yalnızca bir grup varsa başlık çıkmaz). Yalnızca gösterim
- Pop-up başlık standardı: detay pencerelerinde (`#m-son-odemeler`, `#m-kayit-islem`, `#m-og-detay`, `#m-bld-detay`, `#m-eg-bekleyen`) başlığın altında 10px iç boşluk + ayırıcı çizgi + 10px aralık; yeni detay penceresi açılırsa o satıra (index.html'de `.sheet-title` kuralı) eklenir. Başlık ile içerik iç içe girmez
- Tarih gezgini standardı: Gider Raporu, Sınıf Detayları ve Gelir Trendi'ndeki ay gezgini Özel Dersler hafta gezgininin görünümünde (altın tonlu iki ok + ortada altın çerçeveli tarih kutusu, 44px); kapalı ok soluk, eksik eğitmen ödemesi yönündeki ok kırmızı çerçeveli
- Gelir/Gider → Sınıf Detayları kartı: ünlem + "Ödenmemiş eğitmen ücreti var / En eski ödeme N gün gecikmiş" metni tek dokunma alanı (`.eg-uyari-alan`); basınca `m-eg-bekleyen` penceresi açılır (`egBekleyenPopupAc`): ödenmemiş eğitmen ücretleri sınıf gruplu, her dönem için tarih aralığı, gecikme günü, eğitmen ve tutar; ödenmiş olanlar listelenmez. Yalnızca gösterim, hesap değişmedi
- Şubeler arası öğrenci taşıma (canlıya alındı): 2+ şube varsa taşıma listesinde diğer şubelerin aktif sınıfları da çıkar. Taşınan ödemenin `subeId`'si hedef şubeye güncellenir (`digerSubeSinifleri`, `sinifBulTum`, `sinifSubeIdsi`)
- Sınıf birleştirme kaldırıldı (sınıf kartındaki "Birleştir" düğmesi ve penceresi): öğrenciler taşınıp sınıf pasife alınır. Onay Ayarları satırı da kaldırıldı; eski bekleyen onay/geçmiş kayıtları için `ONAY_ISLEM.sinif_birlestir` ve geçmiş etiketi kaldı
- Ödemeler: sınıf başlığındaki "N Bekliyor" rozeti ile listedeki öğrenci durumu aynı kurala bağlandı (ders hakkı ≤0 ve bu aya tarihli ödeme yok = Bekliyor); eskiden liste "paketin kapsadığı aylar bu ayı içeriyor" diye Ödendi gösteriyordu. Yalnızca gösterim, hesap değişmedi
- Düğme pırpırı: veri yenilemesi (her koleksiyon 30 sn'de bir) ekranı veri değişmese de baştan çiziyordu; ardından yazı sığdırma betikleri düğmeleri yeniden ayarlıyor, yanıp sönme gibi görünüyordu (Ana Sayfa "Özel Ders · Eksik Ödemeler" dahil). `.page` içindeki, form alanı içermeyen kapsayıcılarda yeni içerik öncekiyle aynıysa ve kapsayıcının çocukları değişmediyse `innerHTML` çizimi atlanır (genel `innerHTML` sarmalayıcısı, `index.html` sonunda); içerik farklıysa normal çizilir. Sonsuz animasyonlar zaten kapalı (no-blink CSS). Telefonda doğrulanacak
- Ödemeler: sınıf kartı açılınca "Ödeme bekliyor" öğrencileri listenin en üstünde, kalan sıra aynı (yalnızca gösterim sırası, hesap değişmedi)
- Açılır liste açıkken arka plan hafif bulanık (blur 3px, hafif kararma): select listesi, tarih/saat seçici, `.tema-dd`, Jack & Jill; Ders Videoları filtreleri gerçek `<select>` olup ortak uygulama içi listeyi kullanır
- Ders Videoları: kare kartlar yerine alt alta dikdörtgen satır kartları (simge, ad, video sayısı, ⋯ menü, 28px yuvarlak ok; açılınca videolar altında); Aktif sınıflar / Kapalı sınıflar ayrımı (video sınıfı `sinifId` ile stüdyo sınıfına bağlanır — düzenleme penceresinde "Bağlı sınıf"; bağlı değilse ada göre, tek kısmi eşleşmeyle eşleşir; eşleşme yoksa aktif; "Sınıf bağlı değil · bağla" bağlantısı); üstte yalnız aktif sınıfları süzen filtre, kapalı bölümün kendi filtresi (uygulama içi liste, geri tuşuyla kapanır); sayfaya girerken/çıkarken filtreler sıfırlanır. Mevcut kayıtlara dokunulmadı
- Eğitmen paneli Sınıflar başlık satırı: bilgi/Yoklama düğmesi/ok arası boşluk, standart ⌄ ok
- Jack & Jill (`yarisma.html`) yeni tasarım standardı: cam üst çubuk, Fraunces yazı tipi, sade kart/düğme/form, 28px yuvarlak çerçeveli oklar (`.jj-ok`), tek toast, sonsuz animasyon yok, 4px dikey boşluk. Ayrı test veritabanı/kopyası yok (yarisma-test.html kaldırıldı); Jack bundan sonra doğrudan yarisma.html'de değişir
- Android geri tuşu (açılır liste/pencere kapandıktan sonra ikinci geride uygulamanın kapanması): Chrome dokunuşsuz eklenen geçmiş girdilerini geri tuşunda atlıyor. Artık geçmiş girdisi YALNIZCA dokunuştan sonra eklenir (`geriDokunusSonrasi`, her dokunuşta en çok 1, derinlik `GERI_DERINLIK`=5, `history.state.d`); geri tuşu girdi eklemez (`geriTusuTamponDoldur` artık yalnızca Ana Sayfa boştaysa tamponu `history.go(-d)` ile boşaltır, böylece Ana Sayfa'da tek geri çıkar). Programla geri gitme geri tuşu sayılmaz (`GERI_PROG_ZAMAN`). Dokunuş = gerçek (`isTrusted`) click veya touchend (açılır listeler click'i engelliyor). Jack & Jill (`yarisma.html`) de aynı düzende: geri sırayla açılır liste/tarih-saat seçici → onay penceresi → öğrenci paneli → ekrandaki "‹" düğmesi; ana ekranda çıkar. Yeni katman açan kodda ayrıca `pushState` YAPMA. Telefonda doğrulanacak
- Servis çalışanı (`sw.js`) artık sayfaları tarayıcı önbelleğini atlayarak (`cache:'no-store'`) çeker: GitHub Pages önbelleği (10 dk) yüzünden yeni sürüm geç görünüyordu
- Öğrenci portalı + eğitmen paneli cam üst çubuk/alt menü: yönetici panelindeki cam kapsül üst çubuk; dil cam hap, şifre ve çıkış cam daire simge düğmeler (başlıkları TR/EN/RU, `data-i18n-title`); öğrenci portalında üstteki sekme satırı yerine yöneticiyle aynı alt menü (Bilgilerim/Takvim/Ödemeler/Katılım/Not, `#portal-nav`, şifre belirlenmeden gizli); 360px'te eğitmen marka yazısı iki satır
- Eğitmen paneli Gelir: dönem ödeme durumu (✓ Ödendi / Ödeme bekliyor / ödeme günü; ödendikten sonra tutar değiştiyse fazla/eksik notu, yöneticideki `egTutarFarklari` ile aynı; baş eğitmende görünmez). Sunucu `functions/eg-odeme.js` (`durum/odenen/fark`), istemci `egDonemDurumHtml`
- Eğitmen paneli özel ders payı yöneticiyle eşitlendi (sunucu, `ozelPayAlirMi`): pakette baş eğitmen varsa pay onun; yoksa yalnızca yüzdesi tanımlı İLK eğitmen alır (önceden birden çok eğitmen aynı paketten pay görebiliyordu). Grup dersi dönem payları yöneticiyle birebir (karşılaştırma: 24 dönem, fark 0). Kontrol: `node tools/eg-odeme-test.js`
- Alt menü simgeleri isimle özdeşleşsin diye (ileride isimler kaldırılabilir): Sınıflar = katmanlar, Gelir/Gider = terazi (yönetici alt menüsü; Sınıflar simgesi eğitmen panelinde de)
- Alt menü eşit kapsül: seçili sekmenin kapsülü yalnızca simgenin arkasında, altı sekmede de aynı boyutta (52x32); etiket kapsülün dışında altta; sekmeler eşit genişlikte (360/390/412px ölçüldü); menü 68px, + düğmesi ve sayfa sonu boşluğu buna göre
- Sınıf Detayları eğitmen seçici: ay okunun altında "Tüm eğitmenler" (2+ eğitmen varsa); ana ya da ikinci eğitmene göre süzer, "Ödeme bekliyor" grubuna da uygulanır; gizlenen sınıflarda eksik ödeme varsa "Başka eğitmenlerde n sınıf ödeme bekliyor ›" notu; ekrandan çıkınca sıfırlanır. Hesap değişmedi
- Üst çubuk + alt menü cam tarzı (yüzen, yarı saydam, bulanık; cam daire düğmeler; seçili sekme renkli cam kapsül; etiketler tek satır). Hiçbir yerde yanıp sönme yok (yalnızca açılış ekranı, yükleniyor çarkı, senkron noktası, yenile göstergesi hareketli). Form butonları (Öğrenci Ekle, Ödeme Ekle, Yeni Sınıf, özel ders) formun sonunda, ekranda sabit değil
- Eksik eğitmen ödemesi: "Ödenmemiş eğitmen tutarı" yalnızca ödeme günü (dönem bitişinin ertesi günü) o aya düşen eksikte görünür; eksik ayın yönündeki ay okunda (‹ ya da ›) "!" rozeti basınca o aya götürür; Sınıf Detayları'nda eksikli sınıflar "Ödeme bekliyor (n)" grubunda üstte (`egBekleyenAyKey`, `egYolDugme`, `egBekleyenGrupla`). Hesap değişmedi, yalnızca gösterim
- Genişletme okları standardı: hamburger, Ödemeler, Eğitmenler, Tutma Oranı, Gelir satırları, pasif sınıflar, yoklama satırları, özel ders paketleri; hepsi 28px yuvarlak çerçeveli (`--ok-boy`). Özel ders takvimi sütunları genişletildi; alt menü boşluğu büyütüldü
- Öğrenci mesajları yönetimi: Çan → Öğrenci Notları yalnızca okunmamışları gösterir, kartta "Okundu"; Hamburger → Yönetim → Öğrenci Mesajları (filtre, arama, çoklu seçim, okundu/arşivle/kalıcı sil, silme her sekmede). `ogrenci_notlar` belgesinde `arsiv` alanı. Kalıcı silme öğrenci geçmişine yazılmaz
- Bildirim (toast) konumu ve görünümü: alt orta, tek satır, "Geri al" düğmesi düzgün (ortak `#toast-container` CSS'i)
- Tek toast standardı, yazı boyutu ayarı (Hamburger → Tema), yoklama ekranı iyileştirmesi, bağlantı durumu çubuğu, form standardı (Ödeme Ekle/Yeni Öğrenci/Yeni Sınıf/özel ders), öğrenci portalı + eğitmen paneli sade kart tasarımı, dokunma alanı iyileştirmesi (`.btn-sm` 40px, görünmez 44px alan). Portal tasarımı gerçek öğrenci girişiyle henüz görülmedi; Sınıflar sekmesindeki olası pırpır telefonda doğrulanacak
- Yeni sınıf formunda gün ve saat boş gelir; eğitmen, gün ve saat zorunlu (sınıf kaydında en az bir eğitmen şart)
- Çan kullanım iyileştirmeleri: bekleyen iş özeti, Reddet için 5 sn geri al (süre dolunca ya da uygulama arka plana gidince işlenir; gerçek talepte telefonda doğrulanacak), boş ekran simgesi, bildirim ayrıntı pencereleri sade kart standardı
- Çan / Bildirimler ekranı sade kart tasarımı (sekmeler, kartlar, onay butonları)
- Hamburger menü yeniden tasarımı, ortak Hata Günlüğü (`hata_log`, yedeğe dahil, günlük olduğu için kayıt düşüşü uyarısından muaf), Ödemeler sınıf kartları
- Ekran sadeleştirme: Ana Sayfa, Gelir/Gider, Aylık Gelir, Gider Raporu, Sınıf Detayları, Gelir Trendi (yıl gezintisi, sabit kaydırma çubuğu, ortak dönem seçici), Tutma Oranı; Ödeme Ekle/Yeni Öğrenci formlarında "Diğer ayarlar"

### Ertelenenler
- Veritabanı düzeyinde kullanıcı bazlı gerçek yetki (Firestore rules). Şu an menü gizleme yalnızca arayüzde
- Uygulama içi tarih/saat seçici (S26 Ultra'da native seçici geri tuşuyla kapanmıyor)
- Olası ikinci şube (örn. Ataşehir). Çoklu şube altyapısı var. Eğitmen paneli (sunucu) de şube bazlı: 2+ şube olunca her şube kendi sınıf/ödeme/özel paketleri ve kendi gider ayarlarıyla (`ayarlar/giderAyarlari_<şubeId>`, ilk şube `giderAyarlari`) hesaplanır (`functions/sube-gelir.js`, kontrol: `node tools/sube-gelir-test.js`). Tek şubede hesap değişmez

### Açık / doğrulanacak
- Öğrenci portalının gerçek bir öğrenci girişiyle testi (son bilinen durum: beklemede)
- Açılış ekranının görsel yenilemesi yapılabilir (tüm öğeler korunur, süre kısaltılmaz)

## Kapsam dışı (kendiliğinden önerme)
- Otomatik WhatsApp mesajları, telafi ders hakkı özelliği, rakip analizi yol haritası maddeleri ertelendi
- Öğrencilere reklam/tanıtım mesajı gönderilmez
- TC kimlik numarası toplanmaz; kimlik, tek kullanımlık kodla doğrulanan telefon/e-posta ile teyit edilir
- Android APK (PWABuilder) var; ikon/splash değişirse APK yeniden derlenmeli, bunu Fatih'e hatırlat
