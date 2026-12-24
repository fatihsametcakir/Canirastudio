# TEST-only yamalar buraya konur (canlıya alınınca dosya silinir).
- 07-ornek-bildirimler.py: Çan ekranında görünen örnek (sahte) bildirimler; veritabanına yazılmaz (sadece test, canlıya ALINMAZ)
- 18-test-tarih-ileri.py: test'te sistem tarihini ileri alma aracı (canlıya ASLA alınmaz)
- 38-test-asistan-onizleme.py: test'te asistan ekranını sunucusuz önizleme düğmesi (canlıya ASLA alınmaz)
- 99xzo-test-yarisma-test-db.py: test.html'den Jack & Jill test veritabanına bağlanır (yarisma.html?proje=test; canlıya ASLA gitmez)
- 99xzv-test-portal-yoklama-yerel.py: YALNIZCA TEST, canlıya ASLA gitmez: test'te sunucu olmadığından portal önizlemesinde `o_yoklama` isteğinin yerel karşılığı (`PORTAL_YOKLAMA_YEREL`)
- 99z-donem-gun-kaymasi.py: ders günü değişen sınıfta eğitmen ödeme dönemi yeni güne kayar (hak ediş kuralı, Fatih onayı bekleniyor)
- 99zb-hak-duzeltmeleri.py: pasife alınanın hakkı hemen sıfırlanır + üst üste binen ödeme, hediye etiketi, aynı gün sırası düzeltmeleri + 'Hediyeye Çevir' (hak kuralı, Fatih onayı bekleniyor)
