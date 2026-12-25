# TEST-only yamalar buraya konur (canlıya alınınca dosya silinir).
- 07-ornek-bildirimler.py: Çan ekranında görünen örnek (sahte) bildirimler; veritabanına yazılmaz (sadece test, canlıya ALINMAZ)
- 18-test-tarih-ileri.py: test'te sistem tarihini ileri alma aracı (canlıya ASLA alınmaz)
- 38-test-asistan-onizleme.py: test'te asistan ekranını sunucusuz önizleme düğmesi (canlıya ASLA alınmaz)
- 99xzo-test-yarisma-test-db.py: test.html'den Jack & Jill test veritabanına bağlanır (yarisma.html?proje=test; canlıya ASLA gitmez)
- 99xzv-test-portal-yoklama-yerel.py: YALNIZCA TEST, canlıya ASLA gitmez: test'te sunucu olmadığından portal önizlemesinde `o_yoklama` isteğinin yerel karşılığı (`PORTAL_YOKLAMA_YEREL`)
- 99zm-ders-saatinde-dussun.py: o günün dersi gece 12 yerine ders saatinde düşer; aynı akşam dondurma/iade/taşıma o dersi yapılmış sayar; saat sunucudan (Türkiye) (onay bekliyor)
- 99zn-yeni-odeme-ders-sayisi.py: yeni ödeme/hediyede formun altında 'Ders sayısı: −2 → 2 · Bitiş' satırı (onay bekliyor)
- 99zo-donem-sirayla.py: yeni ödemede dönemler sırayla seçilir, sıradaki hazır seçili, '—' kutusu yok (onay bekliyor)
