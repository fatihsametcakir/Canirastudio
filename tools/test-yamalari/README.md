# TEST-only yamalar buraya konur (canlıya alınınca dosya silinir).
- 07-ornek-bildirimler.py: Çan ekranında görünen örnek (sahte) bildirimler; veritabanına yazılmaz (sadece test, canlıya ALINMAZ)
- 18-test-tarih-ileri.py: test'te sistem tarihini ileri alma aracı (canlıya ASLA alınmaz)
- 38-test-asistan-onizleme.py: test'te asistan ekranını sunucusuz önizleme düğmesi (canlıya ASLA alınmaz)
- 99w-ozel-ogrenci-siralama-kurali.py: Özel Dersler → Öğrenciler sırası kurala bağlandı: ödemesi eksik → saati kalan → bitmiş; her grupta A-Z (onay bekliyor)
- 99xa-kimler-acilinca-kuculmesin.py: Aktif Kişi Sayısı penceresinde 'Kimler?' açılınca pencere küçülmez, aşağı uzar/içinde kayar (onay bekliyor)
- 99xb-donem-hesap-onbellek.py: ana sayfa çizimini hızlandırır (dönem başlangıcı/tarih önbelleği + çizim süresince 'öğrenci|sınıf' ödeme dizini); hesap sonucu aynı, yalnızca hız. Canlıya alırken hesap.js yeniden üretilir.
- 99xc-egitmen-liste.py: Eğitmenler listesi: tek satırlık kapalı satırlar, 7+ eğitmende arama, Baş/Asistan grup başlıkları.
- 99xd-tum-subeler.py: Raporlar → 'Tüm Şubeler' kartı (yalnızca sahip), tüm şubelerin toplam geliri/gideri/neti ve şube karşılaştırması.
