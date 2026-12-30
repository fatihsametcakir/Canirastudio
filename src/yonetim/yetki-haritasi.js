/* Yetki listeleri: hangi menü, pencere ve işlem hangi yetkiye bağlı. Yeni menü ya da işlem buraya eklenir */
import { PAGE } from '../cekirdek/durum.js';

export const YETKI_LISTE = [
  { k: 'takvim', ad: '📅 Takvim' },
  { k: 'yoklama', ad: '✓ Yoklama' },
  { k: 'videolar', ad: '🎬 Ders Videoları (menü)' },
  { k: 'devamsiz', ad: '🚩 Yoklama → Devamsız sekmesi' },
  { k: 'wasablon', ad: '💬 WhatsApp Şablonları' },
  { k: 'yarisma', ad: '🏆 Yarışma' },
  { k: 'tema', ad: '🎨 Tema' },
  { k: 'guvenlik', ad: '🔒 Güvenlik' },
  { k: 'yedek', ad: '💾 Yedekleme' },
  { k: 'excel', ad: "📊 Excel'e Aktar" },
  { k: 'pwa', ad: '📱 Uygulamayı Yükle' },
  { k: 'veri', ad: '🗑 Veri Yönetimi (Tehlikeli İşlemler dahil)' },
  { k: 'kayitformu', ad: '📝 Kayıt Formu' },
  { k: 'ogrmesaj', ad: '✉️ Öğrenci Mesajları' },
  {
    k: 'gelirgider',
    ad: '💰 Raporlar ve Yönetim bölümü (rapor sekmesi, ana sayfadaki gelir, pasif öğrenci listesi, Eğitmenler, Parametreler, Şubeler, Stüdyolar)'
  },
  { k: 'rp_aylik', ad: '📊 Raporlar → Aylık Gelir' },
  { k: 'rp_gider', ad: '💰 Raporlar → Gider Raporu' },
  { k: 'rp_sinif', ad: '🎓 Raporlar → Sınıf Detayları' },
  { k: 'rp_trend', ad: '📈 Raporlar → Aylık Gelir Trendi' },
  { k: 'rp_tutma', ad: '📉 Raporlar → Öğrenci Tutma Oranı' },
  { k: 'rp_doluluk', ad: '📅 Raporlar → Haftalık Doluluk' },
  { k: 'rp_dans', ad: '💃 Raporlar → Dans Türüne Göre Gelir' },
  { k: 'rp_pasif', ad: '💤 Raporlar → Pasif Öğrenciler' },
  { k: 'rp_telek', ad: '📵 Raporlar → Numarası Eksik Öğrenciler' }
];
export const YETKI_VARSAYILAN_GIZLI = ['guvenlik', 'yedek', 'veri', 'birlestir'];
// ── YAZMA yetkisi: hangi kategorilerde kayıt ekleyip değiştirebilir? ──
// 'yoneticiler/{uid}.yazma' = izin verilen kategoriler listesi. Alan yoksa kısıtsız (mevcut kullanıcılar etkilenmez).
// Boş liste = salt okunur. Sahip her zaman yazabilir. Tüm yazmalar db katmanından geçtiği için tek noktada denetlenir.
export const YAZMA_KATEGORILER = [
  { k: 'ogrenci', ad: '👤 Öğrenci ekle/düzenle/sil, sınıfa kaydet, dondur, portal şifre sıfırla' },
  { k: 'sinif', ad: '🎵 Sınıf oluştur/düzenle/kapat/sil, tatiller, ders iptali' },
  { k: 'odeme', ad: '💳 Ödeme gir/düzenle/sil, iade, ders düşme' },
  { k: 'yoklama', ad: '✓ Yoklama al/düzenle' },
  { k: 'ozel', ad: '⭐ Özel ders paketleri ve seansları' },
  { k: 'video', ad: '🎬 Ders videoları ekle/düzenle' },
  { k: 'ayar', ad: '⚙ Ayarlar: eğitmenler, kira/gider, WhatsApp şablonları, ödeme bilgileri' }
];
export const YAZMA_HARITA = {
  ogrenciler: 'ogrenci',
  ogrenci_hesaplar: 'ogrenci',
  egitmen_hesaplar: 'ayar',
  portal_oturum: 'ogrenci',
  portal_kilit: 'ogrenci',
  ogrenciGecmisi: '*',
  sinifGecmisi: '*',
  siniflar: 'sinif',
  tatiller: 'sinif',
  odemeler: 'odeme',
  yoklamalar: 'yoklama',
  ozelPaketler: 'ozel',
  ozelSeanslar: 'ozel',
  ozelOgrenciler: 'ozel',
  videoSiniflar: 'video',
  egitmenler: 'ayar',
  ayarlar: 'ayar',
  gider_ayarlari: 'ayar',
  ogrenci_notlar: 'serbest',
  kayit_linkleri: 'ogrenci',
  kayit_basvurulari: 'ogrenci',
  onay_talepleri: 'serbest',
  sifre_talepleri: 'sahip',
  hata_log: 'serbest'
};
// Modal → gereken yazma kategorisi (yetkisiz kullanıcı formu hiç açamaz)
export const YAZMA_MODAL = {
  'm-dondur': 'ogrenci',
  'm-ogrenci': 'ogrenci',
  'm-og-ekle-sec': 'ogrenci',
  'm-sinif-ogrenci': 'ogrenci',
  'm-sinif': 'sinif',
  'm-ders-iptal': 'sinif',
  'm-odeme': 'odeme',
  'm-pasif-iade': 'odeme',
  'm-ozel-ekle': 'ozel',
  'm-ozel-paket': 'ozel',
  'm-ozel-odeme': 'ozel',
  'm-ozel-saat': 'ozel',
  'm-ders-planla': 'ozel',
  'm-video-sinif': 'video',
  'm-wa-sablon': 'ayar',
  'm-grup-kira': 'ayar',
  'm-ek-gider': 'ayar',
  'm-pratik-kira': 'ayar',
  'm-ozel-kira': 'ayar',
  'm-pratik-iptal': 'ayar',
  'm-tatil': 'sinif',
  'm-yoklama-ogrenci': 'yoklama',
  'm-veri-sil': 'sahip',
  'm-onarim': 'sahip'
};
// ── Yetkisi olmayan düğmeleri PASİF göster (gizleme/engelleme tek noktada) ──
// onclick içindeki işlev adına göre düğmenin yazma kategorisi bulunur; kullanıcıda yoksa düğme soluk görünür ve tıklanınca uyarı verir.
const YETKI_ISLEM_HARITA = {
  ogrenci: [
    'kayitBasvuruEkle',
    'kayitBasvuruReddet',
    'kayitBasvuruSil',
    'kayitLinkOlustur',
    'kayitLinkSil',
    'openOgrenciModal',
    'saveOgrenci',
    'ogrenciPasifeAlTamam',
    'kayitOgrenciPasife',
    'toggleOgrenciDurum',
    'toggleDondur',
    'dondurKaydet',
    'ogDetaySinifTasi',
    'saveSinifOgrenci',
    'openSinifOgrenci',
    'silKayit',
    'tasiKayit',
    'ogDetaySinifEkle',
    'ogDetaySinifSil',
    'oeYeniOgrenci',
    'portalSifreDegistirModal',
    'portalSifreKaydet',
    'portalNotGonder',
    'dersKaydiSil',
    'oeOgrenciSec'
  ],
  sinif: [
    'openSinifModal',
    'saveSinif',
    'sinifBirlestir',
    'openBirlestirModal',
    'sinifDurumToggle',
    'tatilEkle',
    'tatilSil',
    'dersIptalKaydet',
    'dersIptalKaldir',
    'sinifLegacyKiraTemizle',
    'dersIptalAc'
  ],
  odeme: [
    'dersDusSec',
    'dersDusKaydet',
    'aktifHakSifirla',
    'openOdemeModal',
    'saveOdeme',
    'silOdeme',
    'odemeOnarimUygula'
  ],
  yoklama: ['yoklamaAlKaydet', 'yoklamaOgrenciden'],
  ozel: [
    'ozelEkleBaslat',
    'openOzelPaketModal',
    'saveOzelPaket',
    'silOzelPaket',
    'saveDersPlan',
    'otSeansSil',
    'otSeansDuzenle',
    'ooKaydet',
    'ooDuzenle',
    'ooSil',
    'ozelSaatDenetimi',
    'openOzelOdemeModal',
    'openOzelSaatModal',
    'osUygula'
  ],
  video: ['openVideoSinifModal', 'saveVideoSinif', 'silVideoSinif'],
  ayar: [
    'kayitMetinKaydet',
    'gaPratikKiraEkle',
    'gaPratikKiraKaydet',
    'gaPratikKiraSil',
    'gaPratikKiraDuzenle',
    'gaPratikIptalEkle',
    'gaPratikIptalKaydetForm',
    'gaPratikIptalSil',
    'gaOzelKiraEkle',
    'gaOzelKiraKaydet',
    'gaOzelKiraSil',
    'gaOzelKiraDuzenle',
    'gaGrupKiraEkle',
    'gaGrupKiraKaydet',
    'gaGrupKiraSil',
    'gaGrupKiraDuzenle',
    'egitmenEkleModal',
    'egitmenKaydet',
    'egitmenDuzenle',
    'egitmenSil',
    'egitmenSifreSifirla',
    'waSablonKaydet',
    'odemeBilgiKaydet'
  ],
  sahip: [
    'benimAdimiKaydet',
    'kullaniciAdDuzenle',
    'kullaniciAdKaydet',
    'tumVerileriSifirla',
    'tumLegacyKiralariTemizle',
    'tumLegacyKiralariTemizle',
    'kullaniciEkle',
    'kullaniciEkleAc',
    'kullaniciKaldir',
    'kullaniciSifreSifirla',
    'yetkiKaydet',
    'veriSilOnayla',
    'silKategori',
    'veriSilAc',
    'veriSilSec',
    'odemeOnarimAc',
    'githubTokenSifirla',
    'geriYukle'
  ]
};
/** @type {[RegExp, string][]} */
export const YETKI_ISLEM_RE = Object.entries(YETKI_ISLEM_HARITA).map(([k, l]) => [
  new RegExp('(^|[^A-Za-z0-9_])(' + l.join('|') + ')\\s*\\('),
  k
]);
export const FAB_KATEGORI = () =>
  ({
    ogrenciler: 'ogrenci',
    siniflar: 'sinif',
    'sinif-detay': 'ogrenci',
    ozel: 'ozel',
    odemeler: 'odeme',
    yoklama: 'yoklama',
    videolar: 'video'
  })[PAGE] || 'ogrenci';
