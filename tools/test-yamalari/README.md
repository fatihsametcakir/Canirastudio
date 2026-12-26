# TEST-only yamalar buraya konur (canlıya alınınca dosya silinir).
- 07-ornek-bildirimler.py: Çan ekranında görünen örnek (sahte) bildirimler; veritabanına yazılmaz (sadece test, canlıya ALINMAZ)
- 18-test-tarih-ileri.py: test'te sistem tarihini ileri alma aracı (canlıya ASLA alınmaz)
- 38-test-asistan-onizleme.py: test'te asistan ekranını sunucusuz önizleme düğmesi (canlıya ASLA alınmaz)
- 99xzo-test-yarisma-test-db.py: test.html'den Jack & Jill test veritabanına bağlanır (yarisma.html?proje=test; canlıya ASLA gitmez)
- 99xzv-test-portal-yoklama-yerel.py: YALNIZCA TEST, canlıya ASLA gitmez: test'te sunucu olmadığından portal önizlemesinde `o_yoklama` isteğinin yerel karşılığı (`PORTAL_YOKLAMA_YEREL`)
- 99zq-test-giris-yerel.py: YALNIZCA TEST, canlıya ASLA gitmez: giriş ve şifre akışının yerel karşılığı, '🧪 Giriş ekranı' düğmesi
- 99zt-silme-kilidi.py: kullanılmış kayıt silinmez: iptal (ödeme, taksit, başlamamış paket, geçmiş özel ders), eğitmen pasife alma + alacak ödeme, Tehlikeli İşlemler'de kilitli silme, bilgi yıldızlama, erişim kapatma (onay bekliyor)
- 99zu-pratik-cumartesi.py: pratik kirası her Cumartesi o gün açık olan sınıflara eşit bölünür; ödenmiş dönemler eski hesapta (onay bekliyor; canlıya alırken PRATIK_CMT_ZAMAN güncellenir)
