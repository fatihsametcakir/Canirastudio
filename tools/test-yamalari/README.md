# TEST-only yamalar buraya konur (canlıya alınınca dosya silinir).
- 07-ornek-bildirimler.py: Çan ekranında görünen örnek (sahte) bildirimler; veritabanına yazılmaz (sadece test, canlıya ALINMAZ)
- 18-test-tarih-ileri.py: test'te sistem tarihini ileri alma aracı (canlıya ASLA alınmaz)
- 38-test-asistan-onizleme.py: test'te asistan ekranını sunucusuz önizleme düğmesi (canlıya ASLA alınmaz)
- 99xzo-test-yarisma-test-db.py: test.html'den Jack & Jill test veritabanına bağlanır (yarisma.html?proje=test; canlıya ASLA gitmez)
- 99xzv-test-portal-yoklama-yerel.py: YALNIZCA TEST, canlıya ASLA gitmez: test'te sunucu olmadığından portal önizlemesinde `o_yoklama` isteğinin yerel karşılığı (`PORTAL_YOKLAMA_YEREL`)
- 99z-donem-gun-kaymasi.py: ders günü değişen sınıfta eğitmen ödeme dönemi yeni güne kayar (hak ediş kuralı, Fatih onayı bekleniyor)
- 99zc-ders-dusme.py: +1/−1 Hak kartı kalkar; Yönetim → 'Ders Düşme' (yalnızca düşer, neden zorunlu, geçmişe yazılır); aktife alınanın dersi 0 değilse uyarı (hak kuralı, Fatih onayı bekleniyor)
- 99zd-odeme-etki-uyarisi.py: ödeme düzenlerken 'Ders sayısı değişecek: 3 → 1' kutusu, onayda/talepte/geçmişte aynı satır (Fatih onayı bekleniyor)
