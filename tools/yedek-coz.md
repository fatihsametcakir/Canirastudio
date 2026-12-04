# Şifreli yedeği açma

Yedekler `backups/YYYY-MM-DD.json.enc` olarak AES-256 ile şifrelidir. Parola GitHub secret `BACKUP_PASSPHRASE`.
Parolayı ayrıca güvenli bir yerde (parola yöneticisi) sakla — kaybedersen yedekler açılamaz.

```
openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000 -in backups/2026-12-04.json.enc -out yedek.json
```
Çıkan `yedek.json` uygulamadaki "Yedekten Geri Yükle" ile uyumludur (koleksiyon adı → kayıt listesi).
Açılmış dosyayı depoya ASLA ekleme (depo herkese açık).

## Test ortamı (test.html)
`python3 tools/test-uret.py` → mevcut index.html'den `test.html` üretir (Firebase projesi `caniratest`, kırmızı TEST rozeti,
depolama anahtarları `test_` önekli, sunucu fonksiyonları ve service worker kapalı). Canlı veriye dokunmaz.
Veri: canlı uygulamada "JSON Yedek İndir" → test.html'de "Yedekten Geri Yükle".
