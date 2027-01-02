// Giriş yapanın yetkisi: neyi görebilir, neyi yazabilir (yüklenmesi: yonetim/yetkiler.js)

export let YETKI_GIZLI = new Set();
export let YETKI_SAHIP_MI = false;
export let YETKI_EPOSTA = '';
export let /** @type {Set<string> | null} */ YETKI_YAZMA = null;
export let YETKI_HAZIR = false;
export const YAZMA_RED_MESAJ = 'Bu işlem için yetkiniz yok (salt okunur hesap). Yetki için hesap sahibine başvurun.';
/** @param {string} islem @param {string} col @param {unknown} data */
function yazmaIzni(col, islem, data) {
  const izinli = YETKI_YAZMA;
  if (!YETKI_HAZIR || YETKI_SAHIP_MI || izinli === null) return true;
  if (col === 'yoneticiler') return false;
  const k = YAZMA_HARITA[col];
  if (k === 'serbest') return true;
  if (k === '*') return izinli.size > 0; // günlük kayıtları: herhangi bir yazma yetkisi olan kullanıcı
  if (!k) return false; // bilinmeyen koleksiyon: kapalı
  if (izinli.has(k)) return true;
  // Öğrenci kayıt/yoklama/ödeme/özel ders işlemleri sınıfın yalnızca "kayitlar/iptalTarihleri" alanını günceller
  if (col === 'siniflar' && islem === 'update' && data) {
    const keys = Object.keys(data).filter(x => x !== 'id');
    if (
      keys.every(x => x === 'kayitlar' || x === 'iptalTarihleri' || x === 'iptalGiris' || x === 'telafiler') &&
      ['ogrenci', 'yoklama', 'odeme', 'ozel'].some(c => izinli.has(c))
    )
      return true;
  }
  return false;
}
/** @param {string} islem @param {any} [data] @param {string} col */
export function yazmaReddi(col, islem, data) {
  if (yazmaIzni(col, islem, data)) return null;
  return Promise.reject(new Error(YAZMA_RED_MESAJ));
}
/** @param {string} kategori */
export function yazabilir(kategori) {
  if (!YETKI_HAZIR || YETKI_SAHIP_MI || YETKI_YAZMA === null) return true;
  if (kategori === 'sahip') return false;
  return YETKI_YAZMA.has(kategori);
}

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

/** @param {string} v */
export function ata_YETKI_EPOSTA(v) {
  return (YETKI_EPOSTA = v);
}

/** @param {boolean} v */
export function ata_YETKI_SAHIP_MI(v) {
  return (YETKI_SAHIP_MI = v);
}

/** @param {typeof YETKI_GIZLI} v */
export function ata_YETKI_GIZLI(v) {
  return (YETKI_GIZLI = v);
}

/** @param {typeof YETKI_YAZMA} v */
export function ata_YETKI_YAZMA(v) {
  return (YETKI_YAZMA = v);
}

/** @param {boolean} v */
export function ata_YETKI_HAZIR(v) {
  return (YETKI_HAZIR = v);
}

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
