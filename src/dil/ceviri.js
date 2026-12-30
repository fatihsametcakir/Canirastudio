import { txYenidenUygula } from './otomatik-ceviri.js';
import { TRANSLATIONS } from './sozluk.js';
import { EG_TAB, EG_TOKEN } from '../egitmen-paneli/baglanti.js';
import { egTab } from '../egitmen-paneli/panel.js';
import { PORTAL_OG_ID, renderPortalIcerik } from '../portal/portal.js';
import { egBildirimGuncelle } from '../rapor/egitmen-odemeleri.js';
import { renderAll } from '../uygulama/veri-akisi.js';

// ── ÇOK DİLLİ DESTEK (i18n) ──────────────────────────
export let LANG = localStorage.getItem('appLang') || 'tr';
export let TRK_EK = {};
export function L3(tr, en, ru) {
  if (LANG === 'tr') return tr;
  var v = LANG === 'en' ? en : ru;
  if (v && TRK_EK[v] === undefined) TRK_EK[v] = tr;
  return v;
}
/** @param {string} key */
export function t(key) {
  return (TRANSLATIONS[LANG] && TRANSLATIONS[LANG][key]) || TRANSLATIONS.tr[key] || key;
}
export function LC() {
  return LANG === 'en' ? 'en-US' : LANG === 'ru' ? 'ru-RU' : 'tr-TR';
}
export function applyLang() {
  const map = {
    'navlbl-anasayfa': 'nav_anasayfa',
    'navlbl-ogrenciler': 'nav_ogrenciler',
    'navlbl-siniflar': 'nav_siniflar',
    'navlbl-takvim': 'nav_takvim',
    'navlbl-yoklama': 'nav_yoklama',
    'navlbl-odemeler': 'nav_odemeler',
    'navlbl-gelirgider': 'nav_gelirgider_k',
    'lbl-aktif-ogrenci': 'lbl_aktif_ogrenci',
    'lbl-kayit': 'lbl_kayit',
    'lbl-sinif': 'lbl_aktif_sinif',
    'gg-lbl-gelir': 'lbl_bu_ay_gelir',
    'gg-lbl-net': 'lbl_net',
    'lbl-bu-ay-gelir': 'lbl_bu_ay_gelir',
    'lbl-net': 'lbl_net',
    'lbl-paket-yenileme': 'lbl_paket_yenileme',
    'navlbl-ozel': 'nav_ozel_k',
    'lbl-filter-aktif': 'filter_aktif',
    'lbl-filter-pasif': 'filter_pasif',
    'lbl-filter-hepsi': 'filter_hepsi',
    'lbl-siniftagore': 'siniftagore',
    'lbl-tumunugoster': 'tumunugoster',
    'lbl-sonEklenen': 'sonEklenen',
    'lbl-ilkEklenen': 'ilkEklenen',
    'lbl-sonPasif': 'sonPasif'
  };
  Object.keys(map).forEach(id => {
    const el = document.getElementById(id);
    if (el) el.textContent = t(map[id]);
  });
  try {
    if (typeof egBildirimGuncelle === 'function') egBildirimGuncelle();
  } catch (e) {} // dinamik uyarı metinleri yeni dilde yeniden yazılsın
  [
    ['drawerBtnYoklama', 'drawer_yoklama'],
    ['drawerBtnVideolar', 'drawer_videolar']
  ].forEach(([id, k]) => {
    const el = document.querySelector('#' + id + ' .dh-tx');
    if (el) el.textContent = t(k).replace(/^\S+\s+/, '');
  });
  document.querySelectorAll('[data-i18n]').forEach(el => {
    el.innerHTML = t(el.getAttribute('data-i18n'));
  });
  document.querySelectorAll('[data-i18n-ph]').forEach(el => {
    el.placeholder = t(el.getAttribute('data-i18n-ph'));
  });
  document.querySelectorAll('[data-i18n-title]').forEach(el => {
    const v = t(el.getAttribute('data-i18n-title'));
    el.title = v;
    el.setAttribute('aria-label', v);
  });
  const ph = { 'og-arama': 'ph_og_arama', 'ozel-arama': 'ph_og_arama', 'si-arama': 'ph_si_arama' };
  Object.keys(ph).forEach(id => {
    const el = document.getElementById(id);
    if (el) el.placeholder = t(ph[id]);
  });
  const syncText = document.getElementById('syncText');
  if (syncText)
    syncText.textContent =
      syncText.textContent === 'Kaydediliyor...' ||
      syncText.textContent === 'Saving...' ||
      syncText.textContent === 'Сохранение...'
        ? t('sync_saving')
        : t('sync_live');
  const langBtn = document.getElementById('langBtn');
  if (langBtn) langBtn.textContent = LANG.toUpperCase();
  const langBtnPortal = document.getElementById('langBtnPortal');
  if (langBtnPortal) langBtnPortal.textContent = LANG.toUpperCase();
  ['langBtnEg', 'langBtnLogin'].forEach(i => {
    const b = document.getElementById(i);
    if (b) b.textContent = LANG.toUpperCase();
  });
  const loginMod = document.getElementById('lmode-egitmen')?.classList.contains('active');
  const lst = document.getElementById('login-sub-text');
  if (lst && loginMod) lst.textContent = t('eg_panel');
  if (
    typeof EG_TOKEN !== 'undefined' &&
    EG_TOKEN &&
    document.getElementById('egitmen-screen').style.display === 'flex' &&
    document.querySelector('#egitmen-screen .bottom-nav').style.display !== 'none'
  ) {
    try {
      egTab(EG_TAB);
    } catch (e) {}
  }
  document.documentElement.lang = LANG;
  if (
    typeof renderAll === 'function' &&
    document.getElementById('app') &&
    document.getElementById('app').style.display !== 'none'
  ) {
    try {
      renderAll();
    } catch (e) {}
  }
  if (PORTAL_OG_ID && typeof renderPortalIcerik === 'function') {
    try {
      renderPortalIcerik();
    } catch (e) {}
  }
  try {
    txYenidenUygula();
  } catch (e) {
    console.warn('çeviri katmanı', e);
  }
}
export function cycleLang() {
  LANG = LANG === 'tr' ? 'en' : LANG === 'en' ? 'ru' : 'tr';
  localStorage.setItem('appLang', LANG);
  applyLang();
}

// Başka modüllerden değiştirilebilen değerler
/** @param {string} v */
export function ata_LANG(v) {
  return (LANG = v);
}
