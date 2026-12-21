# TEST-only yamalar buraya konur (canlıya alınınca dosya silinir).
- 07-ornek-bildirimler.py: Çan ekranında görünen örnek (sahte) bildirimler; veritabanına yazılmaz (sadece test, canlıya ALINMAZ)
- 18-test-tarih-ileri.py: test'te sistem tarihini ileri alma aracı (canlıya ASLA alınmaz)
- 38-test-asistan-onizleme.py: test'te asistan ekranını sunucusuz önizleme düğmesi (canlıya ASLA alınmaz)
- 99xzo-test-yarisma-test-db.py: test.html'den Jack & Jill test veritabanına bağlanır (yarisma.html?proje=test; canlıya ASLA gitmez)
- 99xzp-yetki-listesi-guncel.py: yetki listesi etiketleri + Kayıt Formu / Öğrenci Mesajları yetki satırları, 'birleştir' ifadesi kalktı (yalnızca arayüz yetkisi; canlıya alınırsa dosya silinir)
- 99xzq-yetki-rapor-alt-baslik.py: Raporlar alt başlıkları (Aylık Gelir, Gider Raporu, Sınıf Detayları, Gelir Trendi, Tutma Oranı, Haftalık Doluluk, Dans Türüne Göre Gelir, Pasif Öğrenciler, Numarası Eksik) ayrı yetki satırları (granular permissions); eski kayıtlarda anahtar yok = görünür. 99xzp'den sonra çalışır.
