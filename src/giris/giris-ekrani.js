import { t } from '../dil/ceviri.js';

// ── PORTAL — ÖĞRENCİ GİRİŞ SİSTEMİ ───────────────────
// Firestore: ogrenci_hesaplar/{ogrenciId} = {sifre, ilkGiris:bool}
// Firestore: ogrenci_notlar/{id} = {ogrenciId, ad, mesaj, tarih, okundu:bool}

// Login ekranı mod geçişi
/** @param {string} mod */
export function loginModeSet(mod) {
  document.getElementById('login-admin-fields').style.display = mod === 'admin' ? 'block' : 'none';
  document.getElementById('login-ogrenci-fields').style.display = mod === 'ogrenci' ? 'block' : 'none';
  document.getElementById('login-egitmen-fields').style.display = mod === 'egitmen' ? 'block' : 'none';
  document.getElementById('login-asistan-fields').style.display = mod === 'asistan' ? 'block' : 'none';
  document.getElementById('login-sub-text').textContent = t(
    { admin: 'yonetim_paneli', egitmen: 'eg_panel', asistan: 'as_panel' }[mod] || 'ogrenci_portali'
  );
  document.getElementById('lmode-admin').classList.toggle('active', mod === 'admin');
  document.getElementById('lmode-ogrenci').classList.toggle('active', mod === 'ogrenci');
  document.getElementById('lmode-egitmen').classList.toggle('active', mod === 'egitmen');
  document.getElementById('lmode-asistan').classList.toggle('active', mod === 'asistan');
  document.getElementById('login-error').style.display = 'none';
}
