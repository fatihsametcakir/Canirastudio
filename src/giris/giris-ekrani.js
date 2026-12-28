import { t } from '../dil/ceviri.js';

// ── PORTAL — ÖĞRENCİ GİRİŞ SİSTEMİ ───────────────────
// Firestore: ogrenci_hesaplar/{ogrenciId} = {sifre, ilkGiris:bool}
// Firestore: ogrenci_notlar/{id} = {ogrenciId, ad, mesaj, tarih, okundu:bool}

// Login ekranı mod geçişi
export function loginModeSet(mod){
  document.getElementById('login-admin-fields').style.display=mod==='admin'?'block':'none';
  document.getElementById('login-ogrenci-fields').style.display=mod==='ogrenci'?'block':'none';
  document.getElementById('login-egitmen-fields').style.display=mod==='egitmen'?'block':'none';
  document.getElementById('login-sub-text').textContent=mod==='admin'?t('yonetim_paneli'):(mod==='egitmen'?t('eg_panel'):t('ogrenci_portali'));
  document.getElementById('lmode-admin').classList.toggle('active',mod==='admin');
  document.getElementById('lmode-ogrenci').classList.toggle('active',mod==='ogrenci');
  document.getElementById('lmode-egitmen').classList.toggle('active',mod==='egitmen');
  document.getElementById('login-error').style.display='none';
}
function toggleOgSifreGoster(){
  const inp=document.getElementById('login-og-sifre');
  inp.type=inp.type==='password'?'text':'password';
}

// Başka modüllerden değiştirilebilen değerler
export function ata_loginModeSet(v) { return (loginModeSet = v); }
