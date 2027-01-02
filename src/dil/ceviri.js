import { TRANSLATIONS } from './sozluk.js';

// ── ÇOK DİLLİ DESTEK (i18n) ──────────────────────────
export let LANG = localStorage.getItem('appLang') || 'tr';
export let TRK_EK = {};
export function L3(tr, en, ru) {
  if (LANG === 'tr') return tr;
  var v = LANG === 'en' ? en : ru;
  if (v && TRK_EK[v] === undefined) TRK_EK[v] = tr;
  return v;
}
/** @param {string} key @returns {string} */
export function t(key) {
  return (TRANSLATIONS[LANG] && TRANSLATIONS[LANG][key]) || TRANSLATIONS.tr[key] || key;
}
/** Dil değişince yazısını kendi yenileyen ekranlar; baslat() işlevinde eklenir (teknik adı: event listener / observer)
 * @type {(() => void)[]} */
export const DIL_DEGISINCE = [];
export function LC() {
  return LANG === 'en' ? 'en-US' : LANG === 'ru' ? 'ru-RU' : 'tr-TR';
}

// Başka modüllerden değiştirilebilen değerler
/** @param {string} v */
export function ata_LANG(v) {
  return (LANG = v);
}
