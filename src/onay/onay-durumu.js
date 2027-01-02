// Hangi işlem onay ister, hangisi doğrudan yapılır
import { onayKendiEposta } from '../cekirdek/oturum.js';
import { t } from '../dil/ceviri.js';
import { db } from '../cekirdek/veritabani.js';

// ── ONAY AYARLARI (yalnızca yetkili kişi): işlem türü bazında onay gerekli mi? ──
const ONAY_AYAR_EPOSTA = 'fatihsametcakir@gmail.com';
export function onayAyarYetkili() {
  try {
    return onayKendiEposta() === ONAY_AYAR_EPOSTA;
  } catch (e) {
    return false;
  }
}
export let _ONAYSIZ = 0;
// Onay kapalı mı? (senkron okuma için önbellek; asıl karar işlem anında Firestore'dan verilir)
const ONAY_DOGRUDAN_METIN = ''; // onay kapalıyken onayla ilgili hiçbir metin gösterilmez
export let ONAY_KAPALI_ONBELLEK = {};
/** @param {string} tur */
export function onayKapaliMi(tur) {
  if (tur === 'sinif_ac') tur = 'sinif_kapat';
  return ONAY_KAPALI_ONBELLEK[tur] === true;
}
/** @param {string} tur */
export function onayBaslik(tur) {
  return onayKapaliMi(tur) ? 'Emin misiniz?' : t('onay_baslik');
}
/** @param {string} tur @param {string} [anahtar] */
export function onayAciklama(tur, anahtar) {
  return onayKapaliMi(tur) ? ONAY_DOGRUDAN_METIN : t(anahtar || 'onay_gonderilecek');
}
export async function onayKapaliYukle() {
  try {
    const d = await db.collection('ayarlar').doc('onayAyarlari').get();
    ONAY_KAPALI_ONBELLEK = (d.exists && d.data() && d.data().kapali) || {};
  } catch (e) {}
}
// Tüm cihazlarda ortak (Firestore ayarlar/onayAyarlari). Okunamazsa güvenli taraf: onay GEREKLİ.
/** @param {string} tur */
export async function onayGerekliMi(tur) {
  try {
    if (tur === 'sinif_ac') tur = 'sinif_kapat';
    if (tur === 'ozel_ders_iptal') return true; // yapılmayan geçmiş özel dersin iptali her zaman onaya gider (Fatih 26 Aralık)
    const d = await db.collection('ayarlar').doc('onayAyarlari').get();
    ONAY_KAPALI_ONBELLEK = (d.exists && d.data() && d.data().kapali) || {};
    return !(d.exists && d.data() && d.data().kapali && d.data().kapali[tur] === true);
  } catch (e) {
    return true;
  }
}

// Başka modüllerden değiştirilebilen değerler
/** @param {number} v */
export function ata__ONAYSIZ(v) {
  return (_ONAYSIZ = v);
}

/** @param {typeof ONAY_KAPALI_ONBELLEK} v */
export function ata_ONAY_KAPALI_ONBELLEK(v) {
  return (ONAY_KAPALI_ONBELLEK = v);
}
