// State
/** @type {Veri} */
export let S = {
  ogrenciler: [],
  siniflar: [],
  odemeler: [],
  ozelOgrenciler: [],
  ozelPaketler: [],
  yoklamalar: [],
  egitmenler: [],
  tatiller: [],
  videoSiniflar: [],
  ozelSeanslar: [],
  ogrenciGecmisi: [],
  sinifGecmisi: []
};
/** Şube süzgecinden geçmemiş hali
 * @type {Partial<Veri>} */
export const S_RAW = {};
export const S_IMZA = {};
export let SEG_CINSIYET = 'k',
  SEG_TIP = 'paket';
export let CUR_SINIF = null,
  CUR_KAYIT = null,
  EDIT_OG = null,
  EDIT_ODEME = null,
  EDIT_EGITMEN = null;
export let CUR_OZEL_OG = null,
  CUR_OZEL_PAKET = null;
export let CUR_OG_DETAY = null,
  OG_DETAY_TAB = 'odemeler';
export let PAGE = 'anasayfa',
  PREV_PAGE = 'anasayfa';

// Başka modüllerden değiştirilebilen değerler
export function ata_CUR_KAYIT(v) {
  return (CUR_KAYIT = v);
}
export function ata_CUR_OG_DETAY(v) {
  return (CUR_OG_DETAY = v);
}
export function ata_CUR_OZEL_OG(v) {
  return (CUR_OZEL_OG = v);
}
export function ata_CUR_OZEL_PAKET(v) {
  return (CUR_OZEL_PAKET = v);
}
export function ata_CUR_SINIF(v) {
  return (CUR_SINIF = v);
}
export function ata_EDIT_EGITMEN(v) {
  return (EDIT_EGITMEN = v);
}
export function ata_EDIT_ODEME(v) {
  return (EDIT_ODEME = v);
}
export function ata_EDIT_OG(v) {
  return (EDIT_OG = v);
}
export function ata_OG_DETAY_TAB(v) {
  return (OG_DETAY_TAB = v);
}
export function ata_PAGE(v) {
  return (PAGE = v);
}
export function ata_PREV_PAGE(v) {
  return (PREV_PAGE = v);
}
export function ata_SEG_CINSIYET(v) {
  return (SEG_CINSIYET = v);
}
export function ata_SEG_TIP(v) {
  return (SEG_TIP = v);
}
