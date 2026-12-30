# TEST-only yamalar buraya konur (canlıya alınınca dosya silinir).
- 07-ornek-bildirimler.py: Çan ekranında görünen örnek (sahte) bildirimler; veritabanına yazılmaz (sadece test, canlıya ALINMAZ)
- 18-test-tarih-ileri.py: test'te sistem tarihini ileri alma aracı (canlıya ASLA alınmaz)
- 38-test-asistan-onizleme.py: test'te asistan ekranını sunucusuz önizleme düğmesi (canlıya ASLA alınmaz)
- 99xzo-test-yarisma-test-db.py: test.html'den Jack & Jill test veritabanına bağlanır (yarisma.html?proje=test; canlıya ASLA gitmez)
- 99xzv-test-portal-yoklama-yerel.py: YALNIZCA TEST, canlıya ASLA gitmez: test'te sunucu olmadığından portal önizlemesinde `o_yoklama` isteğinin yerel karşılığı (`PORTAL_YOKLAMA_YEREL`)
- 99zq-test-giris-yerel.py: YALNIZCA TEST, canlıya ASLA gitmez: giriş ve şifre akışının yerel karşılığı, '🧪 Giriş ekranı' düğmesi
- 99zz-yazi-tipi.py: yazı tipi standardı (Cormorant Garamond + Inter); Fatih onaylayınca kaynak.html'e işlenip silinir
- 99zz-odeme-sirasi.py: giriş zamanı olmayan eski ödeme listenin sırasını bozmaz; Fatih onaylayınca kaynak.html'e işlenip silinir
