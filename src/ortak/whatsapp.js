import { closeModal, openModal } from './pencere.js';
import { db } from '../cekirdek/veritabani.js';
import { t } from '../dil/ceviri.js';
import { WA_SABLON, WA_VARSAYILAN, waSablonYukle } from './whatsapp-sablonu.js';
import { telGecerliMi } from './whatsapp-dugmesi.js';

export function openWaSablonModal() {
  waSablonYukle();
  openModal('m-wa-sablon');
}
export async function waSablonKaydet() {
  WA_SABLON.doldu = document.getElementById('wa-tpl-doldu').value || WA_VARSAYILAN.doldu;
  WA_SABLON.yakin = document.getElementById('wa-tpl-yakın').value || WA_VARSAYILAN.yakin;
  WA_SABLON.hatirla = document.getElementById('wa-tpl-hatirla').value || WA_VARSAYILAN.hatirla;
  WA_SABLON.genel = document.getElementById('wa-tpl-genel').value || WA_VARSAYILAN.genel;
  WA_SABLON.kampanya = document.getElementById('wa-tpl-kampanya').value || WA_VARSAYILAN.kampanya;
  const btn = event.target;
  const org = btn.textContent;
  btn.textContent = t('yedek_hazirlaniyor');
  try {
    await db.collection('ayarlar').doc('waSablon').set(WA_SABLON);
    localStorage.setItem('wa_sablon', JSON.stringify(WA_SABLON)); // yerel önbellek, çevrimdışı hız için
    btn.textContent = '✓ ' + t('kaydedildi');
    btn.style.background = 'var(--greenbg)';
    btn.style.color = 'var(--green)';
    btn.style.border = '1px solid #34d39930';
  } catch (e) {
    btn.textContent = '✕ Hata';
    btn.style.background = 'var(--accentbg)';
    btn.style.color = 'var(--accent)';
  }
  setTimeout(() => {
    btn.textContent = org;
    btn.style.background = '';
    btn.style.color = '';
    btn.style.border = '';
  }, 1800);
}
/** @param {string} ad @param {string} sinif @param {string} gun @param {string} tpl */
export function waReplaceVars(tpl, ad, sinif, gun) {
  return tpl
    .replace(/\{ad\}/g, ad)
    .replace(/\{sinif\}/g, sinif || '')
    .replace(/\{gun\}/g, gun != null ? gun : '');
}
/** @param {string} tel @param {string} msg */
export function waLink(tel, msg) {
  const c = tel.replace(/\D/g, '');
  const n = c.startsWith('0') ? '90' + c.slice(1) : c.startsWith('90') ? c : '90' + c;
  return 'https://wa.me/' + n + '?text=' + encodeURIComponent(msg);
}
/** @param {string} tel */
function waNumaraUyari(tel) {
  const mesaj = tel ? t('wa_format_gecersiz') + ' (' + tel + ')' : t('wa_numara_yok');
  alert(mesaj);
}
/** @param {HTMLElement} btn */
export function waTikla(btn) {
  const tel = btn.getAttribute('data-tel') || '';
  const msg = btn.getAttribute('data-msg') || '';
  if (telGecerliMi(tel)) {
    window.open(waLink(tel, msg), '_blank');
  } else {
    waNumaraUyari(tel);
  }
}
let WA_POPUP_TEL = '',
  WA_POPUP_AD = '',
  WA_POPUP_SINIF = '',
  WA_POPUP_GUN = '';
/** @param {HTMLElement} btn */
export function waPopupAcBtn(btn) {
  const tel = btn.getAttribute('data-tel') || '';
  const ad = btn.getAttribute('data-ad') || '';
  const sinif = btn.getAttribute('data-sinif') || '';
  const gun = btn.getAttribute('data-gun') || '';
  const startKey = btn.getAttribute('data-start') || 'genel';
  if (!telGecerliMi(tel)) {
    waNumaraUyari(tel);
    return;
  }
  waPopupAc(tel, ad, sinif, gun, startKey);
}
/** @param {string} tel @param {string} ad @param {string} sinif @param {string} gun @param {string} startKey */
function waPopupAc(tel, ad, sinif, gun, startKey) {
  WA_POPUP_TEL = tel || '';
  WA_POPUP_AD = ad || '';
  WA_POPUP_SINIF = sinif || '';
  WA_POPUP_GUN = gun != null ? gun : '';
  document.getElementById('wa-popup-kime').textContent = ad || '';
  waPopupSablonSec(startKey || 'genel');
  // Kampanya (pasif öğrenci) mesajında diğer şablon sekmeleri gösterilmez
  const tabsEl = document.getElementById('wa-popup-tabs');
  if (tabsEl) tabsEl.style.display = startKey === 'kampanya' ? 'none' : '';
  openModal('m-wa-popup');
}
/** @param {string} key */
export function waPopupSablonSec(key) {
  document
    .querySelectorAll('#wa-popup-tabs .tab-btn')
    .forEach(b => b.classList.toggle('active', b.getAttribute('data-key') === key));
  const tpl = WA_SABLON[key] || WA_SABLON.genel;
  document.getElementById('wa-popup-metin').value = waReplaceVars(tpl, WA_POPUP_AD, WA_POPUP_SINIF, WA_POPUP_GUN);
}
export function waPopupGonder() {
  const msg = document.getElementById('wa-popup-metin').value;
  if (!telGecerliMi(WA_POPUP_TEL)) {
    waNumaraUyari(WA_POPUP_TEL);
    return;
  }
  window.open(waLink(WA_POPUP_TEL, msg), '_blank');
  closeModal('m-wa-popup');
}
