# TEST-only yamalar buraya konur (canlıya alınınca dosya silinir).
- 07-ornek-bildirimler.py: Çan ekranında görünen örnek (sahte) bildirimler; veritabanına yazılmaz (sadece test, canlıya ALINMAZ)
- 18-test-tarih-ileri.py: test'te sistem tarihini ileri alma aracı (canlıya ASLA alınmaz)
- 38-test-asistan-onizleme.py: test'te asistan ekranını sunucusuz önizleme düğmesi (canlıya ASLA alınmaz)
- 99xzo-test-yarisma-test-db.py: test.html'den Jack & Jill test veritabanına bağlanır (yarisma.html?proje=test; canlıya ASLA gitmez)
- 99xzt-ogrenci-qr-kaldir.py: Öğrenci Detayı'ndaki öğrenciye özel QR kaldırıldı, sekme yalnızca 'Şifre' (yalnızca görünüm)
- 99xzu-portal-yoklama-kamera.py: Öğrenci portalı → Katılım sekmesinde 'Yoklamaya Katıl' kartı + kamera (sınıf QR'ı okutunca öğrencinin kendi yoklaması, sunucu eylemi `o_yoklama`), yönetici Yoklama Günlüğü'nde 'Öğrenci' süzgeci/etiketi. Canlıya alınırken index.html'e işlenir ve silinir
- 99xzv-test-portal-yoklama-yerel.py: YALNIZCA TEST, canlıya ASLA gitmez: test'te sunucu olmadığından portal önizlemesinde `o_yoklama` isteğinin yerel karşılığı (`PORTAL_YOKLAMA_YEREL`)
