# Otomatik test paketi

Tek komut: `node tools/otomasyon/calistir.js` (hızlı: `--hizli`, ≈13 sn; tam ≈1,5 dk). Önkoşul: `cd tools && npm i --no-save acorn acorn-walk playwright`.
GitHub'da `.github/workflows/test.yml` her push'ta aynısını (`--uretim` ile) çalıştırır.

| Dosya | Ne yapar |
|---|---|
| `senaryo.js` | CLAUDE.md'deki ödeme/hak kurallarını rakamlı senaryolarla denetler (zamanında/geç ödeme, bekleyen −N, tatil, telafi, tek ders→paket, pasif donma/sıfırlama, hediye dönem, iade). Beklenen değerler kurallardan elle türetildi. Hem `test.html` hem `index.html`'de aynı sonuç çıkmalı. Yeni kural eklenince buraya senaryo eklenir. |
| `altin.js` + `altin/hesap.json` | "Mevcut öğrencilerin hakları değişmedi" (kırmızı çizgi): 588 sentetik kombinasyonda canlı sonucu kayıtlı altın örnekle, test sonucu da canlıyla (eski ödemelerde birebir) karşılaştırılır. Canlıdaki kuralı bilerek değiştirince `node tools/otomasyon/altin.js --guncelle`. |
| `duman.js` + `duman-taban.json` | Her sayfa/pencere/portal/eğitmen sekmesi TR/EN/RU × koyu/açık, 390px: JS hatası, ekran dışına taşma, kırpılan yazı. Taban boş: her bulgu başarısızlıktır. |
| `calistir.js` | Yukarıdakiler + JS sözdizimi + `eg-odeme-test`/`sube-gelir-test`/`asistan-test` + (`--uretim`) test.html güncel mi + (`--ceviri`) EN çeviri taraması. |

Sınırlar: gerçek Firestore/Cloud Function yok (sahte veri); ekran görüntüsü/renk/his denetlenmez; gerçek canlı veriyle karşılaştırma yok.

- `standart.js`: arayüz standartlarından ölçülebilenleri (ok 28px, alt menü binmesi, ay kısaltma, rozet baş harfi, öğe binmesi) tarar; taban `standart-taban.json`; `node tools/otomasyon/standart.js --liste [--hizli]`

- `onay-ayar.js`: Onay Ayarları'nda satır değişince dokunuşların kendi düğmesine gittiğini denetler (görünmez dokunma alanı sızıntısı).
