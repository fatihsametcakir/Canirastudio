# TEST-only yamalar buraya konur (canlıya alınınca dosya silinir).
- 07-ornek-bildirimler.py: Çan ekranında görünen örnek (sahte) bildirimler; veritabanına yazılmaz (sadece test, canlıya ALINMAZ)
- 18-test-tarih-ileri.py: test'te sistem tarihini ileri alma aracı (canlıya ASLA alınmaz)
- 38-test-asistan-onizleme.py: test'te asistan ekranını sunucusuz önizleme düğmesi (canlıya ASLA alınmaz)
- 99xzo-test-yarisma-test-db.py: test.html'den Jack & Jill test veritabanına bağlanır (yarisma.html?proje=test; canlıya ASLA gitmez)
- 99xzv-test-portal-yoklama-yerel.py: YALNIZCA TEST, canlıya ASLA gitmez: test'te sunucu olmadığından portal önizlemesinde `o_yoklama` isteğinin yerel karşılığı (`PORTAL_YOKLAMA_YEREL`)
- 99zg-durum-tek-kayit.py: pasife/aktife alma tek seferde kaydedilir (durum + geçmiş + iade; ya hepsi ya hiçbiri). ONAY BEKLİYOR
- 99zh-portal-takvim-tatil.py: öğrenci portalı takviminde tatil / ders iptali / telafi görünür. ONAY BEKLİYOR
- `99zi-acik-kalan-pasif.py`: geçmişinde aktife alma kaydı eksik eski pasif olan öğrencide sıfırlama yeni pasif gününe bakar (24 Aralık; hak kuralı, test'te)
