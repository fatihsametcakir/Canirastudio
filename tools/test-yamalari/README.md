# TEST-only yamalar buraya konur (canlıya alınınca dosya silinir).
- 07-ornek-bildirimler.py: Çan ekranında görünen örnek (sahte) bildirimler; veritabanına yazılmaz (sadece test, canlıya ALINMAZ)
- 18-test-tarih-ileri.py: test'te sistem tarihini ileri alma aracı (canlıya ASLA alınmaz)
- 38-test-asistan-onizleme.py: test'te asistan ekranını sunucusuz önizleme düğmesi (canlıya ASLA alınmaz)
- 99xzo-test-yarisma-test-db.py: test.html'den Jack & Jill test veritabanına bağlanır (yarisma.html?proje=test; canlıya ASLA gitmez)
- 99xzv-test-portal-yoklama-yerel.py: YALNIZCA TEST, canlıya ASLA gitmez: test'te sunucu olmadığından portal önizlemesinde `o_yoklama` isteğinin yerel karşılığı (`PORTAL_YOKLAMA_YEREL`)
- `99zj-dondurma-sureli.py`: süreli dondurma (12 ayda sınıf başına 4 ders tek seferde / öğrenci 8 ders bölünebilir, bitiş opsiyonel, kendiliğinden çözülür; Öğrenci Düzenle'de Üye Türü). ÖDEME/HAK KURALI
- `99zk-hastalik-hediye-ders.py`: 1–3 hediye derste 'Hastalık (Raporlu)' (1 ders, her 4 derslik pakette bir kez). 99zj'den sonra
- `99zl-anasayfa-kart-sirasi.py`: Ana Sayfa'da Pasife Alma Önerisi Bekleyen Ödeme'nin altında, Özel Ders en altta
