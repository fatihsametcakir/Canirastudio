import { YETKI_EPOSTA } from '../cekirdek/yetki.js';
import { AUTH } from '../cekirdek/oturum.js';

export let _kullaniciListesi;

// ── Üst çubukta giriş yapan kullanıcının adı ──
export function topbarKullaniciAdi() {
  const e = document.getElementById('topbarSub');
  if (!e) return;
  let ad = '';
  try {
    ad = localStorage.getItem('kullanici_ad') || '';
  } catch (x) {}
  if (!ad) {
    let em = YETKI_EPOSTA || (AUTH && AUTH.email) || '';
    try {
      if (!em) em = localStorage.getItem('giris_email') || '';
    } catch (x) {}
    ad = (em || '').toLowerCase() === 'fatihsametcakir@gmail.com' ? 'Fatih Samet Çakır' : (em || '').split('@')[0];
  }
  e.textContent = ad;
  e.style.display = ad ? 'block' : 'none';
}

/** @param {{ ad: string, email: string, id: string, kapali?: boolean }[]} v */
export function ata__kullaniciListesi(v) {
  return (_kullaniciListesi = v);
}
