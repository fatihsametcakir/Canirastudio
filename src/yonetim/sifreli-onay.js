import { AUTH, authGiris } from '../cekirdek/oturum.js';
import { closeModal, openModal } from '../ortak/pencere.js';
import { drawerAc, drawerKapat } from '../ortak/yan-menu.js';
import { girisHataKaydet, girisHataSifirla, girisKilitMesaj, girisKilitSaniye } from '../giris/giris-kilidi.js';

let _SIFRELI_ISLEM = null;
/** @param {string} baslik @param {string} mesaj @param {Function} islem */
export function sifreliOnayAc(baslik, mesaj, islem, opts) {
  opts = opts || {};
  if (typeof drawerKapat === 'function') drawerKapat();
  _SIFRELI_ISLEM = islem;
  document.getElementById('so-onay-baslik').textContent = baslik;
  document.getElementById('so-onay-mesaj').textContent = mesaj;
  document.getElementById('so-onay-ikon').textContent = opts.ikon || '🔐';
  const kart = document.querySelector('#m-sifre-onay .so-kart');
  if (kart) kart.classList.toggle('so-tehlike', !!opts.tehlike);
  const liste = document.getElementById('so-onay-liste');
  liste.innerHTML = '';
  (opts.satirlar || []).forEach((/** @type {{ t: string, uyari?: boolean }} */ x) => {
    const d = document.createElement('div');
    d.className = 'so-satir' + (x.uyari ? ' uyari' : '');
    d.textContent = x.t;
    liste.appendChild(d);
  });
  const ob = document.getElementById('so-onay-btn');
  ob.textContent = opts.btn || 'Devam Et';
  ob.className = 'btn ' + (opts.tehlike ? 'btn-danger' : 'btn-cyan');
  document.getElementById('so-onay-sifre').value = '';
  document.getElementById('so-onay-hata').style.display = 'none';
  document.getElementById('so-onay-btn').disabled = false;
  openModal('m-sifre-onay');
  setTimeout(() => {
    const e = document.getElementById('so-onay-sifre');
    if (e) e.focus();
  }, 80);
}
export function sifreliOnayVazgec() {
  _SIFRELI_ISLEM = null;
  closeModal('m-sifre-onay');
  drawerAc();
}
export async function sifreliOnayUygula() {
  const hata = document.getElementById('so-onay-hata'),
    btn = document.getElementById('so-onay-btn');
  /** @param {string} m */
  const goster = m => {
    hata.textContent = m;
    hata.style.display = 'block';
  };
  const girilen = (document.getElementById('so-onay-sifre').value || '').trim();
  if (!girilen) {
    goster('Şifreyi gir.');
    return;
  }
  if (btn.disabled) return;
  btn.disabled = true;
  let dogru = false;
  let em = AUTH.email;
  try {
    if (!em) em = localStorage.getItem('giris_email');
  } catch (e) {}
  if (girisKilitSaniye('giris_kilit_admin') > 0) {
    goster(girisKilitMesaj(girisKilitSaniye('giris_kilit_admin')));
    btn.disabled = false;
    return;
  }
  if (em) {
    try {
      await authGiris(em, girilen);
      dogru = true;
      girisHataSifirla('giris_kilit_admin');
    } catch (e) {
      girisHataKaydet('giris_kilit_admin');
    }
  }
  if (!dogru) {
    goster('Şifre hatalı.');
    document.getElementById('so-onay-sifre').value = '';
    btn.disabled = false;
    return;
  }
  const islem = _SIFRELI_ISLEM;
  _SIFRELI_ISLEM = null;
  closeModal('m-sifre-onay');
  btn.disabled = false;
  if (islem) {
    try {
      await islem();
    } catch (e) {
      alert('Hata: ' + e.message);
    }
  }
}
