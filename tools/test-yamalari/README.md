# TEST-only yamalar buraya konur (canlıya alınınca dosya silinir).
- 07-ornek-bildirimler.py: Çan ekranında görünen örnek (sahte) bildirimler; veritabanına yazılmaz (sadece test, canlıya ALINMAZ)
- 18-test-tarih-ileri.py: test'te sistem tarihini ileri alma aracı (canlıya ASLA alınmaz)
- 38-test-asistan-onizleme.py: test'te asistan ekranını sunucusuz önizleme düğmesi (canlıya ASLA alınmaz)
- 99xzo-test-yarisma-test-db.py: test.html'den Jack & Jill test veritabanına bağlanır (yarisma.html?proje=test; canlıya ASLA gitmez)
- 99xzv-test-portal-yoklama-yerel.py: YALNIZCA TEST, canlıya ASLA gitmez: test'te sunucu olmadığından portal önizlemesinde `o_yoklama` isteğinin yerel karşılığı (`PORTAL_YOKLAMA_YEREL`)
- 99xzz-ana-sayfa-ru-etiket.py: Ana Sayfa 'Aktif Sınıf' başlığı EN/RU'da 'Bugün' yazısının üstüne binmesin (yalnızca punto)
- 99xzz-portal-ogrenci-qr.py: öğrenci portalı ana sayfasında Kayıtlı Sınıflar'ın altında tek 'Yoklamaya Katıl' kartı: kamera düğmesi + öğrencinin QR kodu; yönetici okutunca yalnız bugün dersi olan sınıfa yoklama, birden fazla ders varsa 'Hangi Ders?' seçimi
- 99xzz-portal-ust-sade.py: öğrenci portalı ana ekranında ad ve İletişim kartları kalktı, selamlamanın altında sınıf yerine telefon
- 99xzz-portal-ust-sifre.py: öğrenci portalında Şifre Değiştir düğmesi selamlamanın sağına küçük düğme olarak alındı
