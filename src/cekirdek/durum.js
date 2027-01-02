// Ortak veri: herkes okur, yalnız cekirdek/havuz.js değiştirir
/** @type {Veri} */
export const S = {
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
export let /** @type {any} */ CUR_SINIF = null,
  /** @type {string | null} */ CUR_KAYIT = null,
  /** @type {string | null} */ EDIT_OG = null,
  /** @type {any} */ EDIT_ODEME = null,
  /** @type {string | null} */ EDIT_EGITMEN = null;
export let /** @type {string | null} */ CUR_OZEL_OG = null,
  /** @type {string | null} */ CUR_OZEL_PAKET = null;
export let /** @type {string | null} */ CUR_OG_DETAY = null,
  OG_DETAY_TAB = 'odemeler';
export let PAGE = 'anasayfa',
  PREV_PAGE = 'anasayfa';

// Başka modüllerden değiştirilebilen değerler
/** @param {string | null} v */
export function ata_CUR_KAYIT(v) {
  return (CUR_KAYIT = v);
}
/** @param {string} v */
export function ata_CUR_OG_DETAY(v) {
  return (CUR_OG_DETAY = v);
}
/** @param {string} v */
export function ata_CUR_OZEL_OG(v) {
  return (CUR_OZEL_OG = v);
}
/** @param {string | null} v */
export function ata_CUR_OZEL_PAKET(v) {
  return (CUR_OZEL_PAKET = v);
}
/** @param {string} v */
export function ata_CUR_SINIF(v) {
  return (CUR_SINIF = v);
}
/** @param {string | null} v */
export function ata_EDIT_EGITMEN(v) {
  return (EDIT_EGITMEN = v);
}
/** @param {string | null} v */
export function ata_EDIT_ODEME(v) {
  return (EDIT_ODEME = v);
}
/** @param {string | null} v */
export function ata_EDIT_OG(v) {
  return (EDIT_OG = v);
}
/** @param {string} v */
export function ata_OG_DETAY_TAB(v) {
  return (OG_DETAY_TAB = v);
}
/** @param {string} v */
export function ata_PAGE(v) {
  return (PAGE = v);
}
/** @param {string} v */
export function ata_PREV_PAGE(v) {
  return (PREV_PAGE = v);
}
/** @param {string} v */
export function ata_SEG_CINSIYET(v) {
  return (SEG_CINSIYET = v);
}
/** @param {string} v */
export function ata_SEG_TIP(v) {
  return (SEG_TIP = v);
}
